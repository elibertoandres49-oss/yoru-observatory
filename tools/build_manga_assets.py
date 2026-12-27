#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build the QISH nest manga assets from the user supplied 36-page ZIP.

Outputs
-------
assets/manga/page-01.webp ... page-36.webp   reading order, native 800px width
assets/manga/manga-data.js                   window.QISH_MANGA
assets/manga-wall/wall-01.webp ...           decorative panel crops for the wall
assets/manga-wall/wall-data.js               window.QISH_MANGA_WALL (v3 layout)

Run:  python tools/build_manga_assets.py
"""
import io
import json
import os
import random
import zipfile

from PIL import Image

ZIP_PATH = r"A:\qq\5821948a5f6b9a4f93e6c575.zip"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MANGA_DIR = os.path.join(ROOT, "assets", "manga")
WALL_DIR = os.path.join(ROOT, "assets", "manga-wall")

# Reading order, 1-based positions in the filename-sorted page list.
# The scans are named with random UUIDs; printed page numbers were read from
# the outer margins (10,11,12,13,14,17..25,27..35,38) and the unnumbered pages
# were placed into the gaps they belong to.
ORDER = [2, 4, 3, 5, 6, 7, 18, 19, 29, 16, 15, 25, 24, 27, 20, 23, 14, 13,
         31, 12, 8, 34, 11, 28, 17, 22, 30, 36, 21, 33, 1, 10, 26, 32, 35, 9]
PRINTED = {  # 1-based sorted position -> printed page number (OCR, outer margin)
    4: 10, 29: 11, 16: 12, 15: 13, 25: 14, 20: 17, 23: 18, 14: 19, 13: 20,
    31: 21, 12: 22, 8: 23, 34: 24, 11: 25, 17: 27, 22: 28, 30: 29, 36: 30,
    21: 31, 33: 32, 1: 33, 10: 34, 26: 35, 9: 38, 3: 15, 27: 16, 24: 15,
}


def load_pages():
    with zipfile.ZipFile(ZIP_PATH) as zf:
        names = sorted(n for n in zf.namelist() if n.lower().endswith((".jpg", ".jpeg", ".png")))
        pages = []
        for name in names:
            with zf.open(name) as fh:
                pages.append(Image.open(io.BytesIO(fh.read())).convert("L"))
    return pages


def ink_profile(page):
    """Per-row ink ratio (share of dark pixels)."""
    w, h = page.size
    px = page.load()
    step = 2
    ratios = []
    for y in range(0, h, 2):
        dark = 0
        total = 0
        for x in range(0, w, 4):
            total += 1
            if px[x, y] < 190:
                dark += 1
        ratios.append(dark / total)
    return ratios, step


def panel_bands(page, min_height=70, gap_ratio=0.012):
    ratios, step = ink_profile(page)
    bands = []
    start = None
    for i, r in enumerate(ratios):
        if r >= gap_ratio:
            if start is None:
                start = i
        else:
            if start is not None and (i - start) * step >= min_height:
                bands.append((start * step, i * step))
            start = None
    if start is not None and (len(ratios) - start) * step >= min_height:
        bands.append((start * step, len(ratios) * step))
    return bands


def build_wall_tiles(pages):
    os.makedirs(WALL_DIR, exist_ok=True)
    for old in os.listdir(WALL_DIR):
        if old.startswith("wall-") and old.endswith(".webp"):
            os.remove(os.path.join(WALL_DIR, old))
    tiles = []
    for page in pages:
        bands = panel_bands(page)
        if not bands:
            bands = [(0, page.height)]
        # keep the biggest three bands of every page for variety
        bands = sorted(bands, key=lambda b: b[1] - b[0], reverse=True)[:3]
        bands.sort()
        for top, bottom in bands:
            pad = 6
            top = max(0, top - pad)
            bottom = min(page.height, bottom + pad)
            if bottom - top < 60:
                continue
            crop = page.crop((0, top, page.width, bottom))
            if crop.width > 560:
                ratio = 560 / crop.width
                crop = crop.resize((560, max(1, int(crop.height * ratio))), Image.LANCZOS)
            tiles.append(crop)
    # deterministic mix: panels from different pages sit next to each other
    random.Random(20261226).shuffle(tiles)
    for i, tile in enumerate(tiles, 1):
        tile.save(os.path.join(WALL_DIR, "wall-%02d.webp" % i), "WEBP", quality=58, method=6)
    return len(tiles)


def build_wall_data(count):
    rng = random.Random(77700121)
    row_sizes = [12, 11, 11, 12, 10, 11, 11]
    durations = [121, 93, 137, 86, 129, 101, 112]
    cursor = 0
    taken = []
    rows = []
    for idx, size in enumerate(row_sizes):
        picks = []
        guard = 0
        while len(picks) < size and guard < 900:
            guard += 1
            cand = rng.randrange(count)
            if cand in taken[-3:]:
                continue
            picks.append(cand)
            taken.append(cand)
        rows.append({
            "images": picks,
            "dur": durations[idx],
            "direction": "normal" if idx % 2 == 0 else "reverse",
            "offset": -1 * (18 + idx * 27),
            "nudge": [0, -9, 6, -4, 11, -7, 3][idx],
        })
    data = {
        "version": "qish-manga-wall-v3",
        "source": "user-supplied 36-page manga archive (5821948a5f6b9a4f93e6c575.zip)",
        "images": ["./assets/manga-wall/wall-%02d.webp" % i for i in range(1, count + 1)],
        "rows": rows,
    }
    js = "/* Generated by tools/build_manga_assets.py from the user-supplied ZIP. */\n"
    js += "window.QISH_MANGA_WALL = " + json.dumps(data, ensure_ascii=False, indent=2) + ";\n"
    with open(os.path.join(WALL_DIR, "wall-data.js"), "w", encoding="utf-8") as fh:
        fh.write(js)
    return sum(len(r["images"]) for r in rows)


def build_manga_pages(pages):
    os.makedirs(MANGA_DIR, exist_ok=True)
    for old in os.listdir(MANGA_DIR):
        if old.startswith(("page-", "manga-data")):
            os.remove(os.path.join(MANGA_DIR, old))
    entries = []
    for slot, position in enumerate(ORDER, 1):
        page = pages[position - 1]
        name = "page-%02d.webp" % slot
        page.save(os.path.join(MANGA_DIR, name), "WEBP", quality=74, method=6)
        entries.append({
            "src": "./assets/manga/%s" % name,
            "printed": PRINTED.get(position),
        })
    data = {
        "version": "qish-manga-v1",
        "title": "モンスター娘のいる日常",
        "chapter": "第 42 话",
        "pages": entries,
    }
    js = "/* Generated by tools/build_manga_assets.py — page order is curated in ORDER. */\n"
    js += "window.QISH_MANGA = " + json.dumps(data, ensure_ascii=False, indent=2) + ";\n"
    with open(os.path.join(MANGA_DIR, "manga-data.js"), "w", encoding="utf-8") as fh:
        fh.write(js)
    return len(entries)


def main():
    pages = load_pages()
    print("pages:", len(pages))
    manga = build_manga_pages(pages)
    tiles = build_wall_tiles(pages)
    used = build_wall_data(tiles)
    print("manga pages:", manga, "wall tiles:", tiles, "wall panels used:", used)


if __name__ == "__main__":
    main()
