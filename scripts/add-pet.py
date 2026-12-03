"""Add a new pet's pictures: its egg, the pet (its young look), its favourite food and its favourite toy, each from a
picture of its own (cut-pets.py cuts the original 13 from their shared board, docs/pets/board.png).

A picture with a transparent background is used as it is; one on a plain background is cut out with rembg first. Each
is cleaned (sparkles and specks dropped, the background tint taken off the soft edges), trimmed and saved as
assets/pets/<kind>-<id>.png (256 px at most). Then it prints the lines for src/ui/petArt.ts, and writes
docs/pets/grid-<id>.png: the pet enlarged with a grid, to read its landmarks for scripts/grow-pets.py.

    .pets-venv/Scripts/python.exe scripts/add-pet.py <id> --egg egg.png --pet pet.png --food food.png --toy toy.png

Set-up (once): uv venv .pets-venv --python 3.12; uv pip install --python .pets-venv/Scripts/python.exe pillow numpy scipy
"rembg[cpu]" (rembg is only needed for pictures without a transparent background). See docs/pets/HOW-TO-MAKE-PETS.md.
"""
from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "pets"
MAX_SIDE = 256
KINDS = ("egg", "pet", "food", "toy")
_session = None


def alpha_of(img: Image.Image) -> np.ndarray:
    """The picture's own transparency, or rembg's mask when its background is solid."""
    a = np.asarray(img.getchannel("A"), np.float32) / 255
    if (a < 0.5).mean() > 0.02:
        return a
    global _session
    from rembg import new_session, remove  # only needed for pictures on a background

    _session = _session or new_session("isnet-general-use")
    return np.asarray(remove(img.convert("RGB"), session=_session, post_process_mask=True, only_mask=True), np.float32) / 255


def keep_main(a: np.ndarray) -> np.ndarray:
    """The biggest object and the parts touching or close to it; loose sparkles and specks go."""
    lab, n = ndimage.label(a > 0.5)
    if n <= 1:
        return a
    sizes = ndimage.sum(np.ones_like(a), lab, range(1, n + 1))
    main = int(np.argmax(sizes)) + 1
    dist = ndimage.distance_transform_edt(lab != main)
    keep = [i for i in range(1, n + 1) if i == main or (sizes[i - 1] >= sizes[main - 1] * 0.02 and dist[lab == i].min() <= 12)]
    return a * ndimage.binary_dilation(np.isin(lab, keep), iterations=4)


def unmix(rgb: np.ndarray, a: np.ndarray) -> np.ndarray:
    """Take the background's colour out of the soft, half-transparent edges."""
    rgb = rgb.astype(np.float32)
    bgmask = a < 0.03
    if not bgmask.any():
        return np.dstack([rgb, a * 255]).round().astype(np.uint8)
    bg = np.median(rgb[bgmask], axis=0)
    safe = np.maximum(a, 0.05)[..., None]
    fg = np.clip((rgb - (1 - safe) * bg) / safe, 0, 255)
    rgb = np.where((a < 0.98)[..., None], fg, rgb)
    return np.dstack([rgb, a * 255]).round().astype(np.uint8)


def trim(rgba: np.ndarray, pad: int = 4) -> Image.Image:
    ys, xs = np.nonzero(rgba[..., 3] > 8)
    y0, y1, x0, x1 = max(0, ys.min() - pad), ys.max() + pad + 1, max(0, xs.min() - pad), xs.max() + pad + 1
    img = Image.fromarray(rgba[y0:y1, x0:x1], "RGBA")
    if max(img.size) > MAX_SIDE:
        img.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
    return img


def grid(img: Image.Image, out: Path, scale: int = 4) -> None:
    """The pet enlarged, with lines every 0.05 of its width and height (labelled every 0.1): landmarks are read as
    fractions, e.g. the mouth at (0.62, 0.42)."""
    big = img.resize((img.width * scale, img.height * scale), Image.LANCZOS)
    sheet = Image.new("RGBA", (big.width + 40, big.height + 30), (255, 255, 255, 255))
    sheet.alpha_composite(big, (30, 20))
    d = ImageDraw.Draw(sheet)
    for i in range(21):
        f = i / 20
        col = (255, 0, 0, 255) if i % 2 == 0 else (0, 160, 255, 140)
        x, y = 30 + f * big.width, 20 + f * big.height
        d.line([(x, 20), (x, 20 + big.height)], fill=col, width=1)
        d.line([(30, y), (30 + big.width, y)], fill=col, width=1)
        if i % 2 == 0:
            d.text((x - 6, 4), f"{i / 20:.1f}", fill=(200, 0, 0, 255))
            d.text((2, y - 6), f"{i / 20:.1f}", fill=(200, 0, 0, 255))
    sheet.convert("RGB").save(out)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("id", help="the pet's id: lower-case English letters, as in src/engine/content/pets.ts")
    for kind in KINDS:
        ap.add_argument("--" + kind, type=Path, help=f"its {kind} picture")
    args = ap.parse_args()
    pid = args.id
    assert pid.isascii() and pid.isalpha() and pid.islower(), "the id must be lower-case English letters"
    OUT.mkdir(parents=True, exist_ok=True)
    sizes = {}
    for kind in KINDS:
        src = getattr(args, kind)
        if not src:
            continue
        img = Image.open(src).convert("RGBA")
        a = keep_main(alpha_of(img))
        out = trim(unmix(np.asarray(img.convert("RGB")), a))
        out.save(OUT / f"{kind}-{pid}.png", optimize=True)
        sizes[kind] = out.size
        print(f"{kind}: assets/pets/{kind}-{pid}.png {out.size[0]}x{out.size[1]}")
        if kind == "pet":
            g = ROOT / "docs" / "pets" / f"grid-{pid}.png"
            grid(out, g)
            print(f"landmark grid: {g.relative_to(ROOT)}")
    if not sizes:
        ap.error("give at least one picture: --egg, --pet, --food or --toy")
    print("\nfor ART in src/ui/petArt.ts:")
    print(f"  {pid}: {{")
    for kind, (w, h) in sizes.items():
        print(f"    {kind}: {{ src: require('../../assets/pets/{kind}-{pid}.png'), w: {w}, h: {h} }},")
    print("  },")


if __name__ == "__main__":
    main()
