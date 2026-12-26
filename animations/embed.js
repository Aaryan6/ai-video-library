/* Library live player: plays a HyperFrames composition straight from its index.html (no MP4, no server).
   Adapted from theaimd/studio/player.js, without the transport bar, for embedding in an <iframe>.
   Hash params: #a=<start s>&b=<end s>   loop only that stretch (default: whole composition)
                &play=0                   start paused     &sound=1   start with sound
   Parent page control: postMessage({hfp:"play"|"pause"|"mute"|"unmute"|"seek", t})
   Tells the parent: {hfp:"ready", duration, a, b} and {hfp:"time", t} */
(() => {
  const root = document.querySelector("[data-composition-id]");
  if (!root) return console.warn("[embed] no [data-composition-id] root");
  const compId = root.dataset.compositionId;
  const W = +root.dataset.width || 1080, H = +root.dataset.height || 1920;
  root.style.width = W + "px"; root.style.height = H + "px";

  const q = Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
  const css = document.createElement("style");
  css.textContent = `html,body{margin:0!important;height:100%;overflow:hidden!important;background:#000!important}
    #lv-stage{position:fixed;left:0;top:0;transform-origin:0 0;overflow:hidden}`;
  document.head.appendChild(css);
  const stage = document.createElement("div");
  stage.id = "lv-stage"; stage.style.width = W + "px"; stage.style.height = H + "px";
  root.parentNode.insertBefore(stage, root); stage.appendChild(root);
  const fit = () => {
    const s = (q.fit === "cover" ? Math.max : Math.min)(innerWidth / W, innerHeight / H);
    stage.style.transform = `scale(${s})`;
    stage.style.left = Math.round((innerWidth - W * s) / 2) + "px";
    stage.style.top = Math.round((innerHeight - H * s) / 2) + "px";
  };
  addEventListener("resize", fit); fit();

  const num = (v, d) => (v === undefined || v === "" || isNaN(+v) ? d : +v);
  const timed = [...root.querySelectorAll("[data-start]")]
    .filter((el) => !el.hasAttribute("data-composition-id"))
    .map((el) => {
      const tag = el.tagName, media = tag === "AUDIO" || tag === "VIDEO";
      if (media) {
        el.preload = "metadata"; el.pause(); el.removeAttribute("autoplay");
        if (tag === "VIDEO") el.addEventListener("error", () => { el.style.opacity = "0"; }, { once: true });
      }
      return {
        el, media, tag,
        start: num(el.dataset.start, 0),
        dur: el.dataset.duration !== undefined ? num(el.dataset.duration, Infinity) : (tag === "IMG" ? 3 : Infinity),
        ms: num(el.dataset.mediaStart, 0), pr: num(el.dataset.playbackRate, 1),
        vol: Math.max(0, Math.min(1, num(el.dataset.volume, 1))), hidden: el.hasAttribute("data-hidden"),
      };
    });
  timed.filter((m) => m.media && m.dur === Infinity).forEach((m) => {
    const set = () => { if (isFinite(m.el.duration)) m.dur = (m.el.duration - m.ms) / m.pr; };
    m.el.addEventListener("loadedmetadata", set); set();
  });

  let tl = null, dur = num(root.dataset.duration, 0), t = 0, playing = false, muted = q.sound !== "1", last = 0, lastSeek = -1;
  let A = 0, B = 0;
  const syncMedia = () => {
    for (const m of timed) {
      const inWin = !m.hidden && t >= m.start && t < m.start + m.dur;
      if (m.tag !== "AUDIO") m.el.style.visibility = inWin ? "" : "hidden";
      if (!m.media) continue;
      const el = m.el;
      if (!inWin) { if (!el.paused) el.pause(); continue; }
      const local = (t - m.start) * m.pr + m.ms;
      el.volume = m.vol; el.muted = muted;
      if (playing) {
        el.playbackRate = m.pr;
        if (el.paused) { el.currentTime = local; el.play().catch(() => {}); }
        else if (Math.abs(el.currentTime - local) > 0.25) el.currentTime = local;
      } else {
        if (!el.paused) el.pause();
        if (Math.abs(el.currentTime - local) > 0.02) el.currentTime = local;
      }
    }
  };
  const draw = () => { if (tl && t !== lastSeek) { tl.seek(t, false); lastSeek = t; } syncMedia(); };
  const post = (m) => { try { parent !== window && parent.postMessage(Object.assign({ hfp: "" }, m), "*"); } catch {} };
  let lastPost = 0;
  const loop = (now) => {
    if (playing) {
      t += (now - last) / 1000;
      if (t >= B) { t = A; for (const m of timed) if (m.media && !m.el.paused) m.el.pause(); }
      if (now - lastPost > 50) { post({ hfp: "time", t }); lastPost = now; }
    }
    last = now; draw(); requestAnimationFrame(loop);
  };
  const play = () => { if (!tl) return; playing = true; last = performance.now(); post({ hfp: "state", playing: true, t }); };
  const pause = () => { playing = false; for (const m of timed) if (m.media && !m.el.paused) m.el.pause(); post({ hfp: "state", playing: false, t }); };
  const seek = (s) => { t = Math.max(0, Math.min(dur, s)); if (playing) for (const m of timed) if (m.media) m.el.pause(); draw(); post({ hfp: "time", t }); };
  const setMuted = (v) => { muted = v; draw(); };
  stage.onclick = () => (playing ? pause() : play());
  addEventListener("message", (e) => {
    const d = e.data || {};
    if (d.hfp === "play") play(); else if (d.hfp === "pause") pause();
    else if (d.hfp === "mute") setMuted(true); else if (d.hfp === "unmute") setMuted(false);
    else if (d.hfp === "seek") seek(+d.t || 0);
  });

  const started = performance.now();
  const wait = () => {
    const found = (window.__timelines || {})[compId];
    if (found) {
      tl = found; tl.pause();
      if (!dur) dur = tl.duration();
      A = Math.max(0, num(q.a, 0)); B = Math.min(dur, num(q.b, dur)); if (B <= A) B = dur;
      t = A; tl.seek(0.001, false); tl.seek(t, false); lastSeek = t;
      window.hfp = { play, pause, seek, setMuted, get t() { return t; }, get duration() { return dur; } };
      document.documentElement.dataset.hfpReady = "1";
      post({ hfp: "ready", duration: dur, a: A, b: B });
      if (q.play !== "0") play();
      requestAnimationFrame(loop);
      return;
    }
    if (performance.now() - started > 15000) return post({ hfp: "error", msg: "no timeline" });
    setTimeout(wait, 50);
  };
  wait();
})();
