# Render your first MP4 in 2 minutes

Every caption, animation, and background in AI Video Library is a plain 1080x1920 HTML file with one paused GSAP timeline exposed on `window.__timelines[id]` and a `CONFIG` object at the top.

That means any tool that can open a browser page and call `window.__timelines[id].seek(t)` can render it frame-by-frame into a crisp MP4. Pick whichever stack you already use.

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
