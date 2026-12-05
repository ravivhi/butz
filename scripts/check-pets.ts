/* npm run check:pets — every pet has all its pieces: its pictures (assets/pets), its entries in src/ui/petArt.ts and
   src/ui/petGrown.ts, its landmarks in scripts/grow-pets.py, its egg's points, its clothes and their colours, its laugh
   and the laugh's sound. A missing piece would otherwise only show in the app (a blank pet screen, a silent laugh).
   Adding a pet: docs/pets/HOW-TO-MAKE-PETS.md. */
import { existsSync, readFileSync } from 'node:fs';
import { GOLDEN, PETS, REGULAR } from '../src/engine/content/pets.ts';
import { EGG_POINTS } from '../src/engine/pets.ts';
import { OUTFITS, OUTFIT_COLORS } from '../src/engine/content/outfits.ts';
import { LAUGHS } from '../src/engine/content/laughs.ts';

const root = new URL('../', import.meta.url);
const text = (p: string) => readFileSync(new URL(p, root), 'utf8');
const has = (p: string) => existsSync(new URL(p, root));
const art = text('src/ui/petArt.ts');
const grown = text('src/ui/petGrown.ts');
const sounds = text('src/services/sfx.ts');
const grow = text('scripts/grow-pets.py');
/** The keys of a Python dict in grow-pets.py (`NAME = { "id": ... }`). */
const pyKeys = (name: string) => {
  const m = new RegExp(`^${name} = \\{([\\s\\S]*?)^\\}`, 'm').exec(grow);
  return new Set([...(m?.[1] ?? '').matchAll(/"(\w+)":/g)].map((k) => k[1]));
};
const tsKey = (src: string, id: string) => new RegExp(`^  ${id}: \\{`, 'm').test(src);
const LANDMARKS = { PETS: pyKeys('PETS'), MOUTH: pyKeys('MOUTH'), PAW: pyKeys('PAW') };

const errors: string[] = [];
if (EGG_POINTS.length !== REGULAR.length) errors.push(`EGG_POINTS (src/engine/pets.ts) has ${EGG_POINTS.length} numbers for ${REGULAR.length} regular pets`);
// golden pets are bought with gold coins, each dearer than the one before
for (const [i, g] of GOLDEN.entries()) if (!(g.gold! > (GOLDEN[i - 1]?.gold ?? 0))) errors.push(`${g.id}: its gold price must be higher than the one before`);
for (const { id } of PETS) {
  const miss = (what: string) => errors.push(`${id}: ${what}`);
  for (const f of ['egg', 'pet', 'food', 'toy', 'baby', 'adult', 'sil-baby', 'sil-young', 'sil-adult']) {
    if (!has(`assets/pets/${f}-${id}.png`)) miss(`no assets/pets/${f}-${id}.png`);
  }
  if (!tsKey(art, id)) miss('not in ART (src/ui/petArt.ts)');
  for (const [name, keys] of Object.entries(LANDMARKS)) if (!keys.has(id)) miss(`no ${name} entry in scripts/grow-pets.py`);
  if (!tsKey(grown, id)) miss('not in src/ui/petGrown.ts (run scripts/grow-pets.py)');
  if (OUTFITS[id]?.length !== 3) miss('no clothes (SETS in src/engine/content/outfits.ts)');
  if (!OUTFIT_COLORS[id]) miss('no clothes colours (OUTFIT_COLORS in src/engine/content/outfits.ts)');
  if (!LAUGHS[id]) miss('no laugh (src/engine/content/laughs.ts)');
  if (!has(`assets/sfx/laugh-${id}.wav`)) miss(`no assets/sfx/laugh-${id}.wav (run scripts/make-sfx.mjs)`);
  if (!sounds.includes(`'laugh-${id}': require(`)) miss(`no 'laugh-${id}' in SOURCES (src/services/sfx.ts)`);
}
if (errors.length) {
  console.error(`${errors.length} pet problem(s):\n- ` + errors.join('\n- '));
  process.exit(1);
}
console.log(`Pets OK: ${PETS.length} pets, each with its pictures, landmarks, clothes and laugh`);
