# Render your first MP4 in 2 minutes

Every caption, animation, and background in AI Video Library is a plain HTML file (1080x1920, or 1920x1080 for the 16:9 packs) with one paused GSAP timeline exposed on `window.__timelines[id]` and a `CONFIG` object at the top.

That means any tool that can open a browser page and call `window.__timelines[id].seek(t)` can render it frame-by-frame into a crisp MP4. Pick whichever stack you already use.

**Making a long YouTube explainer?** Start from [`vox-explainer-16x9/`](#starter-vox-explainer-169-long-form) at the end of this page.

---

## Step 0: Grab a component into your folder

No need to clone the full repo. Copy any single item (with its fonts, CSS, and assets) into a project folder:

```bash
# With Node (no clone needed)
npx github:Aaryan6/ai-video-library add cap-amber-skewed-glow ./my-video

# Or with the installed Python skill CLI (works with or without a local clone)
python skill/scripts/lib.py use cap-amber-skewed-glow ./my-video
```

Open `./my-video/captions/amber-skewed-glow/caption.html` and edit the `CONFIG` block at the top with your own words, timestamps, or colors.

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
