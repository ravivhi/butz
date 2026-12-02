"""Cut the pets' eggs, pets, foods and toys out of the design board (docs/pets/board.png) into assets/pets/*.png.

The board has four rows of 13 items in the pet order of src/engine/content/pets.ts. Each row is masked with rembg
(isnet-general-use) in overlapping windows, split into 13 columns at the gaps, and every item is cut again on its own,
cleaned (sparkles and neighbours dropped, the lavender background removed from the soft edges) and saved trimmed.

    uv venv .pets-venv --python 3.12; uv pip install --python .pets-venv/Scripts/python.exe "rembg[cpu]" pillow numpy scipy
    .pets-venv/Scripts/python.exe scripts/cut-pets.py
"""
from pathlib import Path

import numpy as np
from PIL import Image
from rembg import new_session, remove
from scipy import ndimage
from skimage.segmentation import watershed

ROOT = Path(__file__).resolve().parent.parent
BOARD = ROOT / "docs" / "pets" / "board.png"
OUT = ROOT / "assets" / "pets"
IDS = ["bobo", "mimi", "pingo", "fifi", "luna", "splash", "sunny", "twinkle", "bubbles", "coco", "oliver", "tiko", "fluffy"]
BANDS = {"egg": (24, 196), "pet": (192, 420), "food": (424, 552), "toy": (546, 692)}
MAX_SIDE = 256
# The phoenix's orange-red wing reaches over the star's left arm: on the star, orange-red left of x=940 is the wing.
# The axolotl's pink gills touch the bear's ear, and the turtle's green hand the alpaca's back.
NOT_MINE = {
    ("pet", "twinkle"): lambda hsv, xs: (xs < 940) & ((hsv[..., 0] < 25) | (hsv[..., 0] > 240)) & (hsv[..., 1] > 110),
    ("pet", "coco"): lambda hsv, xs: (xs < 1136) & (hsv[..., 0] > 200) & (hsv[..., 0] < 250) & (hsv[..., 1] > 80),
    ("pet", "fluffy"): lambda hsv, xs: (xs < 1446) & ~((hsv[..., 0] >= 5) & (hsv[..., 0] <= 32) & (hsv[..., 1] < 120)),
}
# Where the pets row's automatic cut runs through a pet: (row, left item) -> x of its right edge.
CUT_AT = {("pet", "twinkle"): 1014, ("pet", "tiko"): 1426}

im = Image.open(BOARD).convert("RGB")
W = im.width
sess = new_session("isnet-general-use")


def band_alpha(y0: int, y1: int) -> np.ndarray:
    """Foreground of a whole row: the max of rembg masks over overlapping windows."""
    h = y1 - y0
    acc = np.zeros((h, W), np.float32)
    win = max(220, h + 40)
    for x0 in list(range(0, W - win, 60)) + [W - win]:
        a = np.asarray(remove(im.crop((x0, y0, x0 + win, y1)), session=sess, only_mask=True), np.float32) / 255
        acc[:, x0:x0 + win] = np.maximum(acc[:, x0:x0 + win], a)
    return acc


def gaps(profile: np.ndarray) -> list[int]:
    """Centres of the empty column runs between items (edges excluded)."""
    out, start = [], None
    for x, v in enumerate(profile):
        if v <= 1 and start is None:
            start = x
        if v > 1 and start is not None:
            if start > 20 and x - start >= 2:
                out.append((start + x) // 2)
            start = None
    return out


def cuts(profile: np.ndarray, guess: list[int]) -> list[int]:
    """12 column cuts: the emptiest column near each guessed boundary."""
    smooth = np.convolve(profile, np.ones(9) / 9, mode="same")
    out = []
    for g in guess:
        lo, hi = int(g - 45), int(g + 45)
        out.append(lo + int(np.argmin(smooth[lo:hi])))
    return out


def item_alpha(crop: Image.Image) -> np.ndarray:
    """The model's mask, plus clearly coloured pixels right next to it: the model can miss thin coloured parts (an
    axolotl's pink gills) against the pale lavender background, whose saturation is about 25-35."""
    a = np.asarray(remove(crop, session=sess, post_process_mask=True, only_mask=True), np.float32) / 255
    sat = np.asarray(crop.convert("HSV"), np.float32)[..., 1]
    colour = np.clip((sat - 50) / 40, 0, 1)
    near = ndimage.binary_dilation(a > 0.3, iterations=14)
    return np.maximum(a, colour * near)


def clean(rgb: np.ndarray, a: np.ndarray, x0: int, x1: int) -> np.ndarray:
    """Keep the parts that mostly lie in the item's column (whole, even if they cross the cut), drop sparkles and
    remove the background tint from semi-transparent edges. Parts are found on the solid core of the mask, so two
    soft-edged neighbours that only touch at their edges come apart."""
    lab, n = ndimage.label(ndimage.binary_erosion(a > 0.6, iterations=2))
    if n:
        inside = np.zeros(a.shape, bool)
        inside[:, x0:x1] = True
        ids = np.arange(1, n + 1)
        sizes = ndimage.sum(np.ones_like(a), lab, ids)
        frac = ndimage.sum(inside.astype(np.float32), lab, ids) / sizes
        main = max(sizes[frac > 0.5], default=0)
        # big parts: mine (mostly in the column) and the neighbours'; small parts (gills, wing tips, sparkles) go to the
        # nearest big part, and only bits close to a big part are kept
        mine_big = [i for i in ids if frac[i - 1] > 0.5 and sizes[i - 1] >= main * 0.25]
        their_big = [i for i in ids if frac[i - 1] <= 0.5 and sizes[i - 1] >= main * 0.25]
        d_mine = ndimage.distance_transform_edt(~np.isin(lab, mine_big))
        d_their = ndimage.distance_transform_edt(~np.isin(lab, their_big)) if their_big else np.full(a.shape, np.inf)
        keep = list(mine_big)
        for i in ids:
            if i in mine_big or i in their_big:
                continue
            part = lab == i
            dm, dt = d_mine[part].min(), d_their[part].min()
            # a bit mostly outside the column is a neighbour's (cut by the crop), unless it is a tiny bit touching mine
            if frac[i - 1] <= 0.5 and not (dm <= 4 and sizes[i - 1] < main * 0.15):
                continue
            # specks (background sparkles) go, unless they touch the body
            if sizes[i - 1] < main * 0.02 and dm > 3:
                continue
            if dm <= dt and dm <= 20:
                keep.append(i)
        body = np.isin(lab, keep)
        # a big part still shared with a neighbour is split at the narrowest neck between the two (watershed): the
        # neighbour is the largest piece outside the column (small pieces outside are this item's own tips)
        for i in mine_big:
            if frac[i - 1] < 0.97 and sizes[i - 1] > main * 0.5:
                part = lab == i
                out_lab, m = ndimage.label(part & ~inside)
                if not m:
                    continue
                out_sizes = ndimage.sum(np.ones_like(a), out_lab, range(1, m + 1))
                k = int(np.argmax(out_sizes)) + 1
                if out_sizes[k - 1] < sizes[i - 1] * 0.08:
                    continue
                dist = ndimage.distance_transform_edt(part)
                markers = np.zeros(part.shape, np.int32)
                for v, side in ((1, part & inside), (2, out_lab == k)):
                    markers[side & (dist >= dist[side].max() * 0.6)] = v
                print("  split a touching neighbour off")
                body &= ~part | (watershed(-dist, markers, mask=part) == 1)
        # grow back over the soft edge, but not into another part
        others = (lab > 0) & ~body
        grown = ndimage.binary_dilation(body, iterations=6) & ~ndimage.binary_dilation(others, iterations=2)
        a = a * grown
    rgb = rgb.astype(np.float32)
    bgmask = a < 0.03
    bg = np.median(rgb[bgmask], axis=0) if bgmask.any() else np.array([230, 225, 253], np.float32)
    safe = np.maximum(a, 0.05)[..., None]
    fg = np.clip((rgb - (1 - safe) * bg) / safe, 0, 255)
    edge = (a < 0.98)[..., None]
    rgb = np.where(edge, fg, rgb)
    return np.dstack([rgb, a * 255]).round().astype(np.uint8)


def trim(rgba: np.ndarray, pad: int = 4) -> Image.Image:
    ys, xs = np.nonzero(rgba[..., 3] > 8)
    y0, y1, x0, x1 = max(0, ys.min() - pad), ys.max() + pad + 1, max(0, xs.min() - pad), xs.max() + pad + 1
    img = Image.fromarray(rgba[y0:y1, x0:x1], "RGBA")
    if max(img.size) > MAX_SIDE:
        img.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
    return img


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    egg_cuts: list[int] = []
    for kind, (y0, y1) in BANDS.items():
        alpha = band_alpha(y0, y1)
        profile = (alpha > 0.5).sum(axis=0).astype(np.float32)
        found = gaps(profile)
        cs = found if len(found) == 12 else cuts(profile, egg_cuts)
        if kind == "egg":
            assert len(found) == 12, f"eggs: {len(found)} gaps"
            egg_cuts = cs  # the eggs have clean gaps: rows without them start from the egg columns
        cs = [CUT_AT.get((kind, IDS[k]), c) for k, c in enumerate(cs)]
        bounds = [0, *cs, W]
        for i, pid in enumerate(IDS):
            x0, x1 = bounds[i], bounds[i + 1]
            # cut the item again on its own, with a margin, so the mask sees one object
            m = 40
            cx0, cx1 = max(0, x0 - m), min(W, x1 + m)
            crop = im.crop((cx0, y0, cx1, y1))
            alpha_i = item_alpha(crop)
            if (kind, pid) in NOT_MINE:
                hsv = np.asarray(crop.convert("HSV"), np.float32)
                xs = np.arange(cx0, cx1)[None, :].repeat(crop.height, axis=0)
                alpha_i = alpha_i * ~NOT_MINE[(kind, pid)](hsv, xs)
            img = trim(clean(np.asarray(crop), alpha_i, x0 - cx0, x1 - cx0))
            img.save(OUT / f"{kind}-{pid}.png", optimize=True)
            print(kind, pid, (x0, x1), img.size)


if __name__ == "__main__":
    main()
