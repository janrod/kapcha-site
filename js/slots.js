// Slots: each [data-slot] names a capture in media/captures/. It fills its frame once it has loaded.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // A clip goes in as soon as its poster (its first frame, media/posters/) has loaded. Phones don't load video data
  // before it plays (WebKit, so Safari and Chrome on iPhone alike), and Low Power Mode doesn't play it at all: waiting
  // for "loadeddata" there left the frame grey. With the poster the frame is filled either way.
  const tryVideo = (src) => new Promise((ok, no) => {
    const v = document.createElement("video");
    Object.assign(v, { muted: true, loop: true, playsInline: true, preload: "auto" });
    v.setAttribute("muted", "");
    v.setAttribute("playsinline", "");
    const poster = src.replace("media/captures/", "media/posters/").replace(/\.mp4$/, ".jpg");
    tryImage(poster).then(() => { v.poster = poster; v.src = src; ok(v); }, () => {
      v.addEventListener("loadeddata", () => ok(v), { once: true });
      v.addEventListener("error", no, { once: true });
      v.src = src;
    });
  });
  const tryImage = (src) => new Promise((ok, no) => {
    const i = new Image();
    i.alt = "";
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = src;
  });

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

  for (const slot of document.querySelectorAll("[data-slot]")) {
    const src = `media/captures/${slot.dataset.slot}`;
    (src.endsWith(".mp4") ? tryVideo(src) : tryImage(src))
      .then((el) => {
        if (el.tagName === "IMG") el.alt = slot.dataset.label ?? ""; else el.setAttribute("aria-label", slot.dataset.label ?? "");
        slot.replaceChildren(el);
        slot.classList.add("filled");
        const cued = slot.closest("[data-cues]");
        if (cued) cueVideo(cued, el.tagName === "VIDEO" ? el : null);
        if (el.tagName === "VIDEO") {
          if (reduce) return;
          new IntersectionObserver(([e]) => (e.isIntersecting ? el.play().catch(() => {}) : el.pause()), { threshold: 0.25 }).observe(el);
        }
      })
      .catch(() => {});
  }
})();
