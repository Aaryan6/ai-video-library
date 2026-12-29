/* Optical Radar: canvas engine. One 1080x1920 canvas, plain Canvas 2D. Only mount() needs GSAP.
 *
 *   const reel = OpticalRadar.create(canvas, CONFIG);
 *   await reel.ready;          // font and photos
 *   reel.render(t);            // t in seconds. The same t always gives the same picture: no clock, no random numbers
 *
 * CONFIG = {
 *   duration,                  // seconds
 *   turn: 2026,                // the year where cobalt becomes gold
 *   axis: { from, grid, to },  // years: start of the wall, start of the small charts, end of both
 *   series: [[[year, value], ...], ...],        // many measures, for split / grid / wall. Leave out for built-in sample curves
 *   data: { name: [[year, value], ...] },       // single curves, for chart / montage
 *   photos: { name: url | image | video | (t) => drawable },   // 9:16 speaker pictures
 *   captions: [[start, end, "words"], ...]  or  [{ word, start, end }, ...],
 *   beats: [{ type, in, out, ... }],            // played in order, hard cuts. Times inside a beat count from its start
 * }
 * Beat types: split, chart, montage, speaker, grid, wall, flat, horizon, end. preview.html uses every one of them.
 */
(() => {
  const W = 1080, H = 1920, FLOOR = 1320, X0 = 54, XP = 124, X1 = 918, MAN_X = 76, RIB = 13.5, BAND = 640, LINE = 604;
  const WHITE = "#F7FAFC", GOLD = "#F4E68A", CYAN = "#3EB5E8", ICE = "#D3F1FB", NIGHT = "#050911", FONT = '"OR Inter"';
  const CAP = 0.728; // capital height of Inter

  // ---- small maths ---------------------------------------------------------------------------------------------------
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = (k) => { k = clamp(k); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
  const ramp = (t, a, b) => ease((t - a) / (b - a));
  const soft = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
  const keys = (t, list) => {
    if (t <= list[0][0]) return list[0][1];
    for (let i = 1; i < list.length; i++) if (t < list[i][0]) return lerp(list[i - 1][1], list[i][1], ramp(t, list[i - 1][0], list[i][0]));
    return list[list.length - 1][1];
  };
  /** The last entry of [[time, ...], ...] that has started. */
  const current = (t, list) => { let q = list[0]; for (const e of list) if (t >= e[0]) q = e; return q; };
  /** Points up to x = u, with the last one cut exactly at u. */
  const upTo = (pts, u) => {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      if (pts[i][0] <= u) out.push(pts[i]);
      else { if (i) { const a = pts[i - 1], b = pts[i], k = (u - a[0]) / (b[0] - a[0]); if (k > 0) out.push(a.map((v, j) => lerp(v, b[j], k))); } break; }
    }
    return out;
  };
  const hash = (x, y, s = 0) => { let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), a = soft(x - i), b = soft(y - j); return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), a), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), a), b); };

  // ---- colour ----------------------------------------------------------------------------------------------------------
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const stops = (list) => list.map(([k, h]) => [k, hex(h)]);
  const pick = (list, l) => { l = clamp(l, list[0][0], list[list.length - 1][0] - 1e-6); let i = 1; while (list[i][0] <= l) i++; const [a, p] = list[i - 1], [b, q] = list[i], k = (l - a) / (b - a); return p.map((v, j) => lerp(v, q[j], k)); };
  const css = (c, a = 1) => `rgba(${c.map(Math.round).join(",")},${a})`;
  const DARK = stops([[0, "#050911"], [0.4, "#0A1A36"], [0.75, "#0F3166"], [1, "#124380"]]); // the screen behind a graph
  const LIGHT = stops([[0, "#060A10"], [0.12, "#0A1830"], [0.25, "#0B2A5B"], [0.4, "#1254A1"], [0.54, "#1889D4"], [0.66, "#3EB5E8"], [0.75, "#7FD0CF"], [0.81, "#E0CC74"], [0.9, "#ECE39E"], [1.03, "#F7FAFC"], [1.2, "#F7FAFC"]]); // the lit mosaic
  const PINE = hex("#2F8F78"), PINEGAP = hex("#0A1F1B"), PINEDARK = hex("#0D302C"), COOL = stops([[0, "#1A62BE"], [1, "#4CC3F0"]]);
  // colour of a line by years before or after the turn. LIT = a small chart once its reading after the turn is in
  const HUE = stops([[-10, "#3D86D6"], [-6, "#3EA6E4"], [-3, "#5CC8F0"], [-1, "#7FD6F3"], [-0.05, "#A9E4F5"], [0.1, "#F4E68A"], [0.55, "#F4E68A"], [1, "#FFFFFF"]]);
  const LIT = stops([[-10, "#D8C25A"], [-2, "#F4E68A"], [0, "#F8EFB4"], [1, "#FFFFFF"]]);
  const hue = (y, lit = 0) => { const a = pick(HUE, y), b = pick(LIT, y); return a.map((v, j) => (lit < 0.5 ? lerp(v, 240, lit * 1.6) : lerp(lerp(v, 240, 0.8), b[j], lit * 2 - 1))); }; // goes through white, not through green

  /** Made-up measures: long flat years, then a bend. A few stop just before the turn and so never turn gold. */
  function sample(n = 35, { from = 2006, turn = 2026, to = 2026.92 } = {}) {
    return Array.from({ length: n }, (_, i) => {
      const a = i % 4 === 0 ? from : from + 13 * hash(i, 1, 21), b = hash(i, 7, 21) < 0.3 ? turn - 0.08 : to - 0.25 * hash(i, 2, 21), k = 3 + 7 * hash(i, 3, 21), rough = 0.12 + 0.36 * hash(i, 4, 21), step = hash(i, 5, 21) > 0.62 ? 5 + Math.floor(5 * hash(i, 6, 21)) : 0;
      const m = Math.max(12, Math.round((b - a) * 3));
      return Array.from({ length: m + 1 }, (_, j) => {
        const p = j / m; let v = (Math.exp(k * p) - 1) / (Math.exp(k) - 1);
        v = clamp(v + rough * (noise(j / 1.6, i, 22) - 0.5) * Math.sin(Math.PI * p) * (0.25 + v), 0.004, 1);
        if (step && j < m) v = Math.floor(v * step + 0.02) / step + 0.004;
        return [lerp(a, b, p), j === m ? 1 : v];
      });
    });
  }

  function create(canvas, CONFIG) {
    const C = CONFIG, TURN = C.turn || 2026, AX = { from: TURN - 20, grid: TURN - 10, to: TURN + 0.92, ...C.axis }, D = C.data || {};
    const BEATS = C.beats, END = C.duration || BEATS[BEATS.length - 1].out;
    canvas.width = W; canvas.height = H;
    const main = canvas.getContext("2d"); let g = main;
    const make = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

    // ---- photos: a url is loaded and graded once. Anything drawable works too, and a function gets the time ----------------
    const photo = {}, wait = [500, 600].map((w) => document.fonts.load(`${w} 60px ${FONT}`));
    const grade = "saturate(.94) contrast(1.05)";
    for (const [name, src] of Object.entries(C.photos || {})) {
      if (typeof src !== "string") { photo[name] = src; continue; }
      const im = new Image(); im.src = src;
      wait.push(im.decode().then(() => { const c = make(W, H), q = c.getContext("2d"), s = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s; q.filter = grade; q.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); photo[name] = c; }));
    }
    const ready = Promise.all(wait);

    // ---- the ribbed screen: 80 fixed ribs. Every cell has one colour on its ribs and another in the gaps ---------------------
    const mask = make(W, H), layer = make(W, H), lg = layer.getContext("2d");
    {
      const c = mask.getContext("2d"), im = c.createImageData(W, H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = Math.abs(((x + 0.5) % RIB) - RIB / 2) + 0.45 * Math.cos(y * Math.PI / 3); im.data[(y * W + x) * 4 + 3] = 255 * soft((4.9 - d) / 2.4); }
      c.putImageData(im, 0, 0);
    }
    const tiles = {};
    /** Paint the screen. Dark behind the graph, a little more cobalt and pine above y 250 and below y 1500.
     *  calm = how dark the middle is held. plume(x, y) 0 to 1 = light behind the glass. Keep it for the open question at the end. */
    function field(t, { cw = 54, ch = 60, h = H, calm = 0.5, plume } = {}) {
      const nx = Math.ceil(W / cw), ny = Math.ceil(h / ch), id = nx + "x" + ny, [ca, cb] = tiles[id] || (tiles[id] = [make(nx, ny), make(nx, ny)]);
      const ia = new ImageData(nx, ny), ib = new ImageData(nx, ny);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const x = (i + 0.5) * cw, y = (j + 0.5) * ch, r1 = hash(i, j, 1), r2 = hash(i, j, 2), r3 = hash(i, j, 3), n = noise(i / 2.2, j / 2.6, 5);
        const edge = Math.max(clamp((250 - y) / 200), clamp((y - 1500) / 260));
        const sky = 0.10 + 0.75 * Math.pow(noise(x / 300 + 3, y / 480, 7), 1.5) + 0.22 * (n - 0.5) + 0.06 * (r1 - 0.5) + 0.025 * Math.sin(t * (0.9 + r3) + r1 * 6.283);
        const L = clamp(sky * lerp(calm, 1.25, edge), 0, lerp(calm, 0.95, edge));
        let rib = pick(DARK, L), gap = pick(DARK, L * 0.45);
        if (edge > 0.35 && r2 > 0.9) { rib = PINEDARK; gap = pick(DARK, 0.1); }
        const E = plume ? plume(x, y) : 0;
        if (E > 0.02) {
          const l = Math.min(E * (1 + 0.5 * (n - 0.5) + 0.16 * (r1 - 0.5)) * (E > 0.5 && r2 < 0.1 ? 0.6 : 1), 0.92), k = clamp(E * 4);
          const pine = l > 0.45 && l < 0.76 && r2 > 0.84, a = pine ? PINE : pick(LIGHT, l), b = pine ? PINEGAP : pick(LIGHT, l - (l > 0.78 ? 0.14 + 0.4 * r3 : 0.12 + 0.2 * r3));
          rib = rib.map((v, c) => lerp(v, a[c], k)); gap = gap.map((v, c) => lerp(v, b[c], k));
        }
        const k = (j * nx + i) * 4; for (let c = 0; c < 3; c++) { ia.data[k + c] = rib[c]; ib.data[k + c] = gap[c]; } ia.data[k + 3] = ib.data[k + 3] = 255;
      }
      ca.getContext("2d").putImageData(ia, 0, 0); cb.getContext("2d").putImageData(ib, 0, 0);
      const box = [0, 0, nx * cw, ny * ch];
      g.save(); g.beginPath(); g.rect(0, 0, W, h); g.clip(); g.imageSmoothingEnabled = false; g.drawImage(cb, ...box);
      lg.globalCompositeOperation = "source-over"; lg.imageSmoothingEnabled = false; lg.drawImage(ca, ...box);
      lg.globalCompositeOperation = "destination-in"; lg.drawImage(mask, 0, 0); g.drawImage(layer, 0, 0); g.restore();
    }
    /** One pass of the radar: a soft cobalt band crossing the ribs, sharp in front, fading behind. Keeps a quiet beat moving. */
    function sweep(t, bottom = FLOOR, long = 1.9) {
      if (t < 0 || t >= long) return;
      const tail = 380, x = lerp(-20, W + tail, t / long), q = lg.createLinearGradient(x - tail, 0, x + 40, 0);
      q.addColorStop(0, "rgba(24,110,205,0)"); q.addColorStop(0.88, "rgba(24,110,205,.38)"); q.addColorStop(0.93, "rgba(62,181,232,.44)"); q.addColorStop(1, "rgba(62,181,232,0)");
      lg.globalCompositeOperation = "source-over"; lg.clearRect(0, 0, W, H); lg.fillStyle = q; lg.fillRect(x - tail, 0, tail + 40, bottom);
      lg.globalCompositeOperation = "destination-in"; lg.drawImage(mask, 0, 0);
      g.save(); g.globalCompositeOperation = "lighter"; g.drawImage(layer, 0, 0); g.restore();
    }
    /** The light of the open question: a long blob leaning down to the right. It fades out on all four sides of its box, so it is never cut. */
    const core = (cx, cy, r, [left, top, right, floor]) => (x, y) => {
      if (r < 1) return 0;
      const a = 0.85, dx = x - cx, dy = y - cy, u = (dx * Math.cos(a) + dy * Math.sin(a)) / (r * 1.25), v = (-dx * Math.sin(a) + dy * Math.cos(a)) / (r * 0.72), d = u * u + v * v, f = Math.min(300, (floor - top) * 0.45), s = Math.min(260, (right - left) * 0.42);
      return Math.max(0.95 * Math.exp(-d * 0.9), 0.5 * Math.exp(-d * 0.2)) * soft((y - top) / f) * soft((floor - y) / f) * soft((x - left) / s) * soft((right - x) / s);
    };

    // ---- soft light, drawn at quarter size so it stays quick ------------------------------------------------------------------
    const quarter = make(W / 4, H / 4), qg = quarter.getContext("2d"), haze = make(W / 4, H / 4), hg = haze.getContext("2d");
    function blurred(px, draw) {
      const was = g; g = qg; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W / 4, H / 4); g.save(); g.scale(0.25, 0.25); g.lineJoin = g.lineCap = "round"; draw(); g.restore(); g = was;
      hg.clearRect(0, 0, W / 4, H / 4); hg.filter = `blur(${px / 4}px)`; hg.drawImage(quarter, 0, 0); hg.filter = "none";
      g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(haze, 0, 0, W, H); g.restore();
    }
    const sheet = make(W, H);
    /** Draw on a clear sheet, thin it out behind the lettering, lay it on the picture. */
    function behind(zones, draw, keep = 0) {
      const alpha = main.globalAlpha; g = sheet.getContext("2d"); g.clearRect(0, 0, W, H); draw();
      g.save(); g.globalCompositeOperation = "destination-out"; g.globalAlpha = 1 - keep; blurred(26, () => { g.fillStyle = "#000"; zones.forEach(([a, b, c, d]) => g.fillRect(a - 60, b, c - a + 60, d - b)); }); g.restore();
      g = main; g.globalAlpha = alpha; g.drawImage(sheet, 0, 0);
    }

    // ---- lines -----------------------------------------------------------------------------------------------------------------
    const path = (pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); };
    const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    function trace(pts, { w = 6, a = 1, casing = 0, color = WHITE, dark = 0.6 } = {}) {
      if (pts.length < 2) return; g.save(); g.lineJoin = g.lineCap = "round"; g.globalAlpha *= a; path(pts);
      if (casing) { g.strokeStyle = `rgba(5,9,17,${dark})`; g.lineWidth = w + casing * 2; g.stroke(); }
      g.strokeStyle = color; g.lineWidth = w; g.stroke(); g.restore();
    }
    /** Ribbed light, only under the curve: strongest at the line, gone at the floor. Points are [x, y, year]. */
    function under(pts, a = 1) {
      if (pts.length < 2) return; const last = pts[pts.length - 1];
      g.save(); path([...pts, [last[0], FLOOR], [pts[0][0], FLOOR]]); g.closePath(); g.clip();
      for (let i = Math.floor(Math.max(0, pts[0][0]) / RIB), j = 0; i * RIB < last[0]; i++) {
        const l = i * RIB, r = l + RIB; let top = FLOOR; while (j < pts.length - 2 && pts[j + 1][0] < l) j++;
        for (let k = j; k < pts.length && (k === j || pts[k - 1][0] <= r); k++) top = Math.min(top, pts[k][1]);
        const m = pts.slice(j).find((q) => q[0] >= l + RIB / 2) || last, c = m[2] > TURN ? hex(GOLD) : pick(COOL, clamp((l - X0) / 800, 0, 0.999));
        for (const [x, w, o] of [[l, RIB, 0.10], [l + 2.2, RIB - 4.4, 0.24]]) { const q = g.createLinearGradient(0, top, 0, FLOOR); q.addColorStop(0, css(c, o * a)); q.addColorStop(1, css(c, 0)); g.fillStyle = q; g.fillRect(x, top, w, FLOOR - top); }
      }
      g.restore();
    }
    /** The one curve that matters: cobalt to cyan-white up to the turn, then gold, then white at the reading. */
    function hero(pts, w = 8) {
      if (pts.length < 2) return;
      let i = pts.findIndex((q) => q[2] > TURN); if (i < 0) i = pts.length;
      const pre = pts.slice(0, i), post = pts.slice(i);
      if (i && post.length) { const a = pts[i - 1], b = post[0], k = (TURN - a[2]) / (b[2] - a[2]), mid = a.map((v, j) => lerp(v, b[j], k)); pre.push(mid); post.unshift(mid); }
      const bits = []; let len = 0; // after the turn in short pieces, coloured by distance along the line
      for (let j = 1; j < post.length; j++) { const a = post[j - 1], b = post[j], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d / 10)); for (let k = 0; k < n; k++) bits.push([a.map((v, c) => lerp(v, b[c], k / n)), a.map((v, c) => lerp(v, b[c], (k + 1) / n)), len + d * k / n]); len += d; }
      const heat = [[0, hex(ICE)], [0.14, hex(GOLD)], [0.6, hex(GOLD)], [1, hex(WHITE)]];
      g.save(); g.globalAlpha = 0.5; blurred(12, () => { g.lineWidth = w + 9; g.strokeStyle = CYAN; if (pre.length > 1) { path(pre); g.stroke(); } if (post.length > 1) { g.strokeStyle = GOLD; path(post); g.stroke(); } }); g.restore();
      g.save(); g.lineJoin = g.lineCap = "round"; g.strokeStyle = "rgba(5,9,17,.7)"; g.lineWidth = w + 6; path(pts); g.stroke(); g.lineWidth = w;
      if (pre.length > 1) { const x = pre[0][0], q = g.createLinearGradient(x, 0, Math.max(x + 1, pre[pre.length - 1][0]), 0); q.addColorStop(0, "#4F9BE6"); q.addColorStop(0.45, "#86D6F6"); q.addColorStop(1, ICE); g.strokeStyle = q; path(pre); g.stroke(); }
      bits.forEach(([a, b, d]) => { g.strokeStyle = css(pick(heat, d / Math.max(len, 1))); path([a, b]); g.stroke(); });
      g.restore();
    }
    const flare = ([x, y], k = 1) => { dot(x, y, 24 * k, NIGHT); dot(x, y, 17 * k, GOLD); dot(x, y, 9 * k, "#FFFFFF"); };
    const pen = (pts, k = 1) => { const e = pts[pts.length - 1]; if (!e) return; if (e[2] >= TURN) flare(e, k); else { dot(e[0], e[1], 14, NIGHT); dot(e[0], e[1], 9, ICE); } };
    const rule = (x0, x1, y, w = 2.5) => { g.fillStyle = NIGHT; g.fillRect(x0, y - 2, x1 - x0, w + 4); g.fillStyle = WHITE; g.fillRect(x0, y, x1 - x0, w); };
    function flatLine(y, a = 1) {
      const q = g.createLinearGradient(0, 0, W, 0); [[0, ICE], [0.55, WHITE], [0.82, GOLD], [1, "#FFFFFF"]].forEach(([k, c]) => q.addColorStop(k, c));
      g.save(); g.globalAlpha = a; g.fillStyle = NIGHT; g.fillRect(0, y - 7, W, 14); g.shadowColor = GOLD; g.shadowBlur = 20; g.fillStyle = q; g.fillRect(0, y - 4, W, 8); g.restore();
    }

    // ---- the scale figure off an architect's drawing: long coat, hands in pockets ------------------------------------------------
    const HALF = [[0.028, 0.885], [0.028, 0.856], [0.034, 0.846], [0.07, 0.834], [0.11, 0.82], [0.13, 0.796], [0.136, 0.75], [0.14, 0.66], [0.136, 0.58], [0.124, 0.5], [0.116, 0.488], [0.11, 0.488], [0.108, 0.43], [0.106, 0.425], [0.106, 0.425], [0.088, 0.425],
      [0.086, 0.36], [0.076, 0.24], [0.064, 0.07], [0.064, 0.045], [0.082, 0.02], [0.084, 0], [0.084, 0], [0.022, 0], [0.022, 0], [0.022, 0.06], [0.018, 0.25], [0.005, 0.4], [0.001, 0.41]];
    function person(x, y, h) {
      const splay = (b, k) => (b < 0.44 ? k * (1 - b / 0.44) : 0);
      const q = [...HALF.map(([a, b]) => [a + splay(b, 0.012), b]), ...HALF.slice().reverse().map(([a, b]) => [-a - splay(b, 0.02), b])].map(([a, b]) => [x + a * h, y - b * h]);
      const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = q.length;
      g.save(); g.beginPath(); g.moveTo(...mid(q[n - 1], q[0])); q.forEach((p, i) => g.quadraticCurveTo(...p, ...mid(p, q[(i + 1) % n]))); g.closePath();
      g.moveTo(x + 0.053 * h, y - 0.935 * h); g.ellipse(x, y - 0.935 * h, 0.053 * h, 0.066 * h, 0, 0, 7);
      g.lineJoin = "round"; g.strokeStyle = "rgba(5,9,17,.85)"; g.lineWidth = Math.max(7, h * 0.03); g.stroke(); g.fillStyle = WHITE; g.fill(); g.restore();
    }

    // ---- lettering ---------------------------------------------------------------------------------------------------------------
    const text = (str, x, y, size, { w = 600, color = WHITE, align = "left", a = 1, track = -0.035 } = {}) => {
      if (a < 0.01) return;
      g.save(); g.globalAlpha *= a; g.font = `${w} ${size}px ${FONT}`; g.letterSpacing = `${size * track}px`; g.fillStyle = color; g.textAlign = align;
      g.shadowColor = "rgba(5,9,17,.75)"; g.shadowBlur = size > 90 ? 22 : 12; g.fillText(str, align === "left" ? x - size * 0.06 : x, y); g.restore();
    };
    const small = (str, x, y, o = {}) => text(str, x, y, 40, { w: 500, track: -0.025, ...o });
    /** Tight flush-left lines hanging from y 286. at = when each line appears, in seconds of the beat. */
    const stack = (lines, size, { t = 0, at, ...o } = {}) => lines.forEach((l, i) => text(l, X0, 286 + CAP * size + i * size, size, { track: -0.05, ...o, a: at ? ramp(t, at[i] - 0.02, at[i] + 0.12) : 1 }));
    /** The reading, then what is measured, then the small notes. */
    function block(num, label = [], notes = []) {
      const size = num.length > 1 ? 184 : 232; stack(num, size);
      let b = 286 + CAP * size + (num.length - 1) * size + (/[,$]/.test(num[num.length - 1]) ? 104 : 80);
      label.forEach((l) => { text(l, X0, b, 48); b += 53; }); b += 8; notes.forEach((l) => { small(l, X0, b, { a: 0.86 }); b += 46; });
    }

    // ---- captions: one centred line, building word by word. The line recentres as each word lands ------------------------------------
    const words = [];
    (C.captions || []).forEach((q) => {
      if (!Array.isArray(q)) { words.push({ str: (q.word || q.text).trim(), t: q.start, end: q.end }); return; }
      const [a, b, str] = q, list = str.split(" "), sum = list.reduce((n, l) => n + l.length + 1, 0); let n = 0;
      list.forEach((l, i) => { words.push({ str: l, t: lerp(a, b, n / sum), end: lerp(a, b, (n + l.length) / sum), first: !i }); n += l.length + 1; });
    });
    const lines = []; words.forEach((q, i) => {
      const cur = lines[lines.length - 1], prev = words[i - 1], len = cur ? cur.words.map((c) => c.str).join(" ").length + q.str.length + 1 : 0;
      if (!cur || q.first || len > 26 || /[.,?!]$/.test(prev.str) || BEATS.some((b) => b.in > prev.t && b.in <= q.t)) lines.push({ words: [q] }); else cur.words.push(q);
    });
    lines.forEach((l, i) => { const a = l.words[0].t, cut = BEATS.find((b) => b.in > a + 0.05), nx = lines[i + 1]; l.in = a; l.out = Math.min(nx ? nx.words[0].t : 1e9, l.words[l.words.length - 1].end + 0.7, cut ? cut.in : 1e9); });
    function caption(t, y) {
      const l = lines.find((q) => t >= q.in && t < q.out); if (!l) return;
      const vis = l.words.filter((q) => t >= q.t); g.save(); g.font = `600 62px ${FONT}`; g.letterSpacing = "-2.17px"; g.textAlign = "left";
      const sp = g.measureText(" ").width; let x = 540 - g.measureText(vis.map((q) => q.str).join(" ")).width / 2;
      const put = vis.map((q) => { const p = [q.str, x, y + (1 - clamp((t - q.t) / 0.04)) * 5]; x += g.measureText(q.str).width + sp; return p; }); // solid from its first frame, settles 5px
      g.lineJoin = "round"; g.lineWidth = 10; g.strokeStyle = "rgba(5,9,17,.90)"; g.shadowColor = "rgba(5,9,17,.8)"; g.shadowBlur = 18; put.forEach((p) => g.strokeText(...p));
      g.shadowBlur = 0; g.shadowColor = "transparent"; g.fillStyle = "#FFFFFF"; put.forEach((p) => g.fillText(...p)); g.restore();
    }

    // ---- many measures: a grid of small charts, and the same lines on one axis ----------------------------------------------------------
    const ALL = (C.series || sample(35, { from: AX.from, turn: TURN, to: AX.to })).map((p) => { const max = Math.max(...p.map((q) => q[1])) || 1, n = p.filter((q) => q[0] >= AX.from).map((q) => [q[0], q[1] / max]); return { p: n, g: n.filter((q) => q[0] >= AX.grid), now: n[n.length - 1][0] >= TURN }; });
    const COLS = 6, ROWS = Math.max(2, Math.ceil((ALL.length + 1) / COLS)), GX = 148.5, GW = 121.5, GY = (FLOOR - 654) / (ROWS - 1), GH = Math.min(GY * 0.74, 110);
    const cell = (i) => [X0 + (i % COLS) * GX, 654 + Math.floor(i / COLS) * GY], HOME = cell(ALL.length); // the place after the last chart is the figure's
    /** Stroke colour along a line whose grid start is at xa and whose end is at xb. old = strength of the years before the turn. */
    function ink(xa, xb, lit = 0, old = 1) {
      const q = g.createLinearGradient(xa, 0, Math.max(xb, xa + 1), 0), span = AX.to - AX.grid;
      for (const y of [AX.grid - TURN, -8, -6, -4, -2, -1, -0.6, -0.05, 0.1, 0.55, AX.to - TURN]) { const k = (y + TURN - AX.grid) / span; if (k >= 0 && k <= 1) q.addColorStop(k, css(hue(y, lit), lerp(old, 1, clamp((y + 1) / 0.9)))); }
      return q;
    }
    const bases = (a, open = () => 1) => { g.fillStyle = `rgba(120,165,215,${0.34 * a})`; for (let i = 0; i <= ALL.length; i++) { const [x, y] = cell(i); g.fillRect(x, y + 4, GW * open(i), 2); } };
    /** morph 0 = every curve in its place on the grid, 1 = all on one axis. grow = height of the y axis. */
    function wallLines(x0, x1, base, h, { w = 2.6, u = AX.to, cam = (p) => p, morph = 1, grow = 1, old = 1 } = {}) {
      const all = ALL.map((q, i) => {
        const [gx, gy] = cell(i), k = ease(clamp(morph * 1.5 - 0.5 * hash(i, 9)));
        const X = (m) => lerp(gx + clamp((m - AX.grid) / (AX.to - AX.grid)) * GW, lerp(x0, x1, (m - AX.from) / (AX.to - AX.from)), k);
        const pts = upTo(q.p, u).map((v) => cam([X(v[0]), lerp(gy - (v[0] < AX.grid ? 0 : v[1]) * GH, base - v[1] * h * grow, k)]));
        return { pts, color: ink(cam([X(AX.grid), 0])[0], cam([X(AX.to), 0])[0], q.now ? 1 - k : 0, old), end: 1 - k, now: q.now };
      });
      g.save(); g.globalAlpha *= 0.24; blurred(8, () => all.forEach((q) => trace(q.pts, { w: w + 6, color: q.color }))); g.restore();
      all.forEach((q) => { trace(q.pts, { w, casing: old < 1 ? 0 : 1.6, color: q.color }); if (q.end > 0.01 && q.pts.length) { const e = q.pts[q.pts.length - 1]; g.save(); g.globalAlpha *= q.end; dot(e[0], e[1], 7, q.now ? "#FFFFFF" : ICE); g.restore(); } });
    }

    // ---- the speaker: the picture always reaches the left, right and bottom edge ----------------------------------------------------------
    /** crop.s = scale (1 or more), crop.y = where the top of the 9:16 picture sits on the stage. */
    function speaker(b, t, top) {
      const src = photo[b.photo], im = typeof src === "function" ? src(t) : src; if (!im) return;
      const { s = 1, y = 0 } = b.crop || {}, k = Math.max(1, s) * (1 + 0.025 * clamp((t - b.in) / (b.out - b.in))), w = W * k, h = H * k;
      g.save(); g.beginPath(); g.rect(0, top, W, H - top); g.clip(); if (!(im instanceof HTMLCanvasElement)) g.filter = grade;
      g.drawImage(im, 540 - w / 2, Math.min(top, y - (h - H * Math.max(1, s)) * 0.35), w, h); g.filter = "none";
      const q = g.createLinearGradient(0, H, 0, 1280); q.addColorStop(0, "rgba(5,9,17,.55)"); q.addColorStop(1, "rgba(5,9,17,0)"); g.fillStyle = q; g.fillRect(0, top, W, H - top); g.restore();
      caption(t, top ? 1486 : 1470);
    }

    // ---- one curve ---------------------------------------------------------------------------------------------------------------------------
    const peak = (id) => Math.max(...D[id].map((q) => q[1]));
    const plot = (id, top, u, a = D[id][0][0]) => { const p = D[id], z = p[p.length - 1][0], max = peak(id); return upTo(p, u).map((q) => [lerp(XP, X1, (q[0] - a) / (z - a)), FLOOR - q[1] / max * (FLOOR - top) - 3, q[0]]); };
    const level = (id, top, [v, str, x0, x1], a = 1) => { const y = FLOOR - v / peak(id) * (FLOOR - top); g.save(); g.globalAlpha = a; rule(x0, x1, y); small(str, x0 + 2, y - 16); g.restore(); };
    const axis = (from, to = String(TURN), a = 1, gold = false) => { small(from, XP, 1378, { a, color: gold ? GOLD : WHITE }); text(to, X1, 1378, 40, { color: GOLD, align: "right", a }); };
    const plotArea = (draw) => { g.save(); g.beginPath(); g.rect(XP - 8, 0, W, FLOOR); g.clip(); draw(); g.restore(); }; // nothing passes left of the plot, where the figure stands
    const ground = () => { rule(0, W, FLOOR); person(MAN_X, FLOOR, 86); };

    /** The wall and its camera. push 0 = whole wall, 1 = close on the figure while the turn leaves through the top of the frame.
     *  The camera stretches height far more than width, so the figure keeps its place at the left. go = the light of the next year. */
    function wall(t, { push = 0, grow = 1, morph = 1, go = 0, clear = 0 }) {
      const z = Math.exp(lerp(0, Math.log(3.4), push)), man = lerp(MAN_X, 104, push), cam = ([x, y]) => [man + (x - MAN_X) * lerp(1, 1.04, push), FLOOR + (y - FLOOR) * z];
      const flat = clamp((clamp((1 - grow) / 0.98) - 0.9) * 10);
      field(t, { calm: 0.42, plume: go > 0.01 ? core(560, 950, 310 * go, [0, 590, 1080, 1290]) : null });
      if (morph < 1) bases(1 - clamp(morph * 3));
      const draw = () => wallLines(XP, X1, FLOOR - 2, 610, { cam, morph, grow, w: lerp(lerp(5, 2.8, morph), 4, push), old: lerp(1, 0.06, push) });
      if (flat < 0.999) { g.save(); g.globalAlpha = 1 - flat; if (clear) behind([[0, -100, 1080, 720]], draw, 1 - clear); else if (push > 0.02) behind([[0, 200, 660, 720]], draw, 1 - push); else draw(); g.restore(); }
      rule(0, W, FLOOR); if (flat) flatLine(FLOOR, flat);
      person(lerp(HOME[0] + 60, man, ease(morph)), FLOOR, 74 * z);
    }

    const DRAW = {
      /** Title and all curves in a band on top, speaker below. { title, size, clear, photo, crop, reach: [start, turn, end] } */
      split(b, t, s) {
        const size = b.size || 128, [r0, r1, r2] = b.reach || [0, 0.7, 1.2], u = s < r1 ? lerp(TURN - 7, TURN - 0.08, clamp((s - r0) / (r1 - r0))) : lerp(TURN - 0.08, AX.to, ramp(s, r1, r2));
        const band = (u, w) => wallLines(XP, 1026, LINE - 2, 318, { u, w });
        field(t, { cw: 27, ch: 30, h: BAND, calm: 0.42 }); sweep(s, BAND);
        behind([[0, 200, b.clear || 800, 286 + b.title.length * size]], () => { if (s < r2) { g.save(); g.globalAlpha = 0.2; band(TURN - 0.08, 2); g.restore(); } band(u, 2.8); });
        rule(0, W, LINE); person(MAN_X, LINE, 62); stack(b.title, size); speaker(b, t, BAND);
      },
      /** One curve. { data, top, label, from, draw: [[s, year], ...], reads: [[s, number lines, notes], ...], levels: [[value, text, x0, x1, s], ...],
       *  dive: { from, label, end, at: [s0, s1] } } dive = the camera moves into the last stretch of the same curve */
      chart(b, t, s) {
        const a = D[b.data][0][0], k = b.dive ? ramp(s, ...b.dive.at) : 0, pts = plot(b.data, b.top, keys(s, b.draw), b.dive ? lerp(a, b.dive.from, k) : a), read = current(s, b.reads);
        field(t); sweep(s); plotArea(() => under(pts, lerp(1, 1.5, k)));
        (b.levels || []).forEach((q) => level(b.data, b.top, q, ramp(s, q[4] || 0, (q[4] || 0) + 0.16)));
        plotArea(() => { hero(pts, lerp(8, 13, k)); pen(pts, lerp(1, 1.35, k)); }); ground();
        if (k < 0.5) axis(b.from, undefined, 1 - k * 2); else axis(b.dive.label, b.dive.end, k * 2 - 1, true);
        block(read[1], b.label, read[2]); caption(t, 1470);
      },
      /** Several curves in quick cuts. The earlier ones stay as faint traces. { cards: [{ at, data, top, from, label, num, notes }, ...] } */
      montage(b, t, s) {
        let n = b.cards.length - 1; while (n && s < b.cards[n].at) n--;
        const q = b.cards[n], p = D[q.data], next = (b.cards[n + 1] || { at: b.out - b.in }).at, pts = plot(q.data, q.top, lerp(p[0][0], p[p.length - 1][0], lerp(0.25, 1, ramp(s, q.at - 0.08, q.at + Math.min(0.42, 0.6 * (next - q.at))))));
        field(t); sweep(s); b.cards.slice(0, n).forEach((m) => trace(plot(m.data, m.top, 1e9), { w: 3, a: 0.13, color: "#3EA6E4" }));
        plotArea(() => { under(pts); hero(pts); pen(pts); }); ground(); axis(q.from); block(q.num, q.label, q.notes); caption(t, 1470);
      },
      /** Speaker, full frame. { photo, crop } */
      speaker(b, t) { speaker(b, t, 0); },
      /** Every measure as its own small chart. { heads: [[s, title, line under it], ...], draw: [[s, year], ...], legend } */
      grid(b, t, s) {
        const u = keys(s, b.draw), now = clamp((u - TURN) / 0.7), open = (i) => ramp(s, 0.3 * hash(i, 9) - 0.2, 0.3 * hash(i, 9) + 0.1), head = current(s, b.heads);
        field(t, { cw: 27, ch: 30, calm: 0.26 }); bases(1, open);
        const list = ALL.map((q, i) => { const [x, y] = cell(i), lit = q.now ? now : 0; return { i, lit, p: upTo(q.g, u).map((v) => [x + (v[0] - AX.grid) / (AX.to - AX.grid) * GW, y - v[1] * GH]), color: ink(x, x + GW, lit), tip: css(hue(Math.min(u, AX.to) - TURN, lit)) }; }).filter((q) => q.p.length);
        g.save(); g.globalAlpha = 0.45; blurred(8, () => list.forEach((q) => trace(q.p, { w: 10, a: lerp(0.5, 1, q.lit), color: q.color }))); g.restore();
        list.forEach((q) => { trace(q.p, { w: 5, casing: 2, color: q.color }); const e = q.p[q.p.length - 1]; dot(e[0], e[1], lerp(6, 7.5, q.lit) * open(q.i), q.lit ? "#FFFFFF" : q.tip); });
        if (b.legend) small(b.legend, X0, 1378, { a: now }); person(HOME[0] + 60, HOME[1], 74);
        stack([head[1]], 156); if (head[2]) text(head[2], X0, 490, 44); caption(t, 1470);
      },
      /** The small charts fly onto one axis, then the camera goes to the figure. { morph: [s0, s1], push: [s0, s1], titles: [[s0, s1, lines, size, [s of each line]], ...], legend } */
      wall(b, t, s) {
        wall(t, { push: ramp(s, ...b.push), morph: ramp(s, ...b.morph) });
        b.titles.forEach(([a, z, l, size, at]) => { if (s >= a && s < z) stack(l, size, { t: s, at }); });
        if (b.legend) small(b.legend, X0, 1378, { a: ramp(s, b.morph[1] - 0.2, b.morph[1]) * (1 - ramp(s, b.push[0], b.push[0] + 0.2)) }); caption(t, 1470);
      },
      /** The y axis grows and the whole wall drops into one line. { title, size, at, times: 50, drop: [s0, s1], legend } */
      flat(b, t, s) {
        const [a, z] = b.drop; wall(t, { push: 1 - ramp(s, 0, a + (z - a) * 0.6), grow: Math.exp(lerp(0, -Math.log(b.times || 50), ramp(s, a, z))), clear: ramp(s, -0.02, 0.1) });
        stack(b.title, b.size || 140, { t: s, at: b.at }); if (b.legend) small(b.legend, X0, 1378, { a: ramp(s, z - 0.2, z) }); caption(t, 1470);
      },
      /** The next year: no curve, only light behind the glass. { title, size } */
      horizon(b, t, s) { wall(t, { grow: 0.02, go: ramp(s, -0.25, 0.6) * (1 + 0.03 * Math.sin(s * 3)) }); stack(b.title, b.size || 420, { track: -0.06 }); caption(t, 1470); },
      /** Closing split: the flat line and the light on top, speaker below. { title, size, note, photo, crop } */
      end(b, t, s) {
        const size = b.size || 230;
        field(t, { cw: 27, ch: 30, h: BAND, calm: 0.42, plume: core(840, 355, lerp(132, 150, ramp(s, 0, 1.4)), [580, 50, 1080, 598]) });
        stack(b.title, size, { track: -0.055 }); if (b.note) text(b.note, X0, 286 + CAP * size + 60, 46); flatLine(LINE); person(MAN_X, LINE, 62); speaker(b, t, BAND);
      },
    };

    function render(t) {
      t = clamp(t, 0, END - 0.001); const b = BEATS.find((q) => t >= q.in && t < q.out) || BEATS[BEATS.length - 1];
      g = main; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.filter = "none"; g.fillStyle = NIGHT; g.fillRect(0, 0, W, H);
      DRAW[b.type](b, t, t - b.in);
    }
    return { ready, render, duration: END, beats: BEATS, lines };
  }

  /** Wire a reel to a paused GSAP timeline, to HyperFrames' hf-seek event and to the first frame. One empty tween per beat, so a
   *  timeline view shows the cuts. */
  function mount(id, reel) {
    const tl = gsap.timeline({ paused: true }), mark = {}; let loaded = false;
    const draw = () => { if (loaded) reel.render(tl.time()); };
    reel.beats.forEach((b, i) => { mark["b" + i] = 0; tl.to(mark, { ["b" + i]: 1, duration: b.out - b.in, ease: "none" }, b.in); });
    tl.eventCallback("onUpdate", draw);
    const first = reel.ready.then(() => { loaded = true; draw(); });
    window.addEventListener("hf-seek", (e) => { const d = e.detail || {}, job = first.then(() => reel.render(d.time ?? tl.time())); if (d.waitUntil) d.waitUntil(job); });
    window.__hf = window.__hf || {}; window.__hf.buildReady = window.__hf.buildReady || {}; window.__hf.buildReady[id] = first;
    window.__timelines = window.__timelines || {}; window.__timelines[id] = tl;
    return tl;
  }
  window.OpticalRadar = { create, mount, sample };
})();
