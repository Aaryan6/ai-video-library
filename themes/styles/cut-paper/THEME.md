# Cut Paper

## In one line
Everything is cut from painted paper: huge Caslon letters that arrive as two scissor halves, a few simple props, and one yellow dot that travels through the whole film.

## The rule that makes it work
One dot, never two. It starts as a full stop and keeps changing its job: it is the playhead on the timeline, it walks along the books, bounces on the sound wave, types the prompt, presses the return key, becomes the moon, and grows into the yellow end card. The viewer's eye never has to look for the next thing.

The second rule is the frame rate. Paper moves at 15 pictures a second, like stop-motion. The camera moves at the full frame rate with motion blur. If both are smooth it looks like a slideshow, if both are stepped it looks broken.

## Shape of the edit
The sample film is 29 seconds at 110 beats per minute, so a beat is 0.545 s. Scenes start on a beat and the big reveal sits on the drop in the music.

| Second | Scene | Job |
|---|---|---|
| 0 to 2.2 | `title` FADE IN | hook, readable at once |
| 2.2 to 5.3 | `desk` with plain slides | the problem: every slide does the same dull fade |
| 5.3 to 7.6 | `shelf` | the answer has a name |
| 7.6 to 10.9 | `prints`, `strip`, `wave` | three examples, two beats each |
| 10.9 to 12.8 | `wall` | the number, with one tile per item |
| 12.8 to 15.3 | `prompt` | the same request again. The camera flies through a letter |
| 15.3 to 21.8 | `launch`, `landing` | the drop: the good result |
| 21.8 to 24 | `desk` with the film inside | pull back, it was that same prompt |
| 24 to 29 | `logo` | name, one line, link |

For another subject keep the shape: dull result, answer, examples, number, same request, good result, name.

## Look
| Thing | Value |
|---|---|
| Edges | rough by 1 to 2 px, and the cut changes slightly 6 times a second |
| Grounds | one flat colour per scene: petrol `#17434A`, ink `#232323`, tomato `#DC4A2E`, teal `#2F7270`, cream `#F3EEE0`, night `#10313B` |
| Paper | dry brush on letters and grounds, sponge on dark areas, fibre on cream. Black and white textures at low strength |
| Depth | one soft shadow, straight below each piece. No gradients and no glow |
| Yellow `#FFD03D` | the dot, the moon, the end card, and the small line under a number. Nothing else that is large |
| Cuts | hard cuts on the beat, a page sliding up, or one whip to the right. No cross-fades |

## Words
- Condensed Caslon Bold for the big word, one word per scene where possible.
- A plain grotesque for small lines, a typewriter-width face for prompts and links.
- Letters come from `glyphs.js` as outlines, so there is no font to load. It covers Latin with accents. Any other script uses a system font and still gets cut in half and textured. For best results in those scripts, check a still before you render.
- Text shrinks to fit, but short is better: up to 8 letters for a big word, 12 for books, 40 characters for a prompt.

## Sound
- Paper flicks on every pair of halves, a stone thud when something heavy lands, small clicks for typing, one riser into the drop.
- `assets/cut-paper-score.mp3` has the music and every effect for the sample film's timing. If you move scenes, use `music/kitchen-groove.mp3` and the sounds in `sfx/synth/`, and place them on your own cuts.
- It works with no voice. With a voice, keep the music at least 10 dB below it and let the picture hit slightly before the word.

## Signature shots
| Shot | Animation |
|---|---|
| Letters cut in two halves | `cp-scissor-title` |
| Books that spell a word | `cp-book-spines` |
| Prints and a film strip | `cp-print-strip` |
| Paper sound wave | `cp-paper-wave` |
| A number over its own wall | `cp-tile-wall-count` |
| Fly through a typed letter | `cp-prompt-fly-through` |
| Rocket climb with a counter | `cp-rocket-climb` |
| A mark cut out of the logo | `cp-cut-mark-logo` |

## Make your own
1. Copy `starters/cut-paper-16x9` and change the words in `CONFIG`. Every option is listed at the top of `cut-paper.js`.
2. Drop, repeat or reorder scenes. Each one is `{ at, type, ... }`. Keep `at` on a beat of your music.
3. Use your own pictures in `prints`, `strip` and `wall`: give a list of files, or one sheet.
4. Change the colours with `CONFIG.colors`. Keep one accent only.
5. To add a new prop, draw it as a polygon with `poly()` inside a new scene function in `cut-paper.js`. Rough edge, paint and shadow come for free.

## Do not
- Show a second dot, or use yellow for a large shape that is not the dot.
- Fade things in. The film makes fun of that.
- Put two ideas on one ground colour. New idea, new paper.
- Type a number you cannot source.

## About the preview
The film is about this library. The people in the sample pictures are AI-generated stand-ins from other pieces here. 384,400 km is the average distance from Earth to the Moon, and the Apollo crews took about three days to get there.
