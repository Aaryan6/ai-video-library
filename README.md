# AI Video Library

Open collection of **live HTML, CSS, and GSAP building blocks**, **original code-synthesized sound effects**, and **AI-generated instrumental music** built for AI video workflows — animated captions, reusable motion primitives, full visual themes, pure-code backgrounds, transparent collage assets, synth SFX, and music beds.

Zero MP4 files. Every component runs live in the browser at 1080×1920 with a single paused GSAP timeline (`window.__timelines[id]`) and an editable `CONFIG` object at the top of the file.

## One-click AI agent setup (Claude Code, ChatGPT / Codex, Antigravity)

Paste this into your AI coding agent and it will clone the repo and install the skill automatically:

> Set up AI Video Library so you can use its 349 captions, animations, themes, backgrounds, synthesized SFX, and AI music in my videos:
> 1. Clone https://github.com/Aaryan6/ai-video-library to `~/ai-video-library`.
> 2. Copy `skill/` into your agent's skills folder (`~/.claude/skills/ai-video-library/`, `~/.codex/skills/ai-video-library/`, or `~/.gemini/config/skills/ai-video-library/`).
> 3. Write the cloned repo's absolute path into `library-path.txt` inside the installed skill folder.
> 4. Run `python <installed-skill>/scripts/lib.py check` to verify, then read `SKILL.md`.

## Browse online or locally

- **Live showcase:** https://aaryan6.github.io/ai-video-library/
- **Locally:** double-click [`index.html`](index.html) in any browser — no build step or server required. Hover any card to preview its live animation, or click to inspect its palette, fonts, motion details, and file path.

## What's inside

| Section | Count | Folder |
|---|---:|---|
| **Captions** | 18 | `captions/<slug>/` |
| **Animations** | 201 | `animations/components/<pack>/` |
| **Themes** | 21 | `themes/styles/<slug>/` |
| **Backgrounds** | 10 | `backgrounds/<slug>/` |
| **Assets** | 16 | `assets/<pack>/` (collage cutouts, cartoon people) |
| **Sound effects** | 40 | `sfx/synth/` (+ `make_sfx.py` generator) |
| **Music** | 43 | `music/` (AI-generated instrumentals + prompts) |
| **AI Skill** | 1 | `skill/` (`SKILL.md` + `scripts/lib.py` CLI) |
| **Stickman skill** | 1 | `skills/stickman/` (stick-figure films on any topic) |
| **Whiteboard skill** | 1 | `skills/whiteboard/` (a hand draws any topic on a whiteboard) |

All presenters shown in previews are **generated fictional stand-ins** — replace their image paths with your own footage or cutout plates.

## Use with AI agents (Claude Code, Codex, Cursor, Antigravity)

This repo includes a portable agent skill in [`skill/`](skill/SKILL.md) with a zero-dependency Python CLI ([`skill/scripts/lib.py`](skill/scripts/lib.py)).

1. Clone this repo, then copy `skill/` into your agent's skills directory (for example `~/.claude/skills/ai-video-library/` or `~/.gemini/config/skills/ai-video-library/`) and set `AI_VIDEO_LIBRARY=/path/to/ai-video-library` — or run the CLI directly from inside the repo:
   ```bash
   python skill/scripts/lib.py find --in captions
   python skill/scripts/lib.py find --in animations --type transition --where full
   python skill/scripts/lib.py find whoosh --in sfx
   python skill/scripts/lib.py use cap-amber-skewed-glow ./my-video-project
   python skill/scripts/lib.py update --preview
   python skill/scripts/lib.py update
   ```
2. `lib.py use` automatically copies the component HTML plus every font, stylesheet, script, and image it references into your project (and strips the preview-only `embed.js` player).
3. **Staying up to date:** `lib.py find` checks GitHub at most once every 24 hours and notifies you when new items are available without changing anything automatically. Run `python skill/scripts/lib.py update --preview` to inspect incoming commits and any diff to `SKILL.md` or `lib.py`, then `update` to pull library assets (it leaves your installed skill untouched unless you explicitly pass `--refresh-skill`).

## Make a stickman film on any topic

[`skills/stickman/`](skills/stickman/SKILL.md) is a second skill that draws and animates stick figures entirely in code: 56 actions, 15 feelings, clothes, about 40 props, crowds, speech bubbles, five looks, and original music with synced sound effects, rendered to MP4.

1. Copy `skills/stickman/` into your agent's skills folder (for example `~/.claude/skills/stickman/`).
2. Ask for `/stickman why small daily habits beat one big push`.

It needs Python 3 with `playwright`, `numpy`, `scipy` and `pillow`, Google Chrome, Node and ffmpeg. To see every action moving, open [`skills/stickman/assets/template/actions.html`](skills/stickman/assets/template/actions.html).

## Make a whiteboard video on any topic

[`skills/whiteboard/`](skills/whiteboard/SKILL.md) makes whiteboard explainers entirely in code: a hand with a marker writes the words and draws the pictures while a voice explains. It has about 80 ready drawings, people in 25 poses, a pen font, crossing out, circling, erasing and changing drawings, and pen sounds that follow the hand, rendered to MP4 (upright, wide or square).

1. Copy `skills/whiteboard/` into your agent's skills folder (for example `~/.claude/skills/whiteboard/`).
2. Ask for `/whiteboard why your phone battery dies faster in winter`.

It needs Python 3 with `playwright`, `numpy`, `scipy`, `pillow` and `faster-whisper`, Google Chrome and ffmpeg. The voice uses the Gemini API (`GEMINI_API_KEY`), or your own recording. For single moves, edit the nine animations in `animations/components/whiteboard/`.

## Using a component manually

1. Open any `captions/<slug>/caption.html` or `animations/components/<pack>/<slug>.html`.
2. Edit the `CONFIG` block at the top (words, timestamps, numbers, accent colors, or footage path).
3. Render with [HyperFrames](https://github.com/hyperframes/hyperframes) or any Chromium/GSAP frame-capture renderer using `window.__timelines["<composition-id>"].seek(t)`.

## Rebuilding the index

After adding or editing any component, run:

```bash
python build.py
```

This regenerates `catalog.json` and `data.js` in under a second.

## License

Released under the [MIT License](LICENSE). The MIT License covers the original code, HTML/CSS/GSAP templates, themes, captions, CLI, synthesized SFX, and AI-generated assets in this repository. Bundled third-party files (such as GSAP in `assets/vendor/`, fonts in `assets/fonts/`, and brand icons in `assets/icons/`) remain under their respective licenses.
