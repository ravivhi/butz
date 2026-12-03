/* English letters (the English version, owner 3 Dec 2026): capital and small, a picture word each, the order they are
   introduced in (s a t p i n first: words can be read after a few letters), and the small letters that look alike or
   sound alike. Pure TypeScript. */

export interface EnLetter { id: string; upper: string; lower: string; word: string; emoji: string }

const ROWS: [string, string][] = [
  ['apple', '🍎'], ['bear', '🐻'], ['cat', '🐱'], ['dog', '🐶'], ['egg', '🥚'], ['fish', '🐟'], ['goat', '🐐'],
  ['hat', '🎩'], ['insect', '🐞'], ['juice', '🧃'], ['kite', '🪁'], ['lion', '🦁'], ['moon', '🌙'], ['nose', '👃'],
  ['octopus', '🐙'], ['pig', '🐷'], ['queen', '👸'], ['rabbit', '🐰'], ['sun', '☀️'], ['tree', '🌳'], ['umbrella', '☂️'],
  ['van', '🚐'], ['whale', '🐋'], ['fox', '🦊'], ['yarn', '🧶'], ['zebra', '🦓'],
];
const IDS = 'abcdefghijklmnopqrstuvwxyz';

export const EN_LETTERS: EnLetter[] = [...IDS].map((id, i) => ({ id, upper: id.toUpperCase(), lower: id, word: ROWS[i][0], emoji: ROWS[i][1] }));
export const EN_LETTER: Record<string, EnLetter> = Object.fromEntries(EN_LETTERS.map((l) => [l.id, l]));

/** Introduction order: the first six make many short words (sat, pin, tap, nap…). */
export const EN_SPINE: string[] = [...'satpinmdgocekurhbflwjvyxzq'].map((c) => 'L.' + c);

const groups = (gs: string[]): Record<string, string[]> => {
  const out: Record<string, string[]> = {};
  for (const g of gs) for (const c of g) out[c] = [...new Set([...(out[c] ?? []), ...[...g].filter((x) => x !== c)])];
  return out;
};
/** Small letters that look alike (harder balloons, pairs and choices). */
export const EN_LOOKALIKE = groups(['bdpq', 'mnhu', 'nr', 'iljt', 'ceoa', 'vwy', 'ft', 'gq', 'sz', 'kx']);
/** Letters that can make the same sound: never two of them as the choices for one box (one right answer). */
export const EN_SAME_SOUND = groups(['ckq', 'cs', 'sz', 'iy', 'gj', 'xz']);

export const isEnLetter = (id: string): boolean => !!EN_LETTER[id];
/** The letters of a word (lower case, a-z only). */
export const lettersOf = (word: string): string[] => [...word.toLowerCase()].filter((c) => !!EN_LETTER[c]);
/** A word's units: each of its letters ('L.c', 'L.a', 'L.t'), once. */
export const enUnits = (word: string): string[] => [...new Set(lettersOf(word))].map((c) => 'L.' + c);
/** The words of a text (letters and apostrophes only). */
export const enTextWords = (text: string): string[] => text.split(/[\s\-]+/).map((w) => w.replace(/[^A-Za-z']/g, '')).filter(Boolean);
