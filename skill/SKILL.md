---
name: ai-video-library
description: Search, inspect, use, and extend the AI Video Library (animated captions, reusable HTML/GSAP animations, visual themes, pure-code backgrounds, transparent graphic assets, synthesized SFX, and AI instrumental music). Use when planning or editing a short-form video to pick matching captions, motion primitives, themes, backgrounds, and audio, or when adding new reusable pieces to the library.
---

# AI Video Library

Reusable building blocks for vertical (9:16) HTML/GSAP videos — animated captions, motion components, complete visual themes, code backgrounds, transparent assets, code-synthesized SFX, and AI-generated instrumental music.

`LIB` below means `python <path-to-skill>/scripts/lib.py` (it locates the repo automatically from `~/ai-video-library`, a `library-path.txt` file next to `SKILL.md`, the current directory, or the `AI_VIDEO_LIBRARY` environment variable).

## Quick commands

```bash
LIB find pill --in captions                    # search animated caption styles
LIB find --in captions --type kinetic-stack    # filter captions by style family
LIB find --in animations --type transition --where full
LIB find whoosh --in sfx                       # search synthesized sound effects
LIB find cinematic --in music                  # search AI instrumental music
LIB find --in themes                           # list all visual themes
LIB show <id>                                  # full metadata + file path
LIB use <id> <project-folder>                  # copy item + required fonts/CSS/assets into a project
LIB update --preview                           # inspect incoming commits and any SKILL.md / lib.py diff (read-only)
LIB update                                     # pull the latest library items (leaves installed skill untouched)
LIB update --refresh-skill                     # apply reviewed SKILL.md / lib.py updates to the installed skill
LIB check                                      # verify files, posters, and zero absolute paths
LIB build                                      # rebuild catalog.json and data.js
```

## Using the library when building a video

1. **Read the design tips:** Open `skill/DESIGN-TIPS.md` in the library folder (text, layout, colour, movement, cuts and sound for vertical video). `LIB show <id>` prints a file path if you need to find that folder.
2. **Plan your beats:** List what each line needs (hook, caption style, numbers/charts, comparisons, scene transitions, ending) and whether a speaker is on screen (`--where speaker`) or faceless (`--where full`).
3. **Pick a theme first:** Run `LIB find --in themes` and read the chosen theme's `THEME.md` (palette, typography, motion timing, and don'ts).
4. **Pick a caption style:** Run `LIB find --in captions` (or filter by `--type kinetic-stack|pill-box|strip-bar|word-pop` and `--where speaker|full`).
5. **Pick scene animations by job:** Run `LIB find --in animations --type <job> --where <speaker|full>` for each beat.
6. **Pick backgrounds, assets, SFX & music:** Search `--in backgrounds`, `--in assets`, `--in sfx`, and `--in music`.
7. **Copy into your project:** Run `LIB use <id> <project-folder>`. It copies the component plus the fonts, stylesheets, scripts, and images it references (and strips the preview-only `embed.js` player), leaving the library untouched.
8. **Adapt `CONFIG`:** Edit the `CONFIG` block at the top of each copied HTML file with the video's own words, timestamps, numbers, accent colors, and footage. Swap stand-in presenter photos for real footage.

## Staying in sync

`LIB find` quietly checks GitHub at most once every 24 hours without modifying any files. If it prints `Update available: newer items are on GitHub` (or when the user asks to check for updates):

1. **Ask the user first.** Never run `LIB update` automatically without user approval.
2. **Preview changes first:** Run `LIB update --preview` (read-only `git fetch`) and show the user the incoming commits, changed files, and the exact diff of `SKILL.md` and `scripts/lib.py` if either changed.
3. **Pull library items only after approval:** Run `LIB update`. By default this pulls captions, animations, themes, backgrounds, assets, SFX, and music, and does **not** overwrite the installed `SKILL.md` or `scripts/lib.py` (it prints any pending diff instead).
4. **Refresh skill instructions only with explicit approval:** If `SKILL.md` or `scripts/lib.py` changed and the user explicitly approves the diff, run `LIB update --refresh-skill`.

## Sections & filters

| Section (`--in`) | What's inside | Filter flags |
|---|---|---|
| `captions` | Animated caption styles | `--type kinetic-stack\|pill-box\|strip-bar\|word-pop`, `--where speaker\|full` |
| `animations` | Reusable HTML/GSAP moves | `--type hook\|words\|transition\|number\|list\|compare\|proof\|screen\|object\|people\|time\|ending`, `--where speaker\|full` |
| `themes` | Complete visual systems (`THEME.md`, `theme.css`, `preview.html`) | search words |
| `backgrounds` | Pure-code static & animated surfaces | search words |
| `assets` | Transparent PNG/WebP/SVG cutouts & props | search words |
| `sfx` | Original code-synthesized sound effects (`sfx/synth/make_sfx.py`) | search words / categories |
| `music` | AI-generated instrumental tracks + generation prompts | search words / moods |

## Adding new pieces to the library

Keep the library portable and lightweight: **no video files** (`.mp4`/`.mov`/`.webm`), **100% relative paths**, and reuse shared fonts (`assets/fonts/`) and GSAP (`assets/vendor/gsap.min.js`).

- **New caption style:** Create `captions/<slug>/` with `caption.html` (1080×1920, paused timeline on `window.__timelines["<slug>"]`, top-level `CONFIG`, `../../animations/embed.js`) and `meta.json`.
- **New animation:** Add `<slug>.html` to `animations/components/<pack>/` and register it in `manifest.json` with `slug`, `title`, `file`, `type`, `where`, `duration`, `posterAt`, `whenToUse`, and `tags`.
- **New background:** Create `backgrounds/<slug>/` with `bg.html` and `meta.json`.
- **Capture posters & rebuild:**
  ```bash
  LIB poster captions/<slug>         # or animations/components/<pack> or backgrounds/<slug>
  LIB build
  LIB check
  ```
- Open `index.html` in a browser to verify hover previews and detail drawers.
