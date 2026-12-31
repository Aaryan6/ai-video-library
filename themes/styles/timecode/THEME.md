# Timecode

## In one line
A cyber-thriller cut to a drum. Every shot is a photographed place, the big words stand inside it, and the proof floats in front on dark glass.

Best for tech investigations, privacy and security stories, and any story that is proved by documents. It works with a voice and no presenter.

## The rule that matters most
**No flat slides.** If a frame would still work with the photograph taken away, it is wrong.

Depth is what makes the look, so each shot needs at least two of these: a photographed room, words inside that room, a cut-out in front of the words, tilted glass closer to the lens.

## Palette
| Token | Hex | Use |
| --- | --- | --- |
| `--tc-void` | `#04070c` | ground, always behind a photo |
| `--tc-night` | `#0c1420` | lifted dark, the body of the glass |
| `--tc-cyan` | `#38bdf8` | machines, screens, and what the subject says for itself |
| `--tc-pale` | `#8be9ff` | thin cyan lines and ticks |
| `--tc-crimson` | `#e11d48` | the accusation, highlights |
| `--tc-red` | `#ff3d5e` | crimson for thin lines and numbers on dark |
| `--tc-ice` | `#f8fafc` | reading text |

Contrast between shots comes from the photographs: a bright window, a black corridor, a cyan aisle. Never use a flat field of colour. Keep the picture clean, with no added grain or flicker.

## Type
| Role | Font | Notes |
| --- | --- | --- |
| Words in the room | Archivo 800, uppercase | fitted to about 740 px, capitals stretched down until the head cuts into the last line |
| Numbers on glass | Anton | 128 to 170 px |
| Document text, subtitles | Inter 500 to 700 | 43 to 49 px, title 70 px |
| Chips, labels, timecode | JetBrains Mono 500 | 27 to 32 px |

All four load from `assets/fonts/` in this library. Do not copy them here.

## The four signature moves
1. **Behind the head.** Three layers: room, words, cut-out. The words take `multiply` on a bright window, blurred 1 to 4 px, the further line more than the nearer one. The cut-out moves about 16% more than the room. `Timecode.sandwich()` and `Timecode.roomWords()`
2. **Into the eye.** A macro eye wears two rings with one tick per unit. Both fill at the same speed, so the smaller number stops first. The arcs are true to scale. `Timecode.rings()`
3. **The tunnel.** Walls papered with a word rush toward a lit doorway. Twice per film at most, about three seconds each, and always toward a place. The floor stays open so the photographed floor shows. `Timecode.tunnel()`
4. **The receipt.** A tilted sheet of dark glass with corner reticles and a source chip. Highlights wipe left to right behind the exact words, crimson for the accusation and cyan for the other side's claim. `Timecode.glide()` and `Timecode.mark()`

Each move is also a ready component in `animations/components/timecode/`.

## Going from place to place
- **Go through something:** a pupil, the back of a head, a doorway. The next place opens inside it with a soft round wipe (`Timecode.wipe()`).
- **Hard cut** on a count, with a white flash of 0.16 s.
- **Light:** the doorway fills the frame, then fades off the next place in under a count.

## Rhythm
Built for about 110 BPM. One count is 0.545 s. Every cut, landing and highlight starts on a count, a half or a quarter.

- Record the voice first, then move each cut to the nearest half count of its word. Never stretch the voice to fit the music.
- **The drop-out:** drums stop, the frame settles and a small crimson timecode runs under the subtitle. Two to four counts, on the line that hurts.
- When something heavy lands the frame jolts: 22 px in 0.045 s, back in 0.3 s (`Timecode.knock()`).
- One long shot near the end should have no cuts. The fast parts need it.
- End on the exact framing of the first frame.
- `music/cyber-thriller-pulse.mp3` in this library was made for this look (110 BPM). Measure the tempo of any other track before you cut to it.

## Evidence
- A receipt always names its source on the chip.
- Words and their order never change. If you turn a light page into dark glass, say so in your notes.
- Drawn screens and generated photos show what is being described. They are never the proof.
- Label made-up or lab numbers as such on the same screen.

## Safe zone
- Subtitle: centred, 584 px wide, y 1322 to 1454, two lines at most. It stays clear of the button column on the right.
- Glass ends above y 1290 when there is a subtitle.
- Anything that must be read sits between y 220 and 1500. Photos, tunnel walls and reticles may run outside.

## Plates
The photos in `assets/` are **AI-generated stand-ins**. They show no real person or place.

| File | Use |
| --- | --- |
| `desk-back.jpg`, `desk-back-fg.webp` | person from behind at a bright window, and the same person cut out |
| `macro-eye.jpg` | the eye. Iris centre 537, 950, radius 231 |
| `server-corridor.jpg` | the tunnel's floor and doorway. Doorway centre 543, 962 |
| `archive.jpg` | the aisle behind the receipt |

To make your own, 1080x1920:

> Photoreal cinematic still, vertical 9:16, [place and subject], volumetric haze, cyan key light with a crimson rim, deep obsidian shadows, shallow depth of field, anamorphic lens, dark lower third. No text, no letters, no logos, no watermark.

Put the subject on the centre line and keep the top third clear when words will stand behind it. Check every plate at full size for stray lettering. For a cut-out, use any background remover, then pull the edge in by 1 px, or a light halo shows when the word behind it changes.

## Don't
- No plain slide, and no type on an empty background.
- No giant type in front of everything. Big words belong inside the room.
- No button card or call-to-action box.
- No grain, flicker, glitch, VHS or hacker green.
- No coloured stripe along the edge of the glass.
- No made-up quote, and no receipt without a source.

## How to use it
```html
<link rel="stylesheet" href="theme.css" />
<div class="tc-stage">
  <div class="tc-plate"><div class="tc-cam" id="room"><img src="room.jpg" /><div id="words" style="position:absolute;inset:0;mix-blend-mode:multiply"></div></div></div>
  <div class="tc-plate"><div class="tc-cam" id="front"><img src="room-cutout.webp" /></div></div>
  <div class="tc-lens"></div>
</div>
<script src="../../../assets/vendor/gsap.min.js"></script>
<script src="theme.js"></script>
<script>
  const tl = gsap.timeline({ paused: true });
  // [time, [zoom, x, y], ease]. The camera holds photo point 543, 960
  Timecode.sandwich(tl, "#room", "#front", 543, 960, [[0, [1.3, 540, 985]], [0.7, [1.12, 540, 1000], "expo.out"], [4, [1, 540, 965], "sine.inOut"]]);
  Timecode.roomWords(document.getElementById("words"), [{ text: "Zero", x: 172, y: 150, w: 740, h: 262, blur: 3 }], "");
  (window.__timelines = window.__timelines || {})["your-composition-id"] = tl;   // for HyperFrames
</script>
```

- The whole preview is driven by the `CONFIG` block in `preview.html`. Its times are counts of the beat.
- Every frame depends only on the time of the timeline: no clock and no random numbers.
- Never put a CSS filter on an `<img>` that the camera moves. Filter the file instead, or playback gets slow.
- Give later tweens of the same element `immediateRender: false`. `Timecode.path()` does this for you.

## The preview
`preview.html` runs 14.2 s and is silent. The investigation, the module "Nightjar", the dossier and all numbers in it are made up.
