#!/usr/bin/env python3
"""Thumbnails for the talks list: python3 scripts/talk-thumbs.py

For every talk in src/lib/talks.json with a YouTube link, fetches the video's
still and writes it in grey at 192 x 108 to public/talks/t/<video id>.jpg. The page
shows it at 96 x 54 (64 x 36 on a narrow screen), a little dimmed until pointed at.
Sets "thumb" on the talk. A talk with "still" (a video id) shows that video's still
instead of its own. Run it after adding a talk. Needs Pillow.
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
W, H = 192, 108


def video_id(url):
    m = re.search(r"(?:youtu\.be/|[?&]v=)([\w-]{11})", url or "")
    return m.group(1) if m else None


def main():
    talks = json.loads(DATA.read_text())
    OUT.mkdir(parents=True, exist_ok=True)
    for t in talks:
        vid = t.get("still") or video_id(t.get("url"))  # "still": show another video's still on this row
        if not vid:
            t.pop("thumb", None)
            continue
        jpg = OUT / f"{vid}.jpg"
        if not jpg.exists():
            req = urllib.request.Request(f"https://i.ytimg.com/vi/{vid}/mqdefault.jpg", headers={"User-Agent": "Mozilla/5.0"})
            still = Image.open(io.BytesIO(urllib.request.urlopen(req, timeout=20).read())).convert("L")
            still.resize((W, H), Image.LANCZOS).save(jpg, quality=82, optimize=True)
            print("wrote", jpg.relative_to(ROOT))
        t["thumb"] = f"/talks/t/{vid}.jpg"
    DATA.write_text(json.dumps(talks, indent=2, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
