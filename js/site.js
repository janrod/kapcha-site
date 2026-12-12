// Page behaviour: menu, theme, the sky's hour as you scroll, reveals, the use-case filter.
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // MARK: Theme: follows the system until the visitor picks one (kept in this browser only)
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
  const saved = store.get("kapcha-theme");
  if (saved === "light" || saved === "dark") root.dataset.theme = saved;
  $("#themeBtn").addEventListener("click", () => {
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    store.set("kapcha-theme", root.dataset.theme);
  });

  // MARK: Menu sheet (phones)
  const sheet = $("#sheet"), menuBtn = $("#menuBtn");
  const setSheet = (open) => { sheet.hidden = !open; menuBtn.setAttribute("aria-expanded", String(open)); };
  menuBtn.addEventListener("click", () => setSheet(sheet.hidden));
  sheet.addEventListener("click", (e) => { if (e.target.closest("a")) setSheet(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") setSheet(false); });

  // MARK: Glass sheen follows the pointer
  addEventListener("pointermove", (e) => {
    const g = e.target.closest?.(".glass"); if (!g) return;
    const r = g.getBoundingClientRect();
    g.style.setProperty("--mx", `${e.clientX - r.left}px`); g.style.setProperty("--my", `${e.clientY - r.top}px`);
  }, { passive: true });

  // MARK: Reveal on scroll
  const rv = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); rv.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  $$(".reveal").forEach((el) => rv.observe(el));

  // MARK: The sky's hour follows the section in view; the menu marks where you are
  const sky = window.KapchaSky;
  const sections = $$("[data-sky]");
  const links = $$(".nav-links a");
  const fill = $("#scrubFill");
  let ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const mid = innerHeight * 0.45;
      let cur = sections[0];
      for (const s of sections) { const r = s.getBoundingClientRect(); if (r.top <= mid) cur = s; }
      sky?.setTarget(cur.dataset.sky);
      const id = cur.id;
      links.forEach((a) => a.classList.toggle("is-on", a.getAttribute("href") === `#${id}`));
      const max = document.body.scrollHeight - innerHeight;
      fill.style.width = `${Math.min(100, (scrollY / Math.max(1, max)) * 100)}%`;
    });
  }
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // MARK: Use cases: the carousel. The arrows step one card. A tab jumps to the first card of its kind, and the tab
  // follows the card at the left edge as you scroll. Nothing moves on its own.
  const car = $("#usesGrid");
  if (car) {
    const cards = $$(".use", car), tabs = $$(".group-tabs [role=tab]");
    const prev = $('[data-car="-1"]'), next = $('[data-car="1"]'), bar = $("[data-car-fill]");
    const x0 = () => cards[0].offsetLeft;
    const step = () => (cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : cards[0].offsetWidth);
    let jumping = false, settle = 0;
    const go = (left) => car.scrollTo({ left, behavior: reduce ? "auto" : "smooth" });
    const select = (g) => tabs.forEach((t) => t.setAttribute("aria-selected", String(t.dataset.group === g)));
    prev?.addEventListener("click", () => go(car.scrollLeft - step()));
    next?.addEventListener("click", () => go(car.scrollLeft + step()));
    tabs.forEach((t) => t.addEventListener("click", () => {
      const first = cards.find((c) => c.dataset.group === t.dataset.group);
      if (!first) return;
      select(t.dataset.group);
      jumping = true; clearTimeout(settle); settle = setTimeout(() => { jumping = false; }, 900);
      go(first.offsetLeft - x0());
    }));
    let queued = false;
    const update = () => {
      queued = false;
      const max = car.scrollWidth - car.clientWidth;
      if (prev) prev.disabled = car.scrollLeft <= 2;
      if (next) next.disabled = car.scrollLeft >= max - 2;
      if (bar) {
        bar.style.width = `${(car.clientWidth / car.scrollWidth) * 100}%`;
        bar.style.transform = `translateX(${(car.scrollLeft / car.clientWidth) * 100}%)`;
      }
      if (!jumping) {
        const i = Math.min(cards.length - 1, Math.max(0, Math.round(car.scrollLeft / step())));
        select(car.scrollLeft >= max - 2 ? cards[cards.length - 1].dataset.group : cards[i].dataset.group);
      }
    };
    car.addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
    car.addEventListener("scrollend", () => { jumping = false; clearTimeout(settle); update(); });
    addEventListener("resize", update);
    update();
  }
})();
