/* Cut Paper player. Every shape is a polygon with a scissor-rough edge, filled with painted paper, moved at 15 pictures a second
   while the camera stays smooth. Every picture is worked out from the time alone, so it seeks and renders cleanly.

   CP.run(stageElement, timeline, CONFIG)
   CONFIG.duration  seconds         CONFIG.beat  seconds per beat (default 0.545, 110 beats per minute). Moves inside a scene are set in beats
   CONFIG.colors    any of cream, ink, petrol, night, teal, sage, tomato, rust, sand, accent (the dot, the moon and the end card), as "#rrggbb"
   CONFIG.blur      pictures mixed into each fast frame. Leave it out: 13 to 24. The browser preview uses none while it plays
   CONFIG.scenes    in order: { at: second it starts, type: "...", enter: "cut" | "sheet" | "pan", enterFor: seconds, ...options }
     sheet = the next page slides up over the last one, pan = the camera whips to the right. Both finish exactly on `at`

   type      options (all words are yours)
   title     lines: ["FADE", "IN"]   dot: true  a full stop drops in   strips: true  a fade cut from paper strips beside the last line
   desk      prompt, slides: ["The Moon", ...], label: "fade in"       a dull result: plain slides that all fade in
             prompt, inner: { type, from, ... }  a scene playing inside the player, pull: true zooms out of it, highlight: true marks the prompt
             finish: "dot"  the dot grows and fills the frame in the last beat (follow it with a logo scene)
   shelf     word: "LIBRARY"   labels: [one per letter]                 books drop in and spell the word, the dot walks over them
   prints    word, prints: SHEET or ["a.jpg", ...]   from: first print   five prints slam in behind a big word
   strip     word, prints: the same                                    a film strip runs past
   wave      word, bars: [0 to 100, ...]                                paper sound wave, the dot bounces along it
   wall      count: 500, suffix: "+", label, tiles: SHEET or [images]   one tile per item (900 at most), then the number
   prompt    text, key: "return", into: index of the letter to fly through (default: the last o)
   launch    word: "MOON", moonAt: 1 (which letter is the moon), climb: { to: 384400, label } or false, lift: beat the rocket leaves (4)
   landing   note: "3 days by rocket", flag: true
   logo      name, line, link, mark: true  a play mark is cut out of the badge
   SHEET = { src: "sheet.webp", cols, rows, each: pictures per row that belong together (moving prints), pick: [rows to use] } */
(() => {
  const HERE = new URL(".", document.currentScript.src).href, W = 1920, H = 1080, TAU = Math.PI * 2;
  const TEX = { brush: new URL("assets/brush.webp", HERE).href, sponge: new URL("assets/sponge.webp", HERE).href, moon: new URL("assets/moon.webp", HERE).href, fibre: new URL("assets/fibre.webp", HERE).href };
  const INK = { cream: "#f3eee0", ink: "#232323", petrol: "#17434a", night: "#10313b", teal: "#2f7270", sage: "#93b3a4", tomato: "#dc4a2e", rust: "#96321f", sand: "#d9d2bf", accent: "#ffd03d" };
  const CAP = .7615, FALL = { serif: '700 100px Georgia, "Noto Serif", serif', sans: '700 100px Arial, "Noto Sans", sans-serif', mono: '500 100px Consolas, "Noto Sans Mono", monospace' };

  // ---------- small maths
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mix = (a, b, p) => a + (b - a) * p, part = (t, a, b) => clamp((t - a) / (b - a));
  const out = (p) => 1 - (1 - p) ** 3, inn = (p) => p ** 3, soft = (p) => (p < .5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2), back = (p) => 1 + 2.3 * (p - 1) ** 3 + 1.3 * (p - 1) ** 2;
  const bounce = (p) => { const n = 7.5625, d = 2.75; return p < 1 / d ? n * p * p : p < 2 / d ? n * (p -= 1.5 / d) * p + .75 : p < 2.5 / d ? n * (p -= 2.25 / d) * p + .9375 : n * (p -= 2.625 / d) * p + .984375; };
  const h1 = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, hs = (n) => h1(n) * 2 - 1;
  const noise = (x, s) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return mix(hs(i + s * 57.3), hs(i + 1 + s * 57.3), u); };
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
  const segs = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter() : null, split = (s) => (segs ? [...segs.segment(s)].map((x) => x.segment) : [...s]);

  function run(stage, tl, CONFIG) {
    const C = { ...INK, ...(CONFIG.colors || {}) }, BEAT = CONFIG.beat || .545454, b = (n) => n * BEAT, DUR = CONFIG.duration;
    const isLight = (c) => c === C.cream || c === C.sage || c === C.sand || c === C.accent;
    const cv = document.createElement("canvas"), buf = document.createElement("canvas"); cv.width = buf.width = W; cv.height = buf.height = H; cv.style.cssText = "position:absolute;left:0;top:0;width:1920px;height:1080px;display:block"; stage.prepend(cv);
    const main = cv.getContext("2d"), pen = buf.getContext("2d"); let ctx = pen, VAR = 0, SUB = 0, K = 1; const PAT = {}, IMG = {};
    const on = (t, f = 15) => Math.floor((t - SUB) * f + 1e-4) / f;       // the stop-motion clock
    const store = new Map(), memo = (k, f) => { let v = store.get(k); if (v === undefined) { if (store.size > 6000) store.clear(); v = f(); store.set(k, v); } return v; };

    // ---------- paper
    function rough(path, pts, step, amp, seed, v = 0) {                     // one fixed cut, plus a little life that changes 6 times a second
      let d = 0, first = true; path = path || new Path2D();
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], c = pts[(i + 1) % pts.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 1e-6) continue;
        for (let j = 0, m = Math.max(1, Math.round(L / step)); j < m; j++) {
          const p = j / m, q = (d += L / m) / step, e = (o) => amp * (noise(q * .45, seed + o) * .9 + noise(q * 1.3, seed + 9 + o) * .5 + noise(q * .9, seed + 20 + o * 3.3 + v) * .3);
          const x = mix(a[0], c[0], p) + e(0), y = mix(a[1], c[1], p) + e(3); if (first) path.moveTo(x, y); else path.lineTo(x, y); first = false;
        }
      }
      path.closePath(); return path;
    }
    const shadow = (sh, sa) => { ctx.shadowColor = `rgba(8,14,16,${sa})`; ctx.shadowBlur = sh * 1.6 * K; ctx.shadowOffsetX = sh * .35 * K; ctx.shadowOffsetY = sh * .8 * K; };
    function sheet(path, col, { tex = "sponge", ta = 1, sh = 7, sa = .3, rule = "nonzero" } = {}) {
      ctx.save(); if (sh) shadow(sh, sa); ctx.fillStyle = col; ctx.fill(path, rule); ctx.restore();
      if (tex && PAT[tex]) { ctx.save(); ctx.globalAlpha *= ta; ctx.fillStyle = PAT[tex]; ctx.fill(path, rule); ctx.restore(); }
    }
    const ground = (col, tex = "sponge", ta = 1, x = 0, y = 0, w = W, h = H) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); if (PAT[tex]) { ctx.save(); ctx.globalAlpha *= ta; ctx.fillStyle = PAT[tex]; ctx.fillRect(x, y, w, h); ctx.restore(); } };
    const at = (x, y, r, s, f) => { ctx.save(); ctx.translate(x, y); if (r) ctx.rotate(r); if (s !== 1) ctx.scale(s, s); f(); ctx.restore(); };
    const rect = (w, h, seed, amp = 1.6, step = 11) => memo(`r${w | 0},${h | 0},${seed},${amp},${VAR}`, () => rough(null, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], step, amp, seed, VAR));
    const card = (x, y, w, h, col, o = {}) => at(x, y, o.r || 0, 1, () => sheet(rect(w, h, o.seed || 1, o.amp || 1.8), col, o));
    const poly = (k, pts, step, amp, seed = 1) => memo(`p${k},${VAR}`, () => rough(null, pts, step, amp, seed, VAR));
    const disc = (seed = 1, rr = .011) => memo(`d${seed},${rr},${VAR}`, () => { const p = new Path2D(); for (let i = 0; i < 200; i++) { const a = i / 200 * TAU, r = 300 * (1 + rr * (noise(i * .17, seed) * 1.6 * Math.min(1, Math.sin(i / 200 * Math.PI) * 6) + hs(i + seed * 31) * .22 + hs(i + VAR * 77) * .12)); if (i) p.lineTo(Math.cos(a) * r, Math.sin(a) * r); else p.moveTo(r, 0); } p.closePath(); return p; });

    // ---------- letters
    const GL = window.CP_GLYPHS || {}, glyph = (f, ch) => GL[f] && GL[f][ch];
    const adv = (f, ch, s) => (ch === " " ? (f === "mono" ? .6 : .24) * s : memo(`a${f}${ch}`, () => { const g = glyph(f, ch); if (g) return g[0] / 1000; main.save(); main.font = FALL[f]; const w = main.measureText(ch).width / 100; main.restore(); return w; }) * s);
    const width = (f, str, s) => split(str).reduce((a, c) => a + adv(f, c, s), 0), fit = (f, str, max, want) => Math.min(want, max / Math.max(.01, width(f, str, 1)));
    const pts = (c, s) => { const q = []; for (let i = 0; i < c.length; i += 2) q.push([c[i] / 1000 * s, c[i + 1] / 1000 * s]); return q; };
    const lpath = (f, ch, s, seed) => memo(`g${f}${ch}${s | 0},${seed % 5},${VAR}`, () => { const p = new Path2D(); glyph(f, ch).slice(1).forEach((c, i) => rough(p, pts(c, s), clamp(s * .018, 2.2, 9), clamp(s * .0062, .35, 2.3), (seed % 5) * 7 + i * 3 + ch.charCodeAt(0), VAR)); return p; });
    function letter(f, ch, s, seed, col, o = {}) {                         // drawn from its baseline start. A letter that is not in glyphs.js uses a system font
      if (ch === " ") return; if (glyph(f, ch)) return sheet(lpath(f, ch, s, seed), col, o);
      ctx.save(); ctx.scale(s / 100, s / 100); ctx.font = FALL[f]; ctx.textAlign = "left"; ctx.save(); if (o.sh) shadow(o.sh, o.sa || .3); ctx.fillStyle = col; ctx.fillText(ch, 0, 0); ctx.restore(); if (o.tex !== null && PAT.sponge) { ctx.fillStyle = PAT[o.tex || "sponge"]; ctx.fillText(ch, 0, 0); } ctx.restore();
    }
    const reach = (f, ch) => memo(`e${f}${ch}`, () => { if (ch === " ") return [0, 0]; const g = glyph(f, ch); if (g) { const y = g.slice(1).flatMap((c) => c.filter((_, i) => i % 2)); return [-Math.min(...y) / 1000, Math.max(...y) / 1000]; } main.save(); main.font = FALL[f]; const m = main.measureText(ch); main.restore(); return [m.actualBoundingBoxAscent / 100, m.actualBoundingBoxDescent / 100]; });
    const tall = (f, str) => Math.max(CAP, ...split(str).map((c) => reach(f, c)[0] - .02)), deep = (f, str) => Math.max(0, ...split(str).map((c) => reach(f, c)[1] - .02));   // highest accent, lowest tail
    const left = (f, str, s, x, al) => x - (al ? width(f, str, s) * al : 0);
    const plain = (str, { font = "mono", size, x, y, col, align = 0 }) => { x = left(font, str, size, x, align); split(str).forEach((ch) => { at(x, y, 0, 1, () => letter(font, ch, size, 1, col, { tex: null, sh: 0 })); x += adv(font, ch, size); }); };
    function cut(str, o, t) {                                              // each letter arrives as two scissor-cut halves from different sides
      const { font: f = "serif", size: s, y, col, t0, stag = .035, dur = .3, seed: sd = 0, from, hop } = o, T = on(t), op = { tex: o.tex || "sponge", sh: o.sh === undefined ? Math.min(9, s * .025) : o.sh };
      let x = left(f, str, s, o.x, o.align), i = 0;
      for (const ch of split(str)) {
        const a = adv(f, ch, s), seed = sd + i, p = t0 === undefined ? 1 : clamp((T - t0 - i * stag) / dur);
        if (ch !== " " && p > 0) {
          const hy = hop ? hop(i) : 0;
          if (p >= 1) at(x, y + hy, 0, 1, () => letter(f, ch, s, seed, col, op));
          else for (let k = 0; k < 2; k++) {
            const u = p * 1.25 - k * .25; if (u <= 0) continue; const q = back(clamp(u)), ang = hs(seed * 3 + 7) * .9 + (k ? Math.PI : 0), cx = a * .5, cy = -s * .36, dir = from === "up" ? -1 : k ? 1 : -1;
            at(x + cx + hs(seed + k * 5 + 1) * s * .22 * (1 - q), y + cy + dir * s * (.45 + .25 * h1(seed + k)) * (1 - q), hs(seed * 2 + k) * .9 * (1 - q), .72 + .28 * Math.min(1, q), () => {
              ctx.save(); ctx.rotate(ang); ctx.beginPath(); ctx.rect(-s * 2, -s * 2, s * 4, s * 2 + .7); ctx.restore(); ctx.clip(); ctx.translate(-cx, -cy); letter(f, ch, s, seed, col, { ...op, sh: op.sh * .7 });
            });
          }
        }
        x += a; i++;
      }
    }

    // ---------- the dot that runs through the film
    const CR = [[-110, -90, 52], [70, -150, 30], [120, 40, 64], [-60, 110, 40], [-190, 60, 24], [30, -20, 20], [60, 190, 30], [-20, -210, 18], [200, -70, 22]];
    const pit = (rx, ry, x, y) => { ctx.save(); ctx.scale(rx / 300, ry / 300); ctx.fillStyle = shade(C.accent, -.14); ctx.fill(disc(3, .04)); ctx.translate(x, y); ctx.scale(.88, .82); ctx.fillStyle = shade(C.accent, -.06); ctx.fill(disc(4, .04)); ctx.restore(); };
    function dot(d) {
      if (!d || d.r <= 0) return; const { x, y, r } = d;
      at(x, y, 0, 1, () => { ctx.scale(d.sx || 1, d.sy || 1); ctx.rotate(d.rot || 0); ctx.scale(r / 300, r / 300); sheet(disc(1), C.accent, { tex: "moon", ta: d.ta === undefined ? .8 : d.ta, sh: d.sh === undefined ? Math.min(10, r * .12) : d.sh, sa: .32 });
        if (d.pits) { ctx.globalAlpha *= d.pits; CR.forEach(([a, c, k], i) => at(a, c, i, 1, () => pit(k, k, 26, 22))); } });
    }
    const starP = (k) => poly("star" + k, [[0, -20], [4, -5], [18, 0], [4, 5], [0, 20], [-4, 5], [-18, 0], [-4, -5]], 6, .7, k);
    const stars = (t, t0, n, seed, y0 = 0, span = H) => { for (let i = 0; i < n; i++) { const s0 = t0 + h1(i + seed) * .7, p = part(on(t), s0, s0 + .25); if (p <= 0) continue; at(h1(i * 1.7 + seed + 5) * W, h1(i * 3.1 + seed) * span + y0, hs(i) * .4, back(p) * (.5 + h1(i + 9) * .9) * (1 + .18 * Math.sin(on(t, 6) * 9 + i * 2)), () => { ctx.fillStyle = i % 7 ? C.cream : C.accent; ctx.fill(starP(i % 3)); }); } };

    // ---------- pictures: one sheet, or a list of files
    const pics = (p) => {
      if (!p) return null; const list = Array.isArray(p);
      (list ? p : [p.src]).forEach((s) => { if (!(s in IMG)) { IMG[s] = null; const im = new Image(); im.onload = () => { IMG[s] = im; again(); }; im.src = s; } });
      const rows = list ? p.map((_, i) => i) : p.pick || Array.from({ length: p.each ? p.rows : p.rows * p.cols }, (_, i) => i);
      return { n: rows.length, box(i, k) {                                // picture i, frame k: image and crop
        const im = IMG[list ? p[i % p.length] : p.src]; if (!im) return null; if (list) return [im, 0, 0, im.naturalWidth, im.naturalHeight];
        const w = im.naturalWidth / p.cols, h = im.naturalHeight / p.rows, r = rows[i % rows.length], n = p.each; return n ? [im, (((k | 0) % n) + n) % n * w, r * h, w, h] : [im, (r % p.cols) * w, Math.floor(r / p.cols) * h, w, h];
      } };
    };
    const picture = (bx, x, y, w, h) => { if (!bx) { ctx.fillStyle = C.sand; ctx.fillRect(x, y, w, h); return; } const [im, sx, sy, sw, sh] = bx, k = Math.min(sw / w, sh / h), cw = w * k, chh = h * k; ctx.drawImage(im, sx + (sw - cw) / 2, sy + (sh - chh) / 2, cw, chh, x, y, w, h); };

    // ---------- scenes. t = seconds since the scene started (below 0 while it is still arriving), D = its length
    const S = {};
    S.title = (o) => {
      const L = o.lines, n = L.length, stop = o.dot === false ? 0 : .3, F = "serif", lead = L.map((x, i) => (i ? Math.max(.848, deep(F, L[i - 1]) + tall(F, x) + .045) : tall(F, x))), high = lead.reduce((a, x) => a + x, 0) + deep(F, L[n - 1]);
      const size = Math.min(953 / high, 1640 / Math.max(...L.map((x, i) => width(F, x, 1) + (i === n - 1 ? stop : 0)))), top = (H - size * high) / 2, wide = Math.max(...L.map((x) => width(F, x, size))), last = width(F, L[n - 1], size), x0 = (W - Math.max(wide, last + size * stop)) / 2;
      const base = (i) => top + size * lead.slice(0, i + 1).reduce((a, x) => a + x, 0), per = Math.min(.1, .8 / split(L.join("")).length), r = size * .112, dx = x0 + last + size * .186, dy = base(n - 1) - r, start = L.slice(0, -1).reduce((a, x) => a + x.length * per, 0) - .06, land = start + L[n - 1].length * per * .9 + .2, zoom = (t) => 1 + .035 * part(t, 0, 2.2);
      return {
        draw(t) {
          ground(C.petrol, "brush"); const z = zoom(t); ctx.save(); ctx.translate(960, 540); ctx.scale(z, z); ctx.translate(-960, -540); let k = 0;
          L.forEach((x, i) => { cut(x, { size, x: x0, y: base(i), col: C.cream, t0: -.2 + k * per + i * .14, stag: per, dur: .36, seed: 3 + i * 8 }, t); k += x.length; });
          const xs = dx + r + size * .13, span = Math.min(size * 1.5, x0 + wide - 14 - xs);
          if (o.strips && span > 160) for (let i = 0; i < 9; i++) { const q = part(on(t), start + .16 + i * .055, start + .46 + i * .055); if (q <= 0) continue; const h = size * CAP * back(q), w = Math.max(7, span / 9 * .94 * (1 - i / 9) ** 1.1); card(xs + span / 9 * i + w / 2, base(n - 1) - h / 2, w, h, C.cream, { seed: i + 4, tex: "brush", sh: 8 }); }
          ctx.restore();
        },
        dot(t) { if (o.dot === false || t < land) return null; const z = zoom(t), hop = Math.sin(part(t, land + .42, land + .6) * Math.PI) * 26, q = 1 + .22 * Math.max(0, 1 - Math.abs(t - land - .16) * 14); return { x: 960 + (dx - 960) * z, y: 540 + (mix(-120, dy, bounce(part(t, land, land + .42))) - hop - 540) * z, r, sx: q, sy: 1 / q, rot: t * 1.2 }; },
      };
    };

    const FR = { x: 960, y: 502, w: 1080, h: 607.5 }, TL = { a: 420, z: 1500, y: 905 };
    S.desk = (o, D) => {
      const said = "> " + o.prompt, ps = fit("mono", said, 1010, 54), n = (o.slides || []).length, gap = b(1.5), slideAt = (i) => b(.6) + i * gap, inner = o.inner && S[o.inner.type](o.inner, 99), P = o.pull ? b(1.15) : 0;
      const run0 = o.slides ? b(.4) : b(.9), run1 = o.slides ? b(.5) + n * gap : D - b(1), hx = (t) => mix(TL.a, TL.z, o.slides ? part(t, run0, run1) : soft(part(t, run0, run1)));
      const clipc = (x0, x1, y, h, col, lab, p, seed) => { if (p <= 0) return; const dy = (1 - back(p)) * 46; card((x0 + x1) / 2, y - dy, x1 - x0 - 10, h, col, { seed, sh: 5, r: (1 - p) * .05 * hs(seed), tex: "brush" }); if (lab) plain(lab, { size: fit("mono", lab, x1 - x0 - 50, 38), x: (x0 + x1) / 2, y: y + 12 - dy, col: C.cream, align: .5 }); };
      const bar = (col, seed) => { card(960, 103, seed ? 1096 : 1080, seed ? 114 : 104, col, { seed: 5 + seed, tex: seed ? "brush" : "sponge", sh: seed ? 4 : 8 }); plain(said, { size: ps, x: 960, y: 103 + ps * .33, col: seed ? C.ink : C.cream, align: .5 }); };
      return {
        draw(t) {
          const p = P ? soft(part(t, 0, P)) : 1, z = mix(W / FR.w, 1, p); ctx.save(); ctx.translate(960, 540); ctx.scale(z, z); ctx.translate(-960, -mix(FR.y, 540, p));
          ground(C.cream, "fibre", 1, -300, -300, W + 600, H + 600); bar(C.ink, 0);
          const hi = o.highlight ? soft(part(t, b(1), b(1.9))) : 0; if (hi > 0) { ctx.save(); ctx.beginPath(); ctx.rect(405, 30, 1110 * hi, 150); ctx.clip(); bar(C.accent, 3); ctx.restore(); }
          card(FR.x, FR.y, FR.w + 26, FR.h + 26, inner ? C.ink : C.sand, { seed: 7, sh: 14, tex: "fibre" });
          if (inner) {
            ctx.save(); ctx.beginPath(); ctx.rect(FR.x - FR.w / 2, FR.y - FR.h / 2, FR.w, FR.h); ctx.clip(); ctx.translate(FR.x, FR.y); ctx.scale(FR.w / W, FR.w / W); ctx.translate(-960, -540); inner.draw(t + (o.inner.from || 0)); ctx.restore();
            card(960, TL.y + 10, 1096, 170, shade(C.sand, .3), { seed: 9, sh: 3, tex: "fibre" }); const L = TL.z - TL.a;
            [[[0, .2, C.tomato], [.2, .52, C.teal], [.52, .72, C.rust], [.72, 1, C.tomato]], [[.04, .3, C.petrol], [.3, .44, C.sage], [.46, .86, C.petrol], [.88, 1, C.sage]], [[0, 1, C.ink]]].forEach((row, j) => row.forEach(([a, c, col], i) => { const s0 = .1 + (j * 4 + i) * .045; clipc(TL.a + L * a, TL.a + L * c, TL.y - 42 + j * 52, 42, col, null, part(on(t), s0, s0 + .25), j * 5 + i); }));
            if (t > .7) for (let i = 0; i < 64; i++) at(TL.a + 20 + i * 16.5, TL.y + 62, 0, 1, () => { ctx.fillStyle = C.accent; ctx.fill(rect(6, 4 + 28 * h1(i * 1.3) ** 1.6, i % 4, .8, 6)); });
          } else {
            ctx.fillStyle = "#fbfaf6"; ctx.fillRect(FR.x - FR.w / 2, FR.y - FR.h / 2, FR.w, FR.h); let k = -1; for (let i = 0; i < n; i++) if (t >= slideAt(i)) k = i;
            if (k >= 0) { ctx.save(); ctx.globalAlpha = .92 * part(t, slideAt(k), slideAt(k) + .62); ctx.fillStyle = "#77756e"; ctx.font = "500 84px Arial, sans-serif"; ctx.textAlign = "center"; ctx.fillText(o.slides[k], FR.x, FR.y + 28, 980); ctx.restore(); }
            card(960, TL.y, 1096, 92, shade(C.sand, .3), { seed: 9, sh: 3, tex: "fibre" }); for (let i = 0; i < n; i++) clipc(TL.a + (TL.z - TL.a) / n * i, TL.a + (TL.z - TL.a) / n * (i + 1), TL.y, 68, C.petrol, o.label, part(on(t), slideAt(i), slideAt(i) + .3), 20 + i);
          }
          card(hx(t), inner ? 914 : 898, 6, inner ? 172 : 124, C.ink, { seed: 2, sh: 2, tex: null, amp: .8 }); ctx.restore();
        },
        dot(t) {
          const y = inner ? 828 : 836, g = o.finish === "dot" ? part(t, D - b(1), D - b(.08)) : 0, r = g > 0 ? mix(34, 1300, inn(g)) : inner ? (t > b(.7) ? 34 * back(part(t, b(.7), b(1))) : 0) : 34;
          return { x: mix(hx(t), 960, soft(g)), y: mix(y, 540, soft(g)) - Math.sin(clamp(g * 1.3) * Math.PI) * 190 * (1 - g), r, ta: mix(.8, 0, g), rot: g ? g * 2 : hx(t) * .03, sh: g > .6 ? 0 : 5 };
        },
      };
    };

    S.shelf = (o) => {
      const ch = split(o.word), n = ch.length, PAL = [C.tomato, C.cream, C.teal, C.sage, C.rust, C.cream, C.tomato, C.petrol], HT = [560, 640, 520, 600, 500, 620, 555, 590], bw = Math.min(206, 1560 / n - 4), base = 896, bx = (i) => 960 + (i - (n - 1) / 2) * (bw + 4), step = b(.42) * Math.min(1, 7 / n), hit = (i) => b(1.1) + i * step, top = (i) => base - HT[i % 8] - 54;
      return {
        draw(t) {
          ground(C.ink, "brush", 1.1); const sw = Math.max(1000, n * (bw + 4) + 170); card(960, base + 22, sw, 44, C.sand, { seed: 3, tex: "brush", sh: 16 }); ctx.save(); card(960, base + 62, sw - 80, 34, C.sand, { seed: 4, tex: "brush", sh: 12 }); at(960, base + 62, 0, 1, () => { ctx.globalAlpha = .25; ctx.fillStyle = "#000"; ctx.fill(rect(sw - 80, 34, 4, 1.8)); }); ctx.restore();
          ch.forEach((c, i) => {
            const s0 = -b(.55) + i * .075, p = part(on(t), s0, s0 + .34); if (p <= 0) return; const col = PAL[i % 8], h = HT[i % 8], ink = isLight(col) ? C.ink : C.cream, a = t - hit(i), dip = a > 0 ? Math.exp(-a * 9) * Math.sin(a * 26) * 6 : 0, tilt = (p < 1 ? hs(i + 4) * .12 * (1 - p) : 0) + (a > 0 ? Math.exp(-a * 7) * Math.sin(a * 20) * .022 : 0);
            at(bx(i), base + mix(-700, 0, bounce(p)) + dip, tilt, 1, () => {
              ctx.translate(0, -h / 2); sheet(rect(bw, h, i + 2, 2), col, { tex: "brush", sh: 12 }); [-h / 2 + 34, -h / 2 + 48, h / 2 - 96].forEach((y, q) => at(0, y, 0, 1, () => sheet(rect(bw - 6, q === 1 ? 4 : 7, q + i, 1), ink, { tex: null, sh: 0 })));
              const s = Math.min(250, bw * .86 / Math.max(.3, adv("serif", c, 1))); at(-adv("serif", c, s) / 2, s * .30 - 24, 0, 1, () => letter("serif", c, s, i, ink, { sh: 3 }));
              const lab = (o.labels || [])[i]; if (lab) plain(lab, { font: "sans", size: fit("sans", lab, bw - 12, 36), x: 0, y: h / 2 - 40, col: ink, align: .5 });
            });
          });
        },
        dot(t) {
          if (o.dot === false) return null; let x, y; const r = 54;
          if (t < hit(0)) { const p = part(t, -b(.1), hit(0)); x = mix(-80, bx(0), p); y = mix(top(0) - 20, top(0), p * p) - Math.sin(p * Math.PI) * 200 * (1 - p * .3); }
          else { let i = 0; while (i < n - 1 && t >= hit(i + 1)) i++; const p = (t - hit(i)) / step; if (i < n - 1) { x = mix(bx(i), bx(i + 1), p); y = mix(top(i), top(i + 1), p) - Math.sin(p * Math.PI) * 110; } else { x = bx(i) + p * 160; y = top(i) - Math.sin(Math.min(1, p * .6) * Math.PI / 2) * 260 - Math.max(0, p - 1.6) * 400; } }
          return { x, y, r, rot: t * 5 };
        },
      };
    };

    const word = (o, t, col, sh, seed, hop) => { const s = fit("serif", o.word, 1740, 440); cut(o.word, { size: s, x: 960, y: 972, align: .5, col, t0: -.02, stag: .26 / Math.max(6, o.word.length), dur: .26, seed, sh, hop }, t); };
    S.prints = (o) => {
      const P = pics(o.prints), f = o.from || 0;
      return { draw(t) {
        ground(C.tomato, "brush");
        for (let i = 0; i < 5; i++) { const k = [2, 0, 4, 1, 3].indexOf(i), p = part(on(t), .02 + k * .07, .3 + k * .07); if (p <= 0) continue; const q = back(p), h = 660, w = 371;
          at(235 + i * 362 + hs(i) * (1 - q) * 500, 372 + [0, 34, -14, 28, 4][i] + (1 - q) * (k % 2 ? -900 : 900), [-.07, .045, -.02, .06, -.05][i] * (1 + (1 - q) * 4), 1, () => { sheet(rect(w + 29, h + 29, i + 3, 2), C.cream, { tex: "fibre", sh: 14, sa: .42 }); picture(P && P.box(f + i, on(t) * 7.5 + i), -w / 2, -h / 2, w, h); if (PAT.fibre) { ctx.globalAlpha *= .55; ctx.fillStyle = PAT.fibre; ctx.fillRect(-w / 2, -h / 2, w, h); } }); }
        word(o, t, C.cream, 16, 5);
      } };
    };
    S.strip = (o) => {
      const P = pics(o.prints), f = o.from || 0, w = 330, h = 586, sp = o.speed || 640;
      return { draw(t) {
        ground(C.teal, "brush");
        at(960, 400, -.075, 1, () => {
          sheet(rect(3400, h + 130, 4, 2), C.ink, { sh: 18, sa: .45 }); const off = t * sp, i0 = Math.floor((off - 480) / (w + 22));
          for (let i = i0; i < i0 + 11; i++) picture(P && P.box(f + ((i % P.n) + P.n) % P.n, on(t) * 7.5 + 1), -990 - off + i * (w + 22) - w / 2, -h / 2, w, h);
          for (let i = 0; i < 60; i++) { const x = (((i * 62 - off) % 3720) + 3720) % 3720 - 1860; for (const y of [-1, 1]) at(x, y * (h / 2 + 32), 0, 1, () => { ctx.fillStyle = C.cream; ctx.fill(rect(28, 24, i % 4, 1.2, 8)); }); }
        });
        word(o, t, C.cream, 16, 9, (i) => -Math.max(0, Math.sin(t * 11.5 - i * .75)) * 46 * part(t, .3, .45));
      } };
    };
    S.wave = (o, D) => {
      const bars = o.bars, n = bars.length, w = 1700 / n, run = Math.min(D, o.run || b(2) + .05), dx = (t) => mix(70, 1860, clamp(t / run));
      return {
        draw(t) { ground(C.cream, "fibre"); bars.forEach((v, i) => { const x = 110 + w * (i + .5), near = Math.exp(-(((dx(t) - x) / 120) ** 2)), s0 = -.05 + i * .34 / n; card(x, 344, w * .62, (v * 5 + 22) * (.35 + .65 * back(part(on(t, 30), s0, s0 + .25))) * (1 + .25 * near * Math.sin(t * 40 + i)), near > .45 ? C.tomato : C.ink, { seed: i % 6, amp: 1.3, sh: 4, tex: "brush" }); }); word(o, t, C.ink, 10, 13); },
        dot(t) { return { x: dx(t), y: Math.max(74, 170 - Math.abs(Math.sin(clamp(t / run) * Math.PI * 4 * Math.max(1, Math.round(run / 1.14)))) * 110), r: 46, rot: t * 7 }; },
      };
    };
    S.wall = (o) => {
      const P = pics(o.tiles), N = clamp(o.count, 1, 900), guess = Math.sqrt(N * 1.456), cols = Array.from({ length: 9 }, (_, i) => Math.max(1, Math.round(guess * (.8 + i * .05)))).sort((a, c) => (Math.ceil(N / a) * a - N) / a - (Math.ceil(N / c) * c - N) / c || Math.abs(a - guess) - Math.abs(c - guess))[0], rows = Math.ceil(N / cols), tw = W / cols, th = H / rows, rest = N - cols * (rows - 1), one = o.count.toLocaleString("en-US") + (o.suffix || ""), PAL = [C.tomato, C.teal, C.petrol, C.sage, C.rust, C.accent, C.sand];
      const wide = (str, s) => [...str].reduce((a, c) => a + (/\d/.test(c) ? s * .52 : adv("serif", c, s)), 0), s = Math.min(640, 1500 / wide(one, 1));
      return { draw(t) {
        ground(C.ink); const zp = part(t, -.02, b(1.3)), z = mix(Math.max(1.5, cols / 3.7), 1, out(zp)); ctx.save(); ctx.translate(960, 540); ctx.scale(z, z); ctx.translate(-mix(880, 960, zp), -mix(210, 540, soft(zp)));
        for (let i = 0; i < N; i++) { const r = Math.floor(i / cols), tx = r === rows - 1 ? W / rest : tw, x = i % cols * tx + 1, y = r * th + 1, j = Math.floor(h1(i * 7.7) * 9973); if (P) picture(P.box(j % P.n, 0), x, y, tx - 2, th - 2); else { ctx.fillStyle = PAL[j % 7]; ctx.fillRect(x, y, tx - 2, th - 2); } }
        ctx.restore(); ctx.fillStyle = `rgba(20,22,22,${.62 * part(t, b(.35), b(1.1))})`; ctx.fillRect(0, 0, W, H);
        const p = part(on(t, 30), b(.12), b(.95)); if (p <= 0) return; const now = Math.round(o.count * out(p)).toLocaleString("en-US") + (o.suffix || ""), slot = s * .52, y = 540 + s * .28; let x = 960 - wide(now, s) / 2;
        [...now].forEach((c, i) => { const a = adv("serif", c, s), q = part(on(t), b(.12) + i * .05, b(.12) + .25 + i * .05), w = /\d/.test(c) ? slot : a; if (q > 0) at(x + (w - a) / 2, y + (1 - back(q)) * 600, 0, 1, () => letter("serif", c, s, i, C.cream, { sh: 18, sa: .5 })); x += w; });
        if (o.label) cut(o.label, { font: "sans", size: fit("sans", o.label, 1500, 92), x: 960, y: y + 172, align: .5, col: C.accent, t0: b(1.05), stag: .018, dur: .24, seed: 4, sh: 6 }, t);
      } };
    };

    S.prompt = (o, D, next) => {
      const rowsOf = (n) => { const out = [""], max = Math.ceil(o.text.length / n) + 6; for (const w of o.text.split(" ")) { const j = out.length - 1; if (out[j] && out[j].length + w.length + 1 > max && out.length < n) out.push(w); else out[j] += (out[j] ? " " : "") + w; } return out; };
      const lines = rowsOf(Math.min(4, Math.ceil(o.text.length / 38))), s = Math.min(...lines.map((x) => fit("mono", "> " + x, 1560, 88))), x0 = 960 - Math.max(...lines.map((x) => width("mono", "> " + x, s))) / 2, y1 = 500 - (lines.length - 1) * s * .75, y0 = y1 + (lines.length - 1) * s * 1.5;
      const ch = [], X = [], Y = []; lines.forEach((x, j) => { let q = x0 + width("mono", "> ", s); split(x).forEach((c) => { ch.push(c); X.push(q); Y.push(y1 + j * s * 1.5); q += adv("mono", c, s); }); });
      const KX = 1390, KY = 800, hit = D - b(1), t0 = b(.7), each = Math.min(.0475, (hit - t0 - .3) / ch.length), done = t0 + each * ch.length, end = X[ch.length - 1] + adv("mono", ch[ch.length - 1], s), cx = (i) => { const k = clamp(Math.floor(i), 0, ch.length - 1); return X[k] + adv("mono", ch[k], s) * (i - k); };
      let k = o.into; if (k === undefined) { k = ch.lastIndexOf("o"); for (let i = ch.length - 1; i >= 0 && k < 0; i--) if ("eadbpqgOQDR689".includes(ch[i])) k = i; }
      const area = (c) => { const q = pts(c, 1); return q.reduce((a, p, i) => { const r = q[(i + 1) % q.length]; return a + p[0] * r[1] - r[0] * p[1]; }, 0); }, g = k >= 0 && glyph("mono", ch[k]), shapes = g ? g.slice(1).sort((a, c) => Math.abs(area(c)) - Math.abs(area(a))) : [], hole = shapes.find((c) => area(c) * area(shapes[0]) < 0);   // the biggest hole in the letter
      let ox = 960, oy = 540, ZE = 1, hp; if (hole) { const q = pts(hole, s), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys); ox = X[k] + Math.min(...xs) + w / 2; oy = Y[k] + Math.min(...ys) + h / 2; ZE = Math.max(W / w, H / h) * 1.5; hp = rough(null, q, 2.2, .4, 3); }
      const zp = (t) => (hole ? part(t, hit + b(.36), D) : 0), moon = next && next.first ? next.first : { x: 960, y: 520, r: 300 };
      const view = (t) => { const p = zp(t), z = Math.exp(Math.log(ZE) * p * p * (1.6 - .6 * p)), e = soft(clamp(p * 1.25)); return { z, x: mix(ox, 960, e), y: mix(oy, 540, e) }; };
      return {
        fast: hole ? [[hit + b(.36), D, 24]] : [],
        draw(t) {
          const v = view(t); ctx.save(); ctx.translate(v.x, v.y); ctx.scale(v.z, v.z); ctx.translate(-ox, -oy); ground(C.cream, "fibre", 1, -W, -H, W * 3, H * 3);
          const dn = t > hit ? Math.exp(-(t - hit) * 12) : 0, up = part(on(t), b(.2), b(.2) + .3); if (up > 0) at(KX, KY + (1 - back(up)) * 460, 0, 1, () => { sheet(rect(400, 176, 6, 2), C.rust, { tex: "brush", sh: 12 }); ctx.translate(0, -22 + 20 * dn); sheet(rect(400, 166, 7, 2), C.tomato, { tex: "brush", sh: 3 }); plain(o.key || "return", { size: fit("mono", o.key || "return", 330, 58), x: 0, y: 16, col: C.cream, align: .5 }); });
          if (hole && t > hit + b(.3)) at(ox, oy, 0, 1, () => { ctx.scale(1.12, 1.12); ctx.translate(X[k] - ox, Y[k] - oy); ctx.clip(hp); ctx.scale(1 / ZE, 1 / ZE); ground(C.night, "sponge", 1, -3000, -9000, 9000, 12000); });   // the next scene, under the letter
          plain(">", { size: s, x: x0, y: y1, col: C.tomato }); ch.forEach((c, i) => { const a = t0 + i * each; if (t < a || c === " ") return; const q = back(part(on(t, 30), a, a + .12)); at(X[i], Y[i] + (1 - q) * 36, (1 - q) * hs(i) * .5, 1, () => letter("mono", c, s, i, C.ink, { tex: null, sh: 0 })); });
          ctx.restore();
        },
        dot(t) {
          let x, y, r = 26; const i = (t - t0) / each;
          if (t < done) { x = i < 0 ? X[0] + s * .3 : cx(Math.min(i, ch.length - .001)) + s * .3; y = mix(-80, Y[clamp(Math.floor(i), 0, ch.length - 1)] - s * .23 - Math.abs(Math.sin(Math.max(0, i) * Math.PI / 2)) * 20, bounce(out(part(t, -b(.5), b(.2))))); }
          else if (t < hit) { const p = part(t, done, hit); x = mix(end + s * .3, KX, p); y = mix(y0 - s * .23, KY - 128, p * p) - Math.sin(p * Math.PI) * 170; r = mix(26, 40, p); }
          else if (!hole) { const p = part(t, hit, D); x = KX; y = KY - 128 - Math.sin(p * Math.PI) * 200; r = 40; }
          else { const p = part(t, hit, hit + b(.62)); x = mix(KX, ox, out(p)); y = mix(KY - 128, oy, p) - Math.sin(p * Math.PI) * 120; r = mix(40, moon.r / ZE, out(p)); }
          const v = view(t), l = hole ? part(t, hit + b(.62), D) : 0, z = v.z; return { x: mix(v.x + (x - ox) * z, moon.x, l), y: v.y + (y - oy) * z + (moon.y - 540) * z / ZE * l, r: Math.max(3, r * z), pits: part(zp(t), .5, .95), sh: zp(t) > .5 ? 0 : 4 };
        },
      };
    };

    // the night world: pines, hills, a word with the moon in it, and a rocket
    const pine = (k) => poly("pine" + k, [[0, -150], [26, -96], [14, -98], [44, -46], [24, -50], [60, 8], [8, 4], [8, 34], [-8, 34], [-8, 4], [-60, 8], [-24, -50], [-44, -46], [-14, -98], [-26, -96]], 7, 1.5, k);
    const hy = (y, a, f, ph, x) => y + Math.sin(x * f + ph) * a + Math.sin(x * f * 2.3 + ph * 2) * a * .35;
    const hill = (k, y, a, f, ph) => poly("hill" + k, (() => { const q = []; for (let x = -500; x <= W + 500; x += 40) q.push([x, hy(y, a, f, ph, x)]); q.push([W + 500, H + 700], [-500, H + 700]); return q; })(), 16, 2.4, k);
    function rocket(x, y, r, s, t, fire) {
      at(x, y, r, s, () => {
        if (fire > 0) { const k = on(t), L = (190 + 70 * h1(k * 15)) * fire; [[C.tomato, 1, 46], [C.accent, .74, 32], [C.cream, .42, 18]].forEach(([c, l, w], i) => sheet(rough(null, [[-w, 100], [w, 100], [w * .7, 100 + L * l * .5], [hs(k * 31 + i) * 16, 100 + L * l], [-w * .7, 100 + L * l * .5]], 12, 3, i + Math.round(k * 15) % 7), c, { sh: 0, tex: "brush" })); }
        sheet(poly("fl", [[-48, 10], [-104, 92], [-98, 128], [-38, 84]], 10, 1.6, 2), C.rust, { tex: "brush" }); sheet(poly("fr", [[48, 10], [104, 92], [98, 128], [38, 84]], 10, 1.6, 3), C.rust, { tex: "brush" }); sheet(poly("nz", [[-28, 84], [28, 84], [36, 108], [-36, 108]], 8, 1.2, 4), C.ink);
        sheet(poly("rb", [[0, -190], [34, -140], [52, -70], [54, 20], [40, 86], [-40, 86], [-54, 20], [-52, -70], [-34, -140]], 11, 1.8, 5), C.cream, { tex: "brush", sh: 10 }); sheet(poly("rn", [[0, -190], [34, -140], [46, -98], [-46, -98], [-34, -140]], 9, 1.4, 6), C.tomato, { tex: "brush", sh: 3 });
        at(0, 46, 0, 1, () => sheet(rect(102, 20, 5, 1.4), C.tomato, { sh: 0 })); at(0, -30, 0, .095, () => sheet(disc(2), C.ink, { sh: 3 })); at(0, -30, 0, .066, () => sheet(disc(3), shade(C.teal, .5), { sh: 0, tex: "moon" }));
      });
    }
    const puff = (x, y, i, s, col, sh) => { if (s > 0) at(x, y, i, s, () => sheet(disc(i % 4 + 1, .03), col, { tex: "moon", sh })); };
    S.launch = (o, D) => {
      const w = split(o.word), mi = o.moonAt === undefined ? Math.max(0, w.findIndex((c) => /o/i.test(c))) : o.moonAt, ws = (s) => w.reduce((a, c, i) => a + (i === mi ? CAP * s * 1.02 + s * .088 : adv("serif", c, s)), 0), size = Math.min(590, 1800 / ws(1)), cap = CAP * size, by = 838, X = []; let xx = 960 - ws(size) / 2; w.forEach((c, i) => { X.push(xx); xx += i === mi ? cap * 1.02 + size * .088 : adv("serif", c, size); });
      const climb = o.climb === undefined ? { to: 384400, label: "kilometres away" } : o.climb, fly = !!climb, L = b(o.lift || 4), RX = 1530, RY = 828, TOP = -4300, ry = (t) => { const p = part(t, L, L + b(4.2)); return mix(RY, TOP + 420, p * p * (1.9 - .9 * p)); }, cam = (t) => (fly ? ry(t) - mix(mix(RY, 600, soft(part(t, L + b(.1), L + b(1.4)))), -260, inn(part(t, L + b(3.1), L + b(4.05)))) : 0), first = { x: 960, y: 520, r: 300 };
      return {
        first, fast: fly ? [[L + b(.1), L + b(4), 13]] : [],
        draw(t) {
          ground(C.night); const cy = cam(t), m = soft(part(t, .02, .6)); if (fly && t >= L - b(.5)) { ctx.save(); ctx.translate(0, -cy * .55); stars(t, L - b(.5), 150, 41, -3000, 2900); ctx.restore(); }
          ctx.save(); ctx.translate(0, -cy);
          if (cy > -1150) {
            stars(t, .05, 46, 3, 0, 680); dot({ x: mix(first.x, X[mi] + size * .044 + cap * .51, m), y: mix(first.y, by - cap / 2, m) + Math.sin(t * 2.4) * 5 * m, r: mix(first.r, cap * .515, m), rot: t * .16, pits: 1, sh: 0, ta: .9 });
            let k = 0; w.forEach((c, i) => { if (i === mi) return; cut(c, { size, x: X[i], y: by, col: C.cream, dur: .4, from: "up", sh: 14, tex: "brush", t0: .18 + k++ * .16, seed: 2 + i * 2 }, t); });
            [[1, 826, 40, .0042, 1, C.teal, 0, .5], [2, 888, 46, .0036, 2.6, C.petrol, .1, 1], [3, 968, 40, .003, 4.4, "#0b222a", .2, 1.6]].forEach(([k, y, a, f, ph, col, d, far], i) => at(-t * 26 * far, (1 - back(part(on(t, 30), d, d + .45))) * 520, 0, 1, () => {
              [[150, 250, 330, 1180, 1650, 1740], [60, 190, 820, 930, 1290, 1730, 1840], [330, 430, 1130, 1215, 1900]][i].forEach((x, j) => { const sc = [.62, .95, 1.5][i] * (.8 + .4 * h1(j + i * 9)), p = part(on(t), d + .3 + j * .06, d + .55 + j * .06); if (p > 0) at(x, hy(y, a, f, ph, x) - 26 * sc, Math.sin(t * 2 + j) * .018, sc, () => { ctx.scale(1, back(p)); sheet(pine(j % 3 + i * 3), col, { tex: "brush", sh: 5 }); }); });
              if (i === 1) at(520, hy(y, a, f, ph, 520) - 6, 0, 1, () => { at(0, -34, 0, 1, () => sheet(rect(112, 86, 3, 1.6), C.tomato, { tex: "brush" })); sheet(poly("roof", [[-78, -72], [0, -134], [78, -72]], 9, 1.6, 4), C.rust, { tex: "brush" }); at(4, -32, 0, 1, () => sheet(rect(30, 34, 4, 1), C.accent, { sh: 0 })); });
              sheet(hill(k, y, a, f, ph), col, { tex: i === 0 ? "brush" : "sponge", sh: 14 });
            }));
          }
          if (fly) {
            for (let i = 0; i < 9; i++) { const y = -420 - i * 330; if (y - cy < -300 || y - cy > H + 300) continue; at(960 + hs(i * 3 + 2) * 760, y, hs(i) * .03, 1, () => sheet(poly("cl" + i, [[-260, 20], [-200, -18], [-120, -26], [-70, -62], [30, -66], [86, -24], [170, -34], [250, 6], [262, 30], [-240, 36]], 16, 3, i + 2), i % 3 === 1 ? C.teal : i % 3 ? C.sand : C.cream, { tex: "brush", sh: 14 })); }
            for (let i = 0; i < 34; i++) { const s0 = L + i * .05; if (t < s0) continue; const a = Math.max(0, on(t) - s0); puff(RX + hs(i * 2) * 70 * (1 + a * 1.4), ry(s0) + 190 + a * 150 + h1(i) * 20, i, out(clamp(a / .35)) * (1 - part(a, .55, 1.25)) * (.2 + .17 * h1(i + 3)), i % 4 === 1 ? C.sage : i % 4 === 2 ? C.sand : C.cream, 10); }
            const p = part(on(t), L - b(1.6), L - b(.9)); if (p > 0) rocket(RX + (t < L && t > L - b(.8) ? hs(on(t, 30) * 30) * 5 : hs(on(t) * 15) * 2), mix(RY + 420, ry(t), back(p)), Math.sin(t * 3) * .03, 1.15, t, part(t, L - b(.5), L + b(.1)));
            if (p > 0 && cy > -1100) at(1500, 1010 + (1 - back(clamp(p * 2))) * 200, 0, 1, () => sheet(poly("mound", [[-420, 240], [-330, 20], [-190, -34], [0, -52], [200, -30], [340, 30], [430, 240]], 14, 2.4, 5), "#0b222a", { sh: 12 }));
          }
          ctx.restore(); if (!fly) return; const away = inn(part(t, L + b(3.7), L + b(4.05))), s0 = L + b(1.2); if (t < s0 || away >= 1) return;
          const now = Math.round(climb.to * out(part(on(t), s0, L + b(3)))).toLocaleString("en-US"), s = fit("serif", climb.to.toLocaleString("en-US"), 1120, 300);
          at(110 - away * 1300, 0, 0, 1, () => { let x = 0; [...now].forEach((c, i) => { const q = part(on(t), s0 + i * .03, s0 + .3 + i * .03); if (q > 0) at(x, 640 + (1 - back(q)) * 300, 0, 1, () => letter("serif", c, s, i, C.cream, { sh: 12 })); x += adv("serif", c, s); }); if (climb.label) cut(climb.label, { font: "sans", size: fit("sans", climb.label, 1100, 84), x: 6, y: 762, col: C.accent, t0: L + b(1.6), stag: .016, dur: .22, seed: 4, sh: 6 }, t); });
        },
      };
    };
    S.landing = (o) => {
      const land = b(2), fl = b(3);
      return { draw(t) {
        ground(C.night); stars(t + 9, 0, 60, 77, 0, 760); const up = 1 - back(part(t, -.02, .55));
        at(1500, 250 + Math.sin(t * 1.3) * 6 - up * 300, .2, .5, () => { sheet(disc(2), C.teal, { tex: "moon", sh: 14 }); ctx.save(); ctx.clip(disc(2)); [["c1", [[-260, -160], [-120, -230], [10, -190], [-20, -90], [-110, -30], [-90, 60], [-190, 20]], C.sage], ["c2", [[40, 10], [150, -40], [280, 20], [240, 140], [120, 210], [70, 120]], C.sage], ["c3", [[-60, -290], [110, -290], [70, -240], [-20, -236]], C.cream]].forEach(([k, q, c], i) => sheet(poly(k, q, 15, 6, i + 3), c, { tex: "brush", sh: 3 })); ctx.restore(); });
        const p = part(t, .12, land), a = t - land, sq = a > 0 ? Math.exp(-a * 10) * Math.sin(a * 30) * .06 : 0; ctx.save(); ctx.translate(0, a > 0 ? Math.exp(-a * 9) * Math.sin(a * 70) * 9 : 0);
        at(960, 2230 + up * 760, t * .012, 5.35, () => sheet(disc(6, .003), C.accent, { tex: "moon", sh: 20 }));
        [[250, 905, 95, 26], [640, 1000, 150, 38], [1330, 850, 64, 16], [1540, 960, 120, 32], [1060, 935, 54, 13], [1790, 1040, 100, 26]].forEach(([x, y, rx, r2], i) => at(x, y + up * 760, hs(i) * .04, 1, () => pit(rx, r2, 20, 60)));
        if (a > 0) for (let i = 0; i < 22; i++) { const u = Math.max(0, on(t) - land), d = i % 2 ? 1 : -1; puff(900 + d * (40 + u * 520 * (.4 + h1(i))), 672 - u * 60 * h1(i + 4) + h1(i) * 20, i, out(clamp(u / .3)) * (1 - part(u, .35, 1)) * (.07 + .1 * h1(i + 2)), i % 3 ? C.cream : C.sand, 6); }
        at(900, mix(-420, 500, 1 - (1 - p) ** 2.1) + 58, 0, 1, () => { ctx.scale(1 + sq, 1 - sq); rocket(0, 0, mix(.22, 0, out(p)), 1.25, t, 1 - part(t, land - .12, land + .05)); });
        const f = part(on(t), fl, fl + .3); if (o.flag !== false && f > 0) at(1190, 738, -.02, 1, () => { at(0, -130 * back(f), 0, 1, () => sheet(rect(11, Math.max(8, 270 * back(f)), 3, 1.2), C.cream, { sh: 4 })); const g = part(on(t), fl + .16, fl + .42); if (g > 0) at(4, -205, Math.sin(on(t, 8) * 7) * .025, 1, () => { ctx.scale(back(g), 1); sheet(poly("flag", [[0, -62], [190, -52], [176, 4], [192, 62], [0, 58]], 10, 1.8, 4), C.accent, { tex: "brush", sh: 8 }); sheet(poly("ftri", [[66, -32], [128, 2], [66, 36]], 8, 1.3, 5), C.ink, { sh: 2 }); }); });
        ctx.restore(); const c = part(on(t), b(2.6), b(2.6) + .3); if (o.note && c > 0) { const s = fit("sans", o.note, 560, 64), w = width("sans", o.note, s); at(100 + (w + 70) / 2, 330, -.035, back(c), () => { sheet(rect(w + 70, 112, 5, 2), C.ink, { sh: 12 }); plain(o.note, { font: "sans", size: s, x: 0, y: 22, col: C.cream, align: .5 }); }); }
      } };
    };
    S.logo = (o) => {
      const badge = o.mark !== false, s = fit("serif", o.name, badge ? 1330 : 1600, 192), S0 = 196, tw = width("serif", o.name, s), x0 = 960 - (tw + (badge ? S0 + 56 : 0)) / 2, cy = 452, r = 48, q = [], tri = [[-37, -55], [60, 0], [-37, 55]], snip = b(1);
      [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sy], k) => { for (let a = 0; a <= 6; a++) { const th = (k + a / 6) * Math.PI / 2; q.push([sx * (S0 / 2 - r) + Math.cos(th) * r, sy * (S0 / 2 - r) + Math.sin(th) * r]); } });
      return { draw(t) {
        ground(C.accent, "brush", .8); const m = part(on(t, 30), 0, .34);
        if (badge && m > 0) at(x0 + S0 / 2, cy - (1 - back(m)) * 700, (1 - back(m)) * .5, 1, () => { const open = t >= snip; sheet(memo("box" + open + VAR, () => { const p = rough(null, q, 12, 1.8, 4, VAR); return open ? rough(p, tri, 10, 1.4, 6, VAR) : p; }), C.ink, { sh: 14, rule: "evenodd" }); const a = on(t) - snip; if (open && a < 1.2) at(6 + a * 150, -a * 260 + a * a * 1500, a * 4.2, 1, () => sheet(poly("tri", tri, 10, 1.4, 6), C.ink, { sh: 10 })); });
        cut(o.name, { size: s, x: x0 + (badge ? S0 + 56 : 0), y: cy + s * .29, col: C.ink, t0: badge ? b(.5) : .05, stag: Math.min(.026, .5 / o.name.length), dur: .24, seed: 3, sh: 5 }, t);
        if (o.line) cut(o.line, { font: "sans", size: fit("sans", o.line, 1500, 74), x: 960, y: 700, align: .5, col: C.ink, t0: b(o.lineAt || 2.5), stag: .022, dur: .24, seed: 5, sh: 3 }, t);
        const u = part(on(t), b(o.linkAt || 4), b(o.linkAt || 4) + .32); if (o.link && u > 0) at(960, 836, 0, back(u), () => { const z = fit("mono", o.link, 1300, 50); sheet(rect(width("mono", o.link, z) + 76, 96, 5, 2), C.ink, { sh: 8 }); plain(o.link, { size: z, x: 0, y: 17, col: C.cream, align: .5 }); });
      } };
    };

    // ---------- put the scenes in order
    let cur = 0, ready = false, rest = 0;
    const list = CONFIG.scenes.map((s, i, a) => ({ ...s, end: a[i + 1] ? a[i + 1].at : DUR, enter: i ? s.enter || "cut" : "cut" }));
    for (let i = list.length - 1; i >= 0; i--) { const s = list[i]; if (!S[s.type]) throw new Error("[cut-paper] unknown scene type: " + s.type); s.fx = S[s.type](s, s.end - s.at, list[i + 1] && list[i + 1].fx); s.inFor = s.enter === "cut" ? 0 : s.enterFor || b(s.enter === "pan" ? .8 : .65); }
    const FAST = []; list.forEach((s) => { if (s.inFor) FAST.push([s.at - s.inFor, s.at, 13]); (s.fx.fast || []).forEach(([a, z, n]) => FAST.push([s.at + a, s.at + z, n])); if (s.pull) FAST.push([s.at, s.at + b(1.15), 13]); if (s.finish === "dot") FAST.push([s.end - b(1), s.end, 13]); if (s.type === "wall") FAST.push([s.at, s.at + b(1.3), 13]); });
    function slide(p, draw, seed) {                                        // a torn-edged page slides up over the last one
      const y = mix(H + 60, -40, p), q = memo("tear" + seed, () => { const a = []; for (let x = -40; x <= W + 40; x += 24) a.push([x, hs(x * .13 + seed) * 9 + noise(x * .01, seed) * 16]); a.push([W + 40, H + 200], [-40, H + 200]); return rough(null, a, 9, 3, seed); });
      ctx.save(); ctx.translate(0, y); ctx.save(); ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 26 * K; ctx.shadowOffsetY = -8 * K; ctx.fillStyle = "#fffdf5"; ctx.fill(q); ctx.restore(); ctx.translate(0, 10); ctx.clip(q); ctx.translate(0, -y - 10 + y * .35); draw(); ctx.restore();
    }
    function scene(t) {
      let i = 0; while (i < list.length - 1 && t >= list[i + 1].at) i++; const s = list[i], n = list[i + 1], lt = t - s.at, d = (x, u) => (x.fx.dot ? x.fx.dot(u) : null);
      if (!n || !n.inFor || t < n.at - n.inFor) { s.fx.draw(lt); dot(d(s, lt)); return; }
      const p = soft(part(t, n.at - n.inFor, n.at)), nt = t - n.at, a = d(s, lt), c = d(n, nt);
      if (n.enter === "pan") { ctx.save(); ctx.translate(-p * W, 0); s.fx.draw(lt); dot(a); ctx.restore(); ctx.save(); ctx.translate((1 - p) * W, 0); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); n.fx.draw(nt); dot(c); ctx.restore(); return; }
      s.fx.draw(lt); if (p > 0) slide(p, () => n.fx.draw(nt), i + 2);
      if (a && c) dot({ ...c, x: mix(a.x, c.x, p), y: mix(a.y, c.y, p) - Math.sin(p * Math.PI) * 260, r: mix(a.r, c.r, p), rot: t * 2 }); else if (c) dot(c); else if (a && p < .5) dot(a);
    }
    function draw(t, still) {
      const live = window.hfp && !window.__renderTl && !still && t > cur && t - cur < .4; cur = t; clearTimeout(rest); if (live) rest = setTimeout(() => draw(cur, true), 700);   // playing in the browser: 720p and no motion blur, then a full picture once it stops
      const k = live ? 2 / 3 : 1; if (k !== K) { K = k; cv.width = buf.width = W * k; cv.height = buf.height = H * k; }
      t = clamp(t, 0, DUR - 1e-4); VAR = Math.floor(t * 6 + 1e-4) % 3; const f = FAST.find(([a, z]) => t >= a && t < z), n = !f || live ? 1 : CONFIG.blur || f[2];
      for (let i = 0; i < n; i++) {
        let q = t + (n > 1 ? (i / (n - 1) - .5) * .5 / 30 : 0); for (const s of list) if (!s.inFor) { if (t >= s.at && q < s.at) q = s.at; if (t < s.at && q >= s.at) q = s.at - .0005; }   // the shutter never crosses a hard cut
        SUB = q - t; ctx = pen; ctx.setTransform(K, 0, 0, K, 0, 0); ctx.globalAlpha = 1; scene(clamp(q, 0, DUR)); main.globalAlpha = 1 / (i + 1); main.drawImage(buf, 0, 0);
      }
      SUB = 0; main.globalAlpha = 1; if (PAT.fibre) { const j = Math.floor(t * 12 + 1e-4); main.save(); main.scale(K, K); main.globalAlpha = .5; main.translate(-h1(j) * 300, -h1(j + 5) * 300); main.fillStyle = PAT.fibre; main.fillRect(0, 0, W + 320, H + 320); main.restore(); }
    }
    function again() { if (ready) draw(cur); }
    for (const k of Object.keys(TEX)) {                                    // each texture is one tile, mirrored to repeat without a seam
      const im = new Image(); im.onload = () => {
        const w = im.naturalWidth, h = im.naturalHeight, m = document.createElement("canvas"); m.width = w * 2; m.height = h * 2; const g = m.getContext("2d");
        for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { g.setTransform(sx, 0, 0, sy, sx < 0 ? w * 2 : 0, sy < 0 ? h * 2 : 0); g.drawImage(im, 0, 0); }
        PAT[k] = main.createPattern(m, "repeat"); PAT[k].setTransform(k === "moon" ? new DOMMatrix().translateSelf(-420, -420).scaleSelf(.75) : new DOMMatrix().scaleSelf(1.15)); again();
      }; im.src = TEX[k];
    }
    const clock = { v: 0, get t() { return this.v; }, set t(x) { this.v = x; draw(x); } };
    ready = true; tl.fromTo(clock, { t: 0 }, { t: DUR, duration: DUR, ease: "none" }, 0); draw(0);
  }
  window.CP = { run, here: HERE };
})();
