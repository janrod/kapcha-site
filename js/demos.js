// The demo loops: short coded "clips" of how Kapcha behaves. Each one runs only while it's on screen.
// Under Reduce Motion each shows its final frame and doesn't loop.
// The drawn photos are stand-ins, shown until the real photo has loaded.
(() => {
  "use strict";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // MARK: Seeded randomness, so every visit draws the same scenes
  function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  let uid = 0;

  // MARK: Photos (SVG stand-ins)
  const grain = (id) => `<filter id="g${id}"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .22 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>`;
  const wrap = (id, body, vb = "0 0 400 300", par = "xMidYMid slice") =>
    `<svg viewBox="${vb}" preserveAspectRatio="${par}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${grain(id)}</defs>${body}<rect width="100%" height="100%" filter="url(#g${id})" opacity=".9"/></svg>`;
  const lin = (id, stops, vertical = true) =>
    `<linearGradient id="l${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}">${stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join("")}</linearGradient>`;

  const PHOTOS = {
    city: (id) => {
      const r = rng(41);
      let b = "";
      for (let i = 0; i < 9; i++) {
        const x = i * 46 - 10, w = 40 + r() * 10, h = 120 + r() * 150;
        b += `<rect x="${x}" y="${300 - h}" width="${w}" height="${h}" fill="${i % 2 ? "#1B2036" : "#232A46"}"/>`;
        for (let y = 300 - h + 12; y < 290; y += 14) for (let wx = x + 6; wx < x + w - 6; wx += 10)
          if (r() > 0.55) b += `<rect x="${wx}" y="${y}" width="5" height="7" fill="${r() > 0.8 ? "#F9B45C" : "#F7CFA0"}" opacity="${0.5 + r() * 0.5}"/>`;
      }
      return `<defs>${lin(id, ["#0F1220", "#2A3150", "#5E6A9A"])}</defs><rect width="400" height="300" fill="url(#l${id})"/>${b}
        <rect x="64" y="110" width="26" height="92" rx="3" fill="#D9461A"/><text x="77" y="138" font-size="17" fill="#FFF" text-anchor="middle" font-family="Hiragino Sans, sans-serif" font-weight="700">居</text><text x="77" y="162" font-size="17" fill="#FFF" text-anchor="middle" font-family="Hiragino Sans, sans-serif" font-weight="700">酒</text><text x="77" y="186" font-size="17" fill="#FFF" text-anchor="middle" font-family="Hiragino Sans, sans-serif" font-weight="700">屋</text>
        <rect x="250" y="150" width="96" height="30" rx="4" fill="#F2F1EC" opacity=".92"/><text x="298" y="171" font-size="15" fill="#1B1B19" text-anchor="middle" font-family="Helvetica, sans-serif" font-weight="700">COFFEE</text>
        <rect y="268" width="400" height="32" fill="#0D0D0C" opacity=".6"/>`;
    },
    poster: (id) => `<defs>${lin(id, ["#E9E4DA", "#D8D2C6"])}<radialGradient id="r${id}" cx=".6" cy=".45" r=".5"><stop offset="0" stop-color="#FCB472"/><stop offset=".55" stop-color="#D9461A"/><stop offset="1" stop-color="#5E6A9A"/></radialGradient></defs>
      <rect width="400" height="300" fill="url(#l${id})"/>
      <rect x="30" y="14" width="340" height="272" fill="#F7F4EE" stroke="#CFC8BB"/>
      <circle cx="285" cy="150" r="88" fill="url(#r${id})"/>
      <circle cx="285" cy="150" r="88" fill="none" stroke="#1B1B19" stroke-width=".6" stroke-dasharray="1 4"/>
      <text x="56" y="76" font-family="Archivo, Helvetica, sans-serif" font-stretch="125%" font-weight="700" font-size="34" fill="#1B1B19" letter-spacing="-1">Light,</text>
      <text x="56" y="110" font-family="Archivo, Helvetica, sans-serif" font-stretch="125%" font-weight="700" font-size="34" fill="#1B1B19" letter-spacing="-1">Slowly</text>
      <text x="56" y="196" font-family="JetBrains Mono, Menlo, monospace" font-size="13" fill="#1B1B19">12 MAR – 30 JUN</text>
      <text x="56" y="222" font-family="JetBrains Mono, Menlo, monospace" font-size="13" fill="#5C5B55">GALLERY 3 · 2F</text>
      <rect class="ocr-box" x="48" y="44" width="150" height="76" rx="6"/>
      <rect class="ocr-box" x="48" y="181" width="136" height="22" rx="5"/>
      <rect class="ocr-box" x="48" y="207" width="124" height="22" rx="5"/>`,
    board: (id) => `<rect width="400" height="300" fill="#C9C6BE"/><rect x="18" y="18" width="364" height="250" rx="6" fill="#F6F6F3" stroke="#B5B4AD" stroke-width="4"/>
      <path d="M44 60 h90 M44 84 h70 M44 108 h104 M44 132 h60" stroke="#2F4FA8" stroke-width="5" stroke-linecap="round"/>
      <path d="M200 50 v190" stroke="#B5B4AD" stroke-width="2"/>
      <path d="M226 64 q30 -20 60 0 t60 0" stroke="#D9461A" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M226 110 h120 M226 136 h90" stroke="#1B1B19" stroke-width="5" stroke-linecap="round"/>
      <rect x="240" y="170" width="54" height="50" fill="#FFE27A" transform="rotate(-4 267 195)"/><rect x="306" y="176" width="54" height="50" fill="#F9C29A" transform="rotate(3 333 201)"/>
      <circle cx="70" cy="200" r="26" fill="none" stroke="#2F4FA8" stroke-width="5"/><path d="M96 200 h60" stroke="#2F4FA8" stroke-width="5" stroke-linecap="round"/>`,
    book: (id) => `<rect width="400" height="300" fill="#D9C9B4"/><rect x="0" y="240" width="400" height="60" fill="#8C6E54"/>
      <rect x="40" y="70" width="44" height="170" fill="#5E6A9A"/><rect x="88" y="90" width="36" height="150" fill="#C9A3B5"/>
      <rect x="150" y="40" width="130" height="200" rx="3" fill="#F7F4EE" stroke="#B5B4AD"/><circle cx="215" cy="110" r="34" fill="#D9461A"/>
      <text x="215" y="190" font-size="17" font-weight="700" text-anchor="middle" fill="#1B1B19" font-family="Archivo, Helvetica, sans-serif">Slow Days</text>
      <rect x="296" y="80" width="40" height="160" fill="#4B5E85"/>`,
    serial: (id) => `<defs>${lin(id, ["#C9CAD0", "#9C9EA6"])}</defs><rect width="400" height="300" fill="url(#l${id})"/>
      <rect x="70" y="80" width="260" height="140" rx="8" fill="#E6E6E5" stroke="#6E6D67" stroke-width="2"/>
      <circle cx="88" cy="98" r="5" fill="#8E8D86"/><circle cx="312" cy="98" r="5" fill="#8E8D86"/><circle cx="88" cy="202" r="5" fill="#8E8D86"/><circle cx="312" cy="202" r="5" fill="#8E8D86"/>
      <text x="200" y="138" font-size="16" text-anchor="middle" fill="#5C5B55" font-family="JetBrains Mono, Menlo, monospace">MODEL KX-90</text>
      <text x="200" y="178" font-size="28" font-weight="700" text-anchor="middle" fill="#1B1B19" font-family="JetBrains Mono, Menlo, monospace">SN 4F-22</text>`,
  };
  function photo(kind) { const id = ++uid; return wrap(id, PHOTOS[kind](id), "0 0 400 300", kind === "poster" ? "xMinYMid slice" : "xMidYMid slice"); }
  // The photos, in media/photos/.
  const PHOTO_FILES = {
    city: "p02-city-evening", board: "p09-whiteboard", book: "p07-book", serial: "p08-serial-plate",
    sign: "p05-exhibition-sign", shop: "p06-shopfront",
  };
  // Stand-ins for the photos that have no drawing of their own.
  Object.assign(PHOTOS, { sign: PHOTOS.poster, shop: PHOTOS.city });
  function paintPhotos(root = document) {
    $$("[data-photo]", root).forEach((el) => {
      if (el.dataset.painted) return;
      el.dataset.painted = "1";
      el.insertAdjacentHTML("afterbegin", photo(el.dataset.photo));
      const file = PHOTO_FILES[el.dataset.photo]; if (!file) return;
      const img = new Image();
      img.onload = () => { el.style.backgroundImage = `url("${img.src}")`; el.classList.add("has-photo"); };
      img.src = `media/photos/${file}.jpg`;
    });
  }

  // MARK: Sound, as the app draws it
  // Ported from the app so the site shows the real thing:
  //   bars      — a saved memo (App/Sources/Timeline/BarWaveform.swift)
  //   spectrum  — the live meter while recording (VoiceCaptureView.swift: SpectrumDots, SpectrumAnalyzer)
  //   karaoke   — the transcript: the spoken word lit, a tapped word seeks (KaraokeTranscript.swift)

  // A real recording: the level of the first 16 s of the memo that started Kapcha (RMS per 50 ms, to the power 0.7),
  // and its words, timed against its pauses (each word's share of its phrase by length).
  const MEMO_PEAKS=[0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.62,0.66,0.64,0.63,0.61,0.58,0.37,0.29,0.43,0.49,0.64,0.73,0.6,0.74,0.7,0.8,0.68,0.3,0.5,0.98,1.0,0.91,0.37,0.36,0.93,0.83,0.72,0.72,0.6,0.53,0.43,0.24,0.24,0.23,0.55,0.6,0.71,0.6,0.54,0.53,0.64,0.65,0.65,0.41,0.26,0.35,0.72,0.78,0.73,0.64,0.63,0.49,0.33,0.33,0.45,0.48,0.42,0.24,0.41,0.58,0.62,0.73,0.72,0.73,0.56,0.5,0.53,0.34,0.31,0.71,0.63,0.61,0.78,0.82,0.65,0.62,0.67,0.52,0.3,0.32,0.27,0.24,0.24,0.59,0.59,0.73,0.28,0.2,0.5,0.35,0.18,0.21,0.34,0.53,0.56,0.59,0.57,0.58,0.53,0.53,0.52,0.47,0.2,0.2,0.22,0.21,0.19,0.17,0.16,0.37,0.52,0.55,0.52,0.41,0.19,0.21,0.37,0.57,0.72,0.68,0.41,0.21,0.19,0.17,0.19,0.38,0.41,0.45,0.44,0.2,0.22,0.2,0.18,0.22,0.34,0.4,0.18,0.19,0.29,0.37,0.55,0.58,0.57,0.46,0.43,0.39,0.36,0.25,0.22,0.19,0.2,0.19,0.2,0.22,0.19,0.18,0.18,0.19,0.2,0.19,0.19,0.2,0.2,0.17,0.18,0.18,0.18,0.2,0.2,0.18,0.19,0.17,0.16,0.16,0.16,0.54,0.74,0.76,0.63,0.26,0.24,0.67,0.53,0.29,0.34,0.61,0.78,0.92,0.32,0.2,0.57,0.8,0.63,0.41,0.69,0.25,0.21,0.45,1.0,0.88,0.49,0.6,0.8,0.82,0.72,0.34,0.34,0.43,0.37,0.19,0.33,0.59,0.39,0.44,0.41,0.39,0.2,0.16,0.62,0.68,0.25,0.54,0.74,0.64,0.6,0.38,0.32,0.27,0.34,0.27,0.2,0.24,0.61,0.61,0.66,0.59,0.28,0.23,0.48,0.65,0.67,0.44,0.27,0.44,0.63,0.62,0.54,0.5,0.27,0.28,0.36,0.49,0.58,0.24,0.49,0.77,0.48,0.26,0.2,0.2,0.56,0.65,0.68,0.44,0.43,0.37,0.27,0.17,0.15,0.24,0.46,0.53,0.59,0.57,0.57,0.54,0.49,0.46,0.4,0.22,0.16,0.17,0.17,0.17,0.31,0.43,0.69,0.87,0.88,0.71,0.57,0.17,0.18,0.2,0.16,0.16,0.17,0.16,0.27,0.57,0.56];
  const MEMO_WORDS=[["So", 950], ["we", 1221], ["are", 1492], ["building", 1830], ["a", 2508], ["native", 2711], ["iOS", 3253], ["app", 3592], ["that’s", 3931], ["geared", 4473], ["at", 5015], ["capturing.", 5286], ["And", 6400], ["so", 6608], ["it’s", 6775], ["basically", 7025], ["a", 7483], ["very", 7608], ["simple", 7858], ["app", 8191], ["that", 9700], ["does", 10037], ["three", 10375], ["things:", 10769], ["users", 11276], ["can", 11670], ["write,", 11952], ["capture", 12402], ["photos,", 12909], ["record", 13416], ["videos", 13866], ["and", 14317], ["record", 14599], ["voice.", 15049]];
  const REAL_PEAKS = { memo: MEMO_PEAKS };

  // A speech-like peak envelope: words, short gaps, an occasional pause. (The app uses the recorder's real peaks.)
  function speechPeaks(seed, n = 240) {
    const r = rng(seed * 7919 + 13), out = [];
    while (out.length < n) {
      const len = 3 + Math.floor(r() * 7), amp = 0.45 + r() * 0.55;
      for (let i = 0; i < len && out.length < n; i++) out.push(amp * (0.55 + 0.45 * Math.sin(((i + 0.5) / len) * Math.PI)) * (0.8 + r() * 0.2));
      const gap = r() < 0.25 ? 3 + Math.floor(r() * 4) : 1 + Math.floor(r() * 2);
      for (let i = 0; i < gap && out.length < n; i++) out.push(0.04 + r() * 0.08);
    }
    return out;
  }
  // BarWaveform.heights: the loudest peak in each bar's share, relative to the memo's loudest, pow 1.4, floor .08.
  function barHeights(peaks, count) {
    const loudest = Math.max(...peaks, 1e-6);
    return Array.from({ length: count }, (_, c) => {
      const lo = Math.floor((c * peaks.length) / count), hi = Math.max(lo + 1, Math.floor(((c + 1) * peaks.length) / count));
      let v = 0;
      for (let i = lo; i < Math.min(hi, peaks.length); i++) v = Math.max(v, peaks[i]);
      return Math.max(0.08, Math.pow(v / loudest, 1.4));
    });
  }
  function mountBars(el) {
    if (el._bars) return el._bars;
    const peaks = REAL_PEAKS[el.dataset.peaks] || speechPeaks(+el.dataset.bars || 1);
    el.style.setProperty("--h", +el.dataset.h || 30);
    let progress = 0;
    const paint = () => {
      const rs = el.firstElementChild?.children; if (!rs) return;
      const n = rs.length, played = Math.floor(n * progress);
      for (let i = 0; i < n; i++) { rs[i].classList.toggle("p", i < played); rs[i].classList.toggle("h", progress > 0 && progress < 1 && i === played); }
    };
    const draw = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      const k = el.closest(".screen") ? 0.72 : 1; // the drawn phone is about 0.72 of an iPhone's points
      const bw = 2.5 * k, gap = 2 * k;
      const count = Math.max(8, Math.floor((w + gap) / (bw + gap)));
      el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">` +
        barHeights(peaks, count).map((v, i) => { const bh = Math.max(bw, h * v); return `<rect x="${(i * (bw + gap)).toFixed(2)}" y="${(h - bh).toFixed(2)}" width="${bw}" height="${bh.toFixed(2)}" rx="${bw / 2}"/>`; }).join("") + "</svg>";
      paint();
    };
    new ResizeObserver(draw).observe(el);
    if (el.hasAttribute("data-seekable")) { // tap or drag along the bars to move the place (WaveformScrub)
      const at = (e) => { const r = el.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
      let down = false;
      el.addEventListener("pointerdown", (e) => { down = true; el.setPointerCapture(e.pointerId); el.dispatchEvent(new CustomEvent("seek", { detail: at(e), bubbles: true })); });
      el.addEventListener("pointermove", (e) => { if (down) el.dispatchEvent(new CustomEvent("seek", { detail: at(e), bubbles: true })); });
      el.addEventListener("pointerup", () => { down = false; });
      el.addEventListener("pointercancel", () => { down = false; });
    }
    return (el._bars = { set(p) { progress = Math.min(1, Math.max(0, p)); paint(); }, get progress() { return progress; } });
  }
  const fmt = (ms) => { // 0:42, 4:45, 2:40:51 (as the app's clock)
    const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = String(s % 60).padStart(2, "0");
    return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
  };
  async function playBars(bars, clock, totalMs, c, untilFrac = 1, speed = 1) { // a memo playing, at real time × speed
    const t0 = performance.now(), from = bars.progress;
    for (;;) {
      const f = reduce ? untilFrac : Math.min(untilFrac, from + ((performance.now() - t0) * speed) / totalMs);
      bars.set(f); if (clock) clock.textContent = fmt(f * totalMs);
      if (f >= untilFrac) return;
      await c.wait(50);
    }
  }

  // The live meter: 24 log-spaced bands, mirrored (lows in the middle), 19 dots high, damped like the app's Meter.
  // The app analyses the microphone; here a voice-like source drives the same bands.
  function mountSpectrum(canvas) {
    if (canvas._sp) return canvas._sp;
    const COLS = 48, ROWS = 19, MID = Math.floor(ROWS / 2), values = new Float32Array(COLS);
    let live = false, raf = 0, last = 0, visible = false, peak = 0.7;
    const r = rng(7);
    let talk = { on: true, until: 0 };
    const g = (b, c, w) => Math.exp(-((b - c) * (b - c)) / (2 * w * w));
    function bands(t) {
      if (t > talk.until) talk = talk.on ? { on: false, until: t + 0.25 + r() * 0.7 } : { on: true, until: t + 1.2 + r() * 2.8 };
      const syl = talk.on ? Math.pow(Math.max(0, Math.sin(t * 2 * Math.PI * 4.3 + Math.sin(t * 1.7) * 2)), 0.6) : 0;
      const shift = Math.sin(t * 3.1) * 1.4;
      return Array.from({ length: 24 }, (_, b) =>
        syl * (1.0 * g(b, 1.5 + shift * 0.3, 2.6) + 0.75 * g(b, 6 + shift, 2.4) + 0.4 * g(b, 11.5 + shift, 3)) + 0.03 * r());
    }
    function step(now) {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
      const b = live ? bands(now / 1000) : new Array(24).fill(0);
      const targets = [...b].reverse().concat(b);
      const attack = 1 - Math.exp(-dt / 0.012), release = 1 - Math.exp(-dt / 0.22);
      peak = Math.max(Math.max(...targets), peak * Math.exp(-dt / 4), 0.7);
      for (let i = 0; i < COLS; i++) {
        const raw = Math.min(1, targets[i] / peak), gated = raw < 0.18 ? 0 : (raw - 0.18) / 0.82;
        const x = ((i + 0.5) / COLS) * 2 - 1, weight = 0.7 + 0.3 * Math.cos(Math.PI * x);
        const t = 0.85 * weight * Math.pow(gated, 1.8);
        values[i] += (t - values[i]) * (t > values[i] ? attack : release);
      }
    }
    function draw() {
      const dpr = Math.min(2, devicePixelRatio || 1), W = canvas.clientWidth, H = canvas.clientHeight;
      if (!W || !H) return;
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      const col = W / COLS, rowStep = H / ROWS, d = Math.min(col * 0.62, rowStep * 0.62), pitch = (W - d) / (COLS - 1);
      ctx.fillStyle = getComputedStyle(canvas).color;
      for (let i = 0; i < COLS; i++) {
        const lit = 1 + 2 * Math.round(MID * values[i]);
        for (let rr = 0; rr < ROWS; rr++) {
          ctx.globalAlpha = Math.abs(rr - MID) * 2 + 1 <= lit ? 0.9 : 0.1;
          ctx.beginPath(); ctx.arc(d / 2 + i * pitch, rr * rowStep + rowStep / 2, d / 2, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }
    function frame(now) {
      raf = 0; step(now); draw();
      const atRest = values.every((v) => v < 0.005);
      if (visible && (live || !atRest) && !reduce) raf = requestAnimationFrame(frame);
    }
    const kick = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }).observe(canvas);
    new ResizeObserver(() => draw()).observe(canvas);
    return (canvas._sp = {
      setLive(v) {
        live = v;
        if (reduce) { if (v) { for (let i = 0; i < 20; i++) step(performance.now() + i * 16); } draw(); } else kick();
      },
    });
  }

  // MARK: Loop runner
  const AB = () => new DOMException("stop", "AbortError");
  function ctx(signal) {
    return {
      signal,
      wait: (ms) => reduce ? Promise.resolve() : new Promise((res, rej) => {
        if (signal.aborted) return rej(AB());
        const t = setTimeout(res, ms);
        signal.addEventListener("abort", () => { clearTimeout(t); rej(AB()); }, { once: true });
      }),
      every(ms, fn) { if (reduce) return; const t = setInterval(fn, ms); signal.addEventListener("abort", () => clearInterval(t), { once: true }); return () => clearInterval(t); },
    };
  }
  function loop(el, run) {
    if (!el) return;
    if (reduce) { const c = new AbortController(); run(ctx(c.signal)).catch(() => {}); return; }
    let ctrl = null;
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !ctrl) {
        ctrl = new AbortController();
        const c = ctx(ctrl.signal);
        (async () => { try { for (;;) await run(c); } catch (err) { if (err.name !== "AbortError") console.error(err); } })();
      } else if (!e.isIntersecting && ctrl) { ctrl.abort(); ctrl = null; }
    }, { threshold: 0.25 }).observe(el);
  }

  // Typing and word-by-word reveal
  async function type(el, text, c, speed = 38) {
    el.textContent = "";
    if (reduce) { el.textContent = text; return; }
    for (const ch of text) { el.textContent += ch; await c.wait(speed); }
  }
  async function words(el, c, gap = 170) {
    const ws = el.dataset.words.split(" ");
    el.innerHTML = ws.map((w) => `<span class="w">${w}</span>`).join(" ");
    for (const s of el.children) { s.classList.add("in"); await c.wait(gap + Math.random() * 90); }
  }
  const esc = (s) => s.replace(/[&<>]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[m]));

  // MARK: Use-case loops
  loop($('[data-demo="walk"]'), async (c) => {
    const el = $('[data-demo="walk"]'), sp = mountSpectrum($("[data-spectrum]", el)), t = $("[data-t]", el), lw = $("[data-words]", el);
    let s = 0; t.textContent = "REC · 00:00";
    sp.setLive(true);
    const tt = c.every(1000, () => { s++; t.textContent = `REC · 00:${String(s).padStart(2, "0")}`; });
    try { await words(lw, c, 200); await c.wait(2200); } finally { tt?.(); if (!reduce) sp.setLive(false); }
    await c.wait(600);
  });

  loop($('[data-demo="city"]'), async (c) => {
    const el = $('[data-demo="city"]'), out = $("[data-type]", el);
    out.textContent = ""; await c.wait(700);
    await type(out, out.dataset.type, c, 55); await c.wait(2600);
  });

  loop($('[data-demo="forget"]'), async (c) => {
    const tiles = $$(".tile-photo", $('[data-demo="forget"]'));
    for (const t of tiles) { t.classList.add("pop"); await c.wait(900); t.classList.remove("pop"); }
  });

  loop($('[data-demo="board"]'), async (c) => {
    const cm = $("[data-comment]", $('[data-demo="board"]'));
    cm.classList.remove("in"); await c.wait(1000); cm.classList.add("in"); await c.wait(3200);
  });

  // MARK: Pillar 4: the memo's detail — bars, ▶, the clock and the transcript; tap a word or the bars to move the place.
  // A playable model (no audio): it runs at real time with the spoken word lit, as in the app. Visitors can tap.
  (function transcriptDetail() {
    const el = $('[data-demo="transcript"]'); if (!el) return;
    const T = MEMO_WORDS; // [word, start ms, mark]: the founding memo's opening, one take (a second take would show "Resumed")
    const TOTAL = 16000;
    const cjk = (ch) => /[　-ヿ㐀-䶿一-鿿＀-￯]/.test(ch);
    const kar = $("[data-karaoke]", el);
    kar.innerHTML = T.map(([w, ms, mark], i) => {
      let sep = "";
      if (mark === "resumed") sep = `<span class="resumed">Resumed 08:20</span>`;
      else if (i > 0 && !(cjk(T[i - 1][0].slice(-1)) && cjk(w[0]))) sep = " ";
      return `${sep}<span class="w" data-ms="${ms}">${esc(w)}</span>`;
    }).join("");
    const ws = $$(".w", kar), bars = mountBars($("[data-bars]", el)), clock = $("[data-clock]", el), playBtn = $("[data-play]", el), dot = $("[data-tapdot]", el);
    $("[data-total]", el).textContent = fmt(TOTAL);
    let ms = 0, playing = false, raf = 0, lastT = 0, visible = false, userTook = false, lit = -1, autoT = 0;
    function render() {
      bars.set(ms / TOTAL); clock.textContent = fmt(ms);
      let a = -1; for (let i = 0; i < T.length; i++) if (T[i][1] <= ms) a = i; // the last word that has started stays lit
      if (a !== lit) { if (lit >= 0) ws[lit].classList.remove("on"); if (a >= 0) ws[a].classList.add("on"); lit = a; }
      playBtn.classList.toggle("playing", playing); playBtn.setAttribute("aria-label", playing ? "Pause" : "Play");
    }
    function tick(now) {
      raf = 0; if (!playing) return;
      ms += now - (lastT || now); lastT = now;
      if (ms >= TOTAL) {
        ms = TOTAL; playing = false; render();
        if (!userTook && !reduce) setTimeout(() => { if (visible && !userTook) { ms = 0; play(true); } }, 1400);
        return;
      }
      render(); raf = requestAnimationFrame(tick);
    }
    function play(on) { playing = on; lastT = 0; render(); if (on && !raf) raf = requestAnimationFrame(tick); }
    function seek(toMs) { ms = Math.max(0, Math.min(TOTAL, toMs)); lastT = 0; render(); }
    playBtn.addEventListener("click", () => { userTook = true; if (ms >= TOTAL) ms = 0; play(!playing); });
    kar.addEventListener("click", (e) => { const w = e.target.closest(".w"); if (!w) return; userTook = true; seek(+w.dataset.ms); });
    el.addEventListener("seek", (e) => { userTook = true; seek(e.detail * TOTAL); });
    // The auto demo: while nobody has touched it, a tap lands on a word every few seconds and the memo plays from there.
    function autoTap() {
      clearTimeout(autoT);
      autoT = setTimeout(() => {
        if (!visible || userTook) return;
        const choices = [3, 6, 11, 17, 24, 29], i = choices[Math.floor(Math.random() * choices.length)], w = ws[i];
        const r = w.getBoundingClientRect(), o = el.getBoundingClientRect();
        dot.style.left = `${r.left - o.left + r.width / 2}px`; dot.style.top = `${r.top - o.top + r.height / 2}px`;
        dot.classList.remove("go"); void dot.offsetWidth; dot.classList.add("go");
        seek(T[i][1]); if (!playing) play(true);
        autoTap();
      }, 5200);
    }
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (reduce) { if (visible && ms === 0) seek(T[11][1]); return; }
      if (visible && !userTook) { play(true); autoTap(); }
      else if (!visible) { play(false); clearTimeout(autoT); }
    }, { threshold: 0.4 }).observe(el);
    render();
  })();

  // MARK: Technology: the sound, drawn
  (function techSound() {
    const el = $('[data-demo="tech-sound"]'); if (!el) return;
    const sp = mountSpectrum($("[data-spectrum]", el)), bars = mountBars($("[data-bars]", el));
    loop(el, async (c) => {
      sp.setLive(true); bars.set(0);
      try { await playBars(bars, null, 9000, c, 1); } finally { if (!reduce) sp.setLive(false); }
      await c.wait(1200);
    });
  })();

  // MARK: Stats count up once, when first seen
  const counted = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    counted.unobserve(e.target);
    const el = e.target, to = +el.dataset.count;
    if (reduce) { el.textContent = to; return; }
    const t0 = performance.now(), d = 900;
    const f = (now) => { const k = Math.min(1, (now - t0) / d); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }), { threshold: 0.6 });
  $$("[data-count]").forEach((el) => counted.observe(el));

  // MARK: Static setup
  paintPhotos();
  $$("[data-bars]").forEach(mountBars);
})();
