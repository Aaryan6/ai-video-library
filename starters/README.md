# Render your first MP4 in 2 minutes

Every caption, animation, and background in AI Video Library is a plain HTML file (1080x1920, or 1920x1080 for pieces marked 16:9) with one paused GSAP timeline exposed on `window.__timelines[id]` and a `CONFIG` object at the top.

That means any tool that can open a browser page and call `window.__timelines[id].seek(t)` can render it frame-by-frame into a crisp MP4. Pick whichever stack you already use.

**Want a square short?** Try [Under One Hat](#under-one-hat).

**Want a finished 16:9 film?** Pick one of the six starters below: [SaaS launch](#the-169-saas-launch-film), [Vox explainer](#starter-vox-explainer-169-long-form), [Transfusion launch](#starter-transfusion-169), [Cut Paper](#starter-cut-paper-169), [On Your Marks](#starter-on-your-marks-169), or [Dark Clay](#starter-dark-clay-169).

---

## Step 0: Grab a component into your folder

No need to clone the full repo. Copy any single item (with its fonts, CSS, and assets) into a project folder:

```bash
# With Node (no clone needed)
npx ai-video-library add cap-amber-skewed-glow ./my-video

# Or with the installed Python skill CLI (works with or without a local clone)
python skill/scripts/lib.py use cap-amber-skewed-glow ./my-video
```

Open `./my-video/captions/amber-skewed-glow/caption.html` and edit the `CONFIG` block at the top with your own words, timestamps, or colors.

---

## Under One Hat

[Watch the film](https://video.byap.dev/#item=starter-under-one-hat) or [browse its source](under-one-hat/). A detective lends his hat to a kitten in the rain. Then a crow steals it. The two chapters run for 24 and 66 seconds in one square film at 1080 × 1080 and 24 fps.

```bash
npx ai-video-library add starter-under-one-hat ./my-story
# From a library checkout with the Playwright and FFmpeg dependencies installed
python starters/playwright-ffmpeg/render.py ./my-story/starters/under-one-hat/index.html story.mp4 --fps 24
```

Edit `CONFIG` in the HTML for the palette, edge roughness, rain density and effects volume. In [story.js](under-one-hat/story.js), the list of cuts at the end links each start time to a drawing function. The coordinate system is a 500-unit square. Keep the cuts in sync with the effects track.

The detective, the kitten, the crow and the weather come from the [Torn Shadow theme](../themes/styles/torn-shadow/THEME.md). Use the same characters for your own story, or start from one of its six 9:16 pieces in [animations/components/torn-shadow](../animations/components/torn-shadow/).

The repository also includes the [Python animation and synthesis code](under-one-hat/python/): `rig.py` has the characters, `film.py` the scenes and `sound.py` the effects. It draws the same film, with its own paper texture. To run it, clone the repository or download the four Python files together. Install FFmpeg on PATH, then run these commands from the repository root.

```bash
python -m pip install numpy scipy opencv-python skia-python
python starters/under-one-hat/python/render.py story-python.mp4
python starters/under-one-hat/python/render.py --audio-only new-effects.mp3
```

The effects include footsteps, rain, meows, wingbeats and chirps. To change them, edit `sound.py` and replace `effects.mp3` with the new mix. No recordings or music are needed.

## The 16:9 SaaS launch film

[`saas-launch-16x9/index.html`](saas-launch-16x9/index.html) is a whole 30-second product launch video at 1920x1080, with music and sound effects already placed on the cuts. Copy it with everything it needs:

```bash
npx ai-video-library add starter-saas-launch-16x9 ./my-launch
# or
python skill/scripts/lib.py use starter-saas-launch-16x9 ./my-launch
```

Open `./my-launch/starters/saas-launch-16x9/index.html`. Everything you change is in the one `CONFIG` block at the top:

| Scene | Starts | CONFIG keys |
|---|---:|---|
| Messages pile up | 0.0 s | `messages`, `more`, `moreLabel` |
| The question | 3.0 s | `question` |
| Product name, on the drop | 5.9 s | `brand`, `intro`, `tagline` |
| The product window | 7.9 s | `app`, `heroTitle`, `heroCards` |
| Cursor close-up | 10.3 s | `spotlight` |
| Prompt typed in macro | 12.3 s | `promptLabel`, `promptPlaceholder`, `prompt`, `promptTools` |
| Workflow | 14.8 s | `workflow`, `workflowTitle` |
| Feature grid | 17.2 s | `features` |
| Three numbers | 19.7 s | `stats` |
| Customer quotes | 23.1 s | `quotes`, `proofTitle` |
| Logo and button | 25.6 s | `cta` |

- **Colours:** set `CONFIG.colors` and every scene follows.
- **Honest content:** the Marlo brand, the people, the quotes and the numbers are made up. Use your own real ones. No quotes or measured results yet? Fill those two scenes with plain facts, such as languages supported, minutes to set up, or what each feature does.
- **Timing:** scene starts sit on the beats of the music (`AT`, under CONFIG). If you change the track, move `AT` and the sound cues with it.
- **Sound:** the music and every sound effect are `<audio data-start data-duration data-media-start data-volume>` elements in the page, from `music/` and `sfx/synth/`. HyperFrames and `render.py` both read them.

Render it:

```bash
# HyperFrames: picks up the picture and the audio elements
cd ./my-launch/starters/saas-launch-16x9 && npx hyperframes render index.html -o launch.mp4

# Playwright + FFmpeg: mixes the page's own audio into the video
python starters/playwright-ffmpeg/render.py ./my-launch/starters/saas-launch-16x9/index.html launch.mp4

# Only the sound, as one file (for Remotion or an editor)
python starters/playwright-ffmpeg/render.py ./my-launch/starters/saas-launch-16x9/index.html mix.wav
```

In Remotion, make the composition 1920x1080, 30 fps, 900 frames, copy `./my-launch` into `public/`, and play the mixed sound next to the picture:

```tsx
<>
  <LibraryComponent src="my-launch/starters/saas-launch-16x9/index.html" compositionId="saas-launch-16x9" />
  <Audio src={staticFile("mix.wav")} />
</>
```

Need only one scene? Each is a separate 16:9 piece: `lib.py find --in animations --aspect 16:9`.

---

## Option 1: HyperFrames (native, fastest)

All components already follow the HyperFrames contract (`data-composition-id`, `data-width`, `data-height`, `data-fps`, `data-duration`, `window.__timelines`).

```bash
cd ./my-video/captions/amber-skewed-glow
npx hyperframes render caption.html -o out.mp4
```

To add a voiceover or music bed in HyperFrames, place an `<audio src="voiceover.mp3" data-start="0">` element inside the `[data-composition-id]` container, or mux audio after rendering with FFmpeg:

```bash
ffmpeg -i out.mp4 -i voiceover.mp3 -c:v copy -c:a aac -shortest final.mp4
```

---

## Option 2: Remotion

Copy [`remotion/LibraryComponent.tsx`](remotion/LibraryComponent.tsx) into your Remotion project, place the copied component folder inside `public/` (for example `public/amber-skewed-glow/`), and render it like any Remotion sequence:

```tsx
import { LibraryComponent } from "./LibraryComponent";

export const MyReel = () => (
  <LibraryComponent
    src="amber-skewed-glow/caption.html"
    compositionId="amber-skewed-glow"
  />
);
```

How it works: `LibraryComponent` loads the HTML inside a full-bleed `<iframe>`, waits for `window.__timelines[compositionId]` and web fonts via Remotion's `delayRender()`, and seeks the GSAP timeline deterministically to `frame / fps` on every frame.

---

## Option 3: Standalone Playwright + FFmpeg (zero framework)

If you want a plain script with no video framework, use [`playwright-ffmpeg/render.py`](playwright-ffmpeg/render.py).

Install dependencies once:

```bash
pip install playwright
playwright install chromium
# Also make sure `ffmpeg` is on your PATH
```

Render any HTML component to MP4 (optionally with an audio track):

```bash
python starters/playwright-ffmpeg/render.py \
  ./my-video/captions/amber-skewed-glow/caption.html \
  out.mp4 \
  --fps 30 \
  --audio voiceover.mp3
```

The frame size comes from the page, so 9:16 and 16:9 pieces need no extra flag. If a page has its own `<audio data-start>` elements they are mixed in; use `--audio` to replace them or `--silent` to leave them out.

Pass `--transparent` to render a transparent `.mov` (ProRes 4444) or `.webm` (VP9 with alpha) overlay you can drop straight onto footage in CapCut, Premiere Pro, or DaVinci Resolve.

---

## Starter: Vox explainer (16:9, long-form)

[`vox-explainer-16x9/index.html`](vox-explainer-16x9/index.html) is a finished 38-second sample at 1920x1080: seven scenes, three chapters, torn-paper chapter changes, a chapter rail, music and synced sound effects. It uses the [Vox Collage theme](../themes/styles/vox-collage/THEME.md), so keep it inside a clone of this repo, or copy `starters/vox-explainer-16x9/`, `themes/styles/vox-collage/`, `assets/`, `sfx/synth/`, `music/` and `animations/embed.js` with their folders.

Open the file in a browser to watch it. Add `#sound=1` for sound or `#vo=1` to read the script on screen while you record.

**Make it yours.** Everything is in `CONFIG.scenes`. Each scene names a `beat`, its `config` (words, numbers, pictures) and its `vo` line:

```js
{ beat: "chart", chapter: "The money", wipe: { number: "03", title: "THE MONEY", sub: "Who paid for it" },
  vo: "By 1890 the bill had tripled.", sfx: [["../../sfx/synth/count-ticks.mp3", 0.6, 0.35]], config: { ... } }
```

**Scale it to 8 to 15 minutes**

1. Write the script first, one `vo` line per scene, 8 to 20 words each. Leave out `dur` and each scene lasts as long as its line takes at `CONFIG.wpm`.
2. Set `chapter` and a numbered `wipe` on the first scene of each chapter. The rail works out the rest.
3. Record the voice. Use one file (`CONFIG.voiceover`) or one per scene (`voice: "take-07.mp3"`), then set `dur` and the times inside `config` from the word timestamps. `window.__voCues` lists every line with its start, end and expected length.
4. Turn your own pictures into halftone with `python themes/styles/vox-collage/halftone.py cutout.png assets/name.webp`.
5. For a long video, render each chapter from its own copy of the file and join the parts with FFmpeg. It is faster, and one fix does not mean rendering everything again.

**Render with sound**

```bash
python starters/vox-explainer-16x9/mix_audio.py starters/vox-explainer-16x9/index.html mix.wav
python starters/playwright-ffmpeg/render.py starters/vox-explainer-16x9/index.html explainer.mp4 --audio mix.wav --jpeg
```

The page sets the size, so the MP4 comes out at 1920x1080. The sample portrait, stills and clipping are generated. Replace them, or keep their labels.

---

<a id="starter-transfusion-169"></a>

## The 16:9 Transfusion launch film

[`transfusion-16x9/index.html`](transfusion-16x9/index.html) is a 28-second 3D launch film at 1920x1080 with no voice, ten scenes cut on a 120 BPM score, and live text driven by one `CONFIG` block. It uses the [Transfusion theme](../themes/styles/transfusion/THEME.md).

```bash
npx ai-video-library add starter-transfusion-16x9 ./my-launch
# or
python skill/scripts/lib.py use starter-transfusion-16x9 ./my-launch

python starters/playwright-ffmpeg/render.py ./my-launch/starters/transfusion-16x9/index.html launch.mp4 --jpeg
```

Open `./my-launch/starters/transfusion-16x9/index.html` and edit `CONFIG.shots` and `CONFIG.lines`:

| Scene | Starts | `seq` | Role |
|---|---:|---|---|
| Drop falls and bursts | 0.0 s | `drop` | Hook |
| Ride through a vessel | 4.0 s | `vessel` | Two fast claims |
| Drop crushes the bin | 6.0 s | `bin` | The old way is gone |
| Wave checks the code | 8.0 s | `lines` | The headline number |
| Eye wakes and dives in | 10.0 s | `eye` | Reveal on the drop |
| Values change the object | 14.0 s | `studio` | Product demo |
| Pads play the beat | 18.0 s | `pads` | Audio-synced demo |
| Eight-word recap | 20.0 s | `recap` | Rapid quarter-second cuts |
| Source counted | 22.0 s | `null` | Plain dark proof scene |
| End card | 25.0 s | `end` | Names, summary and link |

- **Sample content:** the sample is an unofficial fan film about the Blood language and Bloodshot studio. Replace every name, claim, number and link before publishing.
- **Baked-in 3D text:** `BLOOD` formed from cells is baked into the 3D frames in `drop` (after frame 57), `recap`, and `end`. Trim `drop` to frame 57 and swap `recap` / `end` to plain dark scenes (`seq: null`), or re-render the 3D shots following `themes/styles/transfusion/template/README.md`.
- **Single scenes:** eight of the scenes are also available as separate 16:9 pieces (`lib.py find transfusion --in animations --aspect 16:9`).

---

<a id="starter-cut-paper-169"></a>

## The 16:9 Cut Paper film

[`cut-paper-16x9/index.html`](cut-paper-16x9/index.html) is a 29-second film in cut and painted paper at 1920x1080, with music and sound effects in one file. It works without a voice.

```bash
npx ai-video-library add starter-cut-paper-16x9 ./my-film
# or
python skill/scripts/lib.py use starter-cut-paper-16x9 ./my-film

python starters/playwright-ffmpeg/render.py ./my-film/starters/cut-paper-16x9/index.html film.mp4 --jpeg
```

Open `./my-film/starters/cut-paper-16x9/index.html` and change the words in `CONFIG`. Each scene is one line:

| Scene | Starts | `type` | What you change |
|---|---:|---|---|
| Title | 0.0 s | `title` | `lines` |
| The dull result | 2.2 s | `desk` | `prompt`, `slides`, `label` |
| Books | 5.3 s | `shelf` | `word`, `labels` |
| Three examples | 7.6, 8.7, 9.8 s | `prints`, `strip`, `wave` | `word`, `prints`, `bars` |
| The number | 10.9 s | `wall` | `count`, `suffix`, `label`, `tiles` |
| The same request | 12.8 s | `prompt` | `text`, `key` |
| The good result, on the drop | 15.3 s | `launch` | `word`, `moonAt`, `climb` |
| Landing | 19.6 s | `landing` | `note`, `flag` |
| Back to the request | 21.8 s | `desk` | `prompt`, `inner` |
| Logo | 24.0 s | `logo` | `name`, `line`, `link` |

- **Your pictures:** `prints` and `tiles` take a plain list of image files.
- **Timing:** the sound file is made for these scene starts. If you move them, swap it for `music/kitchen-groove.mp3` and place sounds from `sfx/synth/` on your cuts.
- **Preview or render:** the browser preview uses light motion blur so it plays smoothly. A copy made with `add` or `use` renders with the full blur. Keep `--jpeg`: paper grain makes PNG frames several times slower.
- **Adding a voice:** this script fits the picture. Start each line at the time shown and lower the music under it.

| Starts | Line |
|---:|---|
| 0.1 s | Fade in. |
| 2.2 s | That's the only move my AI knew. |
| 5.1 s | So I gave it a library. |
| 7.6, 8.7, 9.8 s | Captions. Motion. Sound. |
| 10.9 s | Over five hundred parts. |
| 12.6 s | Then I asked again. |
| 22.3 s | Same prompt. |
| 24.3 s | AI Video Library. |
| 26.1 s | Free, and open source. |

---

<a id="starter-on-your-marks-169"></a>

## The On Your Marks film (16:9 or 9:16)

[`on-your-marks-16x9/index.html`](on-your-marks-16x9/index.html) turns a speech or podcast clip into a 29-second film that feels like a sports campaign, with music and sound effects.

```bash
npx ai-video-library add starter-on-your-marks-16x9 ./my-film
# or
python skill/scripts/lib.py use starter-on-your-marks-16x9 ./my-film

python starters/playwright-ffmpeg/render.py ./my-film/starters/on-your-marks-16x9/index.html film.mp4 --jpeg
```

- **Words, pictures and times:** all in `CONFIG`. Each scene is one line.
- **Upright:** change `data-width` to `1080` and `data-height` to `1920` on the stage. The words move to fit. Check `x` and `y` on the photos.
- **Your own clip:** run `npx ai-video-library add theme-style-on-your-marks ./my-film` too. It brings the guide and `frames.py`, which turns a video into frames and cuts the speaker out. The steps are in the [theme guide](../themes/styles/on-your-marks/THEME.md).
- **Timing:** the sound file is made for these scene starts. If you move them, use `music/on-your-marks.mp3` and place sounds from `sfx/synth/` on your cuts.
- **Before you publish:** the speaker, the runner and the words in the sample are made up. Replace them.

---

<a id="starter-dark-clay-169"></a>

## The 16:9 Dark Clay film

[`dark-clay-16x9/index.html`](dark-clay-16x9/index.html) is a 37-second launch film for an AI model or a product, in clay, at 1920x1080, with music and sound effects in one file. It works without a voice.

```bash
npx ai-video-library add starter-dark-clay-16x9 ./my-film
# or
python skill/scripts/lib.py use starter-dark-clay-16x9 ./my-film

python starters/playwright-ffmpeg/render.py ./my-film/starters/dark-clay-16x9/index.html film.mp4 --jpeg --gpu
```

**Keep `--gpu`.** The clay is 3D and drawn by your graphics card. Without the flag a frame can take a minute. With built-in laptop graphics the whole film takes around 10 minutes.

Open `./my-film/starters/dark-clay-16x9/index.html` and change `CONFIG`. Each scene is one line, and `at` is in beats:

| Scene | Beat | Starts | `type` | What you change |
|---|---:|---:|---|---|
| Name, and the claim that lands on it | 1 | 0.5 s | `name` | `word`, `claim` |
| A date that slipped | 8 | 4.4 s | `date` | `month`, `day`, `year`, `crush` |
| A wall of chips | 16 | 8.7 s | `chips` | `label`, `count`, `unit`, `then` |
| Scores and a rank | 24 | 13.1 s | `chart` | `bars`, `mark`, `rank`, `source` |
| A quote and its small print | 35 | 19.1 s | `bubble` | `quote`, `by`, `print`, `source` |
| A share, in balls | 44 | 24.0 s | `balls` | `lit`, `words`, `by`, `then` |
| Prices | 52 | 28.4 s | `price` | `models`, `unit`, `currency` |
| The verdict | 59 | 32.2 s | `name` | `word`, `ask`, `answer` |

- **Timing:** the sound file is made for these scene starts. If you move them, use `music/funk-pop-slap-bass.mp3` and place sounds from `sfx/synth/` on your beats.
- **Before you publish:** Lump 2, its rivals and every score, price, date and quote are made up. Replace them, and check each one against its source.
