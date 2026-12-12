// The sky: Kapcha's signature grain gradient (visual-language.md §2, "The sky"), as a WebGL shader.
// Five palettes from the app. The hero shows the palette for the visitor's own clock; scrolling moves through the day.
(() => {
  "use strict";

  // MARK: Palettes (stops top → bottom, from the app; padded to five stops)
  const P = {
    dawn:   { name: "Dawn",        sun: 0.18, night: 0.0, stops: ["#A9B4D8", "#C4BFD8", "#D9C9D6", "#F7D9C4", "#F9C29A"] },
    day:    { name: "Day",         sun: 0.95, night: 0.0, stops: ["#9DB8E8", "#B9CBEA", "#D6E0F0", "#ECEFF3", "#F3F1EC"] },
    golden: { name: "Golden hour", sun: 0.34, night: 0.0, stops: ["#9DA8CA", "#BEBBCC", "#F6D0AE", "#FCB472", "#FD8C45"] },
    blue:   { name: "Blue hour",   sun: 0.02, night: 0.35, stops: ["#5E6A9A", "#8C87B0", "#C9A3B5", "#E8B49A", "#E8B49A"] },
    night:  { name: "Night",       sun: 0.0, night: 1.0, stops: ["#0F1220", "#141A2C", "#1A2036", "#222844", "#2A3150"] },
  };
  const ORDER = ["dawn", "day", "golden", "blue", "night"];
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  for (const k of ORDER) P[k].rgb = P[k].stops.map(hex);

  // MARK: The visitor's hour. A rough solar guess from the date; no location is asked for.
  function paletteForNow(d = new Date()) {
    const doy = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
    const swing = 1.4 * Math.cos(((doy - 172) / 365) * 2 * Math.PI); // longer days in June
    const sunrise = 6 - swing, sunset = 18 + swing;
    const h = d.getHours() + d.getMinutes() / 60;
    if (h >= sunrise - 1 && h < sunrise + 1) return "dawn";
    if (h >= sunrise + 1 && h < sunset - 1) return "day";
    if (h >= sunset - 1 && h < sunset) return "golden";
    if (h >= sunset && h < sunset + 0.75) return "blue";
    return "night";
  }

  const state = {
    nowKey: paletteForNow(),
    heroKey: null,          // set when the visitor taps the chip
    target: null,
    cur: P[paletteForNow()].rgb.map((c) => c.slice()),
    sun: P[paletteForNow()].sun, night: P[paletteForNow()].night,
    dark: 0, mouse: [0.7, 0.3], mouseT: [0.7, 0.3],
  };
  state.target = paletteForNow();

  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;

  function isDark() {
    const t = root.dataset.theme;
    if (t) return t === "dark";
    return matchMedia("(prefers-color-scheme: dark)").matches;
  }

  // MARK: CSS variables, so chips and glows follow the sky
  let lastCss = "";
  function pushCss() {
    const toHex = (c) => "#" + c.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0")).join("");
    const s = state.cur.map(toHex);
    const key = s.join();
    if (key === lastCss) return;
    lastCss = key;
    s.forEach((v, i) => root.style.setProperty(`--sky${i}`, v));
  }

  // MARK: Public API for site.js
  window.KapchaSky = {
    palettes: P, order: ORDER,
    nowKey: () => state.nowKey,
    heroKey: () => state.heroKey || state.nowKey,
    setHeroKey(k) { state.heroKey = k; },
    setTarget(k) { if (k === "now") k = state.heroKey || state.nowKey; state.target = k; },
    refreshTheme() { /* read every frame */ },
  };

  // MARK: WebGL
  const canvas = document.getElementById("sky");
  const gl = canvas && canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) {
    root.classList.add("no-gl");
    const tick = () => { step(1 / 30); pushCss(); setTimeout(tick, 120); };
    tick();
    return;
  }

  const VS = `#version 300 es
  in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
  const FS = `#version 300 es
  precision highp float;
  uniform vec2 uRes; uniform float uTime; uniform vec2 uMouse;
  uniform vec3 uC0, uC1, uC2, uC3, uC4;
  uniform float uSun, uNight, uDark, uScroll;
  out vec4 o;
  float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1,0)), u.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), u.x), u.y); }
  float fbm(vec2 p){ float v = 0., a = .5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
    for (int i = 0; i < 5; i++){ v += a * noise(p); p = m * p; a *= .5; } return v; }
  vec3 ramp(float t){ t = clamp(t, 0., 1.) * 4.;
    vec3 c = mix(uC0, uC1, smoothstep(0., 1., t));
    c = mix(c, uC2, smoothstep(1., 2., t)); c = mix(c, uC3, smoothstep(2., 3., t)); c = mix(c, uC4, smoothstep(3., 4., t));
    return c; }
  void main(){
    vec2 uv = gl_FragCoord.xy / uRes; uv.y = 1. - uv.y;
    float asp = uRes.x / uRes.y;
    vec2 p = vec2(uv.x * asp, uv.y + uScroll * .15);
    float t = uTime * .028;
    vec2 q = vec2(fbm(p * 1.3 + vec2(0., t)), fbm(p * 1.3 + vec2(5.2, -t)));
    float w = fbm(p * 1.1 + 1.7 * q + vec2(t * .7, 0.));
    vec2 m = vec2(uMouse.x * asp, uMouse.y);
    float md = length(p - vec2(m.x, m.y + uScroll * .15));
    float y = uv.y + (w - .5) * .34 + (q.x - .5) * .1 - .05 * exp(-md * md * 5.);
    vec3 col = ramp(y);
    // the sun: a soft disc low over the horizon, warmer the lower it is
    vec2 sp = vec2(.74 * asp, mix(1.05, .28, uSun) + uScroll * .15);
    float sd = length((p - sp) * vec2(1., 1.1));
    vec3 sunc = mix(vec3(1., .62, .38), vec3(1., .95, .85), uSun);
    col += sunc * (.42 * exp(-sd * sd * 7.) + .18 * exp(-sd * 26.)) * (1. - uNight);
    // light veils from the warp
    col += (w - .5) * .07 * (1. - uNight * .6);
    // stars at night
    vec2 sg = floor(gl_FragCoord.xy / 2.);
    float st = step(.9965, hash(sg)) * (.5 + .5 * sin(uTime * 2. + hash(sg + 3.) * 30.));
    col += vec3(.85, .9, 1.) * st * uNight * (1. - uv.y * .9) * .8;
    // pointer light
    col += vec3(1., .92, .85) * .06 * exp(-md * md * 9.) * (1. - uNight * .5);
    // Instrument (dark): the same sky, quiet
    col = mix(col, col * .34 + vec3(.012, .014, .022), uDark);
    // film grain
    float g = hash(gl_FragCoord.xy + fract(uTime * 7.) * 91.) - .5;
    col += g * mix(.05, .035, uDark);
    o = vec4(col, 1.);
  }`;

  function sh(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  let prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (e) {
    console.warn("Sky shader unavailable:", e);
    root.classList.add("no-gl");
    return;
  }
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  for (const n of ["uRes", "uTime", "uMouse", "uC0", "uC1", "uC2", "uC3", "uC4", "uSun", "uNight", "uDark", "uScroll"]) U[n] = gl.getUniformLocation(prog, n);

  // Rendered at reduced resolution: the sky is soft, and the grain reads as film at this scale.
  const SCALE = 0.5;
  function resize() {
    const w = Math.max(1, Math.round(innerWidth * SCALE)), h = Math.max(1, Math.round(innerHeight * SCALE));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
  }
  addEventListener("resize", resize, { passive: true });
  resize();

  addEventListener("pointermove", (e) => { state.mouseT = [e.clientX / innerWidth, e.clientY / innerHeight]; }, { passive: true });

  // MARK: Easing toward the target palette
  function step(dt) {
    const tgt = P[state.target];
    const k = 1 - Math.exp(-dt * 2.6);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) state.cur[i][j] += (tgt.rgb[i][j] - state.cur[i][j]) * k;
    state.sun += (tgt.sun - state.sun) * k;
    state.night += (tgt.night - state.night) * k;
    state.dark += ((isDark() ? 1 : 0) - state.dark) * (1 - Math.exp(-dt * 6));
    const mk = 1 - Math.exp(-dt * 4);
    state.mouse[0] += (state.mouseT[0] - state.mouse[0]) * mk;
    state.mouse[1] += (state.mouseT[1] - state.mouse[1]) * mk;
  }

  let last = performance.now(), t0 = last, running = true, cssTick = 0;
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    step(dt);
    const time = reduce.matches ? 12.0 : (now - t0) / 1000;
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform1f(U.uTime, time);
    gl.uniform2f(U.uMouse, state.mouse[0], state.mouse[1]);
    ["uC0", "uC1", "uC2", "uC3", "uC4"].forEach((n, i) => gl.uniform3fv(U[n], state.cur[i]));
    gl.uniform1f(U.uSun, state.sun);
    gl.uniform1f(U.uNight, state.night);
    gl.uniform1f(U.uDark, state.dark);
    gl.uniform1f(U.uScroll, Math.min(1, scrollY / Math.max(1, document.body.scrollHeight - innerHeight)));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (++cssTick % 6 === 0) pushCss();
    requestAnimationFrame(frame);
  }
  document.addEventListener("visibilitychange", () => {
    running = !document.hidden;
    if (running) { last = performance.now(); requestAnimationFrame(frame); }
  });
  pushCss();
  requestAnimationFrame(frame);
})();
