/* Torn Shadow: black paper silhouettes with white eyes on one flat colour, drawn in code.
   No images, fonts or libraries. Loads as a plain script and adds one global, TornShadow.

   const kit = TornShadow.mount(stageElement, CONFIG)     adds the canvas and the torn paper edge
   TornShadow.play(kit, timeline, seconds, t => { ... })  calls your drawing function for every frame at 24 fps

   CONFIG (all optional)
     colors      { ink, sky, eyes, city, moon }
     roughness   8 by default, 0 for clean edges
     boil        frames before the torn edge changes, 3 by default, 0 keeps it still
     rain        density, 1 by default, 0 for a dry night

   Units: the stage is always 500 units wide. kit.H is its height in the same units: 500 on a square, 889 on 9:16.
   Time is in seconds. Angles are in degrees.

   Characters (x, y is where the feet touch the ground)
     man(x, y, size, facing, pose)     pose from walking(cycles), running(cycles), hurdle(0..1) or your own { hip, lean, feet, arms }
     quad(x, y, size, facing, pose)    the kitten from the side: gallop(cycles), leap(0..1), prowl(cycles), stand(t)
     sit(x, y, size, { ... })          the kitten from the front
     bust(x, y, size, ...)             the detective up close
     crow(x, y, size, facing, { fly }) fly is the wing phase. Leave it out to fold the wings
     chick, nest, hat, umbrella, lamp, crate
   Faces share the same words: look [x, y], op (open 0..1), lid (half closed), ang (over 0 angry, under 0 worried), happy, tilt.
   Mix any two poses with blend(a, b, 0..1). */
const TornShadow = (() => {
  const { sin, cos, abs, min, max, hypot, atan2, sqrt, exp, tanh, round, PI: pi } = Math;
  const tau = 2 * pi;
  const COLORS = { ink: "#000000", sky: "#ff9934", eyes: "#ffffff", city: "#e2701f", moon: "#ffcc6d" };
  const BLEED = 12; // pixels drawn outside the frame, so the torn edge never pulls in an empty border

  /* timing */
  const clamp = (x, a = 0, b = 1) => max(a, min(b, x));
  const lerp = (a, b, u) => a + (b - a) * u;
  const mix = (a, b, u) => a.map((p, i) => lerp(p, b[i], u));
  const mod = (x, y) => ((x % y) + y) % y;
  const radians = (a) => (a * pi) / 180;
  const degrees = (a) => (a * 180) / pi;
  const range = (a, b) => (b === undefined ? [...Array(a).keys()] : Array.from({ length: b - a }, (_, i) => a + i));
  const enumerate = (a) => a.map((v, i) => [i, v]);
  const zip = (a, b) => a.slice(0, min(a.length, b.length)).map((v, i) => [v, b[i]]);
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const mul = (a, k) => [a[0] * k, a[1] * k];
  function ease(t, a = 0, b = 1) {
    const u = clamp((t - a) / (b - a));
    return u * u * (3 - 2 * u);
  }
  // key(t, [time, value], ...) eases from value to value. A value can be a number or a list.
  function key(t, ...points) {
    for (let i = 1; i < points.length; i++) {
      const [a, v] = points[i - 1],
        [b, w] = points[i];
      if (t <= b) return Array.isArray(v) ? mix(v, w, ease(t, a, b)) : lerp(v, w, ease(t, a, b));
    }
    return points.at(-1)[1];
  }
  const pulse = (t, a, d = 0.18) => sin(pi * clamp((t - a) / d));
  // An impact that rings and dies.
  const hit = (t, a, d = 0.5, w = 22) => (t < a ? 0 : exp(((a - t) * 5) / d) * sin((t - a) * w));
  // Ease out with a little overshoot.
  function back(t, a, d = 0.4, k = 1.7) {
    const u = clamp((t - a) / d) - 1;
    return 1 + (k + 1) * u ** 3 + k * u * u;
  }
  const blink = (t, ...at) => min(1, ...at.map((v) => 1 - ease(abs(t - v), 0.1, 0.016)));
  // Mix two poses.
  function blend(a, b, u) {
    if (u <= 0) return a;
    if (u >= 1) return b;
    const o = {};
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)]))
      o[k] = between(k in a ? a[k] : b[k], k in b ? b[k] : a[k], u);
    return o;
  }
  function between(p, q, u) {
    if (Array.isArray(p) && Array.isArray(q) && p.length === q.length) return p.map((v, i) => between(v, q[i], u));
    if (typeof p === "number" && typeof q === "number") return lerp(p, q, u);
    return u < 0.5 ? p : q;
  }
  // Joint between a and b for two bones. bend 1 puts it behind a hanging arm, -1 in front.
  function ik(a, b, l1, l2, bend) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      d = max(1e-3, hypot(dx, dy));
    if (d > 0.985 * (l1 + l2)) {
      const k = d / (0.985 * (l1 + l2));
      l1 *= k;
      l2 *= k;
    }
    const d2 = max(d, abs(l1 - l2) + 0.01),
      m = (l1 * l1 - l2 * l2 + d2 * d2) / (2 * d2);
    const h = sqrt(max(0, l1 * l1 - m * m)) * bend;
    return [a[0] + (dx / d) * m - (dy / d) * h, a[1] + (dy / d) * m + (dx / d) * h];
  }

  function createKit(canvas, H, config) {
    const c = canvas.getContext("2d", { alpha: false });
    const { ink: K, sky: O, eyes: W, city: RUST, moon: SUN } = { ...COLORS, ...config.colors };
    const density = config.rain ?? 1;

    /* drawing. Every tr, window and hole needs a matching restore() */
    const restore = () => c.restore();
    function clear() {
      c.save();
      c.resetTransform();
      c.fillStyle = O;
      c.fillRect(0, 0, canvas.width, canvas.height);
      c.restore();
    }
    function tr(x = 0, y = 0, s = 1, r = 0, sy = s) {
      c.save();
      c.translate(x, y);
      c.rotate(radians(r));
      c.scale(s, sy);
    }
    function window(x0, y0, x1, y1) {
      c.save();
      c.beginPath();
      c.rect(x0, y0, x1 - x0, y1 - y0);
      c.clip();
    }
    function hole(x0, y0, x1, y1, round = false) {
      c.save();
      c.beginPath();
      c.rect(-5000, -5000, 10000, 10000);
      if (round) {
        c.moveTo(x1, (y0 + y1) / 2);
        c.ellipse((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, 0, 0, tau);
      } else c.rect(x0, y0, x1 - x0, y1 - y0);
      c.clip("evenodd");
    }
    // Black everywhere except a circle.
    function iris(x, y, r) {
      c.beginPath();
      c.rect(-5000, -5000, 10000, 10000);
      if (r > 0) {
        c.moveTo(x + r, y);
        c.arc(x, y, r, 0, tau);
      }
      c.fillStyle = K;
      c.fill("evenodd");
    }
    function ink(col, w = 0, closed = true) {
      if (w) {
        c.lineJoin = c.lineCap = "round";
        c.strokeStyle = col;
        c.lineWidth = w;
        if (closed) c.closePath();
        c.stroke();
      } else {
        c.fillStyle = col;
        c.fill();
      }
    }
    function oval(x, y, a, b = a, col = K, r = 0) {
      if (min(a, b) <= 0) return;
      c.beginPath();
      c.ellipse(x, y, a, b, radians(r), 0, tau);
      ink(col);
    }
    function ring(x, y, r, w, col = K) {
      c.beginPath();
      c.arc(x, y, r, 0, tau);
      ink(col, w);
    }
    // path([x, y, [x, y], [cx, cy, x, y], [c1x, c1y, c2x, c2y, x, y]])
    function path(p, col = K, w = 0) {
      c.beginPath();
      c.moveTo(p[0], p[1]);
      for (const a of p.slice(2)) {
        if (a.length === 2) c.lineTo(...a);
        else if (a.length === 4) c.quadraticCurveTo(...a);
        else c.bezierCurveTo(...a);
      }
      ink(col, w, false);
    }
    function line(x, y, u, v, w, col = K) {
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(u, v);
      ink(col, w, false);
    }
    // Smooth outline through points. A third value of 1 makes a sharp corner.
    function shape(pts, col = K, w = 0, { closed = true, k = 0.34 } = {}) {
      const n = pts.length;
      const slope = (i) => {
        if (pts[i][2]) return [0, 0];
        const a = closed || i > 0 ? pts[mod(i - 1, n)] : pts[i],
          b = closed || i < n - 1 ? pts[(i + 1) % n] : pts[i];
        const d = hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
      };
      c.beginPath();
      c.moveTo(pts[0][0], pts[0][1]);
      for (let i = 0; i < (closed ? n : n - 1); i++) {
        const j = (i + 1) % n,
          a = pts[i],
          b = pts[j],
          u = slope(i),
          v = slope(j);
        const L = hypot(b[0] - a[0], b[1] - a[1]) * k;
        c.bezierCurveTo(a[0] + u[0] * L, a[1] + u[1] * L, b[0] - v[0] * L, b[1] - v[1] * L, b[0], b[1]);
      }
      ink(col, w, closed);
    }
    function curve(pts, n = 9) {
      const P = [pts[0], ...pts, pts.at(-1)],
        out = [];
      for (let i = 1; i < P.length - 2; i++) {
        const [a, b, d, e] = P.slice(i - 1, i + 3);
        for (let j = 0; j < n; j++) {
          const u = j / n;
          out.push(
            [0, 1].map(
              (q) =>
                0.5 *
                (2 * b[q] +
                  (d[q] - a[q]) * u +
                  (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * u * u +
                  (3 * b[q] - a[q] - 3 * d[q] + e[q]) * u ** 3),
            ),
          );
        }
      }
      out.push(P.at(-2));
      return out;
    }
    // A tapered, bendy limb through points, with a radius at each.
    function limb(pts, rad, { col = K, n = 9 } = {}) {
      const Q = curve(pts, n),
        last = Q.length - 1;
      const r = Q.map((_, i) => {
        const u = (i * (pts.length - 1)) / last,
          j = min(rad.length - 1, Math.floor(u)),
          q = min(rad.length - 1, j + 1);
        return lerp(rad[j], rad[q], q > j ? u - j : 0);
      });
      const side = Q.map((p, i) => {
        const a = Q[max(0, i - 1)],
          b = Q[min(last, i + 1)],
          x = b[0] - a[0],
          y = b[1] - a[1],
          d = max(1e-6, hypot(x, y));
        return [(-y / d) * r[i], (x / d) * r[i]];
      });
      c.beginPath();
      Q.forEach((p, i) => c.lineTo(p[0] + side[i][0], p[1] + side[i][1]));
      for (let i = last; i >= 0; i--) c.lineTo(Q[i][0] - side[i][0], Q[i][1] - side[i][1]);
      c.closePath();
      ink(col);
      c.beginPath();
      Q.forEach(([x, y], i) => {
        if (r[i] <= 0.6) return;
        c.moveTo(x + r[i], y);
        c.arc(x, y, r[i], 0, tau);
      });
      ink(col);
    }

    /* eyes. lid and low cover them from above and below. ang over 0 is angry, under 0 worried */
    function eyes(x, y, gap, a, b, op = 1, lid = 0, ang = 0, low = 0, happy = 0) {
      for (const j of [-1, 1]) {
        tr(x + j * gap, y);
        const h = max(a * 0.07, b * op);
        if (happy > 0.5) path([-a * 0.84, a * 0.2, [0, -a * 1.15, a * 0.84, a * 0.2]], W, a * 0.3);
        else if (lid > 0.02 || low > 0.02) {
          // cut the white itself, so no outline is left behind the lid
          c.save();
          if (lid > 0.02) {
            const top = -h + 2 * h * lid;
            c.translate(0, top);
            c.rotate(radians(-j * ang));
            c.beginPath();
            c.rect(-4 * a, 0, 8 * a, 6 * b);
            c.rotate(radians(j * ang));
            c.translate(0, -top);
            c.clip();
          }
          if (low > 0.02) {
            const cheek = h * (2 - 2 * low) + a * 0.9;
            c.beginPath();
            c.rect(-5000, -5000, 10000, 10000);
            c.moveTo(1.5 * a, cheek);
            c.ellipse(0, cheek, 1.5 * a, 0.95 * a, 0, 0, tau);
            c.clip("evenodd");
          }
          oval(0, 0, a, h, W);
          c.restore();
        } else oval(0, 0, a * (1 + 0.06 * (1 - op)), h, W);
        c.restore();
      }
    }

    /* rain. Each drop is [x, y, speed, length, width], all from 0 to 1 */
    // prettier-ignore
    const rainset = [[.4189,.9151,.5181,.8371,.3723],[.5696,.3797,.3241,.5809,.6732],[.8502,.2483,.7140,.7101,.8687],[.2338,.9260,.1139,.4326,.9341],[.5183,.2913,.5006,.4813,.6282],[.4761,.9002,.4062,.3198,.8896],[.9214,.4735,.8302,.2466,.5406],[.7799,.8254,.1448,.5975,.5405],[.5290,.7407,.2564,.1254,.8730],[.5899,.9610,.0302,.4143,.4006],[.8687,.3074,.5449,.7519,.3292],[.5023,.3540,.4542,.8839,.2626],[.6023,.9551,.7208,.8808,.1514],[.6840,.4896,.3924,.0684,.1540],[.0706,.7944,.8734,.5574,.1883],[.0446,.6026,.0199,.5636,.2578],[.3110,.4073,.9217,.1926,.0442],[.8862,.3301,.8684,.1072,.3620],[.7310,.5927,.2297,.3483,.6118],[.9593,.8705,.4491,.0832,.5105],[.2340,.4955,.5447,.5271,.2786],[.1607,.3043,.7495,.7987,.1403],[.7400,.6516,.1450,.7612,.0754],[.1703,.3021,.2638,.0492,.2930],[.4737,.2385,.5698,.6716,.5529],[.2305,.4883,.1137,.6431,.0931],[.5354,.6231,.5341,.8497,.8018],[.0566,.4352,.5001,.4993,.7035],[.3820,.9166,.8318,.7827,.6384],[.3372,.8935,.2078,.7368,.4992],[.3577,.9896,.3645,.7365,.9981],[.9460,.8614,.0839,.4343,.5778],[.2295,.3466,.1289,.8499,.7939],[.6953,.2656,.9799,.6899,.1285],[.3474,.4252,.7506,.9962,.9955],[.8177,.2909,.8742,.5896,.6375],[.6566,.9626,.2129,.5940,.8603],[.5747,.1405,.9559,.9653,.8441],[.8714,.5296,.5224,.4462,.4599],[.4005,.6015,.0992,.3367,.1405],[.2478,.6745,.5838,.1576,.3921],[.7277,.5233,.4108,.2730,.8381],[.7289,.1410,.6951,.4891,.0237],[.9254,.5372,.8556,.9519,.4205],[.7707,.8230,.7243,.1650,.1111],[.8772,.2388,.6322,.7099,.0545],[.1015,.6632,.6876,.8984,.9389],[.5336,.4657,.5729,.3028,.6733],[.0553,.7269,.7459,.6023,.1188],[.0302,.5256,.6173,.6482,.8829],[.9322,.5578,.9964,.6371,.4457],[.7458,.5901,.6806,.3831,.5488],[.2098,.0856,.3532,.7467,.7287],[.6002,.8669,.8905,.8983,.5984],[.2267,.5955,.6333,.7237,.8817],[.5481,.7078,.0230,.1514,.9130],[.7372,.8265,.6840,.9744,.1858],[.2977,.0075,.2685,.0127,.9517],[.5916,.6069,.9335,.4666,.7986],[.5677,.0683,.6130,.7831,.5963],[.4121,.9211,.7193,.3982,.4783],[.5226,.5493,.6464,.8756,.7819],[.4725,.1284,.2772,.4602,.3459],[.0383,.5952,.5205,.7737,.7404],[.2228,.8909,.6745,.4416,.0785],[.6172,.5016,.9364,.8963,.0130],[.9527,.9870,.5373,.0165,.9638],[.0603,.6848,.9069,.3397,.1515],[.6730,.9080,.7763,.2761,.1205],[.1052,.2139,.7929,.0170,.9904],[.5722,.2186,.5614,.2533,.3629],[.7385,.7903,.2991,.9246,.3316],[.2056,.2770,.6642,.1825,.0065],[.6072,.1831,.0037,.2613,.8388],[.7385,.0673,.2038,.2378,.3453],[.4986,.1941,.6434,.9712,.5975],[.2810,.2904,.4062,.2535,.5966],[.4161,.5889,.3039,.5375,.5090],[.9528,.5906,.2628,.7530,.1990],[.3557,.8712,.1175,.6195,.8275],[.2544,.8501,.5191,.9196,.8364],[.0636,.3926,.0045,.2698,.6599],[.5839,.1611,.6150,.5111,.3888],[.6467,.4763,.8200,.2442,.4469],[.4539,.0997,.3569,.1311,.8955],[.6799,.6640,.9725,.5329,.5365],[.3179,.7185,.3050,.5663,.7058],[.4681,.7063,.9199,.0688,.0380],[.3927,.6948,.4562,.0222,.9660],[.9692,.9455,.8179,.7484,.6183],[.1286,.2920,.9356,.8271,.5317],[.4417,.0895,.6037,.6680,.9606],[.5370,.5704,.8999,.0311,.6451],[.6801,.8599,.1491,.2904,.0675],[.0694,.1945,.9968,.8895,.3157],[.7219,.7760,.7561,.5704,.1146],[.4164,.7970,.1123,.8078,.3908],[.5098,.6943,.9144,.1423,.1331],[.2812,.1287,.9814,.9443,.8295],[.1244,.1164,.5635,.3351,.3389],[.9331,.1869,.5208,.6775,.3720],[.4170,.9449,.0285,.8822,.6033],[.3243,.9038,.3818,.3124,.1802],[.1245,.6036,.3662,.9773,.3673],[.0306,.1564,.0668,.6406,.8527],[.4014,.0777,.4250,.0456,.0194],[.2408,.6972,.3240,.2954,.1167],[.8821,.3387,.6448,.1195,.8050],[.3470,.3123,.4360,.5524,.7497],[.7158,.0758,.9075,.7262,.6796],[.0004,.4158,.8328,.2913,.0962],[.6731,.3694,.4934,.6849,.0971],[.2606,.9342,.5018,.8317,.5849],[.6319,.9396,.6075,.4652,.4594],[.1207,.2463,.8099,.4324,.2755],[.0783,.5898,.6847,.7888,.8320],[.2500,.8841,.6613,.7000,.9919],[.3560,.3496,.0839,.0749,.1953],[.1934,.6719,.5719,.3556,.9825],[.4694,.0867,.1668,.3565,.3400],[.4536,.0294,.5142,.6669,.5191],[.2274,.8775,.4993,.2263,.7866],[.3342,.7691,.7178,.9354,.3124],[.0658,.8744,.8121,.4951,.6531],[.9367,.9705,.4195,.7484,.9216]];
    // dry(x, y) can keep an area free of drops, for example under a hat
    function rain(t, n, front = false, dry) {
      const tall = H + 110;
      n = round((n * density * H) / 500);
      for (let i = 0; i < n; i++) {
        const [x, y, v, l, a] = rainset[(front ? 90 + i : i) % 125],
          again = Math.floor(front ? i / 35 : i / 125);
        const yy = mod((y + again * 0.37) * tall + t * (620 + 410 * v), tall) - 60;
        const xx = mod((x + again * 0.61) * 545 - yy * 0.148, 545) - 12;
        if (dry && dry(xx, yy)) continue;
        oval(xx, yy, (front ? 1.2 + 1.6 * a : 1 + 1.1 * a) / 2, (9 + 18 * l) / 2, W, 9);
      }
    }
    function hat(x, y, s = 1, r = 0, sy) {
      tr(x, y, s, r, sy);
      path([
        -104,
        -4,
        [-96, -32, -91, -73, -78, -106],
        [-73, -125, -65, -136, -49, -137],
        [-30, -144, -24, -140, -11, -130],
        [6, -144, 24, -145, 40, -138],
        [62, -130, 61, -109, 68, -80],
        [76, -40],
        [0, 8],
      ]);
      path([
        -104,
        -4,
        [-127, 4, -147, 5, -164, 12],
        [-181, 18, -173, 35, -161, 40],
        [-83, 71, 50, 44, 124, 7],
        [148, -7, 149, -38, 123, -46],
        [79, -56, 3, -19, -104, -4],
      ]);
      restore();
    }

    /* the detective */
    function skull(hair = true, wind = 0, flat = 0) {
      let w, f, H;
      shape([
        [-92, -8],
        [-84, -58],
        [-44, -88],
        [8, -92],
        [60, -80],
        [88, -40],
        [91, 10],
        [80, 68],
        [38, 106],
        [-30, 108],
        [-78, 74],
      ]);
      if (hair) {
        for (const j of [-1, 1]) {
          oval(j * 96, 18, 15, 22, K, j * -14);
        }
        w = wind * 26;
        f = 1 - 0.45 * flat;
        H = (x, y, q = 0) => [x + (w * (-y - 40)) / 60, -50 + (y + 50) * f, q];
        // a quiff that has lost its hat, with two strays at the back
        shape(
          [
            [-90, 24],
            [-97, -20],
            H(-97, -62),
            H(-88, -88),
            H(-116, -104, 1),
            H(-80, -106),
            H(-58, -122),
            H(-76, -146, 1),
            H(-34, -132),
            H(4, -142),
            H(40, -163),
            H(84, -164),
            H(124, -140, 1),
            H(99, -132),
            H(88, -112),
            H(95, -84),
            H(99, -50),
            [97, -14],
            [90, 24],
            [0, -30],
          ],
          undefined,
          undefined,
          { k: 0.34 },
        );
      }
    }

    // The torn, turned-up collar in the reference.
    function collar(up = 0) {
      path([
        -122,
        128,
        [-116, 104],
        [-139, 62 - up],
        [-120, 66, -98, 73 - up * 0.4],
        [-112, 52, -141, 40 - up],
        [-112, 27 - up, -66, 30],
        [0, 10],
        [70, 22],
        [104, 18 - up, 128, 12 - up],
        [108, 38 - up * 0.5],
        [143, 35 - up],
        [130, 66, 101, 104],
        [112, 128],
      ]);
    }

    function man_head({
      look = [0, 0],
      tilt = 0,
      op = 1,
      lid = 0,
      ang = 0,
      low = 0,
      happy = 0,
      hat_at,
      wind = 0,
      flat = 0,
      shock = 0,
      rider,
    } = {}) {
      let lx, ly, r;
      tr(0, 60, 1, tilt);
      tr(0, -60);
      [lx, ly] = look;
      tr(lx * 0.25, ly * 0.2);
      skull(hat_at == null, wind, flat);
      restore();
      if (hat_at != null) {
        hat(...hat_at);
      }
      if (rider) {
        rider();
      }
      r = 33.5 * (1 + 0.13 * shock);
      eyes(lx, ly, 36 - 0.05 * abs(lx) + 2 * shock, r - abs(lx) * 0.05, r, op, lid, ang, low, happy);
      restore();
      restore();
    }

    // Bust from the reference. l and r lift each shoulder.
    function shoulders(l = 0, r = 0, drop = 0) {
      shape([
        [-360, 420, 1],
        [-338, 262 - l * 0.9],
        [-276, 178 - l],
        [-196, 133 - l * 0.75],
        [-112, 112 - l * 0.2],
        [0, 90],
        [108, 106 - r * 0.2],
        [200, 126 - r * 0.75],
        [282, 168 - r],
        [344, 254 - r * 0.9],
        [366, 420, 1],
      ]);
    }

    // Fingers point along +x.
    function hand(x, y, r, s = 1, pose = "relax", flip = 1) {
      let fan, L, l, a, curl, m, th;
      tr(x, y, s, r, s * flip);
      oval(0, 0, 21, 20);
      if (pose === "fist") {
        shape([
          [-14, -20],
          [14, -23],
          [28, -10],
          [27, 12],
          [10, 22],
          [-14, 18],
        ]);
        restore();
        return;
      }
      fan = {
        relax: [
          [-10, 18],
          [0, 8],
          [9, -2],
          [17, -12],
        ],
        grip: [
          [-13, 10],
          [-4, 4],
          [5, -2],
          [14, -8],
        ],
        open: [
          [-15, -34],
          [-6, -11],
          [5, 10],
          [14, 32],
        ],
      }[pose];
      L = { relax: 28, grip: 36, open: 38 }[pose];
      for (let [i, [b, a]] of enumerate(fan)) {
        l = L - [3, 0, 2, 8][i];
        a = radians(a);
        curl = radians({ relax: 26, grip: 34, open: -6 }[pose]);
        m = [9 + l * 0.55 * cos(a), b + l * 0.55 * sin(a)];
        limb([[6, b * 0.8], m, [m[0] + l * 0.55 * cos(a + curl), m[1] + l * 0.55 * sin(a + curl)]], [8, 7.5, 6]);
      }
      th = {
        relax: [
          [-4, -14],
          [10, -27],
          [24, -27],
        ],
        grip: [
          [-6, 12],
          [6, 25],
          [21, 27],
        ],
        open: [
          [-8, -12],
          [-4, -34],
          [6, -50],
        ],
      }[pose];
      limb(th, [8.5, 8, 6.5]);
      restore();
    }

    // The same hand, simplified for full figures.
    function mitt(x, y, r, pose = "relax", flip = 1) {
      let a;
      tr(x, y, 1, r, flip);
      if (pose === "fist") {
        oval(3, 0, 11.5, 10.5);
        restore();
        return;
      }
      if (pose === "open") {
        oval(0, 0, 9.5, 9);
        for (let [a, l] of [
          [-38, 17],
          [-13, 21],
          [12, 21],
          [37, 17],
        ]) {
          a = radians(a);
          line(3 * cos(a), 3 * sin(a), l * cos(a), l * sin(a), 6.4);
        }
        line(-2, -4, 1, -18, 6.4);
        restore();
        return;
      }
      limb(
        [
          [0, 0],
          [9, 1],
          [18, 4],
        ],
        [10, 9, 5.5],
      );
      limb(
        [
          [0, -5],
          [8, -11],
          [14, -9],
        ],
        [5, 4, 3],
      );
      restore();
    }

    function shoe(x, y, r) {
      tr(x, y, 1, r);
      shape([
        [-9, -12],
        [-14, 0],
        [-15, 9, 1],
        [-3, 9],
        [1, 7],
        [12, 9],
        [33, 9, 1],
        [37, 2],
        [25, -5],
        [10, -13],
      ]);
      restore();
    }

    // feet: x, lift, angle. arms: x, y, elbow, hand pose, hand angle. Local units, soles at 0.
    function man(
      x,
      y,
      s = 1,
      dir = 1,
      {
        hip = [0, -128],
        lean = 0,
        hd = [0, 0],
        tilt = 0,
        feet = [
          [-13, 0, 0],
          [15, 0, 0],
        ],
        arms = [null, null],
        tail = 0,
        sway = 0,
        flare = 0,
        front = false,
        arch = 0,
        sq = 1,
        face,
        bend = [-1, -1],
        top,
      } = {},
    ) {
      let H, a, up, v, C_, so, A, B, k, P, L, hb, hf, mid, S, arm, hx, hy, b, ps, ha, e, q, w, o, nx, ny;
      tr(x, y, s * dir, 0, s * sq);
      if (front) {
        bend = [0.38, -0.38];
      }
      H = hip;
      a = radians(lean);
      up = [sin(a), -cos(a)];
      v = [cos(a), sin(a)];
      C_ = add(add(H, mul(up, 72)), mul(v, arch));
      so = front ? [-15, 15] : [-10, 10];
      for (const [i, [fx, l, r]] of enumerate(feet)) {
        A = [fx, -9 - l];
        B = [H[0] + so[i], H[1] + 14];
        k = ik(B, A, 54, 53, bend[i]);
        limb([B, k, A], [12, 9, 7]);
        !front
          ? shoe(A[0], A[1], r)
          : shape([
              [A[0] - 11, A[1] - 8],
              [A[0] - 16, A[1] + 7],
              [A[0], A[1] + 10 + 2 * (r > 0)],
              [A[0] + 16, A[1] + 7],
              [A[0] + 11, A[1] - 8],
            ]);
      }
      P = (o, p, q, ...k) => [...add(add(o, mul(v, p)), mul(up, q)), ...k];
      // coat: square shoulders, belted waist, two loose tails
      L = 74;
      hb = [H[0] - 50 - flare - tail * 60 + sway, H[1] + L - tail * 48];
      hf = [H[0] + 48 + flare - tail * 14 + sway, H[1] + L - tail * 8];
      mid = [H[0] + 4 - tail * 34 + sway * 1.2, H[1] + L - 10 - tail * 20];
      shape([
        P(C_, -17, 24, 1),
        P(C_, -40, 17),
        P(C_, -51, 9),
        P(C_, -51, -6),
        P(C_, -42, -34),
        P(H, -27, 20),
        P(H, -29, 8),
        [H[0] - 41 - flare * 0.6 - tail * 30 + sway * 0.5, H[1] + 36 - tail * 18],
        [...hb, 1],
        [lerp(hb[0], mid[0], 0.5), lerp(hb[1], mid[1], 0.5) + 6 + tail * 5],
        [...mid, 1],
        [lerp(hf[0], mid[0], 0.45), hf[1] + 5],
        [...hf, 1],
        [H[0] + 40 + flare * 0.6 - tail * 5 + sway * 0.5, H[1] + 32],
        P(H, 29, 8),
        P(H, 27, 20),
        P(C_, 42, -34),
        P(C_, 51, -6),
        P(C_, 51, 9),
        P(C_, 40, 17),
        P(C_, 17, 24, 1),
      ]);
      // loose belt end
      limb(
        [P(H, -24, 13), [H[0] - 38 - tail * 22, H[1] - 2 - tail * 8], [H[0] - 42 - tail * 40 + sway, H[1] + 16 - tail * 18]],
        [4, 3.6, 3],
      );
      for (let [i, arm] of enumerate(arms)) {
        S = P(C_, [-40, 39][i], 3);
        if (arm == null) {
          arm = [C_[0] + [-60, 60][i] - sin(a) * 50, C_[1] + 89, [1, -1][i], "relax", 90];
        }
        [hx, hy, b, ps, ha] = arm;
        e = ik(S, [hx, hy], 49, 47, b);
        limb([S, e, [hx, hy]], [14, 11.5, 10.5]);
        if (ps) {
          q = atan2(hy - e[1], hx - e[0]);
          // a wide cuff, then the hand
          w = [-sin(q) * 13, cos(q) * 13];
          o = [hx - cos(q) * 9, hy - sin(q) * 9];
          shape([
            [o[0] + w[0], o[1] + w[1], 1],
            [hx + cos(q) * 4 + w[0] * 1.05, hy + sin(q) * 4 + w[1] * 1.05, 1],
            [hx + cos(q) * 4 - w[0] * 1.05, hy + sin(q) * 4 - w[1] * 1.05, 1],
            [o[0] - w[0], o[1] - w[1], 1],
          ]);
          mitt(hx + cos(q) * 9, hy + sin(q) * 9, ha != null ? ha : degrees(q), ps, i === 0 ? 1 : -1);
        }
      }
      [nx, ny] = add(add(C_, mul(up, 55)), hd);
      tr(nx, ny, 0.4, lean * 0.45);
      tr(-hd[0] * 1.1, -hd[1] * 0.8, 1, lean * 0.3);
      collar();
      restore();
      if (!top) {
        man_head({ look: !front ? [16, 0] : [0, 0], tilt, ...face });
      } else {
        top();
      }
      restore();
      restore();
    }

    // One foot of a walk. ph 0 is heel strike in front.
    function step(ph, stride = 66, st = 0.58, lift = 20, heel = 38, toe = -22) {
      let u, q;
      ph = mod(ph, 1);
      if (ph < st) {
        u = ph / st;
        q = ease(u, 0.68, 1);
        return [stride * (0.5 - u), 13 * q, toe * (1 - ease(u, 0, 0.2)) + heel * q];
      }
      u = (ph - st) / (1 - st);
      return [
        stride * (-0.5 + ease(u) * 0.7 + u * 0.3),
        13 * (1 - u) + lift * sin(pi * u),
        heel * (1 - ease(u, 0, 0.6)) + toe * ease(u, 0.55, 1),
      ];
    }

    // p counts full cycles, two footfalls each.
    function walking(p, amt = 1, stride = 66, lean = 6, pockets = true, tail) {
      const a = step(p, stride * amt, undefined, 20 * amt, 38 * amt, -22 * amt);
      const b = step(p + 0.5, stride * amt, undefined, 20 * amt, 38 * amt, -22 * amt);
      const bob = 5 * amt * cos(4 * pi * (p - 0.06));
      const d = {
        hip: [0, -126 + bob],
        lean,
        feet: [
          [a[0] - 4 * (1 - amt) * 2.5, a[1], a[2]],
          [b[0] + 4 * (1 - amt) * 3.5, b[1], b[2]],
        ],
        sway: -5 * sin(tau * p) * amt,
        tail: 0.1 * amt + 0.05 * amt * sin(4 * pi * p),
        hd: [2, 2 * cos(4 * pi * (p - 0.14)) * amt],
      };
      const sw = cos(tau * p) * amt;
      if (pockets) {
        d.arms = [
          [-39, -110 + bob, 1, null, 0],
          [41, -110 + bob, -1, null, 0],
        ];
      } else {
        d.arms = [
          [-20 + 34 * sw, -118 + bob - 6 * abs(sw), 1, "relax", null],
          [16 - 34 * sw, -118 + bob - 6 * abs(sw), 1, "relax", null],
        ];
      }
      return d;
    }

    function running(p, reach = 0, grab = [146, -226]) {
      const a = step(p, 112, 0.35, 46, 62, -16);
      const b = step(p + 0.5, 112, 0.35, 46, 62, -16);
      const fly = 8 * cos(4 * pi * (p - 0.17));
      const y = -121 + fly * 0.9 - 3;
      const lift = -7 * max(0, -cos(4 * pi * (p - 0.17)));
      const f = (q) => [q[0] - 6, q[1], q[2]];
      const s = cos(tau * p);
      const n = [-34 + 52 * s, -152 + 16 * abs(s) + lift, 1, "fist", null];
      let q = [20 - 58 * s, -154 + 14 * abs(s) + lift, 1, "fist", null];
      if (reach) {
        q = [...mix(q.slice(0, 2), grab, reach), 1, "open", null];
      }
      return {
        hip: [0, y],
        lean: 19,
        feet: [f(a), f(b)],
        arms: [n, q],
        tail: 0.95 + 0.16 * sin(4 * pi * p + 1),
        sway: -4,
        hd: [9, 5 + 3 * cos(4 * pi * p)],
        arch: 4,
      };
    }

    /* the kitten */
    function ear(j, flat, lx, turn = 0) {
      tr(j * 45 - lx * 0.28, -36, 1, j * (flat * 58 + turn));
      shape(
        [
          [j * -28, 8],
          [j * -20, -26],
          [j * 16, -70 + 16 * flat, 1],
          [j * 31, -30],
          [j * 27, 18],
          [0, 26],
        ],
        undefined,
        undefined,
        { k: 0.36 },
      );
      restore();
    }

    function cat_head({
      look = [0, 0],
      ears = [0, 0],
      op = 1,
      lid = 0,
      ang = 0,
      low = 0,
      happy = 0,
      meow = 0,
      wet = 0,
      eye = 1,
      hat_at,
      show = true,
    } = {}) {
      let d;
      const [lx, ly] = look;
      if (hat_at == null) {
        ear(-1, ears[0], lx);
        ear(1, ears[1], lx);
      }
      shape(
        [
          [0, -55],
          [40, -50],
          [68, -30],
          [81, 0],
          [97, 12, 1],
          [80, 17],
          [92, 33, 1],
          [68, 35],
          [42, 51],
          [0, 57],
          [-42, 51],
          [-68, 35],
          [-92, 33, 1],
          [-80, 17],
          [-97, 12, 1],
          [-81, 0],
          [-68, -30],
          [-40, -50],
        ],
        undefined,
        undefined,
        { k: 0.33 },
      );
      for (const j of [-1, 1]) {
        d = 9 * wet;
        path([j * 62, 15, [j * 92, 6 + d, j * 122, 10 + d * 2.2]], K, 2.7);
        path([j * 62, 22, [j * 90, 23 + d, j * 117, 33 + d * 2.2]], K, 2.7);
      }
      if (hat_at != null) {
        hat(...hat_at);
      }
      if (show) {
        eyes(lx, ly, 29 - 0.06 * abs(lx), 22 * eye, 24.5 * eye, op, lid, ang, low, happy);
        if (meow > 0.08) {
          shape(
            [
              [lx * 1.1 - 10, ly + 31],
              [lx * 1.1, ly + 28],
              [lx * 1.1 + 10, ly + 31],
              [lx * 1.1 + 6, ly + 31 + 17 * meow],
              [lx * 1.1 - 6, ly + 31 + 17 * meow],
            ],
            W,
          );
        }
      }
    }

    function tail_up(t, a = 1, base = [50, -14]) {
      const [x, y] = base;
      const q = sin(t * 3.1);
      const r = sin(t * 3.1 - 1.1);
      return [
        [x - 10, y + 2],
        [x + 34, y - 3 - 4 * q],
        [x + 62 + 6 * q, y - 38 * a],
        [x + 56 + 14 * r, y - 76 * a],
        [x + 78 + 17 * r, y - 98 * a],
      ];
    }

    function tail_wrap(t) {
      return [
        [46, -12],
        [74, -10],
        [62, 3],
        [20, 5],
        [-26 + 4 * sin(t * 4), 1],
      ];
    }

    // Front view. c crouches, paws lift to targets, soles at 0.
    function sit(
      x,
      y,
      s = 1,
      {
        c = 0,
        hd = [0, 0],
        tilt = 0,
        stretch = 1,
        tail,
        paws = [null, null],
        face,
        wide = 0,
        show = true,
        legs = true,
        sy = 1,
        lean = 0,
      } = {},
    ) {
      let hx, hy, w, nk, md, S, P, e;
      tr(x, y, s, lean, s * sy);
      hx = hd[0];
      hy = -122 * stretch + 54 * c + hd[1];
      w = 1 + 0.22 * c + wide - 0.12 * (stretch - 1);
      if (tail) {
        limb(tail, [11, 11, 10, 9, 8.5]);
      }
      nk = hy + 38;
      md = (nk - 22) * 0.52;
      shape([
        [hx - 31, nk - 14],
        [hx * 0.7 - 35, nk + 9],
        [hx * 0.3 - 43 * w, md],
        [-60 * w, -26],
        [-63 * w, -7],
        [-44 * w, 2],
        [0, 3],
        [44 * w, 2],
        [63 * w, -7],
        [60 * w, -26],
        [hx * 0.3 + 43 * w, md],
        [hx * 0.7 + 35, nk + 9],
        [hx + 31, nk - 14],
      ]);
      for (const j of [-1, 1]) {
        oval(j * 43 * w, -3, 23, 8.5);
      }
      for (const [i, j] of enumerate([-1, 1])) {
        if (paws[i] == null) {
          limb(
            [
              [hx * 0.4 + j * 19, md],
              [j * 18, -20],
              [j * 18, -5],
            ],
            [15, 12, 11],
          );
          oval(j * 20, -4, 16, 8.5);
        } else {
          S = [hx * 0.6 + j * 26, nk + 14];
          P = paws[i];
          e = ik(S, P, 42, 42, j * 0.7);
          limb([S, e, P], [16, 13, 11]);
          oval(P[0], P[1], 14, 13);
        }
      }
      if (legs && c < 0.75) {
        if (paws[0] == null && paws[1] == null) {
          shape(
            [
              [0, min(-16, md + 34)],
              [3.4, -7],
              [2.8, 4, 1],
              [-2.8, 4, 1],
              [-3.4, -7],
            ],
            O,
          );
        }
        for (const [i, j] of enumerate([-1, 1])) {
          if (paws[i] == null) {
            path([j * 36, -31 + 12 * c, [j * 32, -15, j * 38, 1]], O, 2.3);
          }
        }
      }
      tr(hx, hy, 1, tilt);
      cat_head({ show, ...face });
      restore();
      restore();
    }

    // Side view. feet: near hind, far hind, near front, far front. Soles at 0.
    function quad(
      x,
      y,
      s = 1,
      dir = 1,
      {
        S = [46, -66],
        R = [-48, -66],
        arch = 0,
        head = [36, -38],
        tilt = 0,
        feet = [
          [0, 0],
          [0, 0],
          [0, 0],
          [0, 0],
        ],
        tail,
        face,
        rot = 0,
        piv = [0, -60],
        hs = 0.56,
        lowb = 0,
        hock = [0, 0],
        sy = 1,
      } = {},
    ) {
      let M, P, h, B, k, hp;
      tr(x, y, s * dir, 0, s * sy);
      tr(...piv, 1, rot);
      tr(-piv[0], -piv[1]);
      M = add(mul(add(S, R), 1 / 2), [0, -3 - arch]);
      if (tail == null) {
        tail = [
          [-20, -8],
          [-44, -22],
          [-70, -30],
          [-92, -52],
        ];
      }
      limb([add(R, [-12, -4]), ...tail.map((p) => add(R, p))], [9, 8.5, 7.5, 7, 6.5]);
      for (const [i, [fx, fl]] of enumerate(feet.slice(0, 2))) {
        P = [fx, -5 - fl];
        h = [fx - 11 - hock[i] * 8, -25 - fl + hock[i] * 9];
        B = add(
          R,
          [
            [-4, 6],
            [4, 6],
          ][i],
        );
        k = ik(B, h, 33, 33, -1);
        limb([B, k, h], [21, 13, 7.5]);
        limb([h, P], [7, 6]);
        oval(P[0] + 5, P[1], 10.5, 6);
      }
      for (const [i, [fx, fl]] of enumerate(feet.slice(2))) {
        P = [fx, -5 - fl];
        B = add(
          S,
          [
            [-2, 4],
            [5, 4],
          ][i],
        );
        k = ik(B, [fx - 2, P[1] - 4], 32, 31, 0.8);
        limb([B, k, [fx - 2, P[1] - 4]], [16, 9.5, 7]);
        oval(P[0] + 4, P[1], 10.5, 6);
      }
      limb([R, M, S], [26, 23 - lowb, 25]);
      hp = add(S, head);
      limb([add(S, [4, -4]), add(mul(S, 0.45), mul(hp, 0.55)), hp], [22, 21, 24]);
      tr(hp[0], hp[1], hs, tilt);
      cat_head({ look: [18, 0], ...face });
      restore();
      restore();
      restore();
      restore();
    }

    function paw(ph, stride, st, lift) {
      ph = mod(ph, 1);
      if (ph < st) {
        return [stride * (0.5 - ph / st), 0];
      }
      const u = (ph - st) / (1 - st);
      return [stride * (-0.5 + ease(u)), lift * sin(pi * u) ** 0.8];
    }

    // Gather, push, stretch, catch.
    function gallop(p) {
      const g = cos(tau * (p + 0.06));
      const y = -7 * max(0, sin(tau * (p + 0.3))) - 2;
      const R = [-46 + 13 * g, -64 - 5 * g + y];
      const S = [46 - 11 * g, -66 + 5 * g + y];
      const h = [0, 0.09].map((o) => paw(p + o, 92, 0.36, 24));
      const f = [0, 0.1].map((o) => paw(p + 0.48 + o, 88, 0.36, 27));
      const w = sin(tau * p);
      const v = sin(tau * p - 1);
      return {
        S,
        R,
        arch: 13 * g,
        head: [38 + 3 * g, -34 - 5 * g],
        feet: [...h.map(([a, b]) => [R[0] + 2 + a, b]), ...f.map(([a, b]) => [S[0] + 6 + a, b])],
        tail: [
          [-20, -6 - 3 * w],
          [-46, -14 - 9 * w],
          [-72, -20 - 14 * v],
          [-98, -28 - 22 * v],
        ],
        rot: -5 * w,
        tilt: 4 * w,
        hock: [1.0 * max(0, -g), 1.0 * max(0, -g)],
      };
    }

    // 0 push off, .5 full stretch, 1 reach for the landing.
    function leap(u) {
      const a = {
        S: [50, -74],
        R: [-50, -62],
        arch: -4,
        head: [38, -32],
        feet: [
          [-112, -4],
          [-98, -8],
          [78, 30],
          [96, 40],
        ],
        tail: [
          [-22, 2],
          [-44, 16],
          [-68, 26],
          [-94, 26],
        ],
        rot: -27,
        tilt: 10,
        hock: [1, 1],
      };
      const b = {
        S: [54, -68],
        R: [-54, -66],
        arch: 2,
        head: [42, -26],
        feet: [
          [-118, 38],
          [-104, 46],
          [112, 42],
          [122, 54],
        ],
        tail: [
          [-24, -6],
          [-52, -12],
          [-80, -8],
          [-106, -14],
        ],
        rot: -4,
        tilt: 2,
        hock: [1, 1],
      };
      const d = {
        S: [44, -68],
        R: [-44, -70],
        arch: 14,
        head: [38, -26],
        feet: [
          [-22, 20],
          [-8, 26],
          [70, -2],
          [84, 6],
        ],
        tail: [
          [-18, -16],
          [-38, -38],
          [-56, -60],
          [-82, -74],
        ],
        rot: 22,
        tilt: -14,
        hock: [0.1, 0.1],
      };
      return u < 0.5 ? blend(a, b, ease(u, 0, 0.5)) : blend(b, d, ease(u, 0.5, 1));
    }

    // Slow four beat stalk, shoulder blades rolling above the back.
    function prowl(p, low = 1) {
      const o = [0, 0.5, 0.25, 0.75];
      const q = o.map((i) => paw(p + i, 44, 0.72, 13));
      const S = [46, -50 + 3 * sin(tau * 2 * p) - 10 * (1 - low)];
      const R = [-46, -55 - 2 * sin(tau * 2 * p) - 8 * (1 - low)];
      return {
        S,
        R,
        arch: -7 * low,
        head: [46, -12 - 20 * (1 - low)],
        feet: [
          [R[0] + 4 + q[0][0], q[0][1]],
          [R[0] + 10 + q[1][0], q[1][1]],
          [S[0] + 4 + q[2][0], q[2][1]],
          [S[0] + 12 + q[3][0], q[3][1]],
        ],
        tail: [
          [-22, 2],
          [-48, 12],
          [-76, 10],
          [-100, -4 + 9 * sin(tau * p * 1.7)],
        ],
        tilt: -2,
      };
    }

    function stand(t, low = 0) {
      return {
        S: [44, -64 + 22 * low],
        R: [-44, -66 + 6 * low],
        arch: 3,
        head: [34, -40 + 20 * low],
        feet: [
          [-52, 0],
          [-38, 0],
          [44, 0],
          [56, 0],
        ],
        tail: [
          [-20, -14],
          [-38, -40],
          [-44 + 5 * sin(t * 3), -74],
          [-60 + 8 * sin(t * 3 - 1), -98],
        ],
      };
    }

    /* the crow and her chicks */
    // A two-part wing. The hand trails the arm.
    function feathered(f, far = 0) {
      let g, L, o, e;
      const q = sin(f);
      const l = sin(f - 0.95);
      const a = radians(184 + 72 * q);
      const b = radians(184 + 80 * l);
      const k = 0.62 + 0.38 * abs(q);
      const m = 0.66 + 0.34 * abs(l);
      const s = [2.0, -57];
      const w = add(s, mul(mul([cos(a), sin(a)], 50), k));
      const n = -tanh(2.6 * l);
      const tips = [];
      for (const i of range(6)) {
        g = b + radians(i * 15 * n + (i - 2) * 6 * (1 - abs(n)));
        L = (88 - i * 6.5) * m;
        o = add(w, mul(mul([cos(b), sin(b)], 16 - i * 5), m));
        tips.push([o, add(o, mul([cos(g), sin(g)], L))]);
      }
      for (let [o, e] of tips) {
        limb([o, add(mul(o, 0.45), mul(e, 0.55)), e], [9, 8.5, 1.4], { n: 5 });
      }
      const sec = [];
      for (const i of range(4)) {
        o = add(w, mul(mul(add(s, mul(w, -1)), i + 0.4), 1 / 4));
        g = radians(184 + (n < 0 ? -8 : 8) * (i - 1)) + radians(34 * q * (1 - i / 6));
        e = add(o, mul([cos(g), sin(g)], 56 - i * 3));
        sec.push(e);
        limb([o, add(mul(o, 0.45), mul(e, 0.55)), e], [9, 8.5, 2], { n: 5 });
      }
      shape([
        add(s, [14, 2]),
        add(add(mul(s, 0.5), mul(w, 0.5)), [3, -6 * q]),
        add(w, [4, -3]),
        add(mul(tips[0][0], 0.5), mul(tips[0][1], 0.5)),
        add(mul(tips[3][0], 0.5), mul(tips[3][1], 0.5)),
        add(mul(tips[5][0], 0.55), mul(tips[5][1], 0.45)),
        add(mul(sec[1], 0.6), mul(w, 0.4)),
        add(mul(sec[3], 0.7), mul(s, 0.3)),
        add(s, [-16, 16]),
      ]);
    }

    // fly is the wing phase, None folds them. Feet at 0.
    function crow(
      x,
      y,
      s = 1,
      dir = 1,
      {
        fly,
        cry = 0,
        happy = 0,
        op = 1,
        lid = 0,
        ang = 0,
        head = [0, 0],
        tilt = 0,
        rot = 0,
        claws = "stand",
        shield = 0,
        ruffle = 0,
        look = 0,
      } = {},
    ) {
      let g, hx, hy, q, T;
      tr(x, y, s * dir, rot, s);
      if (fly != null) {
        tr(9, -4, 0.94);
        feathered(fly - 0.28);
        restore();
      }
      // fanned tail
      for (const [i, [a, L]] of enumerate([
        [170, 74],
        [177, 80],
        [184, 78],
        [191, 70],
      ])) {
        g = radians(a);
        limb(
          [
            [-34, -36],
            [-34 + cos(g) * L * 0.6, -36 - sin(g) * -L * 0.6],
            [-34 + cos(g) * L, -36 + sin(g) * L],
          ],
          [11, 9, 1.5],
          { n: 5 },
        );
      }
      if (claws === "stand") {
        for (const [j, bx] of [
          [0, -6],
          [1, 10],
        ]) {
          limb(
            [
              [bx, -32],
              [bx + 3, -20],
            ],
            [11, 6],
          );
          line(bx + 3, -22, bx + 1, -2, 4.6);
          for (let q of [-9, 7, 14]) {
            line(bx + 1, -3, bx + 1 + q, 0, 3.6);
          }
        }
      } else if (claws === "grip") {
        for (const bx of [-4, 9]) {
          limb(
            [
              [bx, -32],
              [bx + 2, -18],
            ],
            [11, 6],
          );
          line(bx + 2, -20, bx + 3, 0, 5);
          path([bx + 3, 0, [bx + 14, 0, bx + 13, 11]], K, 4);
          path([bx + 3, 0, [bx - 8, 1, bx - 7, 11]], K, 4);
        }
      } else {
        for (const bx of [-16, -8]) {
          line(bx, -30, bx - 26, -20, 5);
          line(bx - 26, -20, bx - 36, -24, 3.4);
        }
      }
      limb(
        [
          [-42, -37],
          [-10, -47],
          [18, -57],
          [33 + head[0] * 0.5, -74 + head[1] * 0.5],
        ],
        [13, 27, 26, 19],
      );
      hx = 36 + head[0];
      hy = -88 + head[1];
      // shaggy throat and nape
      shape([
        [hx - 12, hy - 14],
        [hx - 31, hy - 3 - 4 * ruffle, 1],
        [hx - 20, hy + 8],
        [hx - 36, hy + 17 - 5 * ruffle, 1],
        [hx - 14, hy + 28],
        [hx + 10, hy + 40, 1],
        [hx + 10, hy + 29],
        [hx + 22, hy + 32, 1],
        [hx + 18, hy + 14],
      ]);
      tr(hx, hy, 1, tilt);
      oval(0, 0, 22, 20);
      shape([
        [-16, -12],
        [-20, -26 - 7 * ruffle, 1],
        [-6, -19],
        [-2, -30 - 8 * ruffle, 1],
        [8, -18],
      ]);
      tr(11, 1, 1.08, -13 * cry);
      shape([
        [-4, -15],
        [18, -14],
        [36, -7],
        [45, 3, 1],
        [20, 3],
        [-4, 5],
      ]);
      restore();
      tr(11, 2, 1.08, 26 * cry);
      shape([
        [-3, -3],
        [18, 0],
        [34, 3, 1],
        [14, 10],
        [-4, 9],
      ]);
      restore();
      if (happy) {
        path([0, -2, [8, -13, 16, -3]], W, 3.6);
      } else {
        eyes(8 + look, -4, 0, 8.2, 8.8 * 1, op, lid, -ang);
      }
      restore();
      if (shield) {
        // one wing held out like an awning
        q = shield;
        T = (x, y, k = 0) => [lerp(-10, x * 0.98, q), lerp(-60, y * 1.16, q), k];
        shape([
          T(-24, -58),
          T(-26, -112),
          T(14, -158),
          T(74, -176),
          T(136, -160),
          T(172, -126, 1),
          T(146, -130),
          T(154, -108, 1),
          T(126, -122),
          T(128, -98, 1),
          T(102, -120),
          T(98, -98, 1),
          T(72, -124),
          T(36, -122),
          T(8, -100),
          T(2, -54),
        ]);
      } else if (fly == null) {
        shape([
          [14, -66],
          [20, -48],
          [-8, -32],
          [-46, -27],
          [-84, -24, 1],
          [-64, -34],
          [-82, -35, 1],
          [-52, -46],
          [-18, -66],
        ]);
        path([13, -50, [-6, -33, -40, -33]], O, 1.9);
      } else {
        feathered(fly);
      }
      restore();
    }

    function chick(x, y, s = 1, r = 0, { op = 1, happy = 0, gape = 0, shiver = 0, look = [0, 0] } = {}) {
      let q, g, lx, ly;
      tr(x, y, s, r);
      q = 4 * shiver;
      shape(
        [
          [-33, 92],
          [-36, 10],
          [-41, -8 - q, 1],
          [-30, -15],
          [-33, -32 - q, 1],
          [-18, -32],
          [-12, -52 - q, 1],
          [-3, -36],
          [8, -54 - q, 1],
          [12, -34],
          [29, -40 - q, 1],
          [27, -18],
          [41, -12 - q, 1],
          [36, 10],
          [33, 92],
        ],
        undefined,
        undefined,
        { k: 0.3 },
      );
      eyes(look[0], -7 + look[1], 14.5, 10, 11.5, op, 0, 0, 0, happy);
      g = gape;
      lx = look[0] * 1.25;
      ly = 8 + look[1];
      if (g > 0.15) {
        shape(
          [
            [lx - 12, ly, 1],
            [lx, ly - 9 - 8 * g, 1],
            [lx + 12, ly, 1],
            [lx, ly + 9 + 7 * g, 1],
          ],
          W,
        );
        shape([
          [lx - 7.5, ly, 1],
          [lx, ly - 4 - 5 * g, 1],
          [lx + 7.5, ly, 1],
          [lx, ly + 4 + 4 * g, 1],
        ]);
      } else {
        shape(
          [
            [lx - 8, ly - 2, 1],
            [lx, ly - 6],
            [lx + 8, ly - 2, 1],
            [lx, ly + 9, 1],
          ],
          W,
        );
      }
      restore();
    }

    function nest(x, y, s = 1) {
      let j;
      tr(x, y, s);
      shape([
        [-136, -18, 1],
        [-70, 2],
        [0, 8],
        [70, 2],
        [136, -18, 1],
        [122, 26],
        [78, 62],
        [0, 74],
        [-78, 62],
        [-122, 26],
      ]);
      for (const i of range(8)) {
        j = (-1) ** i;
        line(j * (84 - i * 7), 16 + i * 6, j * (154 - i * 9), -20 + i * 9, 5.4);
        line(j * (30 + i * 9), 56 - i * 2, j * (92 + i * 6), 72 - i * 7, 4.4);
      }
      for (const i of range(6)) {
        j = (-1) ** i;
        path([j * (108 - 9 * i), 8 + i * 6, [j * 58, i * 8 + 20, j * 6, i * 8 + 14]], O, 1.9);
      }
      restore();
    }

    /* weather, marks, places */
    function bang(x, y, u, s = 1) {
      let f;
      if (0 <= u && u < 0.6) {
        f = key(u, [0, 0.05], [0.1, 1.2], [0.19, 0.94], [0.25, 1], [0.46, 1], [0.56, 0]);
        tr(x, y, s * f, 12);
        oval(0, -70, 16, 28, W);
        oval(0, -18, 10, 10, W);
        restore();
      }
    }

    function spray(x, y, u, s = 1, n = 6) {
      let f, j, a, b;
      if (0 <= u && u < 0.48) {
        f = u / 0.48;
        for (const i of range(n)) {
          j = (-1) ** i;
          a = 32 + 22 * Math.floor(i / 2) + 12 * cos(i * 12);
          b = 40 + 22 * sin(i * 3.7 + 1);
          oval(
            x + j * (3 + a * f) * s,
            y + s * (-4 * b * f * (1 - f) + 43 * f * f),
            s * (1 - f) * 3.7,
            s * (1 - f) * 8,
            W,
            j * (48 + 78 * f),
          );
        }
      }
    }

    function drop(x, y, s) {
      tr(x, y, s);
      path([0, -24, [-1, -17, -9, -6, -9, 0], [-9, 13, 9, 13, 9, 0], [9, -6, 2, -14, 0, -24]], W);
      restore();
    }

    function heart(x, y, a, size = 1) {
      if (0 < a && a < 1) {
        tr(x + 11 * sin(a * pi), y - 80 * a, size * sin(pi * a) ** 0.5, 11);
        path(
          [0, 31, [-5, 22, -37, 1, -32, -17], [-27, -37, -4, -34, 0, -14], [6, -37, 32, -36, 32, -14], [32, 3, 10, 21, 0, 31]],
          W,
        );
        restore();
      }
    }

    function feather(x, y, s, r) {
      tr(x, y, s, r);
      path([0, 30, [-5, 9, -39, -11, 10, -61], [32, -18, 16, -13, 13, -7], [21, -12], [16, 14, 1, 23]], W);
      path([-5, 43, [6, 4, 8, -31]], K, 2);
      line(-6, 43, -2, 24, 3, W);
      restore();
    }

    function street(t, y) {
      let f, yy, xx;
      path([-10, y + 3, [130, y - 4, 311, y + 4, 510, y - 2], [510, H + 10], [-10, H + 10]]);
      for (const [i, [x, u, v, l, a]] of enumerate(rainset.slice(30, 51))) {
        f = mod(t * (1.4 + l) + u * 7, 1);
        yy = y + 6 + v * (H - 9 - y);
        xx = x * 500;
        if (f < 0.48) {
          oval(xx, yy, (7 + 34 * l) * f * 2, 1.7 - f * 2, W);
        }
        if (f < 0.22) {
          for (const j of [-1, 1]) {
            oval(xx + j * f * 56, yy - 32 * f, 1.2, 2, W, 45 * j);
          }
        }
      }
    }

    function behind(t, n = 38) {
      clear();
      rain(t, n);
    }

    function sky(t, off = 0, moon = false, { n = 37, low = 0 } = {}) {
      let x, y;
      clear();
      if (moon) {
        oval(303 - off * 0.035, 188 + low * 0.4, 120, 120, SUN);
      }
      for (const i of range(10)) {
        x = i * 76 - mod(off * 0.17, 760);
        if (x < -95) {
          x += 760;
        }
        y = [312, 277, 231, 301, 253, 340, 282, 303, 206, 276][i] + low;
        path([x, y, [x + 79, y], [x + 79, 510], [x, 510]], RUST);
        if (i % 2) {
          line(x + 33, y, x + 33, y - 47, 5, RUST);
          line(x + 16, y - 38, x + 49, y - 50, 3, RUST);
        } else {
          line(x + 21, y, x + 21, y - 15, 24, RUST);
        }
        for (const a of range(2)) {
          for (const b of range(3)) {
            if ((i + a + b) % 3) {
              line(x + 16 + a * 27, y + 20 + b * 32, x + 16 + a * 27, y + 32 + b * 32, 9, O);
            }
          }
        }
      }
      rain(t, n);
    }

    function rush(t, k = 1) {
      for (const [x, y, u, v, w] of rainset.slice(11, 24)) {
        oval(mod(720 * x - t * (680 + 530 * u), 720) - 35, 42 + y * 376, (24 + v * 49) * k, 1 + w, W);
      }
    }

    function lamp(x, y, h = 340, s = 1) {
      line(x, y, x, y - h, 11 * s);
      line(x, y, x, y - h * 0.28, 18 * s);
      oval(x, y, 22 * s, 8 * s);
      tr(x, y - h, s);
      path([-25, -58, [25, -58], [15, 4], [-15, 4]]);
      shape([
        [-34, -56],
        [0, -82],
        [34, -56],
        [0, -60],
      ]);
      oval(0, -27, 11, 20, W);
      line(-16, 8, 16, 8, 6);
      restore();
    }

    function crate(x, y, s = 1) {
      tr(x, y, s);
      path([-45, 0, [-45, -91], [45, -91], [45, 0]]);
      for (const j of [-1, 1]) {
        line(-33, -46 + j * 34, 33, -46 - j * 34, 4, O);
      }
      for (const i of [-1, 1]) {
        line(i * 38, -83, i * 38, -8, 2, O);
      }
      restore();
    }

    function umbrella(x, y, s, k = 1, handle = 0, r = 0) {
      tr(x, y, s, r);
      if (handle) {
        line(0, -100, 0, handle - 16, 6.5);
        path([0, handle - 16, [0, handle + 6, 15, handle + 6], [28, handle + 6, 27, handle - 10]], K, 7);
      }
      tr(0, 0, k, 0, 1);
      path([
        -192,
        0,
        [-169, -72, -85, -110, 0, -110],
        [89, -110, 173, -68, 192, 0],
        [151, -28, 113, -23, 95, 3],
        [53, -22, 29, -23, 0, 4],
        [-35, -22, -72, -23, -95, 3],
        [-129, -25, -160, -20, -192, 0],
      ]);
      for (const i of [-1, 1]) {
        path([i * 13, -100, [i * 78, -76, i * 93, -10]], O, 2.9);
      }
      restore();
      line(0, -106, 0, -127, 8);
      restore();
    }

    /* staging: a bust, a kitten on a head, a crow with a hat */
    function bust(x, y, s = 1, r = 0, l = 0, rr = 0, head, { cu = 0, neck = 0, arm } = {}) {
      tr(x, y, s, r);
      shoulders(l, rr);
      if (arm) {
        arm();
      }
      tr(0, neck * 0.5);
      collar(cu);
      restore();
      tr(0, neck);
      man_head({ ...head });
      restore();
      restore();
    }

    // Sleeve, cuff and hand in close-up units.
    function big_arm(S, P, ang, pose = "grip", { b = -1, s = 1.75, flip = 1, l = [185, 175] } = {}) {
      const e = ik(S, P, l[0], l[1], b);
      const q = atan2(P[1] - e[1], P[0] - e[0]);
      const u = [cos(q), sin(q)];
      const w = [-u[1], u[0]];
      limb([S, e, [P[0] - u[0] * 44, P[1] - u[1] * 44]], [64, 52, 40]);
      const A = (d, k, ...z) => [P[0] + u[0] * d + w[0] * k, P[1] + u[1] * d + w[1] * k, ...z];
      shape([A(-78, 46, 1), A(-30, 51, 1), A(-34, 0), A(-30, -51, 1), A(-78, -46, 1)]);
      hand(P[0], P[1], ang, s, pose, flip);
    }

    // The kitten, sitting on the detective's head.
    function rider(t, { tail, wide = 0, ...k } = {}) {
      tail = tail || [
        [40, -14],
        [84, -2],
        [122, -22],
        [120 + 7 * sin(t * 3), -62],
        [142 + 12 * sin(t * 3 - 1), -88],
      ];
      const f = () => {
        sit(0, -62, 1.04, { tail, wide: wide + 0.2, ...k });
        for (const j of [-1, 1]) {
          tr(j * 21, -64, 1, j * 9);
          path([-15, 3, [-11, 15, 9, 16, 15, 4]], O, 2.6);
          line(-4, 6, -4, 11, 2, O);
          line(4, 6, 4, 11, 2, O);
          restore();
        }
      };
      return f;
    }

    // The crow with the hat in her claws. y is where the claws meet the crown.
    function crowhat(x, y, s, f, { dir = 1, swing = 0, hs = 0.62, ...k } = {}) {
      tr(x, y, 1, swing);
      hat(4 * s * dir, 133 * hs * s, hs * s * dir, -dir * 3, hs * s);
      restore();
      crow(x, y, s, dir, { fly: f, claws: "grip", ...k });
    }

    function small_cat(x, y, s = 0.36, { off = 0, hr = 3, face, ...k } = {}) {
      sit(x, y, s, { face: { hat_at: [6, -40 + off, 1.04, hr], ...face }, ...k });
    }

    function hurdle(u) {
      const a = {
        hip: [0, -128],
        lean: 8,
        feet: [
          [-70, 4, 48],
          [34, 62, -14],
        ],
        arms: [
          [34, -214, 1, "open", null],
          [-26, -150, 1, "fist", null],
        ],
        tail: 0.7,
        hd: [8, 0],
        sway: -4,
        flare: 0,
      };
      const b = {
        hip: [0, -122],
        lean: 30,
        feet: [
          [-84, 76, 58],
          [84, 84, -24],
        ],
        arms: [
          [-58, -196, 1, "open", null],
          [112, -176, 1, "open", null],
        ],
        tail: 1.15,
        hd: [10, 6],
        sway: -4,
        flare: 8,
      };
      const d = {
        hip: [0, -124],
        lean: 12,
        feet: [
          [-46, 52, 30],
          [50, 2, -20],
        ],
        arms: [
          [-72, -206, -1, "open", null],
          [74, -214, 1, "open", null],
        ],
        tail: 0.85,
        hd: [4, 2],
        sway: 0,
        flare: 14,
      };
      return u < 0.5 ? blend(a, b, ease(u, 0, 0.5)) : blend(b, d, ease(u, 0.5, 1));
    }

    return {
      c,
      H,
      colors: { K, O, W, RUST, SUN },
      clamp,
      lerp,
      mix,
      mod,
      radians,
      degrees,
      range,
      enumerate,
      zip,
      sum,
      add,
      mul,
      ease,
      key,
      pulse,
      hit,
      back,
      blink,
      blend,
      ik,
      clear,
      restore,
      tr,
      window,
      hole,
      iris,
      ring,
      oval,
      path,
      line,
      shape,
      curve,
      limb,
      eyes,
      rain,
      hat,
      skull,
      collar,
      man_head,
      shoulders,
      hand,
      mitt,
      shoe,
      man,
      step,
      walking,
      running,
      ear,
      cat_head,
      tail_up,
      tail_wrap,
      sit,
      quad,
      paw,
      gallop,
      leap,
      prowl,
      stand,
      feathered,
      crow,
      chick,
      nest,
      bang,
      spray,
      drop,
      heart,
      feather,
      street,
      behind,
      sky,
      rush,
      lamp,
      crate,
      umbrella,
      bust,
      big_arm,
      rider,
      crowhat,
      small_cat,
      hurdle,
    };
  }

  /* the page: a canvas and an SVG filter that tears its edges */
  function mount(stage, config = {}) {
    const width = +stage.dataset.width || 1080,
      height = +stage.dataset.height || 1920;
    const canvas = Object.assign(document.createElement("canvas"), { width: width + 2 * BLEED, height: height + 2 * BLEED });
    canvas.style.cssText = `position:absolute;left:${-BLEED}px;top:${-BLEED}px`;
    if (config.label) canvas.setAttribute("aria-label", config.label);
    stage.style.background = { ...COLORS, ...config.colors }.sky;
    stage.style.cssText += `;position:relative;overflow:hidden;width:${width}px;height:${height}px`;
    stage.append(canvas);
    const kit = createKit(canvas, (500 * height) / width, config);
    const rough = config.roughness ?? 8,
      boil = config.boil ?? 3;
    kit.tear = () => {};
    if (rough > 0) {
      const id = `torn-edge-${document.querySelectorAll("filter").length}`;
      stage.insertAdjacentHTML(
        "beforeend",
        `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><filter id="${id}" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.07" numOctaves="2" seed="396" result="grain"/>
        <feDisplacementMap in="SourceGraphic" in2="grain" scale="${rough}" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`,
      );
      const noise = stage.querySelector(`#${id} feTurbulence`);
      canvas.style.filter = `url(#${id})`;
      // six torn edges in turn, like six photographed sheets of paper
      if (boil > 0) kit.tear = (frame) => noise.setAttribute("seed", 396 + (Math.floor(frame / boil) % 6));
    }
    return kit;
  }

  function play(kit, timeline, seconds, draw, fps = 24) {
    const { c } = kit,
      end = round(seconds * fps) - 1;
    let last = -1,
      now = 0;
    const show = () => {
      const frame = max(0, min(end, Math.floor(now * fps + 1e-5)));
      if (frame === last) return;
      last = frame;
      c.save();
      c.translate(BLEED, BLEED);
      c.scale((c.canvas.width - 2 * BLEED) / 500, (c.canvas.width - 2 * BLEED) / 500);
      draw(frame / fps);
      c.restore();
      kit.tear(frame);
    };
    // drawing in the setter works with every kind of seek, also the ones that skip callbacks
    const clock = {
      get t() {
        return now;
      },
      set t(v) {
        now = v;
        show();
      },
    };
    timeline.to(clock, { t: seconds, duration: seconds, ease: "none" }, 0);
    show();
  }

  return { mount, play };
})();
