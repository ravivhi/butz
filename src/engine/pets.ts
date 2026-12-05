/* Pets (חַיּוֹת הַמַּחְמָד): a point for every game won without a mistake (besides the stars) opens the eggs one by
   one (the high score: it only grows, opening an egg spends nothing). Every tap on the pet's favourite food or toy costs
   stars, and the pet eats or plays at once; each stage needs so much food and play, and when a row is full it is
   closed until the pet grows (baby → young → grown). A grown pet eats and plays no more: each of its three looks gets
   five clothes of its own instead (content/outfits.ts), bought once and then put on or taken off for free. Nothing is
   ever taken away, and a pet never gets hungry or sad. Pure TypeScript. */
import { GOLDEN, PET, PETS, REGULAR } from './content/pets.ts';
import { OUTFITS, outfitItem } from './content/outfits.ts';
import type { Wallet } from './economy.ts';

export type Stage = 0 | 1 | 2;
/** `outfit`: clothes bought for its looks, by id (true = worn now). */
export interface PetState { stage: Stage; fed: number; played: number; outfit?: Record<string, boolean> }
/** `points`: the high score shown on Home; `told`: how many opened eggs the child has been shown ("ביצה חדשה!"); `heard`: how
    many have had their soft "new egg" chime (once per egg); `bought`: the golden eggs bought with gold coins. */
export interface PetsState { points: number; told: number; heard?: number; pets: Record<string, PetState>; active?: string; bought?: string[] }

/** High score needed for each egg, in the order of the regular pets: the first egg is open at once, the next ones are hard. */
export const EGG_POINTS = [0, 10, 30, 60, 100, 150, 200, 250, 300, 350, 400, 450, 500];
/** Food and play needed to grow: from baby to young, then from young to grown. */
export const GROW: { food: number; play: number }[] = [{ food: 3, play: 2 }, { food: 5, play: 3 }];
/** Silver coins for one meal and for one play. */
export const PET_PRICES = { food: 2, toy: 3 };
/** Gold coins for one meal and one play of a golden pet (owner, 5 Dec 2026: 1-3 coins). */
export const GOLD_PRICES = { food: 1, toy: 2 };
export const isGolden = (id: string): boolean => !!PET[id]?.gold;
/** What one meal or one play costs this pet (in gold coins for a golden pet). */
export const carePrice = (id: string, kind: 'food' | 'toy'): number => (isGolden(id) ? GOLD_PRICES : PET_PRICES)[kind];
/** Pay from the pet's purse: silver coins, or gold coins for a golden pet. False (and nothing paid) when too few. */
function spend(w: Wallet, id: string, n: number): boolean {
  if (isGolden(id)) {
    if ((w.gold ?? 0) < n) return false;
    w.gold = (w.gold ?? 0) - n;
    return true;
  }
  if (w.stars < n) return false;
  w.stars -= n;
  return true;
}

export const newPets = (): PetsState => ({ points: 0, told: 0, pets: {} });

/** How many regular eggs the points have opened. */
export const eggsOpen = (points: number): number => EGG_POINTS.filter((n) => points >= n).length;

/** `shop`: a golden egg for sale (its price shows); `egg`: open (a regular egg by points, a golden one bought). */
export type PetStatus = 'locked' | 'shop' | 'egg' | 'mine';
export function petStatus(s: PetsState, id: string): PetStatus {
  if (s.pets[id]) return 'mine';
  const g = GOLDEN.findIndex((p) => p.id === id);
  if (g >= 0) {
    if (s.bought?.includes(id)) return 'egg';
    // the golden eggs are sold one after another: the first from the start, each next once the one before has hatched
    return g === 0 || s.pets[GOLDEN[g - 1].id] ? 'shop' : 'locked';
  }
  return REGULAR.findIndex((p) => p.id === id) < eggsOpen(s.points) ? 'egg' : 'locked';
}
/** An egg waits to be hatched (a regular one opened by points, or a golden one bought). */
export const eggWaiting = (s: PetsState): boolean => PETS.some((p) => petStatus(s, p.id) === 'egg');

/** Buy a golden egg for its price in gold coins (it then hatches like any egg). 'coins' = too few, nothing changes. */
export function buyEgg(w: Wallet, s: PetsState, id: string): 'ok' | 'coins' | 'none' {
  if (petStatus(s, id) !== 'shop') return 'none';
  if (!spend(w, id, PET[id].gold!)) return 'coins';
  (s.bought ??= []).push(id);
  return 'ok';
}

/** A game's points (economy.ts gameReward). True when they opened a new egg. */
export function addPoint(s: PetsState, n = 1): boolean {
  const before = eggsOpen(s.points);
  s.points += n;
  return eggsOpen(s.points) > before;
}

/** Opened eggs not shown to the child yet (Home shows "ביצה חדשה!" once for them). */
export const untoldEggs = (s: PetsState): number => Math.max(0, eggsOpen(s.points) - s.told);
export const tellEggs = (s: PetsState): void => { s.told = eggsOpen(s.points); };
/** An opened egg whose chime has not sounded yet; `hearEggs` marks them all as heard. */
export const unheardEgg = (s: PetsState): boolean => eggsOpen(s.points) > (s.heard ?? 0);
export const hearEggs = (s: PetsState): void => { s.heard = eggsOpen(s.points); };

export function hatch(s: PetsState, id: string): boolean {
  if (!PET[id] || petStatus(s, id) !== 'egg') return false;
  s.pets[id] = { stage: 0, fed: 0, played: 0 };
  s.active = id;
  return true;
}

export type Care = 'food' | 'toy';
/** The food and play still counting toward the next stage (none once grown). */
export const growGoal = (p: PetState) => (p.stage < 2 ? GROW[p.stage] : null);

/** Food (or play) is open until this stage has had enough of it; a grown pet eats and plays no more. */
export function canCare(p: PetState, kind: Care): boolean {
  const goal = growGoal(p);
  return !!goal && (kind === 'food' ? p.fed < goal.food : p.played < goal.play);
}

/** Pay when the child taps the food or the toy. 'stars' = too few coins, 'done' = that row is full; nothing changes then. */
export function pay(w: Wallet, s: PetsState, id: string, kind: Care): 'ok' | 'stars' | 'done' | 'none' {
  const p = s.pets[id];
  if (!p) return 'none';
  if (!canCare(p, kind)) return 'done';
  return spend(w, id, carePrice(id, kind)) ? 'ok' : 'stars';
}

function growIfReady(p: PetState): boolean {
  const goal = growGoal(p);
  if (!goal || p.fed < goal.food || p.played < goal.play) return false;
  p.stage = (p.stage + 1) as Stage;
  p.fed = 0;
  p.played = 0;
  return true;
}

export type CareResult = { ok: false } | { ok: true; grew: boolean };
function care(s: PetsState, id: string, kind: Care): CareResult {
  const p = s.pets[id];
  if (!p || !canCare(p, kind)) return { ok: false };
  s.active = id;
  if (kind === 'food') p.fed++;
  else p.played++;
  return { ok: true, grew: growIfReady(p) };
}
/** A meal (paid with `pay`): it counts toward growing. */
export const feed = (s: PetsState, id: string): CareResult => care(s, id, 'food');
/** A play with the favourite toy (paid with `pay`): it counts toward growing. */
export const play = (s: PetsState, id: string): CareResult => care(s, id, 'toy');

/** A tap on a piece of clothing (any look, once the pet is grown): the first buys and puts it on, later ones take it off
    or on again. */
export function dress(w: Wallet, s: PetsState, id: string, item: string): 'bought' | 'on' | 'off' | 'stars' | 'none' {
  const p = s.pets[id];
  const def = outfitItem(id, item)?.item;
  if (!p || p.stage < 2 || !def) return 'none';
  const outfit = (p.outfit ??= {});
  s.active = id;
  if (item in outfit) {
    outfit[item] = !outfit[item];
    return outfit[item] ? 'on' : 'off';
  }
  if (!spend(w, id, def.price)) return 'stars';
  outfit[item] = true;
  return 'bought';
}

/** The clothes a look (default: the pet as it is now) wears, in the order of its buttons. */
export function worn(id: string, p: PetState | undefined, look: Stage | undefined = p?.stage): string[] {
  if (!p || p.stage < 2 || look === undefined) return [];
  return (OUTFITS[id]?.[look] ?? []).filter((o) => p.outfit?.[o.id]).map((o) => o.id);
}

/** The babies' hats before the wool hats (owner, 5 Dec 2026). */
const OLD_BABY_HATS = ['baby-bonnet', 'baby-bow', 'baby-beanie', 'baby-nightcap', 'baby-sailor'];
/** A saved game: a baby hat already bought becomes the wool hat, free and worn if it was worn (nothing bought is lost). */
export function upgradeOutfits(s: PetsState): PetsState {
  for (const p of Object.values(s.pets)) {
    const old = OLD_BABY_HATS.find((id) => p.outfit && id in p.outfit);
    if (!old || !p.outfit) continue;
    p.outfit['baby-woolhat'] ??= p.outfit[old];
    for (const id of OLD_BABY_HATS) delete p.outfit[id];
  }
  return s;
}
