/* Dark Clay: one lump of clay in a dark room keeps turning into the next thing. Drawn with WebGL2, 1920x1080.

   DC.run(stageElement, timeline, CONFIG).then(() => { window.__timelines["your-id"] = timeline; });

   CONFIG.duration  seconds
   CONFIG.beat      seconds per beat. 60 / 110 by default. ALL TIMES BELOW ARE IN BEATS
   CONFIG.colors    change any of: black night wine pine plum (grounds), lump white red yellow tan steel ink chip grey ball
   CONFIG.scenes    [{ at, type, ground, ... }]  at: beat the scene starts on. The last beat of a scene pulls everything back into the lump.
                    If the first scene starts at 1, the lump falls in during the first beat.

   type "name"    word, line (small line below)                    the lump bursts into the letters. 2 to 9 letters
                  claim: { text, by, at: 3 }                        a slab with these words drops on the name and flattens it
                  ask: { text, at: 1.8 }, answer: { text, at: 5.5 } a question under the name, then a slab that squashes it
   type "date"    month, day, year, crush: "2026", crushAt: 5      a calendar page. The digits that differ get squashed by the new ones
   type "chips"   label, count, unit, then: { count, unit, at: 5 } one chip, then a wall of them behind a number
   type "chart"   bars: [{ name, score }], mark: 1, rank: "4th", source: ["line", "line"], rankAt: 6.4
                                                                    3 to 6 bars from zero. mark is the bar the film is about, and it is not the first
   type "bubble"  quote: ["line", "line"], by, print: ["line", "line"], source, printAt: 4
                                                                    a speech bubble, then its small print
   type "balls"   lit: 1, of: 10, words, by, then: { words, stamp, at: 4.4 }     a share, counted in balls
   type "price"   models: [{ name, in: 1, out: 4, mark: true }, ...], unit, currency: "$"   the area of each ball is the price
   type "words"   text, by, color                                   any short line, on a slab

   Words shrink to fit. Long thin lines get soft after about 40 letters. */
(() => {
  const HERE = document.currentScript.src;
  const N = 768, EXT = 1.3, MAXP = 32, FONT = "Dark Clay";
  const COLORS = { black: "#0b0b10", night: "#0a1030", wine: "#2a0810", pine: "#051d17", plum: "#1b0a2a", lump: "#fbf3e4", white: "#fbf3e4", red: "#e5432d", yellow: "#ffcb2e", tan: "#c9a98a", steel: "#8d93a5", ink: "#1b1b22", chip: "#1f6f5c", grey: "#b4b7c6", ball: "#5b5f75" };
  const GROUND = { name: "black", date: "night", chips: "black", chart: "night", bubble: "wine", balls: "plum", price: "pine", words: "night" };

  // ---------- easing and small maths
  const cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mix = (a, b, p) => a + (b - a) * p, pt = (t, a, b) => cl((t - a) / (b - a));
  const out = (p) => 1 - (1 - p) ** 3, inn = (p) => p ** 3, soft = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2), S = Math.sin, PI = Math.PI;
  const el = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.pow(2, -9 * p) * Math.cos(p * 13)), back = (p) => 1 + 2.6 * (p - 1) ** 3 + 1.6 * (p - 1) ** 2;
  const sq = (v) => ({ sx: 1 / Math.sqrt(1 + v), sy: 1 + v }), thud = (b, t, f = 15, d = 5) => (b < t ? 0 : Math.exp(-(b - t) * d) * Math.cos((b - t) * f));
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const mixc = (a, b, p) => { const x = rgb(a), y = rgb(b); return "#" + x.map((v, i) => Math.round(mix(v, y[i], cl(p)) * 255).toString(16).padStart(2, "0")).join(""); };

  // ---------- flat outlines. Each one becomes a distance map, and any map can be squashed into any other
  const SHAPES = (() => {
    const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
    const chip = (x, a, b, s) => { rr(x, a - 0.72 * s, b - 0.72 * s, 1.44 * s, 1.44 * s, 0.16 * s); for (let i = -1; i < 2; i++) { x.fillRect(a + i * 0.42 * s - 0.1 * s, b - 1.02 * s, 0.2 * s, 2.04 * s); x.fillRect(a - 1.02 * s, b + i * 0.42 * s - 0.1 * s, 2.04 * s, 0.2 * s); } };
    return {
      ball: (x) => { x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); },
      bar: (x) => x.fillRect(-0.62, -1.15, 1.24, 2.3),
      slab: (x) => rr(x, -1.15, -0.38, 2.3, 0.76, 0.06),
      strip: (x) => rr(x, -1.15, -0.17, 2.3, 0.34, 0.06),
      page: (x) => rr(x, -1, -1.1, 2, 2.1, 0.12),
      head: (x) => rr(x, -1, -0.3, 2, 0.6, 0.12),
      chip: (x) => chip(x, 0, 0, 1.1),
      chips: (x) => { const P = 2.3 / 9; for (let i = -4; i < 5; i++) for (let j = -4; j < 5; j++) chip(x, i * P, j * P, P * 0.4); },
      bubble: (x) => { rr(x, -1.15, -0.34, 2.3, 0.74, 0.13); x.beginPath(); x.moveTo(-0.72, -0.28); x.lineTo(-0.4, -0.28); x.lineTo(-0.78, -0.56); x.fill(); },
    };
  })();
  const NEED = { name: ["slab", "strip"], date: ["page", "head", "bar"], chips: ["chip", "chips"], chart: ["bar"], bubble: ["bubble"], balls: [], price: [], words: ["slab"] };

  // exact distance to the edge, run in workers so the page stays responsive
  function toField(alpha, N, unit) {
    const f = new Float64Array(N), v = new Int32Array(N), z = new Float64Array(N + 1);
    const line = (a, at, step) => {   // one row or column: distance to the nearest parabola
      let same = true; for (let q = 0, p = at; q < N; q++, p += step) { f[q] = a[p]; if (f[q] !== f[0]) same = false; }
      if (same) return;               // nothing to measure on this line
      let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
      for (let q = 1; q < N; q++) { const fq = f[q] + q * q; let s, r = v[k]; while ((s = (fq - f[r] - r * r) / (2 * (q - r))) <= z[k] && k > 0) r = v[--k]; k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; }
      k = 0; for (let q = 0, p = at; q < N; q++, p += step) { while (z[k + 1] < q) k++; const r = v[k]; a[p] = f[r] + (q - r) * (q - r); }
    };
    const field = (a) => { for (let x = 0; x < N; x++) line(a, x, N); for (let y = 0; y < N; y++) line(a, y * N, 1); };
    const o = new Float64Array(N * N), i = new Float64Array(N * N), r = new Float32Array(N * N);
    for (let k = 0; k < N * N; k++) { const a = alpha[k] / 255; o[k] = a >= 1 ? 0 : a <= 0 ? 1e9 : Math.max(0, 0.5 - a) ** 2; i[k] = a <= 0 ? 0 : a >= 1 ? 1e9 : Math.max(0, a - 0.5) ** 2; }
    field(o); field(i);
    for (let k = 0; k < N * N; k++) r[k] = (Math.sqrt(o[k]) - Math.sqrt(i[k])) * unit;
    return r;
  }
  async function fields(list) {
    const unit = (2 * EXT) / N, res = new Array(list.length), n = Math.min(6, Math.max(1, (navigator.hardwareConcurrency || 4) - 1), list.length); let next = 0;
    try {
      const url = URL.createObjectURL(new Blob([`${toField};onmessage=e=>{const r=toField(e.data.a,${N},${unit});postMessage({i:e.data.i,r},[r.buffer])}`], { type: "text/javascript" }));
      await Promise.all(Array.from({ length: n }, () => new Promise((ok, no) => {
        const w = new Worker(url), go = () => { if (next >= list.length) { w.terminate(); return ok(); } const i = next++; w.postMessage({ i, a: list[i] }); };
        w.onmessage = (e) => { res[e.data.i] = e.data.r; go(); }; w.onerror = (e) => { w.terminate(); no(e); }; go();
      })));
      URL.revokeObjectURL(url);
    } catch { for (let i = 0; i < list.length; i++) if (!res[i]) { res[i] = toField(list[i], N, unit); await new Promise((r) => setTimeout(r)); } }
    return res;
  }

  const FS = `#version 300 es
precision highp float;precision highp sampler2DArray;
uniform sampler2DArray SD;uniform vec4 A[${MAXP}],B[${MAXP}],C[${MAXP}],D[${MAXP}];uniform int n;uniform vec3 cam;uniform float boil;uniform vec3 g0,g1;uniform vec4 sp;uniform vec2 R;out vec4 o;
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+1.),f.x),f.y),f.z);}
float sh(vec2 q,float l){vec2 e=max(abs(q)-${(EXT * 0.985).toFixed(4)},0.);return textureLod(SD,vec3(vec2(q.x,-q.y)/${(2 * EXT).toFixed(3)}+.5,l),0.).r+length(e);}
// the ground is a sheet of clay, and the next colour spreads over it
float ground(vec2 p){if(sp.z<=0.)return 0.;vec2 q=p-sp.xy;float a=atan(q.y,q.x),r=sp.z*(1.+.05*sin(a*5.+sp.w)+.035*sin(a*9.-sp.w*2.)+.02*sin(a*17.));return smoothstep(.16,-.16,length(q)-r);}
// distance, and the colour mixed the way two lumps smear together
float map(vec3 p,out vec3 col,bool wc){
 float g=ground(p.xy),f=p.z-.1*g,d=1e3;col=g0;
 for(int i=0;i<n;i++){
  vec4 a=A[i],b=B[i],c=C[i];vec3 q=p-a.xyz;float bd=length(q.xy)-max(abs(b.x),abs(b.y))*1.75;if(bd>min(d,f)+.35)continue;
  float s=sin(b.z),k=cos(b.z);q.xy=mat2(k,-s,s,k)*q.xy;vec2 u=q.xy/b.xy;float m=min(abs(b.x),abs(b.y));
  float d2=(c.x<=0.?sh(u,a.w):c.x>=1.?sh(u,b.w):mix(sh(u,a.w),sh(u,b.w),c.x))*m;
  float r=c.z;vec2 v=vec2(d2+r,abs(q.z)-c.y+r);float e=min(max(v.x,v.y),0.)+length(max(v,0.))-r;
  e-=.10*c.y*smoothstep(0.,-.35,d2);                       // a clay face is never flat
  float kk=D[i].w,t=clamp(.5+.5*(d-e)/kk,0.,1.);d=mix(d,e,t)-kk*t*(1.-t);if(wc)col=mix(col,D[i].rgb,smoothstep(.35,.65,t));
 }
 float t=clamp(.5+.5*(f-d)/.05,0.,1.);if(wc)col=mix(mix(g0,g1,smoothstep(.45,.55,g)),col,smoothstep(.35,.65,t));return mix(f,d,t)-.05*t*(1.-t);}
float dent(vec3 p){vec3 q=p+vec3(boil*3.7,boil*1.3,0.);return (ns(q*1.7)-.5)*.045+(ns(q*5.)-.5)*.014;}
float mp(vec3 p){vec3 c;return map(p,c,false)+dent(p)*.9;}
void main(){
 vec2 uv=gl_FragCoord.xy/R;vec3 ro=vec3(cam.xy,22.),rd=normalize(vec3((uv-.5)*vec2(16.,9.)/cam.z,-22.));
 float t=(ro.z-2.6)/-rd.z,d=0.;for(int i=0;i<70;i++){d=mp(ro+rd*t);t+=d*.78;if(d<.002||t>24.)break;}
 vec3 p=ro+rd*t,col;map(p,col,true);vec2 e=vec2(.006,-.006);
 vec3 N=normalize(e.xyy*mp(p+e.xyy)+e.yyx*mp(p+e.yyx)+e.yxy*mp(p+e.yxy)+e.xxx*mp(p+e.xxx));
 // fingerprints: curved ridges in patches
 vec3 q=p+vec3(boil*.37,-boil*.21,0.);float pt=smoothstep(.56,.72,ns(q*1.15+4.));vec2 c0=floor(q.xy*.8)+.5+.6*(vec2(h1(vec3(floor(q.xy*.8),1.)),h1(vec3(floor(q.xy*.8),2.)))-.5);float rr=length((q.xy*.8-c0)*vec2(1.,1.35))+.06*ns(q*3.);
 N=normalize(N+.20*pt*cos(rr*120.)*vec3(normalize(q.xy*.8-c0+1e-4),0.)+.07*(vec3(ns(q*34.),ns(q*34.+9.),.5)-.5));
 // one warm lamp upper left, a cool edge lower right, corners that fall away
 vec3 L=normalize(vec3(-.52,.66,.78));float sh=1.,s=.04;for(int i=0;i<26;i++){float h=mp(p+N*.02+L*s);sh=min(sh,h/(s*.16)+.5);s+=clamp(h*.8,.03,.22);if(sh<.02||s>3.2)break;}sh=smoothstep(0.,1.,clamp(sh,0.,1.));
 float ao=0.,sc=1.;for(int i=1;i<6;i++){float h=.07*float(i)*1.6;ao+=(h-mp(p+N*h))*sc;sc*=.72;}ao=clamp(1.-ao*1.15,0.,1.);
 float di=clamp(dot(N,L)*.8+.2,0.,1.),up=smoothstep(.12,.4,p.z);col=col*col;
 vec3 lit=col*(vec3(1.02,.95,.85)*di*sh+vec3(.30,.34,.42)*ao*(.65+.35*N.y)+col*.22*ao);
 vec3 H=normalize(L-rd);lit+=(pow(max(dot(N,H),0.),26.)*.16+pow(max(dot(N,H),0.),6.)*.05)*sh*mix(.35,1.,up);
 float rim=pow(clamp(dot(N,normalize(vec3(.75,-.55,.12))),0.,1.),2.2);lit+=rim*ao*(vec3(.10,.17,.42)*.45*up+col*vec3(.25,.35,.7)*.5);
 lit*=max(0.,1.06-1.15*pow(length((uv-vec2(.47,.54))*vec2(1.15,1.)),2.2));lit=lit/(1.+max(lit-.75,0.)*.55);
 o=vec4(pow(clamp(lit,0.,1.),vec3(.4545))+(h1(vec3(gl_FragCoord.xy,boil))-.5)*.018,1.);}`;
  const VS = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;

  async function run(stage, tl, CONFIG) {
    const COL = { ...COLORS, ...CONFIG.colors }, BEAT = CONFIG.beat || 60 / 110, DUR = CONFIG.duration, SC = CONFIG.scenes;
    const canvas = document.createElement("canvas"); canvas.width = 1920; canvas.height = 1080; canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block"; stage.prepend(canvas);
    const gl = canvas.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    if (!gl) { stage.insertAdjacentHTML("beforeend", '<p style="position:absolute;inset:0;display:grid;place-content:center;color:#fbf3e4;font:600 44px system-ui">This theme needs a browser with WebGL2 and a graphics card.</p>'); tl.to({}, { duration: DUR }); return; }
    addEventListener("pagehide", () => gl.getExtension("WEBGL_lose_context")?.loseContext());

    // no graphics card: the picture would take seconds per frame, so the browser preview stays small
    const info = gl.getExtension("WEBGL_debug_renderer_info"), weak = /swiftshader|llvmpipe|software|basic render/i.test(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "");
    if (weak) console.warn("Dark Clay: this browser is drawing without a graphics card, so it will be very slow. With starters/playwright-ffmpeg/render.py, add --gpu.");

    // compile without blocking the page
    const par = gl.getExtension("KHR_parallel_shader_compile"), P = gl.createProgram(), sh = [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].map(([k, s]) => { const q = gl.createShader(k); gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(P, q); return q; });
    gl.linkProgram(P); gl.flush();

    // ---------- every word and letter the scenes use, drawn once
    await document.fonts.load(`900 100px "${FONT}"`).catch(() => {});
    const ID = {}, DIM = {}, alphas = [], c2 = document.createElement("canvas"); c2.width = c2.height = N; const x = c2.getContext("2d", { willReadFrequently: true });
    const shape = (name, draw) => {
      if (name in ID) return; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, N, N); x.translate(N / 2, N / 2); x.scale(N / 2 / EXT, -N / 2 / EXT); x.fillStyle = "#fff"; draw(x);
      const p = x.getImageData(0, 0, N, N).data, a = new Uint8Array(N * N); for (let k = 0; k < a.length; k++) a[k] = p[k * 4 + 3]; ID[name] = alphas.length; alphas.push(a);
    };
    const T = (s) => "t:" + String(s ?? "").trim();
    const word = (s) => { s = String(s ?? "").trim(); if (!s) return; shape(T(s), (x) => { x.scale(1, -1); x.font = `900 100px "${FONT}", system-ui, sans-serif`; const m = x.measureText(s), l = m.actualBoundingBoxLeft, w = m.actualBoundingBoxRight + l, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, k = Math.min(2.3 / w, 2 / h); DIM[T(s)] = { w: w * k, h: h * k }; x.scale(k, k); x.fillText(s, -w / 2 + l, h / 2 - m.actualBoundingBoxDescent); }); };
    const letters = (s) => [...String(s)].forEach(word), money = (s, v) => (s.currency ?? "$") + v;
    shape("ball", SHAPES.ball);
    for (const s of SC) {
      await new Promise((r) => setTimeout(r));
      for (const k of NEED[s.type] || []) shape(k, SHAPES[k]);
      if (s.type === "name") { letters(s.word); word(s.line); for (const q of [s.claim, s.ask, s.answer]) if (q) { word(q.text); word(q.by); } }
      if (s.type === "date") { word(s.month); word(s.day); letters(s.year || ""); letters(s.crush || ""); }
      if (s.type === "chips") { word(s.label); for (const q of [s, s.then]) if (q) { word(q.count); word(q.unit); } }
      if (s.type === "chart") { s.bars.forEach((q) => { word(q.name); word(q.score); }); word(s.rank); (s.source || []).forEach(word); }
      if (s.type === "bubble") { [...s.quote, ...(s.print || [])].forEach(word); word(s.by); word(s.source); }
      if (s.type === "balls") { word(s.words); word(s.by); if (s.then) { word(s.then.words); word(s.then.stamp); } }
      if (s.type === "price") { s.models.forEach((m) => { word(m.name); word(money(s, m.in)); word(money(s, m.out)); }); word("in"); word("out"); word(s.unit); }
      if (s.type === "words") { word(s.text); word(s.by); }
    }
    const maps = await fields(alphas);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture()); gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.R16F, N, N, maps.length, 0, gl.RED, gl.FLOAT, null); for (let i = 0; i < maps.length; i++) { gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, N, N, 1, gl.RED, gl.FLOAT, maps[i]); if (i % 4 === 3) await new Promise((r) => setTimeout(r)); }
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, a, b);
    if (par) while (!gl.getProgramParameter(P, par.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 16));
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw Error("Dark Clay shader: " + (gl.getShaderInfoLog(sh[1]) || gl.getProgramInfoLog(P)));
    gl.useProgram(P);

    // true while the page plays itself in a browser, false while a renderer drives it
    const inBrowser = () => !window.__renderTl && !!(window.hfp || document.querySelector('script[src*="embed.js"]'));

    // ---------- pieces
    let L = [];
    // hi: this piece grows out of the lump. ho: this piece turns back into the lump
    const put = (o) => { const q = { x: 0, y: 0, z: 0, a: "ball", b: null, m: 0, s: 1, sx: 1, sy: 1, r: 0, h: 0.45, rd: 0.2, c: COL.white, k: 0.05, ...o }; L.push(q); return q; };
    const fit = (s, W, H) => { const d = DIM[T(s)]; return d ? Math.min(W / d.w, H / d.h) : 0; };
    const wide = (s, size) => (DIM[T(s)]?.w || 0) * size;
    // a word that pops in at t0 and is sucked away at t1. Long thin lines are made shallower so they stay crisp
    const say = (b, s, X, y, size, t0, t1, c, o = {}) => { s = String(s ?? "").trim(); if (!s || b < t0) return; const g = el(pt(b, t0, t0 + 1.1)) * (1 - inn(pt(b, t1 - 0.4, t1))); if (g > 0.03) put({ x: X, y: y + (1 - Math.min(1, g)) * -0.5, z: 0.1, a: T(s), s: size * g, ...sq(0.22 * (1 - Math.min(g, 1.4))), h: 0.1 + 0.11 * Math.min(size, 2.4), rd: 0.04 + 0.045 * Math.min(size, 2.4), c, k: 0.03, ...o }); };
    const FINE = { h: 0.2, rd: 0.07 }, NEVER = 1e9;
    // letters side by side, all the same height
    const row = (s, W, H, gap = 0.12) => { const ch = [...s], ws = ch.map((c) => (c === " " ? 0.3 : DIM[T(c)].w / Math.max(DIM[T(c)].h, 1.7))), tot = ws.reduce((a, v) => a + v, 0) + gap * (ch.length - 1), k = Math.min(H, W / tot); let X = (-tot * k) / 2; return ch.map((c, i) => { const q = { c, x: X + (ws[i] * k) / 2, s: c === " " ? 0 : k / Math.max(DIM[T(c)].h, 1.7) }; X += (ws[i] + gap) * k; return q; }).filter((q) => q.c !== " "); };
    const pair = (a, b, W, H1, H2, gap) => { const s1 = fit(a, W, H1), s2 = b ? fit(b, W, H2) : 0, w1 = wide(a, s1), w2 = b ? wide(b, s2) : 0, k = Math.min(1, W / (w1 + w2 + (b ? gap : 0))), t = (w1 + w2 + (b ? gap : 0)) * k; return [{ x: -t / 2 + (w1 * k) / 2, s: s1 * k }, { x: t / 2 - (w2 * k) / 2, s: s2 * k }]; };

    const SCENE = {
      name(s, b, D, cb) {
        const claim = s.claim, ask = s.ask, ans = s.answer, hitAt = claim ? claim.at ?? 3 : NEVER, hit = b >= hitAt, w = thud(b, hitAt, 16, 3.5), y0 = claim ? -0.9 : ask || ans ? 1.35 : s.line ? 0.55 : 0, R = row(s.word, 14.2, 3.15), n = R.length, mid = (n - 1) / 2;
        const aAt = ans ? ans.at ?? 5.5 : NEVER, aHit = b >= aAt, aw = thud(b, aAt, 16, 4);
        R.forEach((l, i) => {
          const d = Math.abs(i - mid) * 0.08, p = pt(b, d, 0.9 + d), q = back(p), mo = soft(cl((p - 0.1) * 1.55)), la = thud(b, 0.86 + d, 15, 5);
          const o = put({ x: l.x * q, y: y0 * q + S(p * PI) * (i % 2 ? 0.9 : -0.5), b: T(l.c), m: mo, s: mix(1.28, l.s, q), ...sq(0.42 * S(p * PI) - 0.26 * la), r: (1 - q) * (i - mid) * -0.8, h: mix(0.95, 0.52, mo), rd: mix(0.9, 0.24, mo), k: 0.05 + 0.45 * S(p * PI), ho: !claim });
          if (hit) { o.sx = 1.25 + 0.05 * (i % 2); o.sy = 0.25 * (1 + 0.4 * w); o.y = -3.5; o.x = l.x * 1.08; o.r = 0; o.h = 0.6; }
          if (aHit) { o.y += 0.16 * Math.abs(aw) * (1 + (i % 2) * 0.6); o.r += 0.035 * aw * (i % 2 ? 1 : -1); }
        });
        if (s.line) say(b, s.line, 0, -2.35, fit(s.line, 11, 0.62), 1.4, NEVER, COL.yellow, FINE);
        if (claim && b >= hitAt - 0.7) {
          const y = hit ? -0.62 + Math.abs(w) * 0.22 * (b > hitAt + 0.1 ? 1 : 0) : mix(7.4, -0.62, inn(pt(b, hitAt - 0.7, hitAt)));
          put({ y, a: "slab", s: 6.3, z: 0.05, h: 0.62, rd: 0.16, c: COL.red, r: -0.012 * w, ho: true }); put({ y: y + (claim.by ? 0.45 : 0), z: 0.66, a: T(claim.text), s: fit(claim.text, 12.5, 1.55), h: 0.2, rd: 0.1, k: 0.02 });
          if (claim.by) put({ y: y - 1.45, z: 0.66, a: T(claim.by), s: fit(claim.by, 9, 0.5), h: 0.13, rd: 0.05, c: COL.yellow, k: 0.02 });
        }
        if (ask) { const z = fit(ask.text, 11.6, 1.15); if (!aHit) say(b, ask.text, 0, -1.75, z, ask.at ?? 1.8, NEVER, COL.yellow, { h: 0.4, rd: 0.16 }); else put({ y: -3.5, z: 0.1, a: T(ask.text), s: z, sx: 1.12, sy: 0.3 * (1 + 0.3 * aw), h: 0.4, rd: 0.1, c: COL.yellow, k: 0.03 }); }
        if (ans && b >= aAt - 0.67) { const y = aHit ? -1.85 + 0.2 * Math.abs(aw) : mix(7.5, -1.85, inn(pt(b, aAt - 0.67, aAt))); put({ y, z: aHit ? 0.05 : 1.2, a: "strip", s: 4.6, sy: 1.75, h: 0.6, rd: 0.16, c: COL.red, r: 0.012 * aw }); put({ y, z: aHit ? 0.64 : 1.79, a: T(ans.text), s: fit(ans.text, 9, 1.35), h: 0.2, rd: 0.09, k: 0.02 }); }
        return [0, 0.3 * thud(cb, hitAt, 34, 4.5) + 0.26 * thud(cb, aAt, 34, 4.5), 0.95 + 0.06 * pt(cb, 0.8, Math.min(D, 8))];
      },
      date(s, b, D, cb) {
        const at = s.crush ? s.crushAt ?? 5 : NEVER, mv = s.year ? soft(pt(b, 2, 2.8)) : 0, hop = s.crush ? Math.abs(S(pt(b, at - 1.9, at - 0.6) * PI * 2)) * 0.4 : 0, X = mix(0, -4.55, mv), z = mix(3.2, 2.75, mv), st = sq(-0.1 * thud(b, at - 1.25, 16, 5) * (hop > 0 || b > at - 1.25 ? 1 : 0)), yr = String(s.year || ""), cr = String(s.crush || "");
        put({ x: X, y: hop, a: "page", s: z, ...st, h: 0.5, rd: 0.16, hi: true, ho: true });
        const k = el(pt(b, 0.45, 1.3)); if (k > 0.03) { put({ x: X, y: hop + 0.74 * z, z: 0.35, a: "head", s: z * k, ...st, h: 0.3, rd: 0.12, c: COL.red, k: 0.02 }); for (const q of [-0.62, 0.62]) put({ x: X + q * z, y: hop + 1.02 * z, z: 0.5, a: "bar", s: k, sx: 0.2, sy: 0.3, h: 0.3, rd: 0.1, c: COL.steel, k: 0.02 }); }
        say(b, s.month, X, hop + 0.64 * z, fit(s.month, 4.6, 0.95) * (z / 3.2), 0.6, NEVER, COL.white, { z: 0.68, h: 0.14 }); say(b, s.day, X, hop - 0.33 * z, fit(s.day, 4.6, 3.1) * (z / 3.2), 1, NEVER, COL.ink, { z: 0.5, h: 0.26 });
        if (yr) {
          const R = row(yr, 7.9, 2.1, 0.2), N2 = row(cr || yr, 7.9, 2.1, 0.2), fl = b >= at, w = thud(b, at, 16, 4), c0 = 3.3;
          R.forEach((l, i) => { const odd = cr && cr[i] !== yr[i]; if (!odd) return say(b, l.c, l.x + c0, 0.1, l.s, 2.3 + i * 0.14, NEVER, COL.white, { h: 0.42, rd: 0.18 }); if (!fl) say(b, l.c, l.x + c0, 0.1, l.s, 2.3 + i * 0.14, NEVER, COL.yellow, { h: 0.42, rd: 0.18 }); else put({ x: l.x + c0, y: -1.5, z: 0.1, a: T(l.c), s: l.s, sx: 1.3, sy: 0.16, h: 0.42, rd: 0.12, c: COL.yellow, k: 0.03 }); });
          if (cr && b >= at - 0.55) N2.forEach((l, i) => { if (cr[i] !== yr[i]) put({ x: l.x + c0, y: fl ? 0.28 + 0.15 * Math.abs(w) : mix(7, 0.3, inn(pt(b, at - 0.55, at))), z: 0.12, a: T(l.c), s: l.s, ...sq(fl ? -0.28 * w : 0.2), h: 0.42, rd: 0.18, c: COL.red, k: 0.03 }); });
        }
        return [0, 0.16 * thud(cb, at, 32, 5), 1 + 0.05 * pt(cb, 0, 2) - 0.07 * soft(pt(cb, 2, 2.8)) + 0.04 * pt(cb, 3, D)];
      },
      chips(s, b, D, cb) {
        const th = s.then, t2 = th ? th.at ?? 5 : NEVER, k = b < 1.3 ? 0 : mix(11.5, 1, soft(pt(b, 1.3, 2.8)));
        if (!k) { put({ a: "chip", s: 2.6 * (1 + 0.05 * thud(b, 0.7, 15, 4)), h: 0.5, rd: 0.16, c: COL.chip, hi: true }); say(b, s.label, 0, 0, fit(s.label || "", 2.9, 1.1), 0.35, 1.7, COL.white, { z: 0.5, h: 0.2 }); }
        else for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const w = 0.5 + 0.5 * S(b * 2.4 + i * 2 + j * 1.3), hot = b > t2 - 0.1; put({ x: i * 5.59 * k, y: j * 5.59 * k, a: "chips", s: 2.43 * k, z: -0.12, h: mix(0.5, 0.26, pt(b, 1.3, 2.7)), rd: 0.12, c: mixc(COL.chip, hot ? COL.red : mixc(COL.chip, "#4ad8b4", 0.45), w * (hot ? 0.55 : 0.6)), k: 0.02, ho: !i && !j }); }
        say(b, s.count, 0, s.unit ? 1.05 : 0, fit(s.count, 12.6, 2.7), 2.6, t2, COL.yellow, { z: 0.3, h: 0.5, rd: 0.2 }); if (s.unit) say(b, s.unit, 0, -1.7, fit(s.unit, 9, 1.5), 3.5, t2, COL.white, { z: 0.3, h: 0.44 });
        if (th) { const [p, q] = pair(String(th.count), th.unit, 12.6, 3.1, 2.3, 0.9); say(b, th.count, p.x, 0, p.s, t2 + 0.1, NEVER, COL.yellow, { z: 0.3, h: 0.5, rd: 0.2 }); if (th.unit) say(b, th.unit, q.x, -0.1, q.s, t2 + 0.7, NEVER, COL.white, { z: 0.3, h: 0.46 }); }
        return [0, 0.1 * thud(cb, 2.9, 30, 5), 1 + 0.06 * pt(cb, 2.9, D)];
      },
      chart(s, b, D, cb) {
        const B = s.bars, n = B.length, mk = s.mark ?? 1, f = mk ? mk - 1 : 1, rAt = s.rank ? s.rankAt ?? 6.4 : NEVER, top = Math.max(...B.map((q) => +q.score)), bh = (v) => (v / top) * 5.7, step = Math.min(3.1, 12.6 / (n - 1)), W = step * 0.76, CX = (i) => (i - (n - 1) / 2) * step, base = -4.3, GO = 2.9; let late = 0;
        B.forEach((q, i) => {
          const me = i === mk, first = i === f, t = first ? 0 : me ? 1.5 : 4.3 + late++ * 0.4; if (b < t) return;
          const was = Math.min(+B[f].score, +q.score) * 0.96, v = me ? mix(was + top * 0.02 * S(b * 13) * (b < GO ? 1 : 0), +q.score, el(pt(b, GO, GO + 1.05))) : +q.score, im = me ? 0.1 * thud(b, GO + 0.15, 15, 4) * (b >= GO + 0.15) - 0.05 * thud(b, rAt, 15, 4) : first ? 0 : 0.12 * thud(b, t + 0.8, 15, 5), hh = (bh(v) / 2.3) * (first ? 1 : back(pt(b, t, t + 0.8))) * (1 + im);
          if (hh > 0.02) put({ x: CX(i), y: base + 1.15 * hh, a: "bar", sx: (W / 1.24) * (1 - im * 0.5), sy: hh, h: 0.5, rd: 0.14, c: me ? COL.red : first ? COL.steel : COL.tan, hi: first, ho: me });
          say(b, q.score, CX(i), base + bh(+q.score) + 0.62 + (me ? Math.abs(S(pt(b, GO + 0.85, GO + 1.85) * PI * 2)) * 0.3 : 0), fit(q.score, W * 0.9, 0.95), me ? GO + 0.15 : t + (first ? 0.9 : 0.75), NEVER, me ? COL.yellow : COL.white, { h: 0.36, rd: 0.16 });
          say(b, q.name, CX(i), base + bh(me && b < GO ? was : +q.score) - 0.5, fit(q.name, W * 0.84, 0.46), t + (first ? 0.6 : 0.5), NEVER, me || first ? COL.white : COL.ink, { z: 0.5, h: 0.14, rd: 0.05 });
        });
        if (b >= rAt - 0.5) { const d = inn(pt(b, rAt - 0.5, rAt)), w = thud(b, rAt, 16, 4), y = base + bh(+B[mk].score) / 2, r = W * 0.42; put({ x: CX(mk), y, z: mix(2.2, 0.45, d), a: "ball", s: r * mix(1.5, 1, d), ...sq(-0.16 * w), h: 0.3, rd: 0.22, c: COL.ink, k: 0.03 }); put({ x: CX(mk), y, z: mix(2.5, 0.75, d), a: T(s.rank), s: fit(s.rank, r * 1.5, r) * mix(1.5, 1, d), h: 0.2, rd: 0.08, c: COL.yellow, k: 0.02 }); }
        (s.source || []).forEach((l, i) => { const z = fit(l, 6, 0.4); say(b, l, -7.35 + wide(l, z) / 2, 3.75 - i * 0.58, z, 1 + i * 0.2, NEVER, COL.grey, FINE); });
        const wd = soft(pt(cb, 3.7, 4.7)); return [mix(((CX(f) + CX(mk)) / 2) * 0.72, 0, wd), 0.12 * thud(cb, GO + 0.15, 32, 5) + 0.1 * thud(cb, rAt, 34, 5), mix(1 + 0.12 * pt(cb, 0.4, GO) - 0.06 * soft(pt(cb, GO, GO + 0.5)), 0.985, wd)];
      },
      bubble(s, b, D, cb) {
        const pr = s.print || [], at = pr.length || s.source ? s.printAt ?? 4 : NEVER, up = back(pt(b, at - 0.3, at + 0.5)) * (b >= at - 0.3), y = mix(0.25, 1.75, up) + 0.05 * S(b * PI), z = mix(6.1, 5.1, up), q = s.quote, two = q.length > 1;
        put({ y, a: "bubble", s: z, ...sq(-0.05 * thud(b, at + 0.3, 15, 4)), h: 0.5, rd: 0.2, hi: true, ho: true });
        q.forEach((l, i) => say(b, l, 0, y + z * (two ? 0.221 - i * 0.205 : 0.12), fit(l, z * 1.98, z * (two ? 0.165 : 0.24)), 0.55 + i * 0.5, NEVER, COL.ink, { z: 0.5, h: 0.22, rd: 0.09 }));
        say(b, s.by, 0, y - z * 0.19, fit(s.by || "", z * 1.5, z * 0.085), 0.75 + q.length * 0.5, NEVER, COL.red, { z: 0.5, h: 0.14, rd: 0.05 });
        pr.forEach((l, i) => say(b, l, 0, (pr.length > 1 ? -1.8 : -2.2) - i * 0.98, fit(l, 13, 0.74), at + 0.35 + i * 0.4, NEVER, COL.yellow, { h: 0.3, rd: 0.12 }));
        say(b, s.source, 0, -3.82, fit(s.source || "", 12, 0.42), at + 1.5, NEVER, COL.white, FINE);
        return [0, 0, 1 + 0.045 * pt(cb, 0.8, at) - 0.05 * soft(pt(cb, at, at + 0.8)) + 0.03 * pt(cb, at + 0.8, D)];
      },
      balls(s, b, D, cb) {
        const n = s.of || 10, lit = s.lit ?? 1, th = s.then, t2 = th ? th.at ?? 4.4 : NEVER, st = th && th.stamp ? t2 + 2 : NEVER, gap = Math.min(1.42, 12.8 / (n - 1)), R = gap * 0.44, turn = b >= t2;
        for (let i = 0; i < n; i++) {
          const g = i ? el(pt(b, 0.35 + i * 0.08, 1.25 + i * 0.08)) : 1; if (g < 0.03) continue;
          const on = i < lit, glow = on ? soft(pt(b, 1.3 + i * 0.1, 1.6 + i * 0.1)) : 0, j = on ? Math.abs(S(pt(b, 1.4 + i * 0.1, 3.9 + i * 0.1) * PI * 4)) * 1.1 * (1 - 0.6 * pt(b, 1.4, 3.9)) : turn ? Math.abs(S(pt(b, t2 + i * 0.09, t2 + 0.8 + i * 0.09) * PI)) * 1.1 + Math.abs(S(pt(b, st - 0.7, st) * PI)) * 0.9 : 0;
          put({ x: (i - (n - 1) / 2) * gap, y: -0.95 + j, s: R * g, ...sq(0.12 * (j > 0.3) - 0.3 * (on ? thud(b, 3.9 + i * 0.1, 15, 5) : thud(b, st, 15, 4.5))), h: 0.5, rd: 0.45, c: mixc(COL.ball, COL.yellow, glow), hi: !i, ho: !i });
        }
        say(b, s.words, 0, 2.05, fit(s.words, 13, 1.4), 1.3, t2, COL.yellow, { h: 0.4, rd: 0.16 }); say(b, s.by, 0, -3.3, fit(s.by || "", 10, 0.48), 2.1, NEVER, COL.grey, FINE);
        if (th) { const [p, q] = pair(th.words, th.stamp, 12.8, 2.1, 1.75, 0.8); say(b, th.words, p.x, 2.1, p.s, t2 + 0.1, NEVER, COL.white, { h: 0.42, rd: 0.18 }); if (th.stamp && b >= st - 0.4) { const d = inn(pt(b, st - 0.4, st)), w = thud(b, st, 16, 4); put({ x: q.x, y: 2, z: mix(2, 0.1, d), a: T(th.stamp), s: q.s * mix(1.6, 1, d), ...sq(-0.16 * w), h: 0.42, rd: 0.18, c: COL.red, k: 0.03 }); } }
        return [0, 0.14 * thud(cb, st, 32, 5), 1 + 0.05 * pt(cb, 0.8, t2) - 0.05 * soft(pt(cb, t2, t2 + 0.6)) + 0.04 * pt(cb, t2 + 0.7, D)];
      },
      price(s, b, D, cb) {
        const P = s.models.flatMap((m, g) => [m.in, m.out].map((v, i) => ({ v: +v, i, g, m }))), top = Math.max(...P.map((q) => q.v)), floor = -2.05;
        P.forEach((q) => (q.r = Math.max(0.3, 2.25 * Math.sqrt(q.v / top)))); const cell = (q) => Math.max(2 * q.r, 1.3), gapA = 0.5, gapB = 1.5, tot = P.reduce((a, q, i) => a + cell(q) + (i ? (q.i ? gapA : gapB) : 0), 0), k = Math.min(1, 14.4 / tot); let X = (-tot * k) / 2;
        P.forEach((q, i) => { if (i) X += (q.i ? gapA : gapB) * k; q.x = X + (cell(q) * k) / 2; X += cell(q) * k; q.r *= k; });
        P.forEach((q, i) => {
          const t = i ? 0.35 + i * 0.16 : 0, g = i ? el(pt(b, t, t + 0.9)) : 1; if (g > 0.03) { const im = (i ? 0.16 * thud(b, t + 0.35, 14, 3.5) * (b > t + 0.35) : 0) + (q.m.mark ? 0.16 * thud(b, 2, 15, 3.5) * (b >= 2) : 0), z = sq(-im); put({ x: q.x, y: floor + q.r * z.sy * g, s: q.r * g, ...z, h: 0.5, rd: 0.4, c: q.m.mark ? COL.yellow : COL.white, hi: !i, ho: i === P.length - 1 }); }
          const on = q.r > 0.5, lab = money(s, q.v); say(b, lab, q.x, floor + (on ? q.r : 2 * q.r + 0.45), on ? fit(lab, q.r * 1.25, q.r * 0.8) : fit(lab, 1.2, 0.45), t + 0.6, NEVER, on ? (q.m.mark ? COL.red : COL.ink) : COL.white, on ? { z: 0.5, h: 0.24, rd: 0.09 } : FINE);
          say(b, q.i ? "out" : "in", q.x, floor - 0.62, fit(q.i ? "out" : "in", 1.2, 0.46), t + 0.7, NEVER, q.m.mark ? COL.yellow : COL.white, FINE);
        });
        s.models.forEach((m, g) => { const [p, q] = [P[g * 2], P[g * 2 + 1]], w = q.x + q.r - (p.x - p.r); say(b, m.name, (p.x - p.r + q.x + q.r) / 2, 3.35, fit(m.name, Math.max(w, 4.4), 0.85), 0.5 + g * 0.3, NEVER, m.mark ? COL.yellow : COL.white); });
        say(b, s.unit, 0, -3.85, fit(s.unit || "", 10, 0.5), 1.6, NEVER, COL.grey, FINE); return [0, 0, 1 + 0.03 * pt(cb, 0.5, D)];
      },
      words(s, b, D, cb) {
        const w = thud(b, 0.9, 16, 4); put({ a: "slab", s: 6.3, ...sq(0.05 * w), h: 0.62, rd: 0.16, c: s.color || COL.red, hi: true, ho: true }); say(b, s.text, 0, s.by ? 0.45 : 0, fit(s.text, 12.5, 1.6), 0.5, NEVER, COL.white, { z: 0.6, h: 0.22, rd: 0.1 }); say(b, s.by, 0, -1.45, fit(s.by || "", 10, 0.5), 1.3, NEVER, COL.yellow, { z: 0.6, h: 0.13, rd: 0.05 });
        return [0, 0, 1 + 0.05 * pt(cb, 0, D)];
      },
    };
    SC.forEach((s) => { if (!SCENE[s.type]) throw Error("Dark Clay: no scene type " + s.type); });

    // ---------- the director: finds the scene, hands the lump over, spreads the next ground
    const END = DUR / BEAT, LUMP = { s: 1.5, h: 0.98, rd: 0.93 }, groundOf = (s) => { const g = s.ground || GROUND[s.type]; return COL[g] || g; };
    function compose(t) {
      // clay moves 6 pictures a beat, the camera moves every frame
      const CB = t / BEAT, Bt = Math.floor(CB * 6 + 1e-3) / 6; L = []; let i = SC.length - 1; while (i > 0 && SC[i].at > Bt + 1e-6) i--;
      const s = SC[i], nx = SC[i + 1], b = Bt - s.at, cb = CB - s.at, D = (nx ? nx.at : END + 2) - s.at; let cam = [0, 0, 1], g0 = groundOf(s), g1 = g0, sp = [0, 0, 0, 0];
      if (b < -1e-6) { const hit = s.at - 0.17, p = pt(Bt, hit - 1.14, hit), im = thud(Bt, hit, 20, 6), down = Bt >= hit - 1e-6; put({ y: down ? -0.1 - im * 0.4 : mix(5.6, -0.1, p * 0.3 + inn(p) * 0.7), ...LUMP, ...sq(down ? -0.45 * im : 0.3 * p), c: COL.lump }); }
      else {
        cam = SCENE[s.type](s, b, D, cb); const e = nx ? soft(pt(b, D - 1.2, D - 0.5)) : 0, p1 = Math.min(1.06, el(pt(b, 0, 0.9))), p2 = nx ? soft(pt(b, D - 0.8, D)) : 0, c = soft(pt(cb, 0, 0.8)) * (nx ? 1 - soft(pt(cb, D - 0.8, D)) : 1);
        cam = [cam[0] * c, cam[1] * c, mix(1, cam[2], s.type === "name" && !i ? 1 : c)];
        const h = L.find((q) => q.ho) || { x: 0, y: 0 }, hx = h.x, hy = h.y;
        for (const q of L) {
          const p = (q.hi ? p1 : 1) * (q.ho ? 1 - p2 : 1);
          if (p !== 1 && (q.hi || q.ho)) { const f = cl(p), from = q.b && q.m >= 1 ? q.b : q.a; if (!q.b || q.m >= 1) { q.a = "ball"; q.b = from; q.m = f; q.x *= p; q.y *= p; q.z *= f; q.r *= f; const sx = q.s * q.sx, sy = q.s * q.sy, j = sq(0.3 * S(f * PI)); q.s = 1; q.sx = Math.max(0.05, mix(LUMP.s, sx, p)) * j.sx; q.sy = Math.max(0.05, mix(LUMP.s, sy, p)) * j.sy; q.h = mix(LUMP.h, q.h, f); q.rd = mix(LUMP.rd, q.rd, f); q.c = mixc(COL.lump, q.c, f); q.k = Math.max(q.k, 0.3 * S(f * PI)); } }
          else if (e && !q.ho) { q.x = mix(q.x, hx, e); q.y = mix(q.y, hy, e); q.z *= 1 - e; q.s *= 1 - e; q.h *= 1 - 0.6 * e; }
        }
      }
      const was = i ? groundOf(SC[i - 1]) : g0, nxt = nx ? groundOf(nx) : g0;
      if (nx && Bt > nx.at - 0.34 && nxt !== g0) { g1 = nxt; sp = [0, 0, out(pt(Bt, nx.at - 0.34, nx.at + 0.66)) * 19, Bt]; } else if (i && b < 0.66 && was !== g0) { g1 = g0; g0 = was; sp = [0, 0, out(pt(b, -0.34, 0.66)) * 19, Bt]; }
      return { g0, g1, sp, cam, boil: Math.floor(t * 6) % 7, L: L.filter((q) => Math.abs(q.s * q.sx) > 0.03 && q.s * q.sy > 0.03) };
    }

    const U = Object.fromEntries(["A", "B", "C", "D", "n", "cam", "boil", "g0", "g1", "sp", "R"].map((k) => [k, gl.getUniformLocation(P, k)]));
    let fence = null, sent = 0, took = 30;
    const busy = () => { if (!fence) return false; if (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) return true; gl.deleteSync(fence); fence = null; took = took * 0.7 + (performance.now() - sent) * 0.3; return false; };
    function paint(t, w) {
      const f = compose(Math.min(Math.max(t, 0), DUR - 1e-4)), h = Math.round((w * 9) / 16), list = f.L.slice(0, MAXP), n = list.length, [A, B, C, D] = [0, 0, 0, 0].map(() => new Float32Array(MAXP * 4));
      if (canvas.width !== w) { canvas.width = w; canvas.height = h; } gl.viewport(0, 0, w, h);
      list.forEach((q, i) => { A.set([q.x, q.y, q.z, ID[q.a]], i * 4); B.set([q.s * q.sx, q.s * q.sy, q.r, ID[q.b || q.a]], i * 4); C.set([q.b ? cl(q.m) : 0, q.h, Math.min(q.rd, q.h * 0.98), 0], i * 4); D.set([...rgb(q.c), q.k], i * 4); });
      gl.uniform4fv(U.A, A); gl.uniform4fv(U.B, B); gl.uniform4fv(U.C, C); gl.uniform4fv(U.D, D); gl.uniform1i(U.n, n); gl.uniform3fv(U.cam, f.cam); gl.uniform1f(U.boil, f.boil); gl.uniform3fv(U.g0, rgb(f.g0)); gl.uniform3fv(U.g1, rgb(f.g1)); gl.uniform4fv(U.sp, f.sp); gl.uniform2f(U.R, w, h);
      // in strips, so a slow graphics card never stalls the whole screen
      gl.enable(gl.SCISSOR_TEST); const st = Math.ceil(h / 6); for (let y = 0; y < h; y += st) { gl.scissor(0, y, w, st); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.flush(); }
      if (inBrowser()) { if (fence) gl.deleteSync(fence); fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); sent = performance.now(); } else gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    }

    // Rendering draws every frame at 1920x1080. Playing in a browser draws smaller, skips a frame while the last one is still being drawn, and sharpens when it stops.
    const SIZES = [480, 720, 960], still = /play=0/.test(location.hash); let cur = -1, drawn = -1, size = weak ? 0 : 1, rest = 0; const full = () => (weak && inBrowser() ? 480 : 1920);
    const settle = (ms) => { clearTimeout(rest); rest = setTimeout(() => (busy() ? settle(60) : paint(cur, full())), ms); };
    function draw(t) {
      const embedded = inBrowser(), live = embedded && t > cur && t - cur < 0.4; cur = t; if (!embedded) return paint(t, full());
      if (!live) { drawn = t; if (still) { clearTimeout(rest); return paint(t, full()); } if (!busy()) paint(t, SIZES[size]); return settle(250); }   // jumped: a quick picture first, then a sharp one
      settle(600); if (busy() || (t > drawn && t - drawn < 0.03)) return; size = took > 55 ? 0 : took < 24 ? 2 : took < 45 ? Math.max(size, 1) : size; drawn = t; paint(t, SIZES[size]);
    }
    let now = 0; const clock = { get t() { return now; }, set t(v) { now = v; draw(v); } };
    tl.to(clock, { t: DUR, duration: DUR, ease: "none" }, 0); if (!inBrowser()) paint(0, 1920);
  }
  window.DC = { run, here: HERE };
})();
