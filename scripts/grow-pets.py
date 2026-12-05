"""Grow the pets: a baby and a grown-up picture for every pet, made from its picture (which stays the young one).

The baby has a bigger head, a short chubby body and softer colours; the grown-up a smaller head, a taller body and
deeper colours. The head is warped with a smooth bulge (or pinch) around its centre, the body is scaled below the neck.
Also writes src/ui/petGrown.ts: the new pictures, and for each look (baby, young, grown) where its clothes sit (head,
eyes, mouth, neck, body, feet, hand), carried through the same warp from the landmarks below.

    .pets-venv\\Scripts\\python.exe scripts/grow-pets.py [--sheet out.png]
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import map_coordinates

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / "assets" / "pets"
TS = ROOT / "src" / "ui" / "petGrown.ts"

# Landmarks on the young picture, as fractions of its width (x, sizes) and height (y):
# head = centre and radius; neck = where the body starts; top = where a hat sits; eyes = left and right eye;
# tie = under the chin; shirt = centre, width, height; feet = where each shoe's sole sits; foot = shoe width.
PETS = {
    "bobo": dict(head=(0.62, 0.31, 0.27), neck=0.50, top=(0.62, 0.14), eyes=((0.58, 0.35), (0.86, 0.30)), tie=(0.66, 0.50), shirt=(0.62, 0.66, 0.38, 0.26), feet=((0.53, 0.90), (0.85, 0.90)), foot=0.15),
    "mimi": dict(head=(0.55, 0.50, 0.40), neck=0.66, top=(0.56, 0.36), eyes=((0.45, 0.46), (0.79, 0.46)), tie=(0.60, 0.66), shirt=(0.57, 0.75, 0.45, 0.20), feet=((0.38, 0.95), (0.80, 0.91)), foot=0.15),
    "pingo": dict(head=(0.53, 0.30, 0.33), neck=0.52, top=(0.52, 0.08), eyes=((0.42, 0.30), (0.71, 0.27)), tie=(0.55, 0.50), shirt=(0.53, 0.68, 0.46, 0.28), feet=((0.37, 0.92), (0.70, 0.92)), foot=0.18),
    "fifi": dict(head=(0.55, 0.40, 0.38), neck=0.58, top=(0.60, 0.20), eyes=((0.40, 0.38), (0.78, 0.33)), tie=(0.58, 0.58), shirt=(0.55, 0.72, 0.40, 0.22), feet=((0.36, 0.92), (0.76, 0.92)), foot=0.18),
    "luna": dict(head=(0.66, 0.38, 0.30), neck=0.57, top=(0.62, 0.17), eyes=((0.57, 0.39), (0.90, 0.36)), tie=(0.66, 0.57), shirt=(0.58, 0.72, 0.42, 0.22), feet=((0.42, 0.91), (0.78, 0.91)), foot=0.16),
    "splash": dict(head=(0.72, 0.47, 0.30), neck=0.62, top=(0.66, 0.26), eyes=((0.57, 0.47), (0.92, 0.47)), tie=(0.76, 0.62), shirt=(0.66, 0.76, 0.40, 0.22), feet=((0.50, 0.93), (0.80, 0.90)), foot=0.15),
    "sunny": dict(head=(0.62, 0.38, 0.25), neck=0.55, top=(0.60, 0.22), eyes=((0.50, 0.33), (0.72, 0.33)), tie=(0.62, 0.53), shirt=(0.56, 0.68, 0.30, 0.22), feet=((0.45, 0.93), (0.66, 0.93)), foot=0.12),
    "twinkle": dict(head=(0.55, 0.50, 0.30), neck=0.70, top=(0.42, 0.10), eyes=((0.42, 0.45), (0.74, 0.43)), tie=(0.60, 0.68), shirt=(0.55, 0.72, 0.30, 0.18), feet=((0.30, 0.94), (0.74, 0.91)), foot=0.14),
    "bubbles": dict(head=(0.56, 0.31, 0.33), neck=0.50, top=(0.55, 0.13), eyes=((0.42, 0.31), (0.76, 0.31)), tie=(0.57, 0.50), shirt=(0.52, 0.66, 0.40, 0.22), feet=((0.42, 0.92), (0.70, 0.92)), foot=0.15),
    "coco": dict(head=(0.53, 0.30, 0.42), neck=0.52, top=(0.52, 0.08), eyes=((0.40, 0.29), (0.76, 0.28)), tie=(0.58, 0.62), shirt=(0.55, 0.73, 0.50, 0.20), feet=((0.42, 0.92), (0.82, 0.88)), foot=0.18),
    "oliver": dict(head=(0.52, 0.32, 0.35), neck=0.55, top=(0.52, 0.09), eyes=((0.42, 0.33), (0.70, 0.33)), tie=(0.53, 0.52), shirt=(0.52, 0.72, 0.42, 0.25), feet=((0.42, 0.92), (0.66, 0.92)), foot=0.13),
    "tiko": dict(head=(0.60, 0.28, 0.35), neck=0.52, top=(0.60, 0.05), eyes=((0.43, 0.24), (0.80, 0.24)), tie=(0.60, 0.52), shirt=(0.62, 0.68, 0.35, 0.25), feet=((0.38, 0.92), (0.78, 0.92)), foot=0.15),
    "fluffy": dict(head=(0.60, 0.32, 0.33), neck=0.50, top=(0.58, 0.13), eyes=((0.45, 0.30), (0.80, 0.30)), tie=(0.58, 0.52), shirt=(0.55, 0.72, 0.48, 0.22), feet=((0.38, 0.96), (0.76, 0.96)), foot=0.14),
    # the golden pets are gold copies of the bear, the unicorn and the dragon (scripts/gild-pets.py): their landmarks
    "goldie": dict(head=(0.53, 0.30, 0.42), neck=0.52, top=(0.52, 0.08), eyes=((0.40, 0.29), (0.76, 0.28)), tie=(0.58, 0.62), shirt=(0.55, 0.73, 0.50, 0.20), feet=((0.42, 0.92), (0.82, 0.88)), foot=0.18),
    "zohara": dict(head=(0.66, 0.38, 0.30), neck=0.57, top=(0.62, 0.17), eyes=((0.57, 0.39), (0.90, 0.36)), tie=(0.66, 0.57), shirt=(0.58, 0.72, 0.42, 0.22), feet=((0.42, 0.91), (0.78, 0.91)), foot=0.16),
    "paz": dict(head=(0.62, 0.31, 0.27), neck=0.50, top=(0.62, 0.14), eyes=((0.58, 0.35), (0.86, 0.30)), tie=(0.66, 0.50), shirt=(0.62, 0.66, 0.38, 0.26), feet=((0.53, 0.90), (0.85, 0.90)), foot=0.15),
}

# s: head bulge (>0 bigger, <0 smaller) at its centre; ky/kx: body height/width below the neck; tint: colours
LOOK = {
    "baby": dict(s=0.34, ky=0.68, kx=1.12, light=0.18, sat=0.92),
    "young": dict(s=0.0, ky=1.0, kx=1.0, light=0.0, sat=1.0),
    "adult": dict(s=-0.16, ky=1.26, kx=0.96, light=0.0, sat=1.25),
}
# the mouth (a baby's pacifier), on the young picture: the middle of the open mouth (the owl's beak)
MOUTH = {
    "bobo": (0.70, 0.46), "mimi": (0.60, 0.545), "pingo": (0.61, 0.40), "fifi": (0.65, 0.46), "luna": (0.76, 0.50),
    "splash": (0.73, 0.60), "sunny": (0.62, 0.43), "twinkle": (0.60, 0.57), "bubbles": (0.64, 0.40), "coco": (0.60, 0.42),
    "oliver": (0.58, 0.38), "tiko": (0.62, 0.37), "fluffy": (0.62, 0.42),
    "goldie": (0.60, 0.42), "zohara": (0.76, 0.50), "paz": (0.70, 0.46),
}
# the paw that holds things (the outer one: a hand, a wing or flipper tip, a fin, or the middle of a front leg), as an
# ellipse (x, y, rx, ry) on the young picture; the app draws this bit of the picture again over a held thing
PAW = {
    "bobo": (0.915, 0.675, 0.05, 0.045), "mimi": (0.87, 0.625, 0.06, 0.045), "pingo": (0.915, 0.475, 0.06, 0.06),
    "fifi": (0.80, 0.74, 0.07, 0.06), "luna": (0.83, 0.74, 0.06, 0.06), "splash": (0.60, 0.87, 0.06, 0.05),
    "sunny": (0.90, 0.42, 0.06, 0.05), "twinkle": (0.87, 0.37, 0.06, 0.06), "bubbles": (0.85, 0.53, 0.05, 0.045),
    "coco": (0.88, 0.68, 0.06, 0.06), "oliver": (0.94, 0.45, 0.05, 0.05), "tiko": (0.90, 0.60, 0.05, 0.05),
    "fluffy": (0.72, 0.80, 0.07, 0.06),
    "goldie": (0.88, 0.68, 0.06, 0.06), "zohara": (0.83, 0.74, 0.06, 0.06), "paz": (0.915, 0.675, 0.05, 0.045),
}
PAD = 0.25  # room around the picture while warping (cropped afterwards)


class Warp:
    """Picture coordinates (pixels) of the young picture -> the warped one, before cropping."""

    def __init__(self, w: int, h: int, p: dict, look: dict):
        self.w, self.h = w, h
        hx, hy, hr = p["head"]
        self.c = np.array([hx * w, hy * h])
        self.R = 1.45 * hr * w
        self.s = look["s"]
        self.neck = p["neck"] * h
        self.cx = p["shirt"][0] * w
        self.ky, self.kx = look["ky"], look["kx"]
        self.band = 0.15 * h

    def _kx(self, y_out):
        t = np.clip((y_out - self.neck) / self.band, 0, 1)
        t = t * t * (3 - 2 * t)
        return 1 + (self.kx - 1) * t

    def inverse(self, x, y):
        """Output pixel -> source pixel (arrays)."""
        below = y > self.neck
        y1 = np.where(below, self.neck + (y - self.neck) / self.ky, y)
        x1 = self.cx + (x - self.cx) / self._kx(y)
        dx, dy = x1 - self.c[0], y1 - self.c[1]
        r = np.hypot(dx, dy) / self.R
        f = np.where(r < 1, 1 - self.s * (1 - r * r), 1)
        return self.c[0] + dx * f, self.c[1] + dy * f

    def forward(self, x: float, y: float) -> tuple[float, float]:
        """Source point -> output point (the bulge solved by bisection)."""
        d = np.array([x, y]) - self.c
        rs = float(np.hypot(*d))
        if 0 < rs < self.R:
            lo, hi = 0.0, self.R
            for _ in range(60):
                mid = (lo + hi) / 2
                if mid * (1 - self.s * (1 - (mid / self.R) ** 2)) < rs:
                    lo = mid
                else:
                    hi = mid
            d = d * (lo / rs)
        qx, qy = self.c + d
        yo = self.neck + (qy - self.neck) * self.ky if qy > self.neck else qy
        xo = self.cx + (qx - self.cx) * float(self._kx(np.array(yo)))
        return xo, yo


def tint(rgb: np.ndarray, light: float, sat: float) -> np.ndarray:
    lum = rgb @ np.array([0.299, 0.587, 0.114])
    rgb = lum[..., None] + (rgb - lum[..., None]) * sat
    return np.clip(rgb * (1 - light) + 255 * light, 0, 255)


def silhouette(img: Image.Image, stage: str, pid: str) -> None:
    """The look's outline: white where the pet is (a mask that keeps shirts on its body)."""
    a = img.getchannel("A")
    Image.merge("LA", (Image.new("L", img.size, 255), a)).save(ART / f"sil-{stage}-{pid}.png", optimize=True)


def grow(pid: str, stage: str):
    src = Image.open(ART / f"pet-{pid}.png").convert("RGBA")
    a = np.asarray(src, np.float32)
    h, w = a.shape[:2]
    warp = Warp(w, h, PETS[pid], LOOK[stage])
    if stage == "young":  # the picture itself
        silhouette(src, stage, pid)
        return src, (lambda fx, fy: (fx, fy)), warp
    pw, ph = int(w * (1 + 2 * PAD)), int(h * (1 + 2 * PAD))
    ox, oy = w * PAD, h * PAD
    ys, xs = np.mgrid[0:ph, 0:pw].astype(np.float64)
    sx, sy = warp.inverse(xs - ox, ys - oy)
    pre = a.copy()
    pre[..., :3] *= pre[..., 3:4] / 255  # premultiplied, so edges do not darken
    out = np.stack([map_coordinates(pre[..., c], [sy, sx], order=1, mode="constant", cval=0) for c in range(4)], -1)
    al = out[..., 3:4]
    rgb = np.where(al > 0, out[..., :3] * 255 / np.maximum(al, 1e-3), 0)
    look = LOOK[stage]
    rgb = tint(rgb, look["light"], look["sat"])
    res = np.dstack([rgb, out[..., 3]])
    yy, xx = np.nonzero(res[..., 3] > 8)
    y0, y1, x0, x1 = max(0, yy.min() - 3), min(ph, yy.max() + 4), max(0, xx.min() - 3), min(pw, xx.max() + 4)
    img = Image.fromarray(res[y0:y1, x0:x1].round().astype(np.uint8), "RGBA")
    img.save(ART / f"{stage}-{pid}.png", optimize=True)
    silhouette(img, stage, pid)

    def at(fx: float, fy: float) -> tuple[float, float]:
        xo, yo = warp.forward(fx * w, fy * h)
        return (xo + ox - x0) / img.width, (yo + oy - y0) / img.height

    return img, at, warp


def fit_for(pid: str, at, warp: Warp, img: Image.Image) -> dict:
    p = PETS[pid]
    # the head's width on this look: its two sides carried through the warp
    hx, hy, hr = p["head"]
    (ax_, _), (bx_, _) = at(hx - hr, hy), at(hx + hr, hy)
    head_w = abs(bx_ - ax_)
    (lx, ly), (rx, ry) = at(*p["eyes"][0]), at(*p["eyes"][1])
    tilt = float(np.degrees(np.arctan2((ry - ly) * img.height, (rx - lx) * img.width)))
    eye_span = float(np.hypot((rx - lx) * img.width, (ry - ly) * img.height)) / img.width
    sx, sy, sw, sh = p["shirt"]
    k = warp.w / img.width
    px, py, prx, pry = PAW[pid]
    (pl, _), (pr, _) = at(px - prx, py), at(px + prx, py)
    (_, pt), (_, pb) = at(px, py - pry), at(px, py + pry)
    return dict(
        head=[*at(*p["top"]), head_w, tilt],
        eyes=[(lx + rx) / 2, (ly + ry) / 2, eye_span, tilt],
        mouth=[*at(*MOUTH[pid])],
        neck=[*at(*p["tie"])],
        body=[*at(sx, sy), sw * k * warp.kx, sh * warp.h * warp.ky / img.height],
        feet=[*at(*p["feet"][0]), *at(*p["feet"][1]), p["foot"] * k * warp.kx],
        hand=[*at(px, py)],
        paw=[*at(px, py), abs(pr - pl) / 2, abs(pb - pt) / 2],
    )


def r3(v):
    return [round(float(x), 3) for x in v]


def main() -> None:
    sheet_out = sys.argv[sys.argv.index("--sheet") + 1] if "--sheet" in sys.argv else None
    lines = [
        "/* Generated by scripts/grow-pets.py (do not edit): each pet's baby and grown-up pictures, made from its picture",
        "   (the young one), and for each look [baby, young, grown] where its clothes sit, as fractions of that picture:",
        "   head = [x, y where a hat sits, head width, tilt°], eyes = [x, y, eye span, tilt°], mouth = [x, y],",
        "   neck = [x, y under the chin], body = [x, y, width, height], feet = [x, y, x, y of the soles, foot width],",
        "   hand = [x, y of a held thing], paw = [x, y, rx, ry] (the paw holding it, drawn again over it). sil = each look's",
        "   outline in white (shirts are masked by it). */",
        "import type { Art } from './petArt';",
        "",
        "export interface Fit { head: number[]; eyes: number[]; mouth: number[]; neck: number[]; body: number[]; feet: number[]; hand: number[]; paw: number[] }",
        "",
        "export const GROWN: Record<string, { baby: Art; adult: Art; sil: [number, number, number]; fit: [Fit, Fit, Fit] }> = {",
    ]
    cells = []
    for pid in PETS:
        looks = [grow(pid, st) for st in ("baby", "young", "adult")]
        fits = [fit_for(pid, at, warp, img) for img, at, warp in looks]
        baby, adult = looks[0][0], looks[2][0]
        lines.append(f"  {pid}: {{")
        lines.append(f"    baby: {{ src: require('../../assets/pets/baby-{pid}.png'), w: {baby.width}, h: {baby.height} }},")
        lines.append(f"    adult: {{ src: require('../../assets/pets/adult-{pid}.png'), w: {adult.width}, h: {adult.height} }},")
        sils = ", ".join(f"require('../../assets/pets/sil-{st}-{pid}.png')" for st in ("baby", "young", "adult"))
        lines.append(f"    sil: [{sils}],")
        lines.append("    fit: [")
        for fit in fits:
            lines.append("      { " + ", ".join(f"{k}: {r3(v)}" for k, v in fit.items()) + " },")
        lines.append("    ],")
        lines.append("  },")
        print(pid, "baby", baby.size, "adult", adult.size)
        if sheet_out:
            cells.append(debug_cell(pid, [img for img, _, _ in looks], fits))
    lines.append("};")
    TS.write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\r\n")
    if sheet_out:
        cw, ch = max(c.width for c in cells), max(c.height for c in cells)
        cols = 4
        sheet = Image.new("RGBA", (cw * cols, ch * ((len(cells) + cols - 1) // cols)), (250, 250, 250, 255))
        for i, c in enumerate(cells):
            sheet.alpha_composite(c, ((i % cols) * cw, (i // cols) * ch))
        sheet.save(sheet_out)
        print(sheet_out)


def debug_cell(pid: str, ims: list[Image.Image], fits: list[dict]) -> Image.Image:
    """Baby, young and grown-up side by side (2x), every look's landmarks marked."""
    S = 2
    ims = [im.resize((im.width * S, im.height * S), Image.LANCZOS) for im in ims]
    cell = Image.new("RGBA", (sum(i.width for i in ims) + 40, max(i.height for i in ims) + 30), (255, 255, 255, 255))
    d = ImageDraw.Draw(cell)
    x = 10
    for im, fit in zip(ims, fits):
        top = cell.height - im.height - 20
        cell.alpha_composite(im, (x, top))

        def P(fx, fy, x=x, top=top, im=im):
            return x + fx * im.width, top + fy * im.height

        def dot(fx, fy, c):
            px, py = P(fx, fy)
            d.ellipse([px - 4, py - 4, px + 4, py + 4], fill=c)

        hx, hy, hw, _ = fit["head"]
        x0, y0 = P(hx, hy)
        d.line([x0 - hw * im.width / 2, y0, x0 + hw * im.width / 2, y0], fill=(200, 0, 0, 255), width=3)
        ex, ey, es, _ = fit["eyes"]
        x0, y0 = P(ex, ey)
        d.line([x0 - es * im.width / 2, y0, x0 + es * im.width / 2, y0], fill=(0, 0, 0, 255), width=2)
        dot(*fit["mouth"], (255, 0, 200, 255))
        dot(*fit["neck"], (220, 30, 30, 255))
        dot(*fit["hand"], (0, 160, 0, 255))
        cx, cy, prx, pry = fit["paw"]
        x0, y0 = P(cx, cy)
        d.ellipse([x0 - prx * im.width, y0 - pry * im.height, x0 + prx * im.width, y0 + pry * im.height], outline=(0, 160, 0, 255), width=2)
        bx, by, bw, bh = fit["body"]
        x0, y0 = P(bx, by)
        d.rectangle([x0 - bw * im.width / 2, y0 - bh * im.height / 2, x0 + bw * im.width / 2, y0 + bh * im.height / 2], outline=(0, 150, 160, 255), width=2)
        lx, ly, rx, ry, fw = fit["feet"]
        for fx, fy in ((lx, ly), (rx, ry)):
            x0, y0 = P(fx, fy)
            d.rectangle([x0 - fw * im.width / 2, y0 - 6, x0 + fw * im.width / 2, y0], outline=(30, 30, 200, 255), width=2)
        x += im.width + 10
    d.text((10, 4), pid, fill=(0, 0, 0, 255))
    return cell


if __name__ == "__main__":
    main()
