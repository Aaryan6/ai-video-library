/* Under One Hat: the scenes. Characters, weather and drawing tools come from themes/styles/torn-shadow/torn-shadow.js.
   Every scene is a function of the time in the film, in seconds. The list of cuts is at the end. */
function underOneHat(kit) {
  const { sin, cos, abs, min, max, PI: pi } = Math,
    tau = 2 * pi;
  const {
    clamp,
    lerp,
    mix,
    mod,
    radians,
    range,
    enumerate,
    zip,
    sum,
    ease,
    key,
    pulse,
    hit,
    back,
    blink,
    blend,
    ik,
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
    limb,
    eyes,
    rain,
    hat,
    collar,
    man_head,
    shoulders,
    hand,
    man,
    step,
    walking,
    running,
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
  } = kit;
  const { K, O, W, RUST } = kit.colors;
  const ALLEY = 330; // running speed in the alley, units a second

  /* shared staging */
  function bricks(k = 1) {
    for (const [x, y] of [
      [38, 96],
      [70, 111],
      [54, 126],
      [418, 70],
      [450, 85],
      [434, 100],
      [402, 250],
      [434, 265],
      [32, 300],
      [64, 315],
      [470, 330],
      [96, 210],
    ]) {
      line(x, y, x + 20 * k, y, 8, RUST);
    }
  }

  /* part one */
  // He trudges towards us. Something cries.
  function portrait(t) {
    let look;
    const w = 1 - ease(t, 1.45, 1.75);
    const p = (t - 0.06) / 0.48;
    const dip = (0.5 + 0.5 * cos(tau * p)) * w;
    const sw = sin(pi * p) * w;
    const see = t > 1.62 ? back(t, 1.62, 0.3) : 0;
    const turn = ease(t, 2.02, 2.38);
    const shock = hit(t, 1.62, 0.5, 15);
    const plop = hit(t, 0.27, 0.42, 17);
    tr(250, 250, 1 + 0.05 * ease(t, 1.6, 3.5));
    tr(-250, -250);
    behind(t, 22);
    look = [3 * sw + 24 * turn, 14 - 10 * see + 15 * turn];
    bust(
      250 + 9 * sw + 12 * turn,
      246 + 11 * dip - 16 * shock + 5 * turn,
      1,
      1.6 * sw + 3.5 * turn,
      16 + 12 * sw - 14 * see + 10 * turn,
      16 - 12 * sw - 14 * see - 8 * turn,
      {
        look,
        tilt: -2.4 * sw + 9 * turn,
        op: blink(t, 0.84, 2.0, 3.0),
        lid: 0.3 * (1 - clamp(see)),
        ang: 4,
        shock: clamp(shock * 1.5 + 0.2 * see, 0, 1),
        hat_at: [0, -37 + 6 * plop - 5 * shock, 1, -1.5 * plop + 2 * shock],
      },
      { neck: 8 * (1 - see) },
    );
    if (t < 0.27) {
      drop(364, 31 + t * 500, 1.1);
    }
    spray(364, 160, t - 0.27, 0.9);
    bang(372, 158, t - 1.66, 1.05);
    restore();
    restore();
    rain(t, 4, true, (x, y) => 140 < x && x < 343 && 100 < y && y < 340);
  }

  function pipe() {
    path([314, -5, [324, 37], [336, 38], [340, 51], [219, 51], [219, 25], [245, 24], [246, -5]]);
    path([213, 44, [257, 44], [258, 64], [212, 65]]);
  }

  // Under a broken gutter.
  function kitten(t) {
    let f;
    const a = t - 3.5;
    behind(t, 50);
    bricks();
    street(t, 451);
    pipe();
    for (const u of [1.2, 2.62]) {
      f = a - u;
      if (-0.91 <= f && f < 0) {
        drop(235, 67 + 14 * ease(f, -0.91, -0.44) + 173 * ease(f, -0.41, 0.1), key(f, [-0.91, 0.25], [-0.42, 1.48], [0, 1.15]));
      }
      spray(240, 262, f, 1.2, 8);
    }
    const h1 = key(a, [1.17, 0], [1.25, 1], [1.5, 0.35], [1.75, 0]);
    const h2 = key(a, [2.59, 0], [2.67, 1], [2.95, 0.6], [3.25, 0]);
    const h = max(h1, h2);
    const shake = sin((a - 1.45) * 44) * pulse(a, 1.42, 0.46);
    const m = key(a, [1.85, 0], [2.0, 1], [2.22, 0.9], [2.42, 0]);
    const m2 = key(a, [3.3, 0], [3.4, 0.6], [3.55, 0.5], [3.66, 0]);
    const up = ease(a, 0.72, 1.0) * (1 - ease(a, 1.15, 1.2));
    const plea = ease(a, 2.98, 3.3);
    const cold = (1 - h) * (1 - 0.6 * plea);
    const sh = sin(a * 58) * 1.5 * cold;
    sit(250 + sh, 452, 1.08, {
      c: 0.2 + 0.34 * h - 0.16 * m - 0.14 * plea,
      hd: [6 * up - 5 * plea, -3 * up - 5 * m],
      tilt: -4 + 15 * shake - 9 * plea + 5 * m,
      stretch: 1 + 0.05 * m,
      tail: tail_wrap(a),
      wide: 0.03 * sin(a * 58) * cold,
      face: {
        look: [-5 * up - 6 * plea + 5 * m, -13 * up - 7 * plea - 8 * m],
        ears: [0.55 + 0.45 * h - 0.3 * plea - 0.25 * m, 0.62 + 0.38 * h - 0.22 * plea - 0.25 * m],
        op: (1 - clamp(1.7 * h)) * blink(a, 0.45, 3.86) * (1 - 0.8 * m),
        lid: 0.24 * (1 - up) * (1 - plea * 0.6),
        ang: -15,
        meow: m + m2,
        wet: 0.4 + 0.6 * ease(a, 1.2, 1.6),
        eye: 1 + 0.14 * plea,
      },
    });
    if ((0.1 < a && a < 0.95) || (1.55 < a && a < 1.8) || (2.9 < a && a < 3.1)) {
      for (const j of [-1, 1]) {
        for (const i of range(2)) {
          path(
            [250 + j * (118 + 13 * i), 296, [250 + j * (127 + 13 * i), 309 + 7 * sin(33 * a), 250 + j * (120 + 13 * i), 326]],
            K,
            3,
          );
        }
      }
    }
    for (const i of range(5)) {
      spray(250 + (-1) ** i * 72, 318, a - 1.47 - 0.07 * i, 0.75, 3);
    }
    rain(t, 6, true, (x, y) => 164 < x && x < 350 && 230 < y && y < 455);
  }

  // A look at the hat. A look at the kitten. The hat comes off.
  function lift(t) {
    const a = t - 7.5;
    behind(t, 35);
    const down = 1 - ease(a, 0.58, 0.78);
    const up = ease(a, 0.62, 0.8) * (1 - ease(a, 1.5, 1.72));
    const gr = ease(a, 0.92, 1.48);
    const off = ease(a, 1.62, 2.16);
    const away = ease(a, 2.16, 2.86);
    const kind = ease(a, 2.1, 2.4);
    const sq = pulse(a, 1.46, 0.32);
    const hx = -10 * off - 470 * away;
    const hy = -37 + 8 * sq - 142 * off + 230 * away * away - 40 * pulse(a, 2.05, 0.7);
    const hr = -4 * gr + 8 * sq - 16 * off - 20 * away;
    const g = radians(hr);
    const P = [hx - 146 * cos(g) - 24 * sin(g), hy - 146 * sin(g) + 24 * cos(g)];
    const rest = [-420, 470];
    const P2 = mix(rest, P, gr);
    const look = [26 * down + 1 * up + 24 * kind, 20 * down - 22 * up + 19 * kind];
    const sp = a > 1.66 ? back(a, 1.66, 0.5, 2.6) : 0;
    tr(262, 272, 0.9 - 0.05 * off);
    shoulders(20 + 34 * gr + 26 * off - 40 * away, 6);
    collar(6 * off);
    man_head({
      look,
      tilt: 8 * down - 5 * up + 4 * off + 6 * kind,
      op: blink(a, 0.6, 1.52, 2.52),
      lid: 0.12 * down + 0.18 * kind,
      ang: -13,
      wind: -0.9 * hit(a, 1.7, 0.8, 17),
      flat: 1.5 * (1 - sp),
      hat_at: a < 1.72 ? [0, hy, 1, hr] : null,
    });
    if (a >= 1.72) {
      hat(hx, hy, 1, hr + 4);
    }
    if (gr > 0.02) {
      big_arm([-262, 214], [P2[0] + 2, P2[1] - 4], key(a, [0.9, -95], [1.45, -6], [2.16, -22], [2.8, -60]));
    }
    bang(138, -132, a - 0.86, 0.85);
    restore();
    rain(t, 4, true, (x, y) => 100 < x && x < 400 && 60 < y && y < 340);
  }

  // One hat, lowered like a roof.
  function gift(t) {
    let tl, out, q;
    const a = t - 10.5;
    behind(t, 50);
    bricks();
    street(t, 451);
    const see = ease(a, 0.15, 0.45);
    const m = key(a, [1.14, 0], [1.24, 1], [1.4, 0.9], [1.52, 0]);
    const touch = ease(a, 0.72, 1.0) * (1 - ease(a, 1.5, 1.72));
    const duck = key(a, [1.55, 0], [1.9, 0.35], [2.06, 0.8], [2.2, 1.02]);
    const peek = key(a, [2.98, 0], [3.12, 1], [3.3, 0.8], [4, 0.86]);
    const hy = key(
      a,
      [0, 10],
      [0.98, 168],
      [1.43, 160],
      [1.6, 150],
      [2.06, 420],
      [2.16, 408],
      [2.3, 419],
      [2.98, 419],
      [3.12, 394],
      [3.3, 402],
      [3.6, 402],
      [3.68, 399],
      [4, 402],
    );
    const hx = key(a, [0, -120], [0.9, 262], [4, 262]);
    const hr = key(a, [0, 26], [0.96, -2], [1.5, 2], [2.06, 7], [2.18, 11], [2.36, 6], [2.98, 6], [3.12, 1], [3.3, 5], [4, 6]);
    if (a < 2.9) {
      tl = tail_up(a * 1.6, 1 - 0.9 * duck, [50, -14]);
    } else {
      tl = [
        [44, -10],
        [88, -4],
        [124, -10],
        [146, -34 - 8 * sin(a * 7)],
        [138 + 12 * sin(a * 7 - 1), -62],
      ];
    }
    if (a > 2.3) {
      limb(
        [
          [44, -10],
          [132, -4],
          [196, -7],
          [220, -36 - 6 * sin(a * 6)],
          [206 + 15 * sin(a * 6 - 1), -72],
        ].map(([x, y]) => [262 + x, 451 + y]),
        [11, 11, 10, 9, 8.5],
      );
    }
    const sh = sin(a * 58) * 1.4 * (1 - see);
    if (a < 2.3) {
      sit(250 + sh, 452, 1.08, {
        c: 0.12 * (1 - see) + 0.66 * duck,
        hd: [3 * see, -5 * see],
        tilt: -7 + 6 * see - 3 * m,
        stretch: 1 + 0.06 * see * (1 - duck) + 0.05 * touch,
        tail: tl,
        paws: [null, touch > 0.03 ? [50 + 44 * touch + 6 * sin(a * 13) * touch, -80 - 102 * touch] : null],
        sy: 1 - 0.25 * max(0, duck - 0.6),
        face: {
          look: [3 * see, -15 * see + 10 * duck],
          ears: [0.6 - 0.5 * see + 0.5 * duck, 0.6 - 0.5 * see + 0.5 * duck],
          op: blink(a, 0.1, 1.66) * (1 - 0.75 * m) * (1 - ease(a, 1.98, 2.06)),
          lid: 0.2 * (1 - see),
          ang: -15,
          meow: m,
          wet: 1 - 0.6 * see,
          eye: 1 + 0.1 * see,
        },
      });
    }
    const g = radians(hr);
    const S = 1.26;
    const P = [hx - S * (150 * cos(g) + 26 * sin(g)), hy - S * (150 * sin(g) - 26 * cos(g))];
    hat(hx, hy, S, hr);
    if (a < 2.95) {
      out = ease(a, 2.2, 2.85);
      big_arm(
        [-190, hy - 210 - 60 * out],
        [P[0] + 22 - 350 * out, P[1] - 8 - 46 * pulse(a, 2.16, 0.6) - 90 * out],
        key(a, [0, 12], [2.1, 16], [2.35, -14]),
        a < 2.13 ? "grip" : "open",
        { b: 1, s: 1.7 },
      );
    }
    if (peek > 0) {
      q = clamp(peek * 1.2);
      eyes(252, 410 - 5 * peek, 27, 19, 21 * q, blink(a, 3.55), 0, 0, 0, ease(a, 3.74, 3.8));
    }
    spray(420, 444, a - 2.05, 0.85);
    spray(104, 444, a - 2.05, 0.75);
    rain(t, 6, true, (x, y) => 140 < x && x < 370 && 200 < y && y < 455);
  }

  // A hat follows him home.
  function wide(t) {
    let q, y, w, hx, hy, X, Y, g;
    const a = t - 14.5;
    sky(t, 26 * ease(a, 0, 2), undefined, { n: 56, low: 70 });
    lamp(446, 425, 300, 0.9);
    street(t, 424);
    const M = 0.78;
    const walk = 1 - ease(a, 1.72, 2.02);
    const x = 330 - 98 * min(a, 1.84) - 8 * ease(a, 1.84, 2.1);
    const p = a / 0.9;
    const d = walking(p, 1, 66, 9);
    const idle = {
      hip: [0, -128],
      lean: 4,
      feet: [
        [-13, 0, 0],
        [17, 0, 0],
      ],
      arms: [
        [-39, -112, 1, null, 0],
        [41, -112, -1, null, 0],
      ],
      tail: 0,
      sway: 0,
      hd: [0, 0],
    };
    const stoop = {
      hip: [-22, -116],
      lean: 33,
      feet: [
        [-17, 0, 0],
        [19, 0, 0],
      ],
      arms: [
        [6, -78, 1, "relax", 62],
        [46, -74, 1, "relax", 62],
      ],
      tail: 0.12,
      sway: -6,
      hd: [8, 6],
    };
    const jolt = {
      hip: [-6, -124],
      lean: -9,
      feet: [
        [-26, 0, 0],
        [22, 0, 0],
      ],
      arms: [
        [-104, -198, -1, "open", null],
        [108, -206, 1, "open", null],
      ],
      tail: 0,
      sway: 0,
      flare: 9,
      hd: [-4, 0],
    };
    const brace = {
      hip: [-2, -100],
      lean: 2,
      feet: [
        [-28, 0, 0],
        [28, 0, 0],
      ],
      arms: [
        [-112, -166, -1, "open", null],
        [112, -168, 1, "open", null],
      ],
      tail: 0,
      sway: 0,
      flare: 12,
      hd: [0, 8],
    };
    const cosy = {
      hip: [0, -127],
      lean: -2,
      feet: [
        [-15, 0, 0],
        [17, 0, 0],
      ],
      arms: [
        [-58, -116, 1, "relax", null],
        [60, -116, -1, "relax", null],
      ],
      tail: 0,
      sway: 2 * sin(a * 4),
      hd: [0, 0],
    };
    let pose = blend(d, idle, 1 - walk);
    pose = blend(pose, stoop, ease(a, 2.62, 3.06));
    pose = blend(pose, jolt, ease(a, 3.7, 3.98));
    pose = blend(pose, brace, ease(a, 4.62, 4.72));
    pose = blend(pose, cosy, ease(a, 4.84, 5.24));
    let dr = key(a, [2.24, -1], [2.38, 1]);
    dr = Math.sign(dr || 1) * abs(max(0.66, abs(dr)));
    const land = 4.66;
    const joy = ease(a, 5.12, 5.22);
    const look = key(
      a,
      [0, [16, 12]],
      [1.95, [16, 10]],
      [2.14, [-14, 0]],
      [2.22, [-14, 0]],
      [2.42, [16, 6]],
      [3.0, [20, 16]],
      [3.6, [20, 16]],
      [3.95, [18, -14]],
      [4.6, [2, -20]],
      [5.0, [0, -20]],
      [5.3, [0, -6]],
    );
    const face = {
      look,
      tilt: key(a, [0, 7], [1.9, 5], [2.2, 0], [3, 4], [3.3, -7], [3.65, -7], [3.9, -6], [4.6, 0]),
      lid: key(a, [0, 0.34], [1.9, 0.3], [2.1, 0], [3, 0.1], [4, 0]),
      ang: -6,
      op: blink(a, 1.3, 3.3, 4.7),
      shock: pulse(a, 3.72, 1.0),
      wind: 0.15 * hit(a, 2.2, 0.6) + 0.3 * pulse(a, 3.7, 0.4),
      flat: a >= land ? 1 : 0,
      happy: joy,
    };
    const u = clamp((a - 3.81) / 0.85);
    if (a >= land) {
      q = hit(a, land, 0.5, 20);
      face.rider = rider(a, {
        c: 0.34 * max(0, q) + 0.08 * (1 - ease(a, 4.7, 5)),
        tilt: 5 * q,
        face: { hat_at: [6, -40 - 14 * q, 1.04, 3 + 7 * q], look: [0, 7], op: blink(a, 4.73), happy: joy },
      });
      pose.sq = 1 - 0.06 * q;
    }
    if (a < 0.0) {
      return;
    }
    man(x, 424, M, dr, { face, ...pose });
    // the hat gives chase
    const cx = key(a, [0, 452], [0.35, 448], [0.86, 388], [0.95, 386], [1.46, 326], [1.57, 324], [2.08, 270], [6, 270]);
    const hop = sum(
      [0.35, 0.95, 1.57]
        .map((v) => clamp((a - v) / 0.51))
        .filter((q) => 0 < q && q < 1)
        .map((q) => 4 * q * (1 - q)),
    );
    const sqz = sum([0.25, 0.86, 1.46, 2.08].map((v) => pulse(a, v, 0.16)));
    const rise = key(a, [2.46, 0], [2.84, 1.08], [3.0, 1], [3.38, 1], [3.55, 0.42], [3.79, 0.34], [3.86, 1.2]);
    if (a < 2.46) {
      y = 421 - hop * 34;
      if (hop > 0.05) {
        for (const j of [-1, 1]) {
          limb(
            [
              [cx + j * 13 + 4, y - 12],
              [cx + j * 15 + 5 * hop, y + 1 + 7 * hop],
            ],
            [6.5, 5],
          );
        }
        limb(
          [
            [cx + 18, y - 8],
            [cx + 44, y - 9],
            [cx + 62, y - 22],
          ],
          [4, 3.5, 3],
        );
      }
      hat(cx, y - 9 * (1 - 0.4 * sqz), 0.44, 6 - 9 * hop * sin(a * 11) - 3, 0.44 * (1 - 0.16 * sqz + 0.1 * hop));
      eyes(cx - 9, y - 13, 10.5, 7.4, 8.2 * (1 - 0.5 * sqz), blink(a, 0.24, 2.3));
    } else if (a < 3.81) {
      w = sin(a * 31) * pulse(a, 3.5, 0.3) * 3;
      small_cat(cx + w, 425, 0.38, {
        c: clamp(0.92 - rise * 0.95, 0, 0.9),
        hd: [-5, 0],
        tail: tail_up(a * 1.5, clamp(rise)),
        tilt: -4,
        off: -6 * pulse(a, 2.6, 0.3),
        hr: 3 - 5 * ease(a, 2.6, 2.9),
        face: { look: [-9, -11 + 4 * (1 - rise)], op: blink(a, 3.2) },
      });
    } else if (a < land) {
      hx = x + 6;
      hy = 424 - M * 292;
      X = lerp(cx, hx + 18 * (1 - u), u);
      Y = lerp(424, hy + 14, u) - 4 * u * (1 - u) * 78;
      g = leap(u);
      g.rot = lerp(-52, 8, u);
      quad(X, Y, 0.62, -1, { face: { hat_at: [6, -40 - 26 * sin(pi * u), 1.04, 4 - 10 * u], look: [16, -4] }, ...g });
    }
    bang(x + 36, 150, a - 2.14, 0.62);
    for (const [v, px] of [
      [0.86, 388],
      [1.46, 326],
      [2.08, 270],
      [3.81, 270],
    ]) {
      spray(px, 418, a - v, 0.52);
    }
    for (const i of range(5)) {
      spray(330 - 98 * i * 0.45 - 26, 420, a - i * 0.45, 0.34);
    }
    spray(x, 200, a - land, 0.69);
    rain(t, 8, true);
  }

  // Both of them, under it.
  function together(t) {
    const a = t - 20.25;
    behind(t, 29);
    const w = ease(a, 1.42, 1.8);
    const p = (a - 1.49) / 0.415;
    const dip = (0.5 + 0.5 * cos(tau * p)) * w;
    const sw = sin(pi * p) * w;
    const joy = ease(a, 0.98, 1.12);
    const peer = ease(a, 0.18, 0.42) * (1 - ease(a, 0.86, 1.02));
    const nz = pulse(a, 0.95, 0.5);
    const br = sin(a * 3.4);
    const r = rider(t, {
      hd: [0, 3 * peer + 5 * nz - 2 * dip],
      tilt: 10 * peer - 7 * nz - 3 * sw,
      c: 0.05 + 0.1 * nz + 0.03 * dip,
      lean: -2 * sw,
      face: {
        hat_at: [8, -44 - 3 * dip, 1.0, 3 - 2 * sw + 4 * peer],
        look: [-4 * peer, 15 * peer + 3],
        op: blink(a, 0.33),
        happy: joy,
        ears: [0.2, 0.2],
      },
    });
    bust(250 + 13 * sw, 352 + 9 * dip + 2 * br, 0.7, 1.8 * sw, 8 + 10 * sw + 10 * nz, 8 - 10 * sw + 10 * nz, {
      look: [3 * peer, -22 * peer],
      tilt: -2 * sw + 3 * nz,
      op: blink(a, 0.28),
      happy: joy,
      flat: 1,
      rider: r,
    });
    heart(352, 172, (a - 1.2) / 1.15, 1.3);
    rain(t, 5, true, (x, y) => 150 < x && x < 343 && y < 450);
  }

  /* part two */
  // Hook: a crow wants that hat.
  function theft(t) {
    let u;
    const a = t - 24;
    behind(t, 26);
    let tug = key(a, [0.52, 0], [0.8, 1], [1.02, 0], [1.16, 0], [1.28, -0.25], [1.44, 0.2], [1.7, 1.55]);
    const gone = ease(a, 1.7, 2.35);
    if (a > 1.7) {
      tug = 0;
    }
    const jar = hit(a, 0.51, 0.35, 20) + hit(a, 1.05, 0.35, 20);
    const slip = 1.7;
    const hold = ease(a, 0.62, 0.74) * (1 - ease(a, slip, slip + 0.05));
    const fall = hit(a, slip + 0.03, 0.7, 13);
    const see = ease(a, 0.5, 0.62);
    const st = 1 + 0.22 * max(0, tug) * (a < slip) + 0.05 * jar;
    const f = a * 21;
    const s = 0.6;
    const bx = 236;
    const by = 420 + 10 * jar;
    let hh = -122 * st - 46 - 6 * jar;
    if (a >= slip) {
      hh = -122 * (1 + 0.22 * 1.55) - 46;
    }
    const L = (j) => [j * (112 - 6 * tug), hh + 30 - 4 * tug];
    const body = {
      stretch: st,
      c: 0.05 - 0.06 * max(0, tug) + 0.34 * max(0, fall),
      tail: [
        [40, -16],
        [74, -10 + 12 * tug],
        [98, 16 - 50 * max(0, tug)],
        [92, 44 - 96 * max(0, tug)],
        [110, 70 - 120 * max(0, tug)],
      ],
      paws: hold > 0.5 ? [L(-1), L(1)] : [null, null],
      face: {
        hat_at: a < slip ? [4, -46 - 6 * jar, 1, 3 + 8 * hit(a, 0.52, 0.5, 26) + 5 * sin(a * 36) * clamp(tug)] : null,
        look: [2 + 10 * ease(a, 1.8, 2.1), -6 * see - 9 * ease(a, 1.7, 1.8)],
        ears: [0.25 + 0.5 * max(0, tug), 0.25 + 0.5 * max(0, tug)],
        op: blink(a, 2.6) * (1 - 0.55 * (0.5 < a && a < slip) * clamp(tug)),
        ang: 0,
        lid: 0.0,
        happy: a < 0.44,
        eye: 1 + 0.18 * ease(a, 1.72, 1.8),
      },
    };
    const r = rider(a, { ...body });
    bust(
      bx,
      by,
      s,
      0,
      8 * max(0, tug),
      8 * max(0, tug),
      {
        look: [1 + 12 * ease(a, 1.9, 2.2), -22 * ease(a, 0.56, 0.7)],
        op: blink(a, 0.53, 1.1, 2.75),
        happy: a < 0.44,
        tilt: 3 * jar + 4 * ease(a, 1.9, 2.2),
        flat: 1 - 0.6 * gone,
        rider: r,
        shock: pulse(a, 1.74, 1.5),
      },
      { neck: 6 * jar },
    );
    // hat and crow, in the same space
    const hx = bx + 4 + 150 * gone ** 2;
    const hy = by + s * (-62 + 1.04 * hh) + 7 * jar - 330 * gone - 14 * (1 - gone) * pulse(a, slip, 0.3);
    const hr = 3 + 8 * hit(a, 0.52, 0.5, 26) + 5 * sin(a * 36) * clamp(tug) * (a < slip) + 10 * gone;
    const dive = 1 - ease(a, -0.12, 0.5);
    if (a >= slip) {
      hat(hx, hy, s * 1.02, hr);
    }
    const cr = radians(hr);
    crow(hx + 133 * s * sin(cr) + 2 - 90 * dive, hy - 137 * s * cos(cr) - 150 * dive, 0.98, 1, {
      fly: f,
      claws: "grip",
      rot: -10 * clamp(tug) - 14 * gone + 14 * dive,
      cry: pulse(a, 1.87, 0.45),
      lid: 0.2,
      ang: 16,
      head: [0, -4 * tug],
    });
    bang(372, 222, a - 1.76, 0.97);
    for (const j of [-1, 1]) {
      spray(bx + j * 50, by - 170, a - 0.52, 0.6, 4);
    }
    if (a > 1.88) {
      u = a - 1.88;
      feather(352 - 46 * u + 24 * sin(5 * u), -28 + 215 * u, 0.66, 55 * cos(5 * u));
    }
    rain(t, 3, true);
  }

  // She has it.
  function culprit(t) {
    const a = t - 27.25;
    sky(t, a * 237, true, { low: 40 });
    rush(t);
    const s = 1.32 + 0.34 * ease(a, 0.3, 1.9);
    const f = a * 17;
    const x = -120 + 372 * ease(a, -0.35, 0.5) + 18 * sin(a * 2.2) - 46 * ease(a, 1.86, 2.16) + 480 * ease(a, 2.2, 2.85);
    const glance = ease(a, 0.84, 1.02) * (1 - ease(a, 1.9, 2.06));
    const cw = pulse(a, 1.13, 0.33) + pulse(a, 1.6, 0.28);
    crowhat(x, 232 - 16 * sin(f + 0.6) + 8 * sin(a * 3), s, f, {
      swing: -7 + 5 * sin(f - 0.8),
      hs: 0.6,
      cry: cw,
      lid: 0.34,
      ang: 20,
      head: [-8 * glance, -4 * glance - 3 * cw],
      tilt: -9 * glance - 10 * cw,
      ruffle: cw,
      rot: -5 + 8 * ease(a, 2.1, 2.3),
    });
    rain(t, 8, true);
  }

  // Two hunters, one head.
  function launch(t) {
    let g;
    const a = t - 30;
    behind(t, 32);
    const glum = 1 - ease(a, 0.4, 0.58);
    const set_ = ease(a, 0.44, 0.62);
    const ready = ease(a, 0.62, 1.0);
    const u = clamp((a - 1.28) / 0.55);
    const kick = pulse(a, 1.27, 0.34);
    const spring = hit(a, 1.58, 0.7, 13);
    const wind_ = ease(a, 1.86, 2.1) - ease(a, 2.1, 2.24);
    const go = ease(a, 2.12, 2.5);
    const wig = sin(a * 30) * pulse(a, 0.86, 0.42);
    const lk = [20 * set_ + 4 * glum * sin(0), -20 * glum - 2 * set_];
    let r = null;
    if (u <= 0) {
      r = rider(a, {
        c: 0.08 + 0.5 * ready,
        hd: [8 * ready + 3 * wig, 0],
        lean: 5 * ready + 2 * wig,
        tilt: 5 * set_,
        tail: [
          [38, -16],
          [66, -34],
          [74 + 8 * wig, -70],
          [70 + 18 * wig, -102],
          [86 + 24 * wig, -122],
        ],
        face: {
          look: [2 * glum + 20 * set_, 17 * glum - 3 * set_],
          ears: [0.22 * set_, 0.22 * set_],
          lid: 0.34 * set_,
          ang: 18 * set_,
          op: blink(a, 0.36),
        },
      });
    }
    bust(
      212 - 26 * wind_ + 520 * go * go,
      372 + 44 * kick - 22 * spring * (a < 2.1) + 6 * ready,
      0.8,
      5 * set_ - 9 * wind_ + 12 * go,
      0,
      0,
      {
        look: a < 1.6 ? lk : [22, -8],
        tilt: 6 * set_ + 6 * kick - 7 * wind_ + 9 * go,
        lid: a < 1.25 || a > 1.85 ? 0.28 * set_ : 0,
        ang: 14 * set_,
        op: blink(a, 0.34, 1.84) * (1 - 0.9 * (kick > 0.25) * (a < 1.5)),
        flat: 1.2 * (a < 1.5) + 0.9 * max(0, kick),
        wind: -0.7 * spring - 1.3 * go,
        rider: r,
        shock: pulse(a, 1.56, 0.3),
      },
      { neck: 30 * kick - 14 * spring },
    );
    if (0 < u && u < 1) {
      g = leap(0.05 + 0.5 * u);
      quad(lerp(238, 640, u), lerp(330, 205, u) - 4 * u * (1 - u) * 70, 1.34, 1, {
        face: { look: [18, -3], lid: 0.3, ang: 18 },
        ...g,
      });
    }
    bang(318, 250, a - 1.62, 0.95);
    for (const j of [-1, 1]) {
      spray(212 + j * 40, 290, a - 1.28, 0.9, 4);
    }
    if (a > 2.12) {
      rush(t, ease(a, 2.12, 2.4));
    }
  }

  // Wet stones, two hurdles.
  function alley(t) {
    let xx, q, v;
    const a = t - 32.5;
    const off = a * ALLEY;
    sky(t, off * 0.8, undefined, { n: 45, low: 34 });
    street(t, 424);
    const CX = 300;
    const MX = 104;
    const J = [1.24, 3.83];
    const dl = (CX - MX) / ALLEY;
    for (const [i, j] of enumerate(J)) {
      xx = CX + ALLEY * (j + 0.47) - off;
      if (-80 < xx && xx < 600) {
        crate(xx, 427, 0.8);
        if (i) {
          crate(xx + 3, 354, 0.79);
        }
      }
    }
    for (let xx of [560, 1480]) {
      q = xx + 200 - off * 1.0;
      if (-60 < q && q < 560) {
        lamp(q, 425, 318, 0.9);
      }
    }
    let jm, jc;
    jm = jc = 0;
    let um, uc;
    um = uc = 0;
    for (const [i, j] of enumerate(J)) {
      q = clamp((a - j) / 0.95);
      v = clamp((a - j - dl) / 0.95);
      if (0 < q && q < 1) {
        uc = q;
        jc = 4 * q * (1 - q) * [146, 184][i];
      }
      if (0 < v && v < 1) {
        um = v;
        jm = 4 * v * (1 - v) * [100, 138][i];
      }
    }
    let g = gallop(a / 0.414);
    if (uc) {
      g = blend(g, leap(uc), min(1, 8 * uc, 8 * (1 - uc)));
    }
    quad(CX, 424 - jc, 0.64, undefined, {
      face: { look: [18, -4 - 4 * sin(a * 3)], ears: [0.5, 0.5], op: blink(a, 0.9, 3.2, 5.1) },
      ...g,
    });
    let d = running(a / 0.618, 0.5 + 0.5 * sin(a * 2.1 - 0.4));
    if (um) {
      d = blend(d, hurdle(um), min(1, 7 * um, 7 * (1 - um)));
    }
    man(MX, 424 - jm, 0.74, 1, {
      face: {
        look: [20, -10],
        op: blink(a, 1.4, 4.0),
        wind: -1.0 + 0.25 * sin(a * 23),
        shock: pulse(a, J[1] + dl - 0.25, 0.5),
        tilt: -5,
      },
      ...d,
    });
    const f = a * 19;
    crowhat(
      398 + 14 * sin(a * 2.3) + 26 * pulse(a, 1.3, 1) + 22 * pulse(a, 3.9, 1.1),
      88 - 7 * sin(f + 0.6) + 9 * sin(a * 1.9),
      0.62,
      f,
      { swing: -9 + 6 * sin(f - 0.8), hs: 0.64, cry: pulse(a, 4.17, 0.36), lid: 0.3, ang: 18, rot: -4 },
    );
    for (const b of J.map((j) => j + 0.95)) {
      spray(CX, 423, a - b, 0.8);
    }
    for (const b of J.map((j) => j + 0.95 + dl)) {
      spray(MX, 423, a - b, 0.95, 8);
    }
    const k = Math.floor(a / 0.309);
    !um ? spray(MX - 12, 424, a - k * 0.309, 0.34) : null;
    rain(t, 10, true);
  }

  function plank(x, w, top, bot) {
    path([x - w / 2, bot, [x - w / 2, top], [x - w * 0.06, top - 28], [x + w / 2, top], [x + w / 2, bot]], RUST);
    path([x - w / 2, bot, [x - w / 2, top], [x - w * 0.06, top - 28], [x + w / 2, top], [x + w / 2, bot]], K, 4);
  }

  function star(x, y, s, r) {
    tr(x, y, s, r);
    path([0, -28, [7, -6], [26, 0], [6, 6], [0, 28], [-6, 6], [-26, 0], [-7, -6]], W);
    restore();
  }

  // A hole made for kittens.
  function gate(t) {
    let gap, r, B, v, wob, tick, fx, op, f, e, sc, x, y, bx, by, P, u, j;
    const a = t - 38.5;
    const imp = 1.63;
    const G = 505;
    const sh = 15 * sin((a - imp) * 52) * pulse(a, imp, 0.51);
    const fall = clamp((a - 4.36) / 0.48) ** 2.1;
    const out = ease(a, 4.22, 4.8);
    const zin = ease(a, 2.45, 3.3);
    const boom = hit(a, 4.84, 0.5, 30);
    const z = lerp(lerp(0.98, 1.22, zin), 0.545, out);
    const cy = lerp(250, 154, out);
    sky(t, 0, false, { n: 40, low: 60 * out });
    tr(250 + sh, cy + sh * 0.5 + 7 * boom, z);
    path([-900, G, [900, G], [900, G + 900], [-900, G + 900]]);
    if (a > 4.2) {
      // the rest of him, still at attention
      man(-4, G, 2.0, 1, {
        front: true,
        hip: [0, -128 + 2 * boom],
        lean: 0,
        feet: [
          [-17, 0, 0],
          [17, 0, 0],
        ],
        arms: [
          [-62, -112, 1, a < 5.0 ? "open" : "relax", 96],
          [62, -112, -1, a < 5.0 ? "open" : "relax", 84],
        ],
        flare: 5 * pulse(a, 4.5, 0.6),
        sway: 6 * sin(a * 20) * pulse(a, 4.7, 0.5),
        top: () => {},
      });
    }
    tr(0, G, 1 + 0.16 * fall, 0, max(0.07, 1 - fall));
    tr(0, -G);
    gap = a <= 4.3 ? [-76, -76, 76, 76, true] : [-118, -118, 118, 112];
    hole(...gap);
    for (const i of range(-6, 7)) {
      plank(i * 77, 77, -236 + 14 * sin(i * 42), G);
    }
    for (const yy of [-150, 140, 400]) {
      line(-520, yy, 520, yy, 17);
    }
    restore();
    if (a <= 4.3) {
      ring(0, 0, 76, 7);
    }
    restore();
    restore();
    if (a > 4.3) {
      r = 3.5 * boom;
      tr(0, 0, 1, r);
      B = [
        [-118, -118],
        [-96, -132, 1],
        [-60, -114],
        [-20, -130, 1],
        [22, -112],
        [60, -128, 1],
        [92, -114],
        [120, -124, 1],
        [116, 0],
        [122, 112, 1],
        [84, 100],
        [44, 124, 1],
        [4, 106],
        [-40, 126, 1],
        [-72, 106],
        [-120, 118, 1],
      ];
      shape(B, RUST);
      shape(B, K, 5);
      for (let x of [-38.5, 38.5]) {
        line(x, -116, x, -74, 4);
        line(x, 70, x, 108, 4);
      }
      restore();
    }
    if (a > imp - 0.15) {
      v = back(a, imp - 0.15, 0.3, 2.2);
      wob = 8 * sin((a - imp) * 17) * pulse(a, imp, 1.1);
      tick = pulse(a, 3.72, 0.5);
      fx = key(
        a,
        [1.6, [0, 0]],
        [2.7, [0, 0]],
        [3.2, [20, -16]],
        [3.5, [6, 2]],
        [3.78, [-4, 14]],
        [4.1, [-24, 4]],
        [4.3, [-20, 8]],
        [4.45, [0, 0]],
        [4.84, [0, -3]],
        [5.1, [0, 3]],
      );
      op = blink(a, 2.56, 4.0, 5.18);
      if (a < imp + 0.16) {
        op = 0.12;
      }
      tr(0, 2, 0.8 * clamp(v, 0, 1.15));
      man_head({
        look: fx,
        tilt: wob * 0.6 + 4 * tick - 3 * boom,
        op,
        lid: 0.5 * ease(a, 5.0, 5.14) + 0.25 * pulse(a, 1.85, 0.8),
        ang: -4,
        wind: 0.9 * hit(a, imp, 0.9, 15) + 0.8 * hit(a, 4.84, 0.7, 17),
        flat: 0.5 * pulse(a, imp, 0.5),
        shock: pulse(a, 4.35, 0.6),
      });
      restore();
      if (a < 4.3) {
        for (let j of [-1, 1]) {
          path([j * 72, -25, [j * 99, -67], [j * 92, -72], [j * 135, -121]], K, 3.4);
          path([j * 66, 42, [j * 98, 71], [j * 116, 101]], K, 3.4);
        }
      }
    }
    if (1.66 < a && a < 2.74) {
      for (const i of range(4)) {
        f = a * 5 + (i * pi) / 2;
        star(122 * cos(f), -122 + 28 * sin(f), 0.78 * sin((pi * (a - 1.66)) / 1.08), a * 300);
      }
    }
    // out comes the kitten, straight at us
    if (a < 1.15) {
      e = ease(a, -0.1, 0.5);
      f = clamp((a - 0.42) / 0.62);
      sc = 0.34 + 0.55 * e + 0.95 * f;
      x = 8 + 60 * e + 190 * f * f;
      y = -4 - 30 * e - 130 * 4 * f * (1 - f) * 0.5 + 600 * f * f;
      bx = x * 0.8 * f;
      by = y * f ** 1.5 * 0.8;
      limb(
        [
          [4 + bx, 6 + by],
          [(x + bx) * 0.5, (y + by) * 0.5 + 8],
          [x, y + 20 * sc],
        ],
        [24 * e + 8 + 26 * f, 34 * sc, 44 * sc],
      );
      limb(
        [
          [bx, 4 + by],
          [bx - 24 * e, by - 26 - 30 * f],
          [bx - 46 * e - 6, by - 58 * e - 60 * f],
        ],
        [9 + 6 * f, 9 + 5 * f, 7 + 4 * f],
      );
      for (let j of [-1, 1]) {
        P = [x + j * 56 * sc, y + (64 + 14 * f) * sc];
        limb([[x + j * 26 * sc, y + 34 * sc], P], [17 * sc, 14 * sc]);
        oval(P[0], P[1] + 4 * sc, 20 * sc, 16 * sc);
        for (const k of [-1, 1]) {
          line(P[0] + k * 6 * sc, P[1] + 6 * sc, P[0] + k * 6 * sc, P[1] + 15 * sc, 2.2 * sc, O);
        }
      }
      tr(x, y, sc, 10 * f);
      cat_head({ look: [4, 8 * f], ears: [0.35, 0.35], op: blink(a, 0.2) });
      restore();
    }
    if (3.1 < a && a < 4.34) {
      u = (a - 3.1) / 1.24;
      feather(160 - 330 * u, -120 + 176 * u + 16 * sin(u * tau), 1.15, -50 + 70 * sin(u * 5));
    }
    if (a > 4.84) {
      for (const i of range(8)) {
        u = a - 4.84;
        j = (-1) ** i;
        if (u < 0.5) {
          oval(
            j * (120 + 60 * i + 300 * u),
            G - 4 - 60 * u * (1 + (i % 3)) * 0.6,
            26 * (1 - u * 2) * (1 + 0.2 * (i % 3)),
            15 * (1 - u * 2),
            W,
          );
        }
      }
    }
    restore();
    rain(t, 6, true);
  }

  // Up, by whatever is there.
  function climb(t) {
    let u, d, flat, w, e, b, X, Y, q;
    const a = t - 44.25;
    sky(t, 0, true);
    const g = 423 + 294 * ease(a, 0.68, 3.44);
    path([0, g - 342, [105, g - 342], [108, 700], [0, 700]]);
    line(0, g - 342, 122, g - 342, 16);
    path([386, g - 469, [511, g - 469], [511, 780], [386, 780]]);
    line(378, g - 467, 510, g - 467, 14);
    line(449, g - 465, 449, 780, 6, O);
    path([0, g, [530, g], [530, g + 100], [0, g + 100]]);
    for (const j of range(3)) {
      crate(300, g - 86 * j, 0.96);
    }
    for (const j of range(2)) {
      crate(214, g - 86 * j, 0.96);
    }
    if (a < 1.5) {
      crowhat(250 + a * 290, 78 + 10 * sin(a * 9) - 60 * ease(a, 0.6, 1.5), 0.56, a * 19, { swing: -8, hs: 0.64 });
    }
    const p = [
      [0, -48, 0],
      [0.39, 83, 0],
      [1.05, 203, 172],
      [1.49, 298, 258],
      [2.34, 69, 342],
      [3.54, 432, 469],
      [3.8, 590, 469],
    ];
    for (const [[st, x, h], [en, y, k]] of zip(p, p.slice(1))) {
      if (a < en) {
        u = clamp((a - st) / (en - st));
        d = y > x ? 1 : -1;
        flat = k === h;
        if (flat) {
          quad(x + (y - x) * u, g - h, 0.56, d, { face: { look: [18, -6] }, ...gallop(a / 0.36) });
        } else {
          // crouch, spring, sail, catch
          w = clamp((u - 0.13) / 0.87);
          e = ease(w, 0, 1) * 0.35 + w * 0.65;
          b = 4 * e * (1 - e) * (en < 2 ? 88 : 112);
          X = x + (y - x) * e;
          Y = g - h - (k - h) * e - b;
          if (u < 0.13) {
            quad(x, g - h, 0.56, d, { sy: 1 - 0.22 * sin((pi * u) / 0.13), face: { look: [20, -16] }, ...stand(a, 0.9) });
          } else {
            q = leap(e);
            q.rot -= 16 * (1 - e);
            quad(X, Y, 0.56, d, { face: { look: [18, -6] }, ...q });
          }
        }
        break;
      }
    }
    for (const [v, xx, hh] of p.slice(2, -1)) {
      spray(xx, g - hh, a - v, 0.5);
    }
    rain(t, 7, true);
  }

  // Nearly.
  function roofs(t) {
    let xx, u, j, x, y, miss, f, hx, hy, g, q, k, sw, v;
    const a = t - 48.25;
    const b = a - 0.82 * max(0, min(2.18, a - 1.83));
    const off = b * 232;
    const slow = ease(a, 1.75, 2.0) * (1 - ease(a, 3.9, 4.1));
    tr(250, 60, 1 + 0.13 * slow);
    tr(-250, -60);
    sky(t, off, true);
    for (let [x, y] of [
      [-490, 367],
      [821, 366],
    ]) {
      xx = x - off;
      path([xx, y, [xx + 1040, y], [xx + 1040, 610], [xx, 610]]);
      line(xx - 10, y, xx + 1050, y, 13);
      for (let j of range(7)) {
        line(xx + 90 + j * 151, y + 74, xx + 90 + j * 151, y + 112, 46, O);
      }
    }
    u = clamp((b - 1.49) / 1.68);
    j = 4 * u * (1 - u);
    x = 116 + 96 * j;
    y = 361 - j * 142;
    miss = ease(a, 2.9, 3.3);
    f = b * 18;
    hx = 374 - 34 * j + 10 * miss * slow;
    hy = 138 - 36 * j - 24 * miss * slow + 8 * sin(f * 0.7);
    crowhat(hx, hy, 0.66, f, {
      swing: -10 + 5 * sin(f - 0.8),
      hs: 0.64,
      lid: slow > 0.3 ? 0.0 : 0.3,
      ang: 16,
      tilt: 10 * slow,
      cry: pulse(a, 3.0, 0.5),
    });
    g = gallop(b / 0.4);
    if (0 < u && u < 1) {
      q = leap(u);
      k = pulse(u, 0.18, 0.6);
      sw = sin(a * 9) * 8 * slow;
      q.feet = [...q.feet.slice(0, 2), mix(q.feet[2], [104, 96 + sw], k), mix(q.feet[3], [126, 112 - sw], k)];
      q.rot = lerp(q.rot, -20, k * 0.9);
      q.head = mix(q.head, [36, -34], k);
      g = blend(g, q, min(1, 9 * u, 9 * (1 - u)));
    }
    quad(x, y, 0.7, undefined, {
      face: { look: [18, -12 * slow], eye: 1 + 0.14 * slow, op: blink(a, 1.2, 4.8), ears: [0.35, 0.35] },
      ...g,
    });
    if (1.92 < a && a < 3.95) {
      for (const i of range(4)) {
        q = mod(i * 0.37 + b * 3, 1);
        oval(x - 62 - q * 72, y - 62 + i * 18, 26 * sin(pi * q), 1.8, W);
      }
    }
    if (a > 3.0) {
      v = (a - 3.0) / 2.3;
      feather(330 - 170 * v + 19 * sin(v * 9), 120 + 236 * v, 0.52, 55 + 59 * sin(v * 8));
    }
    spray(u < 1 ? 214 : 120, 365, b - 3.17, 0.85);
    rain(b, 8, true);
    restore();
    restore();
  }

  // Gone. Then, a sound.
  function skid(t) {
    let b, q;
    const a = t - 53.75;
    sky(t, 30 * a, undefined, { n: 24, low: 20 });
    path([0, 426, [500, 426], [500, 509], [0, 509]]);
    const x = key(a, [-0.22, -170], [0.74, 250], [0.92, 244], [2.75, 244]);
    const br = ease(a, 0.16, 0.34);
    const hear = ease(a, 1.55, 1.72);
    const h2 = ease(a, 1.98, 2.14);
    if (a < 0.8) {
      b = {
        S: [40, -62],
        R: [-50, -50],
        arch: 6,
        head: [28, -46],
        feet: [
          [4, 0],
          [18, 0],
          [92, 2],
          [104, 6],
        ],
        tail: [
          [-20, -10],
          [-44, -30],
          [-58, -62],
          [-50, -96],
        ],
        rot: -9,
        tilt: -6,
        hock: [0, 0],
      };
      quad(x - 10, 426, 1.55, undefined, {
        face: { look: [16, 0], op: 1, ears: [0.5 * br, 0.5 * br], eye: 1 + 0.1 * br },
        ...blend(gallop(a / 0.36), b, br),
      });
    } else {
      q = hit(a, 0.8, 0.5, 18);
      sit(x, 427, 1.28, {
        c: 0.26 * max(0, q) + 0.04 + 0.34 * (1 - ease(a, 0.8, 0.98)),
        hd: [3 * hear + 4 * h2, -3 * h2],
        tilt: -10 * ease(a, 0.95, 1.2) * (1 - hear) + 6 * hear + 7 * h2,
        tail: tail_up(a * 1.3, 1 - 0.3 * hear),
        face: {
          look: [-12 * ease(a, 0.95, 1.15) * (1 - hear) + 18 * hear + 4 * h2, 6 * (1 - hear) - 12 * hear],
          ears: [0.2 * (1 - hear) + 0.35 * pulse(a, 1.58, 0.3), 0.2 * (1 - hear) + 0.4 * pulse(a, 1.5, 0.22) - 0.12 * hear],
          op: blink(a, 0.86, 1.5),
        },
      });
    }
    for (const i of range(4)) {
      spray(170 + i * 34, 420, a - 0.24 - 0.12 * i, 1);
    }
    if (a > 0.5) {
      feather(118 + 30 * cos(a * 4), -20 + min(414, (a - 0.5) * 250), 0.74, a < 2.1 ? a * 109 : 70);
    }
    if (1.5 < a && a < 2.5) {
      for (const j of range(3)) {
        path([410 + j * 20, 120 - j * 9, [424 + j * 22, 142, 410 + j * 20, 164 + j * 9]], W, 4 * sin((a - 1.5) * pi));
      }
    }
    bang(352, 196, a - 2.02, 0.66);
    rain(t, 3, true);
  }

  function ledge(t, low = 0) {
    sky(t, 84, undefined, { n: 38, low });
    path([0, 384, [500, 384], [500, 605], [0, 605]]);
    line(0, 401, 500, 401, 4, O);
    for (const i of range(4)) {
      line(22 + i * 141, 420, 22 + i * 141, 500, 6, O);
    }
  }

  // Three chicks in a nest.
  function family(t, x, y, s, pop = 1, joy = 0, wet = 0, { gape = 0.0, look = [0, 0], ops } = {}) {
    let w, h;
    tr(x, y, s);
    for (const i of [-1, 1, 0]) {
      w = 0.5 + 0.5 * sin(t * 9 + i * 2.1);
      h = pop * (70 - abs(i) * 10) + 5 * w * (1 - wet);
      chick(i * 77 + wet * 2.4 * sin(t * 44 + i * 2), 24 - h + 9 * wet, 1, i * 9 - 4 * wet * i, {
        op: blink(t, 65.2 + i * 0.17, 72.75, 78.42 + i * 0.12),
        happy: joy,
        gape: gape * (0.35 + 0.65 * w),
        shiver: wet,
        look,
      });
    }
    nest(0, 0, 1);
    restore();
  }

  // Low, slow, certain.
  function stalk(t) {
    const a = t - 56.5;
    ledge(t);
    nest(376, 322, 0.8);
    hat(386, 306, 0.84, 7 + 1.5 * sin(a * 8));
    const look = ease(a, 1.15, 1.3) * (1 - ease(a, 2.3, 2.45));
    crow(412, 192 + 1.5 * sin(4 * a), 0.8, look > 0.5 ? 1 : -1, {
      cry: pulse(a, 0.63, 0.27),
      claws: "grip",
      op: blink(a, 1.2, 2.38),
      head: [0, -3 + 2 * sin(a * 3)],
      lid: 0.1,
      ang: 10,
    });
    const x = -84 + 118 * ease(a, -0.1, 1.0) + 68 * ease(a, 1.45, 2.35) + 16 * ease(a, 2.6, 3.0);
    const p = (x + 84) / 40;
    const wig = pulse(a, 3.0, 0.75) * sin(a * 27);
    const d = prowl(p);
    d.R = [d.R[0] + 2 * wig, d.R[1] - 9 * ease(a, 2.8, 3.1) + 1.5 * wig];
    d.S = [d.S[0], d.S[1] + 7 * ease(a, 2.8, 3.1)];
    quad(x, 384, 0.86, undefined, { face: { look: [19, -5], lid: 0.38, ang: 17, ears: [0.45, 0.45], op: blink(a, 1.0) }, ...d });
    bang(228, 250, a - 2.45, 0.55);
    rain(t, 4, true);
  }

  // What the hat was for.
  function reveal(t) {
    let hy, q, gy, u, gl;
    const a = t - 60.25;
    const pull = ease(a, 1.9, 3.5);
    const rise = ease(a, 1.9, 3.2);
    const r = key(a, [0, 0], [0.38, 0], [0.51, -7], [0.7, 1], [1.3, 1], [1.41, 10], [1.63, 0], [2.59, -6], [3.71, 0]);
    tr(247 - 57 * pull, 330 + 36 * pull, 1.2 - 0.3 * pull);
    sky(t, 0, undefined, { n: 43 });
    path([-350, 74, [480, 74], [480, 330], [-350, 330]]);
    hy = -22 - 116 * rise - 15 * pulse(a, 0.4, 0.33) - 21 * pulse(a, 1.32, 0.33) + 2 * sin(a * 6);
    a > 1.8
      ? family(t, 0, 0, 1, 0.15 + 0.85 * rise, undefined, 0.25, {
          gape: ease(a, 3.0, 3.2) * (1 - ease(a, 6.2, 6.4)) * 0.9,
          look: [0, -3 * rise],
        })
      : nest(0, 0, 1);
    hat(13, hy, 1.06, 7 + r);
    if (0.73 < a && a < 2.25) {
      for (const j of [-1, 1]) {
        q = ease(a, 0.77 + (j + 1) * 0.34, 0.92 + (j + 1) * 0.34) * (1 - ease(a, 2.1, 2.25));
        eyes(j * 64, -26 - 20 * rise, 14, 10, 11 * q, blink(a, 1.26, 1.95));
      }
    }
    gy = hy - 146;
    if (a < 3.9) {
      crow(56, gy, 0.8, -1, { fly: a > 2.5 ? a * 17 : null, claws: "grip", head: [0, 6 * pulse(a, 2, 0.8)], op: blink(a, 2.2) });
    } else {
      u = clamp((a - 3.9) / 0.92);
      gl = u >= 1;
      crow(56 + 164 * ease(u), gy + (74 - gy) * u - 60 * 4 * u * (1 - u), 0.8, -1, {
        fly: gl ? null : a * 17,
        claws: gl ? "stand" : "grip",
        cry: pulse(a, 5.28, 0.3),
        head: [-6 * ease(a, 5.0, 5.2), 5 * ease(a, 5.0, 5.2)],
        op: blink(a, 6.1),
        lid: 0.1,
        ang: -14,
      });
    }
    restore();
    rain(t, 6, true);
  }

  // The anger goes out of her ears first.
  function softened(t) {
    let q, X, Y;
    const a = t - 67;
    behind(t, 54);
    const r = ease(a, 0.4, 0.95);
    const z = ease(a, 1.0, 1.95);
    const G = 418;
    path([-10, G + 2, [250, G - 3, 510, G + 1], [510, 510], [-10, 510]]);
    tr(lerp(250, 336, z), G + 2, lerp(1.62, 1.14, z));
    sit(0, 0, 1, {
      c: 0.16 * (1 - r),
      hd: [-3 * z, 0],
      tilt: 3 - 5 * r - 5 * z,
      tail: tail_up(a * (3 - 1.8 * r), 1),
      face: {
        look: [9 * r - 20 * ease(a, 2.0, 2.2), 4 * r + 2],
        lid: 0.46 * (1 - r),
        ang: 20 - 34 * r,
        low: 0,
        ears: [0.78 - 0.6 * r + 0.2 * pulse(a, 0.5, 0.4), 0.78 - 0.6 * r],
        op: blink(a, 0.42, 1.72, 2.4),
        eye: 1 + 0.12 * r,
      },
    });
    restore();
    // two hands, then the rest of him
    for (const [j, v] of [
      [-1, 1.98],
      [1, 2.16],
    ]) {
      q = ease(a, v - 0.13, v);
      if (q > 0) {
        X = 132 + j * 88;
        Y = G + 34 - 30 * q;
        limb(
          [
            [X - j * 16, G + 70],
            [X, Y + 8],
          ],
          [24, 20],
        );
        for (const k of range(4)) {
          limb(
            [
              [X - 15 + k * 10, Y + 4],
              [X - 17 + k * 11, Y - 9 + [0, 3].includes(k) * 3],
              [X - 17 + k * 11, Y + 6],
            ],
            [6.5, 6.5, 5.5],
          );
        }
      }
    }
    const up = ease(a, 2.12, 2.52);
    const pant = sin(a * 13) * up;
    if (up > 0) {
      window(-10, -10, 510, G + 4);
      bust(
        132,
        G + 190 - 268 * up + 3 * pant,
        0.7,
        0,
        6 * pant,
        6 * pant,
        {
          look: [20 * ease(a, 2.5, 2.66), 8 - 4 * up],
          tilt: -4 + 9 * ease(a, 2.5, 2.66),
          lid: 0.36 * (1 - ease(a, 2.6, 2.75)),
          ang: -10,
          op: blink(a, 2.45),
          wind: 0.3 * pant * 0.3,
          flat: 0.15,
        },
        { neck: 3 * pant },
      );
      restore();
    }
    rain(t, 6, true);
  }

  function gust(t, amt) {
    let y, x;
    for (const i of range(5)) {
      y = 67 + 62 * i;
      x = 800 - mod(t * 751 + i * 174, 1150);
      path([x, y, [x - 83, y - 16, x - 173, y + 23, x - 260, y]], W, amt * (1 + (i % 3)));
    }
  }

  // The wind gives the hat back. She gives it up.
  function choice(t) {
    let f, land, j2, joy, lk, k, hgt, b, y0, sway, hipx, hipy, shx, shy, ph, P, q, HX, HY, Hx, Hy, o, e;
    const a = t - 70;
    ledge(t);
    if (a < 2.3) {
      gust(a, 1.13);
    }
    const G = 384;
    const NX = 316;
    const NY = 322;
    const NS = 0.84;
    const wet = ease(a, 0.57, 1.45) - ease(a, 6.5, 6.9);
    const happy = ease(a, 7.06, 7.25);
    family(t, NX, NY, NS, 1, happy, clamp(wet), {
      gape: (1 - happy) * (0.4 + 0.6 * pulse(a, 3.2, 1.6)),
      look: [-7 * ease(a, 2.2, 2.5), -3 + 3 * wet],
    });
    for (const i of range(3)) {
      f = a - 1.48 - i * 1.37;
      if (0 < f && f < 0.4 && a < 6.4) {
        drop(NX + 4, 20 + 226 * (f / 0.4) ** 2, 0.81);
      }
      spray(NX + 4, 246, f - 0.4, 0.6);
    }
    // mother covers them with one wing until the roof is back
    const sh = ease(a, 1.7, 2.1) * (1 - ease(a, 6.5, 6.8));
    if (a < 8.48) {
      crow(474, G, 0.74, -1, {
        fly: null,
        shield: sh * 0.9,
        cry: pulse(a, 2.43, 0.36) + pulse(a, 4.04, 0.35),
        happy,
        op: blink(a, 1.6, 5.2),
        lid: 0.14 * sh,
        ang: -16,
        head: [0, 3 * sh],
        ruffle: pulse(a, 0.3, 1.2),
      });
    } else {
      f = clamp((a - 8.48) / 1.7);
      crow(474 - 448 * f ** 1.3, G - 430 * f, 0.74, -1, { fly: a * 17, claws: "tuck", rot: -12, happy: 0 });
    }
    // the hat's own path
    const stand_ = ease(a, 5.0, 5.42);
    const place_ = ease(a, 6.2, 6.62);
    const back_ = ease(a, 6.78, 7.08);
    let hx = key(a, [0, 324], [0.54, 327], [1.91, 88], [5.1, 88]);
    let hy = key(a, [0, 216], [0.19, 210], [0.38, 226], [0.57, 186], [1, 120], [1.94, 290], [2.1, 281], [2.3, 287]);
    let hr = key(a, [0, 7], [0.19, 17], [0.43, -8], [0.7, 0], [1.41, -36], [1.87, 12], [2.1, 0], [2.4, 5]);
    const S = 0.58;
    const cx = key(a, [0, 84], [5.3, 84], [6.25, 178], [6.7, 178], [7.1, 108], [9, 108]);
    const sad = ease(a, 3.3, 3.7) * (1 - ease(a, 4.5, 4.8));
    const wearing = a >= 1.91;
    const tot = sin((a - 5.3) * 15) * pulse(a, 5.25, 1.05);
    if (a < 4.98 || a > 6.98) {
      land = hit(a, 1.92, 0.5, 18);
      j2 = hit(a, 7.05, 0.45, 18);
      joy = happy;
      lk = key(
        a,
        [0, [14, -8]],
        [1.0, [10, -16]],
        [1.8, [0, -20]],
        [2.2, [0, -10]],
        [2.5, [0, 4]],
        [2.9, [20, 2]],
        [3.2, [20, 4]],
        [4.2, [20, 4]],
        [4.5, [0, -22]],
        [4.85, [18, 2]],
        [7, [18, -4]],
      );
      sit(cx, G + 1, S, {
        c: 0.06 + 0.3 * max(0, land) + 0.2 * max(0, j2) + 0.16 * sad + 0.3 * pulse(a, 4.84, 0.3),
        hd: [2 * ease(a, 2.9, 3.2), 0],
        tilt: 5 * land + 6 * ease(a, 2.9, 3.2) + 3 * sad,
        tail: tail_up(a * 1.4, 1 - 0.6 * sad),
        stretch: 1 + 0.05 * pulse(a, 2.3, 0.5),
        face: {
          look: lk,
          ears: [0.2 + 0.3 * sad, 0.2 + 0.3 * sad],
          op: blink(a, 1.95, 2.84, 4.42),
          lid: 0.16 * sad,
          ang: -14,
          happy: joy || (2.2 < a && a < 2.72),
          eye: 1 + 0.1 * pulse(a, 0.5, 1.5),
          hat_at: wearing && a < 4.98 ? [7, -38 - 22 * max(0, land), 1.34, hr] : null,
        },
      });
    } else {
      // upright on two legs, the roof over her head
      k = stand_ * (1 - back_);
      hgt = lerp(0.55, 1.0, k);
      b = -42 * hgt - 22 * place_ * (1 - back_);
      y0 = G;
      sway = 7 * tot + 8 * place_ * (1 - back_);
      hipx = cx - 8 + 0.3 * sway;
      hipy = y0 - 44 - 10 * place_ * (1 - back_);
      shx = hipx + 10 * hgt + sway * 0.6;
      shy = hipy - 54 * hgt;
      ph = (cx - 84) / 21;
      for (const i of [0, 1]) {
        f = 5.3 < a && a < 6.25 ? paw(ph + i * 0.5, 24, 0.55, 9) : [[-13, 13][i], 0];
        P = [cx - 6 + f[0], y0 - 4 - f[1]];
        q = ik([hipx, hipy + 6], [P[0] - 4, P[1] - 10], 25, 24, -1);
        limb([[hipx, hipy + 6], q, [P[0] - 4, P[1] - 10], P], [13, 8, 5, 4.6]);
        oval(P[0] + 4, P[1], 9, 4.6);
      }
      limb(
        [
          [hipx - 6, hipy + 4],
          [hipx - 36, hipy + 6],
          [hipx - 54, hipy - 16 - 5 * sin(a * 9)],
          [hipx - 50 + 6 * sin(a * 9 - 1), hipy - 44],
        ],
        [6, 5.5, 5, 4.6],
      );
      limb(
        [
          [hipx, hipy],
          [(hipx + shx) / 2 - 3, (hipy + shy) / 2],
          [shx, shy],
        ],
        [20, 17, 16],
      );
      HX = shx + 4;
      HY = shy - 30;
      Hx = lerp(HX + 6 + 52 * hgt * ease(a, 5.1, 5.5) * 0.35, NX + 8, place_);
      Hy = lerp(HY - 24 - 54 * ease(a, 5.02, 5.4), NY - 123 * NS * 1.0, place_);
      if (back_ <= 0) {
        for (let [i, o] of [
          [0, -34],
          [1, 42],
        ]) {
          o = [-54, 58][i];
          P = [HX + o + [18, 26][i] * place_, lerp(Hy + 24 - 9 * i, NY - 96 * NS, place_)];
          e = ik([shx + [-6, 8][i], shy], P, [62, lerp(62, 46, place_)][i], [60, lerp(60, 44, place_)][i], [-1, 1][i]);
          limb([[shx + [-6, 8][i], shy], e, P], [9.5, 8, 7]);
          oval(P[0], P[1], 8.5, 8);
        }
      }
      tr(HX, HY, S, 4 * tot + 6 * place_);
      cat_head({ look: [17, -9 - 8 * place_], ears: [0.85, 0.85], op: blink(a, 5.05), lid: 0.24 * (1 - place_), ang: 13 });
      restore();
      hx = Hx;
      hy = Hy;
      hr = lerp(3 + 5 * tot, 6, place_);
    }
    if (!wearing || (4.98 <= a && a < 6.62)) {
      hat(hx, hy, 0.78, hr);
    }
    if (4.98 <= a && a < 5.34) {
      tr(HX, HY, S);
      eyes(17, -9, 28, 22, 24.5, blink(a, 5.05), 0.24, 13);
      restore();
    }
    if (a >= 6.62) {
      q = hit(a, 6.62, 0.5, 17);
      hat(NX + 8, NY - 123 * NS + 7 * q - 4 * happy * abs(sin(a * 7)), 0.78, 6 + 4 * q);
    }
    if (a > 1.9) {
      spray(92, 272, a - 1.92, 0.7);
    }
    if (a > 6.6) {
      spray(NX + 40, 190, a - 6.62, 0.78);
    }
    bang(150, 214, a - 2.9, 0.58);
    heart(190, 232, (a - 7.26) / 1.41, 0.85);
    rain(t, 7, true);
  }

  // No hat now.
  function wetwalk(t) {
    let q, u;
    const a = t - 80.5;
    behind(t, 78);
    const p = (a - 0.01) / 0.4017;
    const amt = 1 - ease(a, 2.45, 2.7) * 0.9;
    const dip = (0.5 + 0.5 * cos(tau * p)) * amt;
    const sw = sin(pi * p) * amt;
    const hitd = key(a, [0.94, 0], [1.02, 1], [1.25, 0.55], [1.55, 0]);
    const m = key(a, [1.45, 0], [1.58, 1], [1.78, 0.8], [1.92, 0]);
    const dry = ease(a, 2.52, 3.0);
    const up = ease(a, 2.72, 3.05);
    const sad = 1 - dry;
    const x = 250 + 12 * sw;
    const y = 366 + 10 * dip;
    const r = rider(a, {
      c: 0.2 * sad + 0.34 * hitd - 0.1 * m,
      hd: [0, -4 * m - 3 * up],
      tilt: -3 * sw - 5 * sad + 4 * m,
      lean: -2 * sw,
      wide: 0.02 * sin(a * 55) * sad,
      face: {
        look: [0, 5 * sad - 15 * up - 6 * m],
        ears: [0.72 * sad + 0.28 * hitd + 0.06, 0.8 * sad + 0.2 * hitd + 0.06],
        op: (1 - clamp(1.6 * hitd)) * (1 - 0.8 * m) * blink(a, 2.66, 3.55),
        lid: 0.26 * sad,
        ang: -16,
        meow: m,
        wet: sad,
        eye: 1 + 0.12 * up,
      },
    });
    bust(
      x,
      y,
      0.77,
      1.5 * sw,
      -6 * sad + 9 * sw,
      -6 * sad - 9 * sw,
      {
        look: [0, 9 * sad - 24 * up],
        tilt: -2 * sw + 2 * sad,
        lid: 0.34 * sad,
        ang: -12,
        op: blink(a, 0.4, 1.06, 2.68, 3.5),
        flat: 1,
        rider: r,
      },
      { neck: 9 * sad },
    );
    if (a < 0.96) {
      drop(x - 2, -20 + 134 * (a / 0.96) ** 3, 1.12);
    }
    spray(x - 2, 122, a - 0.95, 0.95, 8);
    if (1.2 < a && a < 1.5) {
      for (const j of [-1, 1]) {
        for (const i of range(2)) {
          path([x + j * (102 + 14 * i), 159, [x + j * (112 + 14 * i), 182 + 9 * sin(a * 40), x + j * (103 + 14 * i), 205]], K, 3);
        }
      }
    }
    for (const i of range(3)) {
      q = mod(a * 1.5 + i * 0.33, 1);
      if (a < 2.7) {
        drop(x + [-84, 86, 62][i], 206 + 120 * q * q, 0.34);
      }
    }
    rain(t, a < 2.6 ? 12 : 3, true, (x, y) => 165 < x && x < 330 && y > 105);
    if (a > 2.43) {
      u = ease(a, 2.43, 3.22);
      umbrella(251, -79 + 156 * u + 3 * sin(a * 5), 1.52, 0.15 + 0.85 * u);
    }
  }

  // Under one umbrella.
  function finale(t) {
    let joy, up, L, R_, uy, S, mx, rr, hnd, ux, gl;
    const a = t - 84.5;
    const q = ease(a, 0, 1.35);
    sky(t, a * 64, true, { n: 0, low: 44 });
    const p = (a + 0.05) / 0.8034;
    const dip = 0.5 + 0.5 * cos(tau * 2 * p);
    const sw = sin(tau * p);
    const z = 2.05 - 1.05 * q;
    const fx = 250;
    const fy = lerp(246, 250, q);
    tr(250, 250, z);
    tr(-fx, -fy);
    rain(t, 56, false, (x, y) => 86 < x && x < 414 && y > 150);
    street(t, 475);
    joy = ease(a, 2.05, 2.2);
    up = 1 - ease(a, 1.5, 1.9);
    L = step(p, 0, 0.55, 17, 0, 0);
    R_ = step(p + 0.5, 0, 0.55, 17, 0, 0);
    uy = 164 + 3 * dip + 3 * sin(a * 4);
    S = 0.8;
    mx = 250 + 5 * sw;
    rr = rider(a, {
      hd: [0, 2 - 2 * dip],
      tilt: -4 * sw + 5 * up,
      lean: -2 * sw,
      c: 0.05,
      paws: [null, null],
      face: { look: [6 * up, -14 * up], op: blink(a, 0.73, 1.95), happy: joy },
    });
    // his hand on the handle, her claws on the tip
    hnd = [92, -206];
    man(mx, 478, S, 1, {
      front: true,
      hip: [1.5 * sw, -126 + 4 * dip],
      lean: 1.6 * sw,
      feet: [
        [-17, L[1], L[1] > 3],
        [17, R_[1], R_[1] > 3],
      ],
      arms: [
        [-60 - 7 * sw, -116, 1, "relax", null],
        [hnd[0] - mx + 250, hnd[1], 1, "fist", null],
      ],
      sway: 6 * sin(tau * p - 1),
      flare: 2 + 2 * dip,
      face: { look: [8 * up, -20 * up], op: blink(a, 0.78, 1.9), happy: joy, flat: 1, rider: rr, tilt: -2 * sw },
    });
    ux = 250 + (hnd[0] + 2) * S;
    line(ux, uy - 44, ux, 478 + (hnd[1] + 22) * S, 5);
    path(
      [
        ux,
        478 + (hnd[1] + 20) * S,
        [ux, 478 + (hnd[1] + 40) * S, ux + 12, 478 + (hnd[1] + 40) * S],
        [ux + 22, 478 + (hnd[1] + 38) * S, ux + 22, 478 + (hnd[1] + 26) * S],
      ],
      K,
      5,
    );
    tr(ux - 26, uy, 1, 2.5 + 1.5 * sin(a * 3));
    umbrella(0, 0, 0.8, 1);
    restore();
    gl = ease(a, 1.9, 2.1);
    crow(ux - 30, uy - 101, 0.5, -1, {
      fly: a < 1.55 ? a * 13 : null,
      claws: "grip",
      cry: pulse(a, 1.63, 0.34),
      happy: a > 2.35,
      head: [0, 3 * gl],
      tilt: 10 * gl,
    });
    heart(108, 262, (a - 2.06) / 1.5, 1);
    restore();
    restore();
    if (a > 4.26) {
      iris(250, 262, 390 * (1 - ease(a, 4.26, 5.42)));
    }
  }

  // [start in seconds, scene]. The effects track follows these times.
  const cuts = [
    [0, portrait],
    [3.5, kitten],
    [7.5, lift],
    [10.5, gift],
    [14.5, wide],
    [20.25, together],
    [24, theft],
    [27.25, culprit],
    [30, launch],
    [32.5, alley],
    [38.5, gate],
    [44.25, climb],
    [48.25, roofs],
    [53.75, skid],
    [56.5, stalk],
    [60.25, reveal],
    [67, softened],
    [70, choice],
    [80.5, wetwalk],
    [84.5, finale],
  ];
  return (t) => cuts.findLast(([start]) => t >= start - 1e-6)[1](t);
}
