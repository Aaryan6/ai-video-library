# Dark Clay

## In one line
One lump of clay in a dark room keeps turning into the next thing: a name, a calendar, a chip, a bar, a speech bubble, a price.

## The rule that makes it work
Nothing fades in and nothing is swapped. Every scene grows out of the lump and is pulled back into it, so the whole film is one piece of clay. Heavy things fall on other things and flatten them, and the flattened thing stays in the picture.

The second rule is the frame rate. Clay moves 6 pictures a beat (11 a second), like stop-motion, and the fingerprints shift a little each time. The camera moves on every frame.

## Shape of the edit
The sample film is a model launch: 37 seconds at 110 beats per minute, so a beat is 0.545 s. Times in `CONFIG` are in beats.

| Beat | Second | Scene | Job |
|---|---|---|---|
| 0 to 8 | 0 to 4.4 | `name` with `claim` | the name, then the promise lands on it, on the drop in the music |
| 8 to 16 | 4.4 to 8.7 | `date` | when it was due, and when it came |
| 16 to 24 | 8.7 to 13.1 | `chips` | what it took, two numbers |
| 24 to 35 | 13.1 to 19.1 | `chart` | the score: old version, new version, then the rivals and a rank |
| 35 to 44 | 19.1 to 24 | `bubble` | the claim again, and its small print |
| 44 to 52 | 24 to 28.4 | `balls` | one share you can count |
| 52 to 59 | 28.4 to 32.2 | `price` | the price next to a rival |
| 59 to 68 | 32.2 to 37.1 | `name` with `ask` and `answer` | the promise as a question, and the verdict lands on it |

For another subject keep the shape: promise, facts one at a time, the same promise as a question, a short answer. It fits product launches, reviews, yearly numbers and fact checks.

## Look
| Thing | Value |
|---|---|
| Grounds | one dark colour per scene: black `#0B0B10`, night `#0A1030`, wine `#2A0810`, pine `#051D17`, plum `#1B0A2A`. The next one spreads over the last like a second sheet |
| Clay | off-white `#FBF3E4` is the lump. Red `#E5432D` is for things that land and for the thing the film is about. Yellow `#FFCB2E` is for the number to remember |
| Light | one warm lamp upper left, a thin cool edge lower right, corners that fall into the dark |
| Surface | soft dents, curved fingerprint ridges in patches, edges never perfectly straight |
| Cuts | none. The lump carries you from scene to scene |

## Words
- Rubik Black for everything. It is thick enough to look like clay.
- One idea per screen: a word of 2 to 9 letters, or a number with its unit, or a line of up to about 24 letters.
- Words shrink to fit. Thin lines get soft after about 40 letters, so split them in two.
- Scripts that Rubik does not cover use a system font and still turn into clay. Check a still first.

## Sound
- A low hit and a stone thud when something lands, small pops for letters and balls, clicks for the chip, one short riser before the score.
- `assets/dark-clay-score.mp3` has the music and every effect for the sample film's timing. If you move scenes, use `music/funk-pop-slap-bass.mp3` and the sounds in `sfx/synth/`, and place them on your own beats.
- It works with no voice. With a voice, keep the music at least 10 dB below it and let the thing land just before its word.

## Signature shots
| Shot | Animation |
|---|---|
| A lump bursts into a name | `dc-lump-name` |
| A slab flattens the name | `dc-slab-claim` |
| The new year squashes the old one | `dc-crushed-date` |
| One chip, then a wall of them | `dc-chip-wall` |
| Scores with a rank badge | `dc-score-chart` |
| A quote and its small print | `dc-small-print` |
| A percentage in balls | `dc-ten-balls` |
| Prices as balls | `dc-price-balls` |
| A question, squashed by its answer | `dc-question-slab` |

## Make your own
1. Copy `starters/dark-clay-16x9` and change `CONFIG`. Every option is listed at the top of `dark-clay.js`.
2. Drop, repeat or reorder scenes. Each one is `{ at, type, ... }` with `at` in beats. Give a scene at least 7 beats. The last beat is used to pull everything back into the lump.
3. Use `type: "words"` for a fact that has no number.
4. Change the colours with `CONFIG.colors`, or one ground with `ground: "wine"` on a scene.

## Rendering needs a graphics card
The clay is real 3D, drawn by your graphics card. A browser without one takes many seconds per frame.

- With the included renderer, always add `--gpu`:
  `python starters/playwright-ffmpeg/render.py film/index.html film.mp4 --jpeg --gpu`
- On a laptop with built-in graphics expect about half a second per frame, so around 10 minutes for the sample film.
- In another renderer, start Chrome with its graphics card on. The page logs a warning when it is drawing without one.
- The browser preview draws smaller while it plays, drops pictures instead of slowing the page down, and sharpens when you pause.
- The timeline is added to `window.__timelines` once the clay shapes are made, 1 to 6 seconds after the page opens. A renderer has to wait for it.

## Do not
- Show fake screenshots of what a product made. This theme is for facts.
- Put a number or a quote on screen that you cannot source. Write the source in the small line, and quote people word for word.
- Cut the bars of a chart. They start at zero, so their heights are honest. Price balls compare by area.
- Use a light ground. The lamp needs the dark.

## About the preview
Lump 2, its rivals, the scores, the prices, the dates and the quotes are all made up. Replace every one. Rubik is under the SIL Open Font License.
