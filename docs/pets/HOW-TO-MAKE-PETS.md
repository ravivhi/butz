# How to make pets

Each pet has an **egg**, its **young** picture (the app makes its **baby** and **grown** looks from it), a favourite
**food** and a favourite **toy**. It also has clothes for each look, a laugh, and a few lines of code. This guide
covers making a new pet, or a new version of one that already exists.

The 13 pets came from one AI-generated board, [board.png](board.png) (eggs, pets, foods and toys in rows), which
`scripts/cut-pets.py` cut into `assets/pets/`. That script only fits that one board. New pets come in as separate
pictures through `scripts/add-pet.py`.

`npm run check:pets` (part of `npm run check`) lists any piece a pet is still missing.

## 0. Set-up (once)

- Node.js 24 or newer, then `npm ci` in the project folder (see [README.md](../../README.md)).
- Python 3.12 for the picture scripts, in a local environment `.pets-venv` (git ignores it). With
  [uv](https://docs.astral.sh/uv/):

  ```powershell
  uv venv .pets-venv --python 3.12
  uv pip install --python .pets-venv/Scripts/python.exe pillow numpy scipy "rembg[cpu]"
  ```

  Or with plain Python: `py -3.12 -m venv .pets-venv` and then
  `.pets-venv\Scripts\python -m pip install pillow numpy scipy "rembg[cpu]"`.
  On macOS or Linux the Python program is `.pets-venv/bin/python`.
  The first background removal downloads its model, about 170 MB, into `~/.u2net`.

## 1. Make the pictures

You need four pictures for each pet: egg, pet, food and toy. Use any image generator. Give it
[board.png](board.png) (or one pet's picture from `assets/pets/`) as a **style reference**, so the new pet matches the
others. Prompts that work well:

> **Pet:** A cute glossy 3D cartoon baby *[animal]* for a children's app, chibi proportions (big round head, small
> chubby body), big shiny eyes, happy open-mouth smile, full body, sitting and facing the viewer, one front paw raised
> a little, soft pastel *[colours]*, soft studio light, centred, alone on a plain pale lavender background, no text,
> no scenery. Same style as the reference picture.
>
> **Egg:** A decorated egg that belongs to the *[animal]*: glossy *[colours]* shell with *[a motif: wings, snowflake,
> waves, stars...]*, same style, centred, alone on a plain pale lavender background.
>
> **Food / toy:** A *[food/toy]* as a small glossy 3D game icon, same style, centred, alone on a plain pale lavender
> background.

Picture rules:

- One thing per picture, whole and not cropped (keep ears, tail and feet inside the frame), about 512 px or larger.
- Use a plain background in one colour, or a transparent PNG. Keep sparkles and stars away from the pet, because
  loose bits are removed. White pets need the lavender background, not a white one.
- The pet picture is its **young** look, standing or sitting. Its mouth and one outer paw (or wing, fin or front leg)
  should be clearly visible, because the baby's pacifier goes in the mouth and held things go in that paw.

A **similar pet** (for example a pink dragon) is a new pet. Give the generator the existing pet's picture and ask for
the change. To **replace** an existing pet's pictures, use its existing id in step 2.

## 2. Bring the pictures in

```powershell
.pets-venv\Scripts\python.exe scripts/add-pet.py kiki --egg egg.png --pet kiki.png --food food.png --toy toy.png
```

`kiki` is the new pet's id: lower-case English letters. The script removes the backgrounds (unless the pictures are
already transparent), cleans the edges and saves `assets/pets/{egg,pet,food,toy}-kiki.png`. It also prints the lines
to paste into `ART` in `src/ui/petArt.ts`, and writes `docs/pets/grid-kiki.png`: the pet, enlarged, with a grid.
Check the four new pictures. If the background removal left a halo or cut off a part, make the picture again on a
plainer background, or give it a transparent PNG.

## 3. Add it to the code

Add each item for the new id. Copying the entry of a pet with a similar shape and editing it is easiest.

1. **`src/engine/content/pets.ts`**: add a line at the end of `LIST`. The order of `LIST` is the order the eggs open.

   ```ts
   { id: 'kiki', name: 'קִיקִי', gender: 'f', food: 'תּוּת', toy: 'פַּעֲמוֹן', color: '#FFE9D6', spark: ['🌸'], taps: ['jump', 'float', 'squish'], toyMove: 'bounce' },
   ```

   - `name`, `food` and `toy` are Hebrew with full nikud, in one or two words. The nikud check runs in `npm run check`.
     Words it doesn't accept, such as an initial פ read as F, go in the exceptions list in `src/engine/validate.ts`.
   - `gender` is `'m'` or `'f'`. The lines about the pet use it.
   - `color` is the soft background of its page.
   - `spark` holds its little surprises: one or two emoji, or `'bubble'`.
   - `taps` holds three of `jump spin dance tumble flip float wiggle squish`.
   - `toyMove` is what its toy does: one of `bubbles roll jumpOver open fly bounce swing stars bob toss ride notes`.
2. **`src/ui/petArt.ts`**: paste the lines `add-pet.py` printed into `ART`.
3. **`src/engine/pets.ts`**: add one more number to `EGG_POINTS`, the high score that opens its egg (it must be bigger
   than the last one, e.g. `550`). Then **`src/engine/pets.test.ts`**: change the pet count (`13` in three places) and
   the `EGG_POINTS` list in the tests.
4. **`src/engine/content/outfits.ts`**: add `SETS.kiki`, which is 3 looks (baby, young, grown) of 5 things each.
   Choose from `KINDS` at the top of the file. The test checks these rules:
   - each look's five things go in five different places (head, eyes, mouth, neck, body, back, feet, hand);
   - the baby sits in its eggshell, so it gets nothing on its feet or body;
   - no two pets share more than 3 things in the same look;
   - the grown look repeats at most 1 of the baby's things.

   Also add `OUTFIT_COLORS.kiki: [main, accent]`. A new kind of thing with an emoji only needs a line in `KINDS`. A
   drawn one also needs a drawing in `DRAW` in `src/ui/Clothes.tsx`.
5. **`src/engine/content/laughs.ts`**: add `LAUGHS.kiki`, its laugh when tickled.
   `run(n, at, gap, dur, f0, step, slide, vowel)` is `n` "ha"s, starting at `at` seconds, `gap` apart, each `dur` long.
   The pitch starts at `f0` Hz, steps by `step` each "ha" and slides by `slide` within one. The vowel is
   `'a'|'e'|'i'|'o'|'u'`. Big animals sound low (about 300 Hz) and small ones high (700-900 Hz). In `style`, `lean`
   leans back (negative degrees), `hop` and `squash` are the bounce on every "ha", `rock` is side to side, and `jelly`
   is a wobble. Then add `'laugh-kiki': require('../../assets/sfx/laugh-kiki.wav'),` to `SOURCES` in
   `src/services/sfx.ts`.
6. **`scripts/grow-pets.py`**: add `kiki` to `PETS`, `MOUTH` and `PAW`. These are landmarks on the young picture, read
   off `docs/pets/grid-kiki.png`. x is a fraction of the width, y a fraction of the height, and sizes (`r`, widths,
   `rx`) are fractions of the width.
   - `head=(x, y, r)`: the head's centre and radius.
   - `neck=y`: where the body starts.
   - `top=(x, y)`: where a hat sits.
   - `eyes=((x, y), (x, y))`: the left and right eye.
   - `tie=(x, y)`: under the chin.
   - `shirt=(x, y, width, height)`: the belly.
   - `feet=((x, y), (x, y))`: where each sole sits.
   - `foot=`: the width of a shoe.
   - `MOUTH`: the middle of the open mouth (or beak).
   - `PAW`: an ellipse `(x, y, rx, ry)` around the outer paw that holds things.

## 4. Make its looks and its laugh

```powershell
.pets-venv\Scripts\python.exe scripts/grow-pets.py --sheet docs/pets/grid-sheet.png
node --no-warnings scripts/make-sfx.mjs
```

`grow-pets.py` makes `baby-kiki.png`, `adult-kiki.png` and the outlines, and rewrites `src/ui/petGrown.ts`.
`docs/pets/grid-sheet.png` shows every pet's three looks with the landmarks marked. If a mark is off, fix the
number in step 3.6 and run the command again. `make-sfx.mjs` makes `assets/sfx/laugh-kiki.wav`. Both scripts redo
every pet, but give the same result for the old ones.

## 5. Check and look

```powershell
npm run check        # nikud, the pet check (every piece in place), the tests, TypeScript
npm run web          # open the app: Home → the pets; hatch it, feed it, play, dress all three looks
```

To see the new pet straight away, open the browser console (F12) after making a profile and run
`__butz.getState().profiles[0].pets.points = 1000; __butz.go({ name: 'pets' })`. This opens every egg.

If a hat sits too high or a held thing is too big on one pet, there are small per-pet tweaks in `src/ui/Clothes.tsx`:
`HAT_FIT` (a lower, smaller hat, used for the star) and `HELD_K` (smaller held things, used for the whale).

Before sending changes: `npm run build:web` and then `npx playwright test -g "pets" --reporter=line` (the browser
tests, which use Microsoft Edge).
