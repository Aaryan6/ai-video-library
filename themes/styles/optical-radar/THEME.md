# Optical Radar

## In one line
Glowing data curves climb in front of a dark ribbed glass screen, blue for the past and gold from the turning point on, with big white Inter numbers hung from the left edge and a tiny figure standing at the start of every graph.

Design inspiration: 1980s Swiss optical-radar exhibition posters.

## Palette
| Token | Hex | Use |
| --- | --- | --- |
| `--or-night` | `#050911` | ground, and the dark behind every graph |
| `--or-navy` | `#0a1a36` | lifted cells of the dark screen |
| `--or-cobalt` | `#0f3166` | bright cells of the dark screen, mostly in the empty top and bottom |
| `--or-cyan` | `#3eb5e8` | curves before the turn, their glow, the radar sweep |
| `--or-ice` | `#d3f1fb` | the main curve just before the turn |
| `--or-gold` | `#f4e68a` | the turn and everything after it: curve, date, end point |
| `--or-white` | `#f7fafc` | all type, the figure, the floor line, the centre of the end point |
| `--or-pine` | `#2f8f78` | a few cells at the edge of the light, never type |

**Gold is a date.** It only marks the turning year and later (`turn` in CONFIG). Do not use it to decorate a word or a curve that ends before the turn.

## Type
Inter from `assets/fonts/inter-latin-var.woff2`. Do not copy the font here.

| Role | Weight | Size at 1080 wide | Tracking |
| --- | --- | --- | --- |
| Reading, two lines ("17 / hours") | 600 | 184 | -0.05em |
| Reading, one line ("52.9%") | 600 | 232 | -0.05em |
| Headline, stacked | 600 | 128 to 210 | -0.05em |
| The next year, alone | 600 | 420, 230 above the speaker | -0.06em, -0.055em |
| What is measured | 600 | 48 | -0.035em |
| Caption | 600 | 62 | -0.035em |
| Dates, sources, level labels | 500 | 40, nothing smaller | -0.025em |

- Everything hangs flush left from x 54. Capitals of the first line start at y 286.
- Leading is 1.0. Small lines sit tight under the big ones, like a poster's title block.
- Only captions are centred.

## The ribbed screen
- **80 vertical ribs**, one every 13.5 px, with a fine saw-tooth edge. They never move. Only the light behind them does.
- Behind the ribs sit cells of 54 x 60 px, four ribs in each. In the hook, grid and closing beats they are half that size.
- Each cell has **two colours**: one on its ribs and a darker one in the gaps. That is what makes the screen look woven. Plain dark stripes over a mosaic look like a blind.
- **Graph first.** Between y 250 and y 1500 the screen stays between `#050911` and `#0f3166`. A little more cobalt and pine is allowed above and below. A bright cell behind a curve hides the curve.
- **The lit mosaic is saved for one idea**: the horizon, the year nobody has numbers for. There the cells go from cobalt through cyan to gold, with a few pine ones and a few dropouts. It fades on all four sides, so no edge cuts it.
- A soft cobalt sweep crosses the ribs in 1.9 s at the start of a graph beat, so the quiet part of the graph is never still.

## Curves
- One main curve per graph, 8 px, 13 px in a dive. A dark casing and a soft glow keep it apart from the screen.
- Colour runs along time: cobalt, cyan, ice white, then gold at the turn and white at the latest reading.
- The latest reading ends in a gold point with a white centre. Before the turn the pen is a small ice point.
- **Ribbed fill:** the ribs show again under the curve only, 24% at the line and 0 at the floor, blue before the turn and gold after. It is clipped to the curve.
- In a montage the earlier curves stay as 3 px traces at 13%. They are memory. If you can read them, they are too bright.
- Horizontal level lines give a number a meaning ("1 working day"). Two at most.
- Floor line: y 1320, full width, 2.5 px white. Dates under it at y 1378, first date white, the turn gold.

## The scale figure
- A plain white architect's figure: long coat, hands in pockets, no face.
- It stands on the floor line at **x 76, locked to the left**, 86 px tall in a graph and 62 px in a split.
- The plot starts at x 124, so no curve ever crosses it.
- On the grid it takes the place after the last small chart. In the push-in it grows to about 250 px and hardly leaves its place.

## Speaker framing
- **No side margins, no card, no rounded corners.** The picture always reaches the left, right and bottom edge. Full frame, it reaches the top too.
- Split: band of graphs from y 0 to 640, speaker from y 640 down. Hair starts just under the edge, chin above y 1400.
- Full frame: scale 1.0 to 1.2, eyes between y 650 and 800.
- Hard cuts only. Nothing is ever drawn over the face.
- A 2.5% push across the shot is enough. Keep the colour close to natural (saturation 94%, contrast 105%).
- **At most 25% of the running time.** The graphs carry the story and the speaker sets up the next one.

## Captions
- One line, up to about 26 characters, building word by word. The line is centred on the words said so far and recentres as each one lands.
- White with a 5 px dark casing and a soft shadow. A word is solid from its first frame and settles 5 px in 0.04 s.
- Baseline y 1470, or 1486 under a split. It must stay clear below the chin.
- No caption when the headline already says the same words.

## Motion
| Move | Timing |
| --- | --- |
| Flat years of a curve | slow, linear or eased, about 1 s |
| The climb | 0.5 to 0.7 s, ease in and out |
| Headline line in | 0.14 s, on its word |
| Montage card | 0.6 s each, drawn in 0.36 s |
| Grid lines fly onto one axis | 0.6 s |
| Push to the figure | 0.5 s, height x3.4, width nearly unchanged |
| Axis 50 times taller | 0.65 s |
| Mosaic opens | 0.6 s, then a slow 3% breath |

Hold the finished graph for at least 0.6 s after the climb.

## Six-part arc
As in `preview.html` (18 s):

| Time | Part | Beat types |
| --- | --- | --- |
| 0 to 2 | Hook. Title complete on the first frame, curves above the speaker turn gold | `split` |
| 2 to 6.4 | One curve from "36 seconds" to "17 hours", then a dive into a second one as it breaks 41% | `chart`, `chart` |
| 6.4 to 9.2 | Three curves in quick cuts, then the speaker, full frame | `montage`, `speaker` |
| 9.2 to 12.2 | 35 small charts: flat, flat, then gold all at once | `grid` |
| 12.2 to 16.5 | All lines on one axis, "That's us.", the axis 50 times taller, one flat line, "2027" over the mosaic | `wall`, `flat`, `horizon` |
| 16.5 to 18 | Closing split with the open question | `end` |

Use the beats your story needs. `chart`, `montage` and `speaker` alone make a good reel.

## Safe zone
- All words sit between **y 286 and y 1498**.
- Below y 1110 nothing you have to read goes past x 930, except the centred caption.
- Above y 250 and below y 1500 there is only screen, or the speaker's clothes.

## Cover, 1080x1920
| Element | Position |
| --- | --- |
| Dark ribbed band with the wall of curves turning gold at the right | y 0 to 640 |
| Headline, two lines, white Inter 600, 128 to 140 px | x 54, capitals from y 286 |
| Figure on the floor line | x 76, y 604 |
| Speaker, full width, calm mid-sentence face | y 640 to the bottom |

No caption on the cover. For a cover without a speaker, use one breakout curve with its number at 232 px. Keep the headline and the face inside the centre 3:4 crop (y 240 to 1680).

## Do
- Put the biggest number of the sentence in the biggest type.
- Say what is measured and where it comes from, right under the number.
- Let the flat years be flat. The climb needs them.
- Tell the viewer when a measure has no reading after the turn ("Blue: no 2026 reading yet").
- Say it on screen when you change the axis.

## Do not
- No lit cells behind a graph.
- No gold before the turn.
- No curve drawn into the future. The next year gets light and a question.
- No margins, frames or cards around the speaker.
- No text, line or graphic over the face.
- No second typeface, no italics, no all-caps headlines.
- No moving ribs, glitch, scanline flicker or 3D tilt.
- No figures made up to fit the shape of a curve.

## How to use it
```html
<link rel="stylesheet" href="theme.css" />
<div class="or-stage"><canvas id="radar" width="1080" height="1920"></canvas></div>
<script src="../../../assets/vendor/gsap.min.js"></script>
<script src="theme.js"></script>
<script>
  const reel = OpticalRadar.create(document.getElementById("radar"), {
    duration: 5, turn: 2026,
    photos: { a: "speaker.webp" },                                    // your file, relative to the page
    data: { sales: [[2021, 2], [2023, 5], [2025, 14], [2026.5, 90]] },   // [year, value]
    captions: [[0.2, 1.6, "Nothing for years."], [2.0, 2.9, "Then this."]],
    beats: [
      { type: "chart", in: 0, out: 3.5, data: "sales", top: 480, from: "2021", label: ["Orders", "in a day"],
        draw: [[0, 2021], [1.8, 2025], [2.4, 2026.5]], reads: [[0, ["2"], ["Source"]], [2.2, ["90"], ["Source"]]] },
      { type: "speaker", in: 3.5, out: 5, photo: "a", crop: { s: 1.08, y: -70 } },
    ],
  });
  OpticalRadar.mount("your-composition-id", reel);   // paused GSAP timeline + hf-seek for HyperFrames
</script>
```

- Without GSAP, wait for `reel.ready` and call `reel.render(t)`. The picture depends only on `t`: no clock and no random numbers.
- `top` in a chart is the y of its highest point. Give a one-line number 480 or more and a two-line number with a wide curve 660 or more, so the line stays clear of the type.
- `series` takes your own set of measures for `split`, `grid`, `wall` and `flat`. Each one is scaled to its own highest value. Up to 41 fit on the grid. Without it, `OpticalRadar.sample()` draws 35 made-up curves.
- `captions` also takes a transcript: `[{ word, start, end }, ...]`.
- `crop.y` is where the top of the 9:16 picture sits. In a split, use about `655 - (y of the top of the hair)`.
- Moving footage: give a photo as a function, `a: (t) => frameAt(t)`, that returns a loaded image, canvas or video for that moment. For a render, load the frame before calling `render(t)`.

## The stand-in photos
`assets/presenter-a.webp` and `assets/presenter-b.webp` are **AI-generated, fictional stand-ins**. They show no real person. Replace them with your own speaker. All numbers and curves in the preview are made-up sample data.
