"""Render any AI Video Library HTML/GSAP component to MP4 (or transparent WebM/MOV)
with Playwright + FFmpeg. No video framework required.

Usage:
  python render.py path/to/caption.html out.mp4 [--fps 30] [--duration 3.6] [--audio voice.mp3] [--transparent] [--jpeg]

--jpeg captures frames as JPEG (quality 100), several times faster on grainy or photographic pages.
"""
from __future__ import annotations

import argparse
import math
import subprocess
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright


def render(
    html_file: Path,
    out_file: Path,
    fps: int = 30,
    duration_override: float | None = None,
    audio_file: Path | None = None,
    transparent: bool = False,
    jpeg: bool = False,
) -> None:
    if jpeg and transparent:
        sys.exit("--jpeg has no alpha channel; drop it when using --transparent")
    html_file = html_file.resolve()
    if not html_file.is_file():
        sys.exit(f"HTML file not found: {html_file}")

    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--allow-file-access-from-files"])
        page = browser.new_page(viewport={"width": 1080, "height": 1920}, device_scale_factor=1)
        page.goto(html_file.as_uri() + "#play=0", wait_until="load")

        # Read stage dimensions and wait for the GSAP timeline + web fonts
        meta = page.evaluate(
            """async () => {
              const stage = document.querySelector('[data-composition-id]');
              const id = stage?.dataset.compositionId || '';
              const w = +(stage?.dataset.width || 1080);
              const h = +(stage?.dataset.height || 1920);
              const attrDur = +(stage?.dataset.duration || 0);
              for (let i = 0; i < 300; i++) {
                const tls = window.__timelines || {};
                const tl = (id && tls[id]) || Object.values(tls)[0];
                if (tl) {
                  tl.pause();
                  await document.fonts.ready;
                  window.__renderTl = tl;
                  return { width: w, height: h, duration: attrDur || tl.duration() || 3.0 };
                }
                await new Promise(r => setTimeout(r, 50));
              }
              throw new Error('No GSAP timeline found on window.__timelines');
            }"""
        )

        width = int(meta["width"])
        height = int(meta["height"])
        duration = float(duration_override or meta["duration"])
        total_frames = max(1, math.ceil(duration * fps))

        if (width, height) != (1080, 1920):
            page.set_viewport_size({"width": width, "height": height})

        if transparent:
            page.add_style_tag(content="html, body, #stage { background: transparent !important; }")

        cmd = [
            "ffmpeg", "-y", "-v", "error",
            "-f", "image2pipe", "-vcodec", "mjpeg" if jpeg else "png", "-framerate", str(fps), "-i", "-",
        ]
        if audio_file:
            cmd += ["-i", str(audio_file.resolve())]

        if transparent and out_file.suffix.lower() == ".webm":
            cmd += ["-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-b:v", "0", "-crf", "24"]
        elif transparent and out_file.suffix.lower() == ".mov":
            cmd += ["-c:v", "prores_ks", "-profile:v", "4444", "-pix_fmt", "yuva444p10le"]
        else:
            if jpeg:  # JPEG frames are full range; players expect limited range
                cmd += ["-vf", "scale=in_range=pc:out_range=tv,format=yuv420p"]
            cmd += ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-movflags", "+faststart"]

        if audio_file:
            cmd += ["-c:a", "aac", "-b:a", "192k", "-shortest"]
        cmd.append(str(out_file))

        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        assert proc.stdin is not None

        for frame in range(total_frames):
            t = frame / fps
            page.evaluate("(t) => { window.__renderTl.seek(t, false); }", t)
            shot = page.screenshot(type="jpeg", quality=100) if jpeg else page.screenshot(type="png", omit_background=transparent)
            proc.stdin.write(shot)
            if (frame + 1) % fps == 0 or frame == total_frames - 1:
                print(f"\rRendered {frame + 1}/{total_frames} frames ({t:.2f}s / {duration:.2f}s)", end="", flush=True)

        proc.stdin.close()
        ret = proc.wait()
        browser.close()
        print()
        if ret != 0:
            sys.exit(f"ffmpeg exited with code {ret}")
        print(f"Saved {out_file} ({width}x{height}, {fps}fps, {duration:.2f}s)")


def main() -> None:
    ap = argparse.ArgumentParser(description="Render an AI Video Library HTML component with Playwright + FFmpeg.")
    ap.add_argument("html", type=Path, help="Path to component HTML file")
    ap.add_argument("output", type=Path, help="Output video path (.mp4, .webm, or .mov)")
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--duration", type=float, default=None, help="Override duration in seconds")
    ap.add_argument("--audio", type=Path, default=None, help="Optional audio track to mux")
    ap.add_argument("--transparent", action="store_true", help="Render with alpha channel (.webm or .mov)")
    ap.add_argument("--jpeg", action="store_true", help="Capture frames as JPEG: much faster, no alpha")
    args = ap.parse_args()
    render(args.html, args.output, args.fps, args.duration, args.audio, args.transparent, args.jpeg)


if __name__ == "__main__":
    main()
