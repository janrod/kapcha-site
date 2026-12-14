// Slots: each [data-slot] names a capture in media/captures/. It fills its frame once it has loaded.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // MARK: Loading. A ring sits on the frame while its picture loads, filling as the bytes arrive (fetch, read as a
  // stream). It shows only after 150 ms, so a cached picture never flashes it. A clip then shows its poster (its first
  // frame, media/posters/) at once: phones don't load video data before it plays (WebKit, so Safari and Chrome on
  // iPhone alike), and waiting for "loadeddata" left the frame grey there. Over the poster the ring spins while the
  // clip is asked to play and hasn't yet. It goes if the phone won't play it (Low Power Mode), so the still stays clean.
  const RING = '<svg viewBox="0 0 36 36" aria-hidden="true"><circle class="t" cx="18" cy="18" r="15"/>'
    + '<circle class="a" cx="18" cy="18" r="15" pathLength="100"/></svg>';
  const ring = (slot) => {
    const el = document.createElement("span");
    el.className = "slot-load spin";
    el.innerHTML = RING;
    const arc = el.querySelector(".a");
    let timer = 0;
    const api = {
      el,
      show: (after = 150) => { clearTimeout(timer); timer = setTimeout(() => el.classList.add("on"), after); },
      hide: () => { clearTimeout(timer); el.classList.remove("on"); },
      progress: (f) => { el.classList.remove("spin"); arc.style.strokeDashoffset = 100 - Math.min(100, Math.max(6, f * 100)); },
      spin: () => { el.classList.add("spin"); arc.style.strokeDashoffset = ""; },
    };
    slot.append(el);
    api.show();
    return api;
  };

  // The bytes of a file, with progress, as a blob URL. Without a length it reports nothing and the ring spins.
  const fetchURL = async (src, onProgress, priority) => {
    const r = await fetch(src, { priority });
    if (!r.ok) throw new Error(`${r.status} ${src}`);
    const total = Number(r.headers.get("content-length")) || 0;
    if (!r.body || !total) return URL.createObjectURL(await r.blob());
    const reader = r.body.getReader();
    const parts = [];
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      got += value.length;
      onProgress(got / total);
    }
    return URL.createObjectURL(new Blob(parts, { type: r.headers.get("content-type") ?? "" }));
  };
  // Fetch can fail where an <img> wouldn't (a page opened from disk). Then the plain way, without progress.
  const pictureURL = (src, load, priority) => fetchURL(src, load.progress, priority).catch(() => src);

  const tryImage = (src) => new Promise((ok, no) => {
    const i = new Image();
    i.alt = "";
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = src;
  });
  const tryVideo = (src, load, priority) => {
    const v = document.createElement("video");
    Object.assign(v, { muted: true, loop: true, playsInline: true, preload: "metadata" });
    v.setAttribute("muted", "");
    v.setAttribute("playsinline", "");
    const poster = src.replace("media/captures/", "media/posters/").replace(/\.mp4$/, ".jpg");
    // The still is an <img> under the clip, not the clip's poster: WebKit drew the poster only once the clip's first
    // bytes came, so the frame stood empty for seconds on a slow line. Until it has a frame, the clip is transparent.
    return pictureURL(poster, load, priority).then(tryImage).then((img) => {
      img.className = "still";
      v.still = img;
      v.src = src;
      load.spin();
      return v;
    }, () => new Promise((ok, no) => {
      v.addEventListener("loadeddata", () => ok(v), { once: true });
      v.addEventListener("error", no, { once: true });
      v.src = src;
    }));
  };

  // A clip with its transcript ([data-cues] = "start word|…", seconds from the clip's start): the words show at once;
  // once the clip plays, the spoken word is lit on each video frame.
  const cueVideo = (box, video) => {
    const out = box.querySelector(".video-words");
    const cues = box.dataset.cues.split("|").map((c) => { const i = c.indexOf(" "); return [parseFloat(c.slice(0, i)), c.slice(i + 1)]; });
    const spans = cues.map(([, w], i) => {
      const s = document.createElement("span");
      s.className = "w";
      s.textContent = w;
      out.append(s, i < cues.length - 1 ? " " : "");
      return s;
    });
    if (!video || reduce) return;
    let lit = -1;
    const tick = () => {
      const t = video.currentTime;
      let i = -1;
      while (i + 1 < cues.length && cues[i + 1][0] <= t) i++;
      if (i !== lit) { spans[lit]?.classList.remove("on"); spans[i]?.classList.add("on"); lit = i; }
    };
    if ("requestVideoFrameCallback" in video) {
      const frame = () => { tick(); video.requestVideoFrameCallback(frame); };
      video.requestVideoFrameCallback(frame);
    } else {
      video.addEventListener("timeupdate", tick);
    }
  };

  // MARK: Fill. The first frame on the page (the hero's) asks for its bytes first.
  document.querySelectorAll("[data-slot]").forEach((slot, n) => {
    const src = `media/captures/${slot.dataset.slot}`;
    const load = ring(slot);
    const priority = n === 0 ? "high" : "auto";
    (src.endsWith(".mp4") ? tryVideo(src, load, priority) : pictureURL(src, load, priority).then(tryImage))
      .then((el) => {
        if (el.tagName === "IMG") el.alt = slot.dataset.label ?? ""; else el.setAttribute("aria-label", slot.dataset.label ?? "");
        slot.replaceChildren(...(el.still ? [el.still] : []), el, load.el);
        slot.classList.add("filled");
        const cued = slot.closest("[data-cues]");
        if (cued) cueVideo(cued, el.tagName === "VIDEO" ? el : null);
        if (el.tagName !== "VIDEO" || reduce) { load.hide(); return; }
        // Over the still the ring spins only while the clip is asked to play and hasn't yet (or stalls), so a card
        // waiting off to the side shows a clean still.
        load.hide();
        el.addEventListener("playing", () => load.hide());
        el.addEventListener("waiting", () => load.show(400));
        new IntersectionObserver(([e]) => {
          if (!e.isIntersecting) { el.pause(); load.hide(); return; }
          if (el.readyState < 3) load.show();
          el.play().catch(() => load.hide());
        }, { threshold: 0.25 }).observe(el);
      })
      .catch(() => load.hide());
  });
})();
