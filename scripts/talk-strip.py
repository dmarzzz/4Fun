#!/usr/bin/env python3
"""The sheet of stills a picked talk scrubs through: python3 scripts/talk-strip.py VIDEO T0 SPAN NAME

Takes FRAMES stills evenly over SPAN seconds of VIDEO starting at T0 (frame i is at
T0 + (i + 0.5) * SPAN / FRAMES), in grey, and tiles them COLS to a row into
public/talks/NAME.strip.webp. Put "strip", "frames", "cols", "t0" and "span" on the talk in
src/lib/talks.json (it prints them). Needs ffmpeg and Pillow.
"""
import io
import pathlib
import subprocess
import sys

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
FRAMES, COLS, W, H = 30, 6, 640, 360


def main():
    video, t0, span, name = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
    rows = -(-FRAMES // COLS)
    sheet = Image.new("L", (COLS * W, rows * H))
    for i in range(FRAMES):
        at = t0 + (i + 0.5) * span / FRAMES
        png = subprocess.run(
            ["ffmpeg", "-v", "error", "-ss", f"{at:.2f}", "-i", video, "-frames:v", "1", "-vf", f"scale={W}:{H}:flags=lanczos,format=gray", "-f", "image2pipe", "-c:v", "png", "-"],
            check=True, capture_output=True,
        ).stdout
        sheet.paste(Image.open(io.BytesIO(png)), ((i % COLS) * W, (i // COLS) * H))
    out = ROOT / f"public/talks/{name}.strip.webp"
    sheet.save(out, "WEBP", quality=62, method=6)
    print(f'"strip": "/talks/{name}.strip.webp", "frames": {FRAMES}, "cols": {COLS}, "t0": {t0:g}, "span": {span:g}   ({out.stat().st_size // 1024} KB)')


if __name__ == "__main__":
    main()
