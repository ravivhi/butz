"""Gild pets: the golden pets (owner, 5 Dec 2026) are shiny, metallic gold versions of pets of the board. Each picture
(egg, pet, food, toy) keeps its shape and shading, mapped onto a gold scale from dark bronze to pale gold, with stronger
highlights for the metal's shine; the egg gets a few baked-in glints (the app adds moving sparkles on top).

    .pets-venv/Scripts/python.exe scripts/gild-pets.py              # writes assets/pets/{egg,pet,food,toy}-<golden id>.png
    .pets-venv/Scripts/python.exe scripts/gild-pets.py --sheet x.png  # every pet gilded, side by side (to choose)

Then run scripts/grow-pets.py (its landmarks for a golden pet are its source pet's).
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / "assets" / "pets"
# golden pet <- the pet whose pictures it is made from (5, 15 and 30 gold coins)
GOLDEN = {"goldie": "coco", "zohara": "luna", "paz": "bobo"}
# the gold scale, dark to light
STOPS = [(0.0, (66, 36, 6)), (0.25, (138, 88, 16)), (0.5, (210, 154, 38)), (0.72, (243, 200, 84)), (0.88, (255, 228, 140)), (1.0, (255, 245, 200))]


def gold_lut() -> np.ndarray:
    xs = np.linspace(0, 1, 256)
    out = np.zeros((256, 3))
    for c in range(3):
        out[:, c] = np.interp(xs, [s[0] for s in STOPS], [s[1][c] for s in STOPS])
    return out


LUT = gold_lut()


def gild(img: Image.Image, glints: int = 0) -> Image.Image:
    a = np.asarray(img.convert("RGBA"), np.float32)
    rgb, al = a[..., :3] / 255, a[..., 3]
    lum = rgb @ np.array([0.299, 0.587, 0.114])
    inside = al > 128
    lo, hi = np.percentile(lum[inside], [3, 99.5])
    t = np.clip((lum - lo) / max(1e-3, hi - lo), 0, 1)
    # metal: more contrast in the middle, the brightest parts pushed up (the shine), a light pet kept golden (not cream)
    t = np.clip(0.5 + (t - 0.5) * 1.25, 0, 1)
    t = np.clip(t * 0.92 + 0.3 * t ** 8, 0, 1)
    gold = LUT[(t * 255).astype(int)]
    out = np.dstack([gold, al]).round().astype(np.uint8)
    res = Image.fromarray(out, "RGBA")
    if glints:
        res = add_glints(res, t, inside, glints)
    return res


def add_glints(img: Image.Image, t: np.ndarray, inside: np.ndarray, n: int) -> Image.Image:
    """Small four-pointed white glints on the brightest spots, away from each other."""
    h, w = t.shape
    score = np.where(inside, t, 0) * (np.arange(h)[:, None] < h * 0.75)
    d = ImageDraw.Draw(img)
    used: list[tuple[int, int]] = []
    r = max(4, int(min(w, h) * 0.07))
    order = np.argsort(score.ravel())[::-1]
    for idx in order:
        y, x = divmod(int(idx), w)
        if all((x - ux) ** 2 + (y - uy) ** 2 > (min(w, h) * 0.3) ** 2 for ux, uy in used):
            used.append((x, y))
            k = r * (1.0 if len(used) == 1 else 0.7)
            for (dx, dy) in ((k, 0), (0, k)):
                d.polygon([(x - dx, y - dy), (x + dy * 0.18, y - dx * 0.18), (x + dx, y + dy), (x - dy * 0.18, y + dx * 0.18)], fill=(255, 255, 245, 235))
            if len(used) >= n:
                break
    return img


def main() -> None:
    if "--sheet" in sys.argv:
        out = sys.argv[sys.argv.index("--sheet") + 1]
        ids = sorted({p.stem.split("-", 1)[1] for p in ART.glob("pet-*.png")} - set(GOLDEN))
        cells = []
        for pid in ids:
            row = [Image.open(ART / f"{k}-{pid}.png").convert("RGBA") for k in ("pet", "egg")]
            cells.append((pid, [gild(row[0]), gild(row[1], 3)]))
        cw, ch = 300, 280
        sheet = Image.new("RGBA", (cw * 4, ch * ((len(cells) + 3) // 4)), (246, 240, 255, 255))
        dr = ImageDraw.Draw(sheet)
        for i, (pid, (pet, egg)) in enumerate(cells):
            x0, y0 = (i % 4) * cw, (i // 4) * ch
            pet.thumbnail((170, 250)); egg.thumbnail((100, 130))
            sheet.alpha_composite(pet, (x0 + 10, y0 + 20))
            sheet.alpha_composite(egg, (x0 + 190, y0 + 120))
            dr.text((x0 + 10, y0 + 4), pid, fill=(0, 0, 0, 255))
        sheet.save(out)
        print(out)
        return
    for gid, src in GOLDEN.items():
        for kind in ("egg", "pet", "food", "toy"):
            img = Image.open(ART / f"{kind}-{src}.png")
            gild(img, 3 if kind == "egg" else 0).save(ART / f"{kind}-{gid}.png", optimize=True)
        print(gid, "<-", src)


if __name__ == "__main__":
    main()
