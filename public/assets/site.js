/* ============================================================
   site.js — small progressive enhancements.
   Every page works without it; this only adds filtering,
   the timeline zoom, counters and a few conveniences.
   ============================================================ */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTr = () => document.documentElement.getAttribute("lang") === "tr";

  /* restart an entrance animation on a container's children */
  function replay(el) {
    if (!el || reduce) return;
    el.classList.remove("reflow");
    void el.offsetWidth;
    el.classList.add("reflow");
  }
  function press(buttons, active) {
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === active)));
  }

  /* ---------- bilingual tooltips ---------- */
  function tips() {
    $$("[data-tip-tr]").forEach((el) => {
      if (!el.dataset.tipEn) el.dataset.tipEn = el.dataset.tip;
      el.dataset.tip = isTr() ? el.dataset.tipTr : el.dataset.tipEn;
      el.setAttribute("aria-label", el.dataset.tip);
    });
  }
  document.addEventListener("as:lang", tips);

  /* ---------- count-up ---------- */
  function counters() {
    const els = $$("[data-count-to]");
    if (reduce || !els.length) return;
    const t0 = performance.now(), dur = 1100;
    els.forEach((el) => (el.textContent = "0"));
    (function step(now) {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      els.forEach((el) => (el.textContent = String(Math.round(Number(el.dataset.countTo) * e))));
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ---------- timeline strip: zoom to a decade ---------- */
  function strip() {
    $$("[data-strip]").forEach((root) => {
      const first = Number(root.dataset.first), last = Number(root.dataset.last);
      const marks = $$(".mk", root), buttons = $$("[data-decade]", root), range = $("[data-range]", root);
      buttons.forEach((b) => b.addEventListener("click", () => {
        press(buttons, b);
        const d = b.dataset.decade;
        const lo = d === "all" ? first : Math.max(first, Number(d));
        const hi = d === "all" ? last : Math.min(last, Number(d) + 9);
        const span = Math.max(1, hi - lo);
        marks.forEach((m) => {
          const y = Number(m.dataset.year);
          const inside = y >= lo && y <= hi;
          m.hidden = !inside;
          if (!inside) return;
          const x = hi === lo ? 50 : ((y - lo) / span) * 100;
          m.style.setProperty("--x", x.toFixed(2) + "%");
          m.style.setProperty("--shift", x < 12 ? "120px" : x > 88 ? "-120px" : "0px");
        });
        if (range) range.textContent = "· " + (lo === hi ? lo : lo + " → " + hi);
      }));
    });
  }

  /* ---------- projects: status tabs ---------- */
  function projects() {
    $$("[data-projects]").forEach((root) => {
      const tabs = $$("[data-tab]", root), seg = $(".seg", root), list = $(".plist", root);
      tabs.forEach((t) => t.addEventListener("click", () => {
        press(tabs, t);
        seg.style.setProperty("--i", t.dataset.i);
        $$("li[data-group]", list).forEach((li) => (li.hidden = t.dataset.tab !== "all" && li.dataset.group !== t.dataset.tab));
        replay(list);
      }));
    });
  }

  /* ---------- log: year + tag filters ---------- */
  function logs() {
    $$("[data-log]").forEach((root) => {
      const yBtns = $$("[data-year]", root).filter((b) => b.tagName === "BUTTON");
      const kBtns = $$("[data-kind]", root).filter((b) => b.tagName === "BUTTON");
      if (!yBtns.length && !kBtns.length) return;
      const entries = $$(".entry", root), groups = $$(".lgroup", root), wrap = $("[data-groups]", root);
      const state = { year: "all", kind: "all" };

      function apply(push) {
        let shown = 0;
        const inYear = entries.filter((e) => state.year === "all" || e.dataset.year === state.year);
        entries.forEach((e) => {
          const ok = inYear.includes(e) && (state.kind === "all" || e.dataset.kind === state.kind);
          e.hidden = !ok;
          if (ok) shown++;
        });
        groups.forEach((g) => {
          const n = $$(".entry", g).filter((e) => !e.hidden).length;
          g.hidden = n === 0;
          const c = $("[data-gcount]", g);
          if (c) c.textContent = String(n);
        });
        $$("[data-n]", root).forEach((el) => {
          const k = el.dataset.n;
          el.textContent = String(k === "all" ? inYear.length : inYear.filter((e) => e.dataset.kind === k).length);
        });
        const count = $("[data-count]", root);
        if (count) count.textContent = String(shown);
        const empty = $("[data-empty]", root);
        if (empty) empty.hidden = shown > 0;
        press(yBtns, yBtns.find((b) => b.dataset.year === state.year));
        press(kBtns, kBtns.find((b) => b.dataset.kind === state.kind));
        if (push && history.replaceState) {
          const u = new URL(location.href);
          state.year === "all" ? u.searchParams.delete("year") : u.searchParams.set("year", state.year);
          state.kind === "all" ? u.searchParams.delete("tag") : u.searchParams.set("tag", state.kind);
          u.hash = "";
          history.replaceState(null, "", u);
        }
        replay(wrap);
      }
      yBtns.forEach((b) => b.addEventListener("click", () => { state.year = b.dataset.year; apply(true); }));
      kBtns.forEach((b) => b.addEventListener("click", () => { state.kind = b.dataset.kind; apply(true); }));
      const reset = $("[data-reset]", root);
      if (reset) reset.addEventListener("click", () => { state.year = "all"; state.kind = "all"; apply(true); });

      const q = new URLSearchParams(location.search);
      if (q.get("year") && yBtns.some((b) => b.dataset.year === q.get("year"))) state.year = q.get("year");
      if (q.get("tag") && kBtns.some((b) => b.dataset.kind === q.get("tag"))) state.kind = q.get("tag");
      if (state.year !== "all" || state.kind !== "all") apply(false);

      const target = location.hash && document.getElementById(location.hash.slice(1));
      if (target && target.classList.contains("entry")) {
        target.classList.add("hl");
        setTimeout(() => target.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" }), 80);
      }
    });
  }

  /* ---------- header: highlight the section in view (home) ---------- */
  function activeNav() {
    const map = { projects: "projects", log: "log", writing: "writing" };
    const links = $$(".nav [data-nav]");
    const secs = Object.keys(map).map((id) => document.getElementById(id)).filter(Boolean);
    if (!secs.length || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => a.classList.toggle("on", a.dataset.nav === map[e.target.id]));
    }), { rootMargin: "-45% 0px -50% 0px" });
    secs.forEach((s) => io.observe(s));
  }

  /* ---------- back to top + copy ---------- */
  function misc() {
    const top = $("#to-top");
    if (top) {
      const on = () => {
        const show = scrollY > 600;
        top.classList.toggle("show", show);
        top.tabIndex = show ? 0 : -1;
      };
      addEventListener("scroll", on, { passive: true });
      on();
      top.addEventListener("click", () => scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }));
    }
    $$("[data-copy]").forEach((b) => b.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); } catch (e) {}
      const status = $("#copy-status");
      const msg = isTr() ? "Kopyalandı ✓" : "Copied ✓";
      b.textContent = msg;
      if (status) status.textContent = msg;
      setTimeout(() => { b.textContent = isTr() ? b.dataset.tr : b.dataset.en; }, 1800);
    }));
  }

  function init() { tips(); counters(); strip(); projects(); logs(); activeNav(); misc(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
