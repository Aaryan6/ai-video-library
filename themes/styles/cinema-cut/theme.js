/* Cinema Cut helpers. Every move attaches to a paused GSAP timeline so seeking is exact.
   All preview photos in assets/ are generated and fictional: replace with your own licensed footage. */
const CC = (() => {
  const HERE = new URL(".", document.currentScript.src).href;
  const BPM = 144, BEAT = 60 / BPM;
  const PHOTO = {
    speaker: "assets/speaker.webp",
    desert: "assets/desert.webp",
    desk: "assets/desk.webp",
    clock: "assets/clock.webp",
    runner: "assets/runner.webp",
    boxing: "assets/boxing.webp",
  };
  const src = (k) => (PHOTO[k] ? HERE + PHOTO[k] : new URL(k, document.baseURI).href);
  const $ = (q) => (typeof q === "string" ? document.querySelector(q) : q);
  const el = (p, cls = "", css = "", html = "") => {
    const e = document.createElement("div");
    e.className = cls;
    e.style.cssText = css;
    e.innerHTML = html;
    p.appendChild(e);
    return e;
  };

  /** Mount persistent vignette + animated film grain once on the stage. */
  function finish(tl, root, dur) {
    const stage = $(root);
    el(stage, "cc-vig");
    const g = el(stage, "cc-grain");
    const step = 1 / 15;
    for (let t = 0; t < dur; t += step) {
      const gx = ((Math.sin(t * 71.3) * 28) | 0);
      const gy = ((Math.cos(t * 53.7) * 28) | 0);
      tl.set(g, { x: gx, y: gy }, t);
    }
  }

  /** Create a timed shot visible from start a to end b. */
  function scene(tl, root, a, b) {
    const s = el($(root), "cc-scene");
    if (a <= 0) { s.style.visibility = "visible"; s.style.opacity = 1; }
    else tl.set(s, { autoAlpha: 1 }, a);
    if (b !== undefined) tl.set(s, { autoAlpha: 0 }, b);
    return s;
  }

  /** Add a graded cinema photo with continuous alternating push/pull motion. */
  function photo(tl, s, key, a, b, { speaker = false, dir = 1, amp = 0.055, pos = "50% 50%" } = {}) {
    const p = el(s, "cc-photo" + (speaker ? " is-speaker" : ""), `background-image:url("${src(key)}");background-position:${pos};`);
    const fromS = dir > 0 ? 1.01 : 1.01 + amp;
    const toS = dir > 0 ? 1.01 + amp : 1.01;
    tl.fromTo(p, { scale: fromS }, { scale: toS, duration: Math.max(0.1, b - a), ease: "none", immediateRender: a <= 0 }, a);
    return p;
  }

  /** Tight Swiss kinetic caption cluster.
      lines: [{ text, size, dx, hi, at }] (words reveal cleanly on speech onset). */
  function cap(tl, s, lines, { at = 0, until, y = 0.53, step = 0.14 } = {}) {
    const wrap = el(s, "cc-cap", `top:${Math.round(y * 1920)}px;`);
    let cursor = at;
    lines.forEach((ln) => {
      const row = el(wrap, "cc-line" + (ln.hi ? " is-hi" : ""), `font-size:${ln.size || 120}px;transform:translateX(${ln.dx || 0}px);`);
      const lineStart = ln.at !== undefined ? ln.at : cursor;
      const words = ln.text.split(" ");
      if (ln.hi) {
        row.style.opacity = 0;
        tl.set(row, { opacity: 1 }, lineStart);
      }
      words.forEach((w, i) => {
        const sp = document.createElement("span");
        sp.className = "cc-w";
        sp.textContent = w;
        row.appendChild(sp);
        const wt = lineStart + i * (ln.step || step);
        if (wt <= 0) sp.style.opacity = 1;
        else tl.fromTo(sp, { opacity: 0.65 }, { opacity: 1, duration: 0.04, ease: "none" }, wt);
      });
      cursor = lineStart + words.length * (ln.step || step);
    });
    if (at <= 0) wrap.style.opacity = 1;
    else tl.set(wrap, { opacity: 1 }, at);
    if (until !== undefined) tl.set(wrap, { opacity: 0 }, until);
    return wrap;
  }

  /** Darkened, heavily blurred cinema title card (Option D look, zero colour clash). */
  function card(tl, s, key, lines, a, b) {
    const p = el(s, "cc-photo is-blur", `background-image:url("${src(key)}");`);
    tl.fromTo(p, { scale: 1.02 }, { scale: 1.06, duration: Math.max(0.1, b - a), ease: "none", immediateRender: a <= 0 }, a);
    const wrap = el(s, "cc-card-wrap");
    lines.forEach((ln) => {
      const row = el(wrap, "cc-card-line" + (ln.amber ? " is-amber" : ""), `font-size:${ln.size || 240}px;`);
      row.textContent = ln.text;
    });
    tl.fromTo(wrap, { scale: 1.0 }, { scale: 1.035, duration: Math.max(0.1, b - a), ease: "none", immediateRender: a <= 0 }, a);
    return wrap;
  }

  return { BPM, BEAT, PHOTO, src, finish, scene, photo, cap, card };
})();
