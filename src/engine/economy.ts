/* Stars, envelopes and notebooks (SPEC §10). No duplicates, never negative, nothing is ever taken away.
   v1.1: everything in the shop starts at 5 stars (about two activities), and prices grow slowly with the collection. */
import { NOTEBOOK, isShiny, starterNotebooks, stickerId } from './content/stickers.ts';
import type { Gender } from './phrases.ts';
import type { Rng } from './rng.ts';

/** `stars`: the silver coins (owner, 5 Dec 2026: stars were renamed); `gold`: gold coins, which buy the golden pets and pay
    for them; `golden`: unopened golden envelopes (the old sticker notebooks). Leaving story games (see storyLeft):
    `storyOpen` a story game is on, `quits` story games left before their end in a row, `noPrize` the next game won
    gives nothing, `quitNotice` the message about it is still to be shown. */
export interface Wallet {
  stars: number; stickers: Record<string, string[]>; owned: string[]; active: string; golden?: number; gold?: number;
  storyOpen?: boolean; quits?: number; noPrize?: boolean; quitNotice?: boolean;
}

export const PRICES = { envelopeStart: 5, envelopeEvery: 3, envelopeMax: 25, notebookStart: 5, notebookStep: 5, notebookMax: 40 };
export const STARS = { placement: 10 };
/** A game's prize (owner, 5 Dec 2026): 1; the balloons and the writing 2 from 10 rounds (10 letters picked); a story by its
    level: easy (1-3) 2, medium (4-6) 4, hard (7-8) 8. */
export const PRIZE = { game: 1, many: 2, manyRounds: 10, story: [2, 4, 8] };
/** No stars and no prize below this share of items done without guessing (see itemCredit). */
export const PARTIAL = 0.5;

/** A finished game: its rounds, the rounds with a wrong answer, its mistakes (wrong answers; in pairs, two cards turned
    over that do not match), the share done without guessing, and the story's level. */
export interface GameResult { game: string; rounds: number; missedRounds: number; mistakes: number; success: number; storyLevel?: number }
export interface Reward { stars: number; points: number }
const both = (n: number): Reward => ({ stars: n, points: n });
/** Stars and points 🏆 for a finished game (owner, 5 Dec 2026, both languages; the 💡 hint gives nothing, see GameHost):
    - 🎈 balloons: the prize, but nothing when more than half the rounds had a mistake (2 of 3);
    - 🃏 pairs: 1, but nothing above 7 mistakes;
    - 🕵️ detective, 🧩 puzzle: the prize with at most one mistake, half with 2-3, nothing from 4;
    - ✍️ writing: the prize when at least half was done without guessing, the points only with no mistake;
    - ❓ missing letter, 🧁 bakery, 🐸 syllable hop: 1 and 1 with at most one mistake, the star alone with 2-3,
      nothing from 4. */
export function gameReward(r: GameResult): Reward {
  const prize = r.rounds >= PRIZE.manyRounds ? PRIZE.many : PRIZE.game;
  switch (r.game) {
    case 'balloonPop': return both(r.missedRounds * 2 > r.rounds ? 0 : prize);
    case 'memoryMatch': return both(r.mistakes > 7 ? 0 : PRIZE.game);
    case 'storyDetective': case 'storyPuzzle': {
      const L = r.storyLevel ?? 1;
      const full = PRIZE.story[L <= 3 ? 0 : L <= 6 ? 1 : 2];
      return both(r.mistakes <= 1 ? full : r.mistakes <= 3 ? full / 2 : 0);
    }
    case 'letterTrace': return r.success < PARTIAL ? both(0) : { stars: prize, points: r.mistakes ? 0 : prize };
    default: return r.mistakes <= 1 ? both(PRIZE.game) : r.mistakes <= 3 ? { stars: PRIZE.game, points: 0 } : both(0);
  }
}
/** A gold coin on top (owner, 5 Dec 2026): a story game, the detective or the puzzle, finished with no mistake at all. */
export const goldCoins = (game: string, mistakes: number, hinted: boolean): number =>
  isStoryGame(game) && !hinted && mistakes === 0 ? 1 : 0;

export const isStoryGame = (game: string): boolean => game === 'storyDetective' || game === 'storyPuzzle';
/** Story games left before their end in a row (owner, 5 Dec 2026: children peeked at the story and left to get a short or
    a known one): the third makes the next game won, of any kind, give nothing, and a message says so. */
export const QUIT_LIMIT = 3;
/** A story game has begun (its story is on the screen). */
export function storyBegins(w: Wallet): void { w.storyOpen = true; }
/** The child left a story game before its end (✕, the back button, or the app closed). True on the third time in a row. */
export function storyLeft(w: Wallet): boolean {
  w.storyOpen = false;
  w.quits = (w.quits ?? 0) + 1;
  if (w.quits < QUIT_LIMIT) return false;
  w.quits = 0;
  w.noPrize = w.quitNotice = true;
  return true;
}
/** A story game played to its end: the count starts again. */
export function storyEnds(w: Wallet): void {
  w.storyOpen = false;
  w.quits = 0;
}
/** Any game finished with a prize: true when the prize is lost (the first game won after three story quits in a row).
    A game with no prize leaves the penalty for the next one. */
export function prizeLost(w: Wallet, stars: number): boolean {
  if (!stars || !w.noPrize) return false;
  w.noPrize = false;
  return true;
}

export const newWallet = (gender?: Gender): Wallet => {
  const owned = starterNotebooks(gender);
  return { stars: 0, stickers: {}, owned, active: owned[0] };
};

/** Stickers collected so far (gold trophies excluded). */
export const stickerCount = (w: Wallet): number =>
  Object.values(w.stickers).reduce((n, list) => n + list.filter((s) => !s.endsWith(':gold')).length, 0);
/** Price of the next surprise envelope: 5 stars, +1 for every 3 stickers already collected, at most 25. */
export const envelopePrice = (w: Wallet): number =>
  Math.min(PRICES.envelopeMax, PRICES.envelopeStart + Math.floor(stickerCount(w) / PRICES.envelopeEvery));
/** Price of the next notebook: 5 stars for the first one bought, +5 for each one bought before, at most 40. */
export const notebookPrice = (w: Wallet): number => {
  const bought = w.owned.filter((id) => NOTEBOOK[id] && !NOTEBOOK[id].starter).length;
  return Math.min(PRICES.notebookMax, PRICES.notebookStart + PRICES.notebookStep * bought);
};

/** An item counts as done without guessing when a single choice (a question, a letter) was right on the first try, or a
    task of several steps (order cards, pop balloons, build a word) needed at most one slip or hint. */
export const itemCredit = (singleChoice: boolean, help: 0 | 1 | 2): number => (singleChoice ? (help === 0 ? 1 : 0) : help < 2 ? 1 : 0);

export const notebookFull = (w: Wallet, id: string): boolean => (w.stickers[id]?.filter((s) => !s.endsWith(':gold')).length ?? 0) >= NOTEBOOK[id].stickers.length;
export const progress = (w: Wallet, id: string) => ({ have: w.stickers[id]?.filter((s) => !s.endsWith(':gold')).length ?? 0, total: NOTEBOOK[id].stickers.length });

export type EnvelopeResult = { ok: true; notebook: string; sticker: string; completed: boolean; price: number } | { ok: false; reason: 'stars' | 'full' };

/** Open a surprise envelope: always a sticker the child does not own yet (R-R3). A golden envelope costs no stars and
    holds a sparkling sticker while the notebook still has one. */
export function openEnvelope(w: Wallet, rng: Rng, golden = false): EnvelopeResult {
  const price = golden ? 0 : envelopePrice(w);
  if (golden ? !(w.golden ?? 0) : w.stars < price) return { ok: false, reason: 'stars' };
  const target = NOTEBOOK[w.active] && w.owned.includes(w.active) && !notebookFull(w, w.active) ? w.active : w.owned.find((id) => NOTEBOOK[id] && !notebookFull(w, id));
  if (!target) return { ok: false, reason: 'full' };
  const have = new Set(w.stickers[target] ?? []);
  const missing = NOTEBOOK[target].stickers.map((_, i) => stickerId(target, i)).filter((s) => !have.has(s));
  const shiny = missing.filter(isShiny);
  const sticker = rng.pick(golden && shiny.length ? shiny : missing);
  if (golden) w.golden = (w.golden ?? 0) - 1;
  else w.stars -= price;
  w.stickers[target] = [...(w.stickers[target] ?? []), sticker];
  w.active = target;
  const completed = notebookFull(w, target);
  if (completed) w.stickers[target].push(stickerId(target, 'gold'));
  return { ok: true, notebook: target, sticker, completed, price };
}

export type BuyResult = { ok: true } | { ok: false; reason: 'stars' | 'owned' };
export function buyNotebook(w: Wallet, id: string): BuyResult {
  if (w.owned.includes(id)) return { ok: false, reason: 'owned' };
  const price = notebookPrice(w);
  if (w.stars < price) return { ok: false, reason: 'stars' };
  w.stars -= price;
  w.owned.push(id);
  w.active = id;
  return { ok: true };
}
