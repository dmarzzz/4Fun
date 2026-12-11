#!/usr/bin/env python3
"""Thumbnails for the talks list: python3 scripts/talk-thumbs.py

For every talk in src/lib/talks.json with a YouTube link, fetches the video's
still, shrinks it to a 32 x 18 mosaic (no face survives that) and writes
public/talks/t/<video id>.png. The page shows it at 96 x 54 (64 x 36 on a narrow screen) with hard pixels, in grey until pointed at.
Sets "thumb" on the talk. Run it after adding a talk. Needs Pillow.
"""
import io
import json
import pathlib
import re
import urllib.request

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "src/lib/talks.json"
OUT = ROOT / "public/talks/t"
W, H = 32, 18


def video_id(url):
    m = re.search(r"(?:youtu\.be/|[?&]v=)([\w-]{11})", url or "")
    return m.group(1) if m else None


def main():
    talks = json.loads(DATA.read_text())
    OUT.mkdir(parents=True, exist_ok=True)
    for t in talks:
        vid = video_id(t.get("url"))
        if not vid:
            t.pop("thumb", None)
            continue
        png = OUT / f"{vid}.png"
        if not png.exists():
            req = urllib.request.Request(f"https://i.ytimg.com/vi/{vid}/mqdefault.jpg", headers={"User-Agent": "Mozilla/5.0"})
            still = Image.open(io.BytesIO(urllib.request.urlopen(req, timeout=20).read())).convert("RGB")
            still.resize((W, H), Image.BOX).quantize(48).save(png, optimize=True)
            print("wrote", png.relative_to(ROOT))
        t["thumb"] = f"/talks/t/{vid}.png"
    DATA.write_text(json.dumps(talks, indent=2, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
