"""Render the 90-second film. Requires FFmpeg on PATH."""
import argparse
from multiprocessing import Pool
import os
from pathlib import Path
import subprocess
import tempfile

from scipy.io import wavfile
import film
import sound


def render(output, audio_only):
    with tempfile.TemporaryDirectory() as tmp:
        rain = Path(tmp) / "shelter.wav"
        chase_fx = Path(tmp) / "chase.wav"
        wavfile.write(rain, sound.S, sound.shelter())
        wavfile.write(chase_fx, sound.S, sound.chase())
        sounds = ["-i", rain, "-i", chase_fx]
        mix = [
            "-filter_complex",
            "[0:a]volume=-1dB[a];[1:a]alimiter=limit=0.63:level=0:latency=1[b];"
            "[a][b]concat=n=2:v=0:a=1,volume=2.6dB,"
            "alimiter=limit=0.70:level=0:latency=1,volume=-0.5dB[mix]",
            "-map", "[mix]",
        ]
        cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-n", *sounds]
        if audio_only:
            subprocess.run([*cmd, *mix, "-c:a", "libmp3lame", "-b:a", "192k", output], check=True)
            return
        cmd += [
            "-f", "rawvideo", "-pix_fmt", "bgra", "-s", "1080x1080", "-r", "24", "-i", "-",
            *mix, "-map", "2:v", "-vf", "scale=out_color_matrix=bt709,format=yuv420p",
            "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
            "-c:v", "libx264", "-preset", "fast", "-crf", "15", "-c:a", "aac",
            "-b:a", "224k", "-movflags", "+faststart", output,
        ]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        with Pool(max(1, (os.cpu_count() or 2) - 2)) as pool:
            try:
                for picture in pool.imap(film.frame, range(film.D * 24), chunksize=6):
                    proc.stdin.write(picture)
                proc.stdin.close()
            except OSError:
                pool.terminate()
        if proc.wait():
            raise subprocess.CalledProcessError(proc.returncode, "ffmpeg")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", help="New MP4 path, or MP3 with --audio-only")
    parser.add_argument("--audio-only", action="store_true")
    args = parser.parse_args()
    render(args.output, args.audio_only)
