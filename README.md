# AI Video Library

Open collection of **live HTML, CSS, and GSAP building blocks**, **original code-synthesized sound effects**, and **AI-generated instrumental music** built for AI video workflows — animated captions, reusable motion primitives, full visual themes, pure-code backgrounds, transparent collage assets, synth SFX, and music beds.

Zero MP4 files. Every component runs live in the browser at 1080×1920 with a single paused GSAP timeline (`window.__timelines[id]`) and an editable `CONFIG` object at the top of the file.

## One-click AI agent setup (Claude Code, ChatGPT / Codex, Antigravity)

Paste this into your AI coding agent and it will clone the repo and install the skill automatically:

> Set up AI Video Library so you can use its 490 captions, animations, themes, backgrounds, synthesized SFX, and AI music in my videos:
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
| **Captions** | 31 | `captions/<slug>/` |
| **Animations** | 235 | `animations/components/<pack>/` |
| **Themes** | 26 | `themes/styles/<slug>/` |
| **Backgrounds** | 10 | `backgrounds/<slug>/` |
| **Assets** | 100 | `assets/<pack>/` (collage cutouts, cartoon people, 84 round photos for match cuts) |
| **Sound effects** | 43 | `sfx/synth/` (+ `make_sfx.py` generator) |
| **Music** | 45 | `music/` (AI-generated instrumentals + prompts) |
| **AI Skill** | 1 | `skill/` (`SKILL.md`, `DESIGN-TIPS.md` + `scripts/lib.py` CLI) |
| **Skills that make videos** | 7 | listed in `skills/skills.json`, stored in [Aaryan6/skills](https://github.com/Aaryan6/skills) |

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

## Skills that make videos

These are agent skills that make a whole video, or a part of one. They live in [Aaryan6/skills](https://github.com/Aaryan6/skills), so you can install one without cloning this library. The [Skills page](https://aaryan6.github.io/ai-video-library/#sec=skills) has a ready install prompt for each.

| Skill | What it makes |
|---|---|
| [stickman](https://github.com/Aaryan6/skills/tree/main/stickman) | Stick-figure films on any topic, with music and sound |
| [whiteboard](https://github.com/Aaryan6/skills/tree/main/whiteboard) | A hand draws any topic on a whiteboard while a voice explains |
| [mannequin-3d](https://github.com/Aaryan6/skills/tree/main/mannequin-3d) | 3D exercise and body videos where the working muscles glow |
| [stop-motion-explainer](https://github.com/Aaryan6/skills/tree/main/stop-motion-explainer) | Vertical explainer reels in a paper stop-motion look |
| [omni-flow](https://github.com/Aaryan6/skills/tree/main/omni-flow) | AI video clips and images on Google Flow |
| [codex-image](https://github.com/Aaryan6/skills/tree/main/codex-image) | Images and transparent cut-outs with your ChatGPT login |
| [gemini-tts](https://github.com/Aaryan6/skills/tree/main/gemini-tts) | Voiceovers from a script |

**Suggest a skill:** know a good one for making or editing video, yours or someone else's? [Open an issue](https://github.com/Aaryan6/ai-video-library/issues/new) or add it to the `community` list in [`skills/skills.json`](skills/skills.json) and send a PR. Community skills are linked, never copied here, and are tested before they are listed. An entry looks like this:

```json
{
  "slug": "skill-name",
  "title": "Skill name",
  "author": "Author's name",
  "repo": "https://github.com/author/repo",
  "folder": "path/to/skill-name",
  "desc": "What it makes, in one sentence.",
  "needs": "ffmpeg, an API key, ...",
  "license": "MIT",
  "try": "/skill-name an example request",
  "tested": "2026-12-26",
  "tags": ["captions"]
}
```

Leave out `folder` if the skill is the whole repo. Add `"branch"` if the default branch is not `main`, and `"preview"` for an image stored in `skills/previews/`.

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

Released under the [MIT License](LICENSE). The MIT License covers the original code, HTML/CSS/GSAP templates, themes, captions, CLI, synthesized SFX, and AI-generated assets in this repository. Bundled third-party files (such as GSAP in `assets/vendor/`, fonts in `assets/fonts/` and theme `template/` folders, and brand icons in `assets/icons/`) remain under their respective licenses. The photos in `assets/round-photos/` are CC0, public domain, or NASA images; the source, license, and credit line for each one are in that folder's `manifest.json`.
