/* Content gating (SPEC R-H1): what the child can read independently, and which skills are practiceable. */
import { LETTERS } from './hebrew.ts';
import { isUnit } from './curriculum.ts';
import { WORDS, type Word } from './content/words.ts';
import { STORIES, type Story } from './content/texts.ts';
import { analyzeWord } from './hebrew.ts';
import type { Learner } from './learner.ts';

export type Known = Set<string>;

/** Units the child has been introduced to (any status), plus units a parent marked as learned at school. */
export function knownUnits(l: Learner, school: string[] = []): Known {
  const k = new Set<string>(school);
  for (const id of Object.keys(l.skills)) if (isUnit(id)) k.add(id);
  return k;
}

export const canRead = (units: string[], known: Known): boolean => units.every((u) => known.has(u));

export const decodableWords = (known: Known): Word[] => WORDS.filter((w) => canRead(w.units, known));

/** Words that practise a decoding skill (W1/W2/W3 by length; X.quiet / V.shva by feature). */
export function wordsFor(skill: string, known: Known): Word[] {
  const ws = decodableWords(known);
  switch (skill) {
    case 'W1': case 'W2': case 'W3': return ws.filter((w) => w.level === skill);
    case 'X.quiet': return ws.filter((w) => w.units.includes('X.quiet'));
    case 'V.shva': return ws.filter((w) => w.units.includes('V.shva'));
    case 'X.genuva': return ws.filter((w) => w.units.includes('X.genuva'));
    default:
      if (skill.startsWith('L.final')) return ws.filter((w) => w.units.includes(skill));
      return ws;
  }
}

/** Share of a story's word tokens the child can decode. */
export function storyCoverage(s: Story, known: Known): number {
  const units = storyUnits(s);
  const ok = units.filter((u) => canRead(u, known)).length;
  return units.length ? ok / units.length : 0;
}
/** Each token's units, parsed once per story (parsing every token on every call made a beginner's story game take seconds). */
const UNITS = new WeakMap<Story, string[][]>();
function storyUnits(s: Story): string[][] {
  let u = UNITS.get(s);
  if (!u) { u = s.words.map((w) => analyzeWord(w).units); UNITS.set(s, u); }
  return u;
}
export const readStoriesFor = (known: Known): Story[] => STORIES.filter((s) => storyCoverage(s, known) >= 0.9);

export const knownLetters = (known: Known) => LETTERS.filter((l) => known.has('L.' + l.id));
export const knownVowels = (known: Known) => (['a', 'i', 'e', 'o', 'u'] as const).filter((v) => known.has('V.' + v));

/** Minimum content needed before a skill can be practised (keeps games from repeating 2 items forever). */
export const MIN_CONTENT = { words: 4, w3: 3 };

/** Can this skill be practised now? Units: once introduced. Higher skills: once enough decodable content exists. */
export function practiceable(skill: string, l: Learner, known: Known): boolean {
  if (skill.startsWith('PA.') || skill === 'COMP.seq' || skill === 'WRITE') return true;
  if (skill === 'W2') return wordsFor(skill, known).length >= MIN_CONTENT.words;
  if (skill === 'W3') return wordsFor(skill, known).length >= MIN_CONTENT.w3;
  if (skill === 'COMP.read') return readStoriesFor(known).length > 0;
  if (skill === 'X.quiet' || skill === 'V.shva' || skill === 'X.genuva') return known.has(skill) && wordsFor(skill, known).length >= 2;
  if (skill.startsWith('L.final')) return known.has(skill);
  if (isUnit(skill)) return known.has(skill) || !!l.skills[skill];
  return false;
}
