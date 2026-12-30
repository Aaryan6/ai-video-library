# Cinema Cut

## In one line
Open on the real speaker for 2 to 3 seconds, then snap on the beat through rapid film-graded B-roll (0.7 to 1.2s per shot), tight Swiss captions with warm amber highlight boxes, and darkened blurred-cinema title cards on the big turns.

All people and scenes in `assets/` and `previews/` are generated and fictional. Replace them with your own licensed footage when building a real video.

## Palette
- `#0B0B0D` deep film black (`--cc-ink`)
- `#F8F5F0` bone white typography (`--cc-white`)
- `#F29727` warm amber highlight box and climax accent (`--cc-amber`)
- `#11100E` dark ink inside amber boxes (`--cc-dark-ink`)
- `#1A1918` warm charcoal shadow tone

## Pacing and structure
- **Opening hook (0 to 2.8s):** Start on the real speaker with a subtle film grade and lower-third captions tucked cleanly below the chin so eyes and mouth stay clear.
- **Beat-snapped montage (80 to 85% of runtime):** Cut every **0.6 to 1.2 seconds** (`8 to 12 cuts per 10s`), landing cuts within `50 ms` of the music's beat or half-beat. Interleave brief 1 to 2 second flashes back to the speaker on conviction lines.
- **Zero static holds:** Every shot carries a slow 3 to 6% push-in or pull-out, alternating direction across cuts.
- **Full-bleed 9:16 crop:** Crop out all letterbox bars and center each shot on faces, eyes, or hands.

## Film grade and texture
- Apply one cohesive warm-highlight / cool-shadow S-curve across every shot so different clips feel like one movie.
- Desaturate slightly (~90%), add a soft edge vignette (`~24%` falloff), and layer subtle animated 35mm grain over both footage and title cards.

## Typography
- **Font:** Inter Bold (`700–800`), tight tracking (`-0.045em`), tight line height (`0.92`). Zero neon glow and zero cartoon outlines.
- **Placement:** Centered in the middle band (`y ~ 52%`) over B-roll, dropping to the lower third (`y ~ 78–84%`) over speaker close-ups so faces stay unobstructed.
- **Rhythm:** Alternate single punchy words (`PURPOSE.`, `PERFORM`, `YOURSELF`) with tightly stacked 2 to 3 line staggered clusters (`it's this` / `magical thing`, `the purpose` / `is always` / `there`). Words appear strictly on speech onset, never early.
- **Amber highlight box:** Reserve `#F29727` with dark ink (`#11100E`) for 2 to 3 time or focus words per film (`a second`, `morning`).

## Blurred-cinema title cards
- Avoid flat digital colour cards that clash with film footage.
- For major turns (`YOU.`, `PURPOSE.`, `BETTER ONESELF.`), take the adjacent caption-free cinema frame, apply heavy Gaussian blur (`~44px` at 1080x1920), darken to ~32% brightness with vignette and grain, and center monumental bone-white type (`200–330px`, tracking `-0.05em`) with optional warm amber on the final punch word.

## Audio
- Pair with a driving electronic, synthwave, or liquid DnB bed (`120–155 BPM`), sitting 8 to 10 dB under speech (`-14 LUFS`, true peak `<= -1.0 dBTP`).
- Pull out the bass briefly (~0.6s) right before the main turn so the drop hits frame 1 of the first title card. Keep SFX minimal (clean low-cut hits on cards, zero mud).

## Finding B-roll (agent workflow)
For the full automated CLI (prep, beat mapping, B-roll search/screening, film-graded rendering, `-14 LUFS` mix, and 1-vs-1 X split), install the companion skill: `npx skills add Aaryan6/skills --skill cinema-cut`.

When building a Cinema Cut video from scratch:
1. Transcribe the speaker's audio word-by-word with Whisper first and map every 0.7 to 1.2s beat to a concrete noun, verb, or emotion in the line (never generic filler).
2. Actively search and download matching B-roll clips rather than reusing the 5 static stand-ins in `assets/`. Use free licensed stock (Pexels, Pixabay, Mixkit) or public-domain archive films (`archive.org`, Wikimedia Commons) by default; only pull short 20 to 45s subtitle-free movie scenes via `yt-dlp` when the user explicitly asks for movie B-roll for a personal or experimental edit (and warn them about copyright before posting).
3. Inspect a contact sheet of every downloaded clip before cutting it: reject burned-in subtitles and corner logos, strip black letterbox bars, and set the horizontal crop center (`cx`) per shot so faces and hands stay centered in 9:16.

## Don't
- No flat neon or clashing bright white/blue solid cards over dark film grades.
- No black letterbox bars or burned-in source subtitles.
- No text colliding with eyes or mouth.
- No notification bubbles, stickers, or generic UI overlays.

## Files
- [theme.css](theme.css), [theme.js](theme.js): tokens, film grade overlays, `CC.scene`, `CC.photo`, `CC.cap`, and `CC.card`.
- [preview.html](preview.html): 15-second live 1080x1920 preview on a paused GSAP timeline.
