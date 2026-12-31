/* Timecode helpers: the camera, words in the room, the word tunnel and the iris rings.
   Everything is driven by a paused GSAP timeline, so a frame depends only on its time. No clock, no random numbers. */
(function () {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* Camera on a 1080x1920 photo: zoom s, put photo point (px, py) at screen point (x, y). Never shows past the edge of the photo. */
  const cam = (s, px, py, x, y) => ({ scale: s, x: clamp(x - px * s, 1080 - 1080 * s, 0), y: clamp(y - py * s, 1920 - 1920 * s, 0) });

  /* keys: [[time, props, ease into this key], ...]. Props that are left out carry over. */
  const path = (tl, el, keys) => {
    let p = { ...keys[0][1] };
    tl.set(el, p, keys[0][0]);
    for (let i = 1; i < keys.length; i++) {
      const n = { ...p, ...keys[i][1] };
      tl.fromTo(el, p, { ...n, duration: keys[i][0] - keys[i - 1][0], ease: keys[i][2] || "none", immediateRender: false }, keys[i - 1][0]);
      p = n;
    }
    return tl;
  };

  /* Same as path(), for a plain number that a function draws. keys: [[time, value, ease], ...] */
  const drive = (tl, keys, draw) => {
    const o = { _v: keys[0][1], get v() { return this._v; }, set v(n) { this._v = n; draw(n); } };
    draw(o._v);
    for (let i = 1; i < keys.length; i++)
      tl.fromTo(o, { v: keys[i - 1][1] }, { v: keys[i][1], duration: keys[i][0] - keys[i - 1][0], ease: keys[i][2] || "none", immediateRender: false }, keys[i - 1][0]);
    return tl;
  };

  /* Two layers of one photo. The cut-out always moves more than the room, which is what makes the depth.
     keys: [[time, [zoom, x, y], ease], ...], (px, py) is the point of the photo the camera holds. */
  const sandwich = (tl, room, front, px, py, keys, lift = 0.07) => {
    path(tl, room, keys.map(([t, v, e]) => [t, cam(v[0], px, py, v[1], v[2]), e]));
    path(tl, front, keys.map(([t, v, e]) => [t, cam(1 + (v[0] - 1) * 1.16 + lift, px, py, v[1], v[2]), e]));
    return tl;
  };

  /* The frame jolts when something heavy lands. */
  const knock = (tl, el, t, y = 22, r = 0.5) =>
    tl.fromTo(el, { y: 0, rotation: 0, scale: 1 }, { y, rotation: r, scale: 1.018, duration: 0.045, ease: "none", immediateRender: false }, t)
      .to(el, { y: 0, rotation: 0, scale: 1, duration: 0.3, ease: "elastic.out(1,.45)" }, t + 0.045);

  /* Glass flies in from depth, then drifts. pose = { rotationY, rotationX } while it is held. */
  const glide = (tl, el, t, end, pose = {}) => {
    const B = { rotationY: -7, rotationX: 3, z: 0, y: 0, ...pose };
    return path(tl, el, [[0, { ...B, z: -520, y: B.y + 240, rotationY: B.rotationY * 3.4, autoAlpha: 0 }], [t, {}], [t + 0.05, { autoAlpha: 1 }], [t + 0.38, B, "expo.out"],
      [end, { ...B, rotationY: B.rotationY * -0.55, rotationX: B.rotationX * 0.3, y: B.y - 10, z: 24 }]]);
  };

  /* Soft circular wipe of a scene around (x, y). keys: [[time, radius, ease], ...] */
  const wipe = (tl, el, x, y, keys) => drive(tl, keys, (r) => {
    el.style.webkitMaskImage = el.style.maskImage = r > 2400 ? "none" : `radial-gradient(circle at ${x}px ${y}px, #000 ${Math.max(0, r - 190)}px, transparent ${Math.max(1, r)}px)`;
  });

  /* Words standing in the room. lines: [{ text, x, y, w, h, blur }], in photo pixels. The word is fitted to w and its capitals are stretched to h. */
  const roomWords = (host, lines, cls = "tc-ink") => {
    const els = lines.map((l) => {
      const d = document.createElement("div");
      d.className = "tc-room-line " + cls;
      d.style.cssText = `left:${l.x}px;top:${l.y}px;width:${l.w}px;height:${l.h}px;${l.color ? `color:${l.color};` : ""}`;
      const s = document.createElement("span");
      s.textContent = l.text;
      if (l.blur) s.style.filter = `blur(${l.blur}px)`;
      d.appendChild(s); host.appendChild(d);
      return d;
    });
    const CAP = 0.686, TOP = 0.157;   // Archivo capitals: height, and the space above them at line-height 1
    const fit = () => els.forEach((d, i) => {
      const s = d.firstChild, l = lines[i];
      s.style.transform = "none"; s.style.fontSize = "200px";
      const size = 200 * l.w / (s.offsetWidth - 7), k = l.h / (size * CAP);
      s.style.fontSize = size + "px";
      s.style.transform = `translateY(${-size * TOP * k}px) scaleY(${k})`;
    });
    fit();
    return { els, ready: document.fonts.load('800 200px "TC Archivo"').then(fit) };
  };

  /* Word tunnel: a ring of long walls papered with one strip of words. The floor is left open, so the photographed floor shows.
     words: [{ text, color }]. Returns at(distance, turn). One word cell is 760 px long. */
  const tunnel = (host, o) => {
    const c = { x: 540, y: 800, hole: [150, 340], walls: 12, open: [5, 6, 7], radius: 640, view: 720, ...o };
    const CW = 760, P = CW * c.words.length, L = P * Math.ceil(6840 / P), H = 2 * c.radius * Math.tan(Math.PI / c.walls) + 2;
    const mask = `radial-gradient(circle at ${c.x}px ${c.y}px, transparent ${c.hole[0]}px, rgba(0,0,0,.55) ${(c.hole[0] + c.hole[1]) / 2}px, #000 ${c.hole[1]}px)`;
    host.classList.add("tc-tunnel");
    host.style.webkitMaskImage = host.style.maskImage = mask;
    host.innerHTML = `<div class="tc-tunnel-view" style="perspective:${c.view}px;perspective-origin:${c.x}px ${c.y}px"><div class="tc-tunnel-ring" style="transform-origin:${c.x}px ${c.y}px"></div></div>`;
    const ring = host.querySelector(".tc-tunnel-ring"), walls = [];
    for (let i = 0; i < c.walls; i++) {
      if (c.open.includes(i)) continue;
      const a = 360 / c.walls * i, dim = 0.45 * (1 - Math.abs(Math.cos(a * Math.PI / 180))) * 0.8, w = document.createElement("div");
      w.className = "tc-tunnel-wall";
      // scaleY(-1) comes after the turns, or every word is mirrored
      w.style.cssText = `left:${c.x - L / 2}px;top:${c.y - H / 2}px;width:${L}px;height:${H}px;transform:rotateZ(${a}deg) translate3d(0,${-c.radius}px,${-L / 2 + 500 + P / 2}px) rotateX(90deg) rotateZ(${a > 180 || a === 0 ? -90 : 90}deg) scaleY(-1)`;
      w.dataset.dim = dim.toFixed(3);
      ring.appendChild(w); walls.push(w);
    }
    // The strip is drawn once, each word stretched to fill its cell
    const ready = document.fonts.load('400 300px "TC Anton"').then(() => {
      const cv = document.createElement("canvas"), g = cv.getContext("2d"), CH = 400;
      cv.width = P; cv.height = CH;
      c.words.forEach((w, i) => {
        g.setTransform(1, 0, 0, 1, i * CW, 0);
        g.fillStyle = "rgba(14,5,12,.86)"; g.fillRect(0, 0, CW, CH);
        g.strokeStyle = "#030408"; g.lineWidth = 7; g.strokeRect(3.5, 3.5, CW - 7, CH - 7);
        g.font = '400 300px "TC Anton"';
        const m = g.measureText(w.text), wide = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, high = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
        const sx = (CW - 56) / wide, sy = (CH - 48) / high;
        g.setTransform(sx, 0, 0, sy, i * CW + 28 + m.actualBoundingBoxLeft * sx, 24 + m.actualBoundingBoxAscent * sy);
        g.fillStyle = w.color; g.shadowColor = w.color; g.shadowBlur = 26; g.globalAlpha = 0.55; g.fillText(w.text, 0, 0);
        g.shadowBlur = 0; g.globalAlpha = 1; g.fillText(w.text, 0, 0);
      });
      const url = cv.toDataURL("image/png");
      walls.forEach((w) => {
        w.style.backgroundImage = `linear-gradient(rgba(3,4,9,${w.dataset.dim}), rgba(3,4,9,${w.dataset.dim})), url(${url})`;
        w.style.backgroundSize = `auto, ${P}px 100%`;
      });
    });
    const at = (v, turn = 0) => { ring.style.transform = `translateZ(${((v % P) + P) % P - P / 2}px) rotateZ(${turn}deg)`; };
    at(0, 0);
    return { at, ready };
  };

  /* Two true-scale rings round an iris. One tick is one unit and both rings use the same step, so the filled arc is the amount.
     o: { r: iris radius, max, a: { value, color, r, len }, b: {...} }. Returns show(n): draw the first n units of both. */
  const rings = (host, o) => {
    const line = (i, r, len, color, w, cls) => {
      const a = (i / o.max * 360 - 90) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      return `<line class="${cls}" x1="${(c * r).toFixed(1)}" y1="${(s * r).toFixed(1)}" x2="${(c * (r + len)).toFixed(1)}" y2="${(s * (r + len)).toFixed(1)}" stroke="${color}" stroke-width="${w}"/>`;
    };
    const set = (k, cls) => Array.from({ length: k.value }, (_, i) => line(i, k.r, k.len, k.color, k.width || 5, cls)).join("");
    const ghost = (k) => Array.from({ length: o.max }, (_, i) => line(i, k.r, k.len, "#bfeaff", 1.4, "g")).join("");
    const r = o.r, W = r * 0.93;
    host.classList.add("tc-iris");
    host.innerHTML = `<svg viewBox="-500 -500 1000 1000" fill="none">
      <g opacity=".2">${ghost(o.a)}${ghost(o.b)}</g>
      <g data-turn="1"><circle r="${r * 0.8}" stroke="#7fe3ff" stroke-width="1.6" stroke-dasharray="3 9" opacity=".8"/></g>
      <g data-turn="-1"><circle r="${r * 0.62}" stroke="#7fe3ff" stroke-width="2" stroke-dasharray="${r * 1.1} ${r * 0.4} ${r * 0.24} ${r * 0.3}" opacity=".6"/></g>
      <g style="filter:drop-shadow(0 0 7px rgba(56,189,248,.8))">${set(o.a, "ta")}</g>
      <g style="filter:drop-shadow(0 0 8px rgba(239,35,60,.8))">${set(o.b, "tb")}</g></svg>
      <i class="tc-scan" style="left:${-W}px;top:0;width:${W * 2}px"></i>`;
    const ta = [...host.querySelectorAll(".ta")], tb = [...host.querySelectorAll(".tb")];
    const show = (n) => [ta, tb].forEach((t) => t.forEach((e, i) => { e.style.opacity = clamp(n - i, 0, 1); }));
    show(0);
    return {
      show,
      /* rings turn and the scan line sweeps, from t0 to t1. For a loop use an even number of sweeps and a turn of 360. */
      live: (tl, t0, t1, sweeps = 2, turn = 90) => {
        host.querySelectorAll("[data-turn]").forEach((g) => tl.fromTo(g, { rotation: 0, svgOrigin: "0 0" }, { rotation: turn * g.dataset.turn, svgOrigin: "0 0", duration: t1 - t0, ease: "none", immediateRender: false }, t0));
        const s = host.querySelector(".tc-scan"), d = (t1 - t0) / sweeps, y = r * 0.72;
        for (let i = 0; i < sweeps; i++) tl.fromTo(s, { y: i % 2 ? y : -y }, { y: i % 2 ? -y : y, duration: d, ease: "sine.inOut", immediateRender: false }, t0 + i * d);
        gsap.set(s, { y: -y });
      },
    };
  };

  /* "a *b* c" to text with a highlight behind b. "~b~" gives the cyan one. */
  const mark = (s) => s.replace(/\*([^*]+)\*/g, '<span class="tc-hl"><i></i><b>$1</b></span>').replace(/~([^~]+)~/g, '<span class="tc-hl is-cyan"><i></i><b>$1</b></span>');
  const reticles = '<i class="tc-ret a"></i><i class="tc-ret b"></i><i class="tc-ret c"></i><i class="tc-ret d"></i>';

  window.Timecode = { cam, path, drive, sandwich, knock, glide, wipe, roomWords, tunnel, rings, mark, reticles };
})();
