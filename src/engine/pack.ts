/* Language packs (the English version, owner 3 Dec 2026): everything the screens need from one language - its games,
   items, the game from the games list, the letter picker, which words the child can read, and every child-facing
   line. Hebrew wraps the original engine unchanged; English is src/engine/en/. Progress is kept per language
   (Profile.learner / learnerEn); stars, points and pets are shared. Pure TypeScript. */
import { DEFAULT_SPINE, GAME, GOLDEN_GAMES, MAP_ORDER, type GameDef, type GameId } from './curriculum.ts';
import { generate, PICK_LETTERS, speakSyllable, type ActivitySpec, type GenCtx, type Item } from './generators.ts';
import { openPlaySpec } from './planner.ts';
import { canRead, type Known } from './gating.ts';
import { LETTER, LETTERS, analyzeWord, nfc, textWords } from './hebrew.ts';
import { APP_NAME, BUTZ, BUTZ_BABIES, BUTZ_CALLS, BUTZ_FUN, DONE, MODEL, PRAISE, SAY, TRY, type G2, type Trick } from './phrases.ts';
import { PET, PET_SAY } from './content/pets.ts';
import { STORIES } from './content/stories.ts';
import { storyPool } from './content/storygen.ts';
import { EN_STORIES } from './en/stories.ts';
import { outfitItem, type OutfitKind } from './content/outfits.ts';
import type { Learner } from './learner.ts';
import type { Rng } from './rng.ts';
import { EN_GAME, EN_MAP_ORDER, enOpenPlaySpec } from './en/games.ts';
import { enGenerate } from './en/generators.ts';
import { EN_LETTER, EN_LETTERS, EN_SPINE, enTextWords, enUnits } from './en/letters.ts';
import { EN_APP_NAME, EN_BUTZ, EN_BUTZ_BABIES, EN_BUTZ_CALLS, EN_BUTZ_FUN, EN_DONE, EN_MODEL, EN_OUTFITS, EN_PETS, EN_PET_SAY, EN_PICK_TEXT, EN_PRAISE, EN_SAY, EN_TRY } from './en/phrases.ts';

export type Lang = 'he' | 'en';
export const LANGS: Lang[] = ['he', 'en'];

export interface Pack {
  lang: Lang;
  GAME: Record<string, GameDef>;
  /** the games list, in order (Syllable Hop is Hebrew only) */
  mapOrder: GameId[];
  golden: Set<GameId>;
  spine: string[];
  generate: (spec: ActivitySpec, ctx: GenCtx) => Item[];
  /** a game chosen from the games list, at the child's level */
  openPlaySpec: (game: GameId, l: Learner, known: Known, rng: Rng, spine: string[]) => ActivitySpec;
  /** the letter picker (balloons, writing): letter ids and how each tile shows its letter */
  pickLetters: string[];
  pickLabel: (id: string) => string;
  isLetter: (id: string) => boolean;
  letterIdByChar: (ch: string) => string;
  /** a story word the child can read alone (other words say themselves when tapped) */
  canReadWord: (word: string, known: Known) => boolean;
  textWords: (text: string) => string[];
  speakSyllable: (s: string) => string;
  BUTZ: string;
  APP_NAME: string;
  SAY: typeof SAY;
  PRAISE: G2[];
  TRY: G2[];
  DONE: G2[];
  MODEL: G2;
  BUTZ_FUN: { text: string; rate?: number; trick: Trick }[];
  BUTZ_BABIES: { text: string; trick: Trick }[];
  BUTZ_CALLS: { text: string; rate: number }[];
  PICK_TEXT: G2;
  PET_SAY: typeof PET_SAY;
  /** the hand-written stories a story level chooses from (their ids; levels 7-8 together), for not choosing a won story again (winStory) */
  storyIds: (level: number) => string[];
  petName: (id: string) => string;
  outfitName: (pet: string, kind: OutfitKind, id: string) => string;
}

const HE: Pack = {
  lang: 'he', GAME, mapOrder: MAP_ORDER, golden: GOLDEN_GAMES, spine: DEFAULT_SPINE,
  generate, openPlaySpec,
  pickLetters: PICK_LETTERS, pickLabel: (id) => LETTER[id]?.base ?? id, isLetter: (id) => !!LETTER[id],
  letterIdByChar: (ch) => LETTERS.find((l) => l.char === ch || l.base === ch)?.id ?? ch,
  canReadWord: (w, known) => canRead(analyzeWord(w).units, known), textWords, speakSyllable,
  BUTZ, APP_NAME, SAY, PRAISE, TRY, DONE, MODEL, BUTZ_FUN, BUTZ_BABIES, BUTZ_CALLS,
  PICK_TEXT: [nfc('בְּחַר אוֹתִיּוֹת, כַּמָּה שֶׁתִּרְצֶה. לֹא בָּחַרְתָּ? בּוּץ יִבְחַר.'), nfc('בַּחֲרִי אוֹתִיּוֹת, כַּמָּה שֶׁתִּרְצִי. לֹא בָּחַרְתְּ? בּוּץ יִבְחַר.')],
  PET_SAY, petName: (id) => PET[id]?.name ?? id,
  storyIds: (level) => storyPool(STORIES, level).map((s) => s.id),
  outfitName: (pet, _kind, id) => outfitItem(pet, id)?.item.name ?? id,
};

const EN: Pack = {
  lang: 'en', GAME: EN_GAME, mapOrder: EN_MAP_ORDER, golden: GOLDEN_GAMES, spine: EN_SPINE,
  generate: (spec, ctx) => enGenerate(spec, ctx, spec.n ?? EN_GAME[spec.game]?.items ?? 4),
  openPlaySpec: (game, l, known, rng) => enOpenPlaySpec(game, l, known, rng),
  pickLetters: EN_LETTERS.map((l) => l.id), pickLabel: (id) => (EN_LETTER[id] ? EN_LETTER[id].upper + EN_LETTER[id].lower : id),
  isLetter: (id) => !!EN_LETTER[id], letterIdByChar: (ch) => ch.toLowerCase(),
  canReadWord: (w, known) => canRead(enUnits(w), known), textWords: enTextWords, speakSyllable: (s) => s,
  BUTZ: EN_BUTZ, APP_NAME: EN_APP_NAME, SAY: EN_SAY, PRAISE: EN_PRAISE, TRY: EN_TRY, DONE: EN_DONE, MODEL: EN_MODEL,
  BUTZ_FUN: EN_BUTZ_FUN, BUTZ_BABIES: EN_BUTZ_BABIES, BUTZ_CALLS: EN_BUTZ_CALLS, PICK_TEXT: EN_PICK_TEXT,
  PET_SAY: EN_PET_SAY, petName: (id) => EN_PETS[id]?.name ?? id,
  storyIds: (level) => storyPool(EN_STORIES, level).map((s) => s.id),
  outfitName: (_pet, kind) => EN_OUTFITS[kind] ?? kind,
};

export const PACKS: Record<Lang, Pack> = { he: HE, en: EN };
/** The language of a saved profile (Hebrew until a parent chooses English). */
export const langOf = (p: { lang?: Lang }): Lang => (p.lang === 'en' ? 'en' : 'he');
