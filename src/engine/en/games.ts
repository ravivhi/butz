/* The English games (the English version, owner 3 Dec 2026): the same games as the Hebrew version, with English
   content, except Syllable Hop. Capital and small letters take the place of Hebrew print and handwriting (balloons,
   pairs, writing). Every game is open; letter games bring in the next letter of EN_SPINE when the last ones go well.
   Pure TypeScript. */
import type { GameDef, GameId } from '../curriculum.ts';
import type { ActivitySpec } from '../generators.ts';
import { nextToIntroduce } from '../planner.ts';
import { accuracy, type Learner } from '../learner.ts';
import type { Known } from '../gating.ts';
import type { Rng } from '../rng.ts';
import { EN_SPINE } from './letters.ts';

const G = (id: GameId, color: string, name: string, icon: string, mechanic: GameDef['mechanic'], skills: string[], mission: string, items: number, pick = false): GameDef =>
  ({ id, color, name, icon, mechanic, skills, mission: [mission, mission], items, pick });

export const EN_GAMES: GameDef[] = [
  G('storyDetective', '#FFCA28', 'Story Detective', '🕵️', 'story', ['COMP.read'], 'Read the story by yourself, then answer the detective questions: who? what? how many? why? You can always go back to the story 📖.', 1),
  G('storyPuzzle', '#FFB300', 'Story Puzzle', '🧩', 'sequence', ['COMP.seq'], 'Read the story by yourself. Then put the sentences in the order they happened. You can go back to the story 📖.', 1),
  G('balloonPop', '#8E24AA', 'Letter Balloons', '🎈', 'findTap', ['L.*'], 'The capital letter is at the top. Pop every balloon with the same letter as a small letter!', 3, true),
  G('memoryMatch', '#00ACC1', 'Letter Pairs', '🃏', 'memory', ['L.*'], 'Turn over two cards. Find a pair: a capital letter and the same small letter.', 2),
  G('letterTrace', '#5C6BC0', 'Writing Letters', '✍️', 'trace', ['WRITE'], 'Write the letter with your finger: start at the red dot and follow the line. First the capital letter, then the small letter.', 3, true),
  G('wordBakery', '#F4511E', 'Word Bakery', '🧁', 'build', ['W2', 'W3'], 'Butz ordered a cake in the shape of a word! Look at the picture and put the parts of the word in order.', 4),
  G('missingLetter', '#E53935', 'The Missing Letter', '❓', 'build', ['L.*'], 'Which letters are missing in the word? Look at the picture and choose a letter for every empty box.', 4),
];
export const EN_GAME: Record<string, GameDef> = Object.fromEntries(EN_GAMES.map((g) => [g.id, g]));
/** The games list: like the Hebrew one, without Syllable Hop. */
export const EN_MAP_ORDER: GameId[] = ['balloonPop', 'letterTrace', 'memoryMatch', 'missingLetter', 'wordBakery', 'storyDetective', 'storyPuzzle'];

const LETTER_GAMES = new Set<GameId>(['balloonPop', 'memoryMatch', 'missingLetter']);
const SKILL: Partial<Record<GameId, string>> = { letterTrace: 'WRITE', wordBakery: 'W2', storyDetective: 'COMP.read', storyPuzzle: 'COMP.seq' };

/** A game from the games list. Letter games: a new letter (shown first) while the child knows fewer than three, or
    now and then once the last new letters go well; otherwise the letter the child finds hardest. */
export function enOpenPlaySpec(game: GameId, l: Learner, known: Known, rng: Rng): ActivitySpec {
  const def = EN_GAME[game];
  const base = { game, n: def.items, ...(def.pick ? { pick: true } : {}) };
  if (!LETTER_GAMES.has(game)) return { ...base, skill: SKILL[game] ?? 'WRITE', mode: 'independent' };
  const letters = [...known].filter((u) => u.startsWith('L.'));
  const next = nextToIntroduce({ learner: l, known, now: Date.now(), minutes: 8, storyToday: false, rng, spine: EN_SPINE });
  if (next && (letters.length < 3 || rng.chance(0.35))) {
    return { ...base, skill: next, known: [next], mode: game === 'memoryMatch' ? 'independent' : 'demo' };
  }
  if (!letters.length) return { ...base, skill: EN_SPINE[0], known: [EN_SPINE[0]], mode: 'independent' };
  const weakest = rng.shuffle(letters).sort((a, b) => (accuracy(l.skills[a]) ?? 0.5) - (accuracy(l.skills[b]) ?? 0.5))[0];
  return { ...base, skill: weakest, mode: 'independent' };
}
