/* Learner model (SPEC §6): attempts → skill states, mastery, spaced review, confusions, report bands. Pure TS. */
import { gamesFor } from './curriculum.ts';

export interface Attempt {
  t: number;
  skill: string;
  game: string;
  item: string;
  ok: boolean;
  help: 0 | 1 | 2;
  first?: string;   // option picked first when wrong (confusions)
  ms: number;
  fresh?: boolean;  // item never answered correctly before (set by record)
  review?: boolean;
  hint?: boolean;   // the 💡 hint was used on this item: logged as not right (owner, 28 Nov 2026)
  alone?: boolean;  // a supported item (memory: always logged with help 1) done with no real help: a success for the parents area
}

export type Status = 'introduced' | 'practising' | 'mastered';
export interface SkillState {
  introducedAt: number;
  how: 'demo' | 'placement' | 'school' | 'practice';
  att: Attempt[];
  okItems: string[];
  status: Status;
  box: number;
  due: number | null;
  masteredAt: number | null;
}

export interface Learner {
  skills: Record<string, SkillState>;
  recent: Attempt[];
  placementDone: boolean;
  /** Content key ('w:', 's:', 'st:', 'sw:' + id) → last time it was shown. Generators pick the least recently seen. */
  seen: Record<string, number>;
  /** A parent asked to move on ("להתקדם עכשיו"): the next spine unit is introduced regardless of readiness. */
  pushNext?: number;
  /** v1.3 hidden difficulty per game: a rating in [1, 6); the level is its integer part (1 easy … 5 hard). */
  levels?: Record<string, number>;
  /** Letters the child last chose in a game's letter picker (letter ids). */
  picks?: Record<string, string[]>;
  /** Hand-written stories won (a story game finished with a prize), in this round of their level (see winStory). */
  storiesWon?: string[];
}

export const DAY = 24 * 3600 * 1000;

/** All tunable thresholds in one place (SPEC §6.3, §7.3). Initial product heuristics, not official cut-offs. */
export const MASTERY = {
  window: 8,
  accuracy: 0.85,
  minGames: 2,
  minDays: 2,
  freshShare: 0.5,
  freshSkills: ['W2', 'W3', 'X.quiet', 'V.shva', 'COMP.read'],
  reviewDays: [1, 3, 7, 14, 30],
  reviewPass: 0.8,
  reviewFail: 0.7,
  reviewMin: 3,
  readyWindow: 4,
  readyAccuracy: 0.6,
  /** v1.2: how many taught units may be struggling (not ready) before new units wait. Ready units never block. */
  maxInFlight: 3,
  /** Never stall (v1.2): after this many answers without a new unit (about one session), the next spine unit comes anyway. */
  stallAttempts: 20,
  keepPerSkill: 30,
  keepRecent: 400,
  keepOkItems: 300,
};

export const newLearner = (): Learner => ({ skills: {}, recent: [], placementDone: false, seen: {}, levels: {}, picks: {} });

/** Hidden difficulty (v1.3): every game starts easy; independent successes raise it, misses lower it. The child never
    sees the level. Crossing into a level leaves a margin, so one slip right after a level change does not undo it. */
export const LEVELS = { max: 5, up: 0.25, help1: -0.2, help2: -0.5, marginUp: 0.35, marginDown: 0.6 };
export type Level = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
/** The story games (5 to 30 sentences) and the Word Bakery (2 to 7 parts) have eight levels; the other games five. */
export const maxLevel = (game: string): number => (game.startsWith('story') || game === 'wordBakery' ? 8 : LEVELS.max);

export function gameLevel(l: Learner, game: string): Level {
  const r = l.levels?.[game] ?? 1;
  return Math.max(1, Math.min(maxLevel(game), Math.floor(r))) as Level;
}

/** Update a game's hidden level after one scored answer (help 0 = right on the first try). Returns the new level. */
export function adjustLevel(l: Learner, game: string, help: 0 | 1 | 2): Level {
  l.levels ??= {};
  const before = gameLevel(l, game);
  const delta = help === 0 ? LEVELS.up : help === 1 ? LEVELS.help1 : LEVELS.help2;
  const max = maxLevel(game);
  let r = Math.max(1, Math.min(max + 0.99, (l.levels[game] ?? 1) + delta));
  const after = Math.max(1, Math.min(max, Math.floor(r)));
  if (after > before) r = Math.max(r, after + LEVELS.marginUp);
  if (after < before) r = Math.min(r, after + LEVELS.marginDown);
  l.levels[game] = Math.round(r * 100) / 100;
  return gameLevel(l, game);
}

/** The story games (owner, 14 Dec 2026), and since then also the Syllable Hop, the Missing Letter and the Word Bakery, move
    once per game, not per answer: a game with no mistake and no 💡 climbs 0.2 of a level at every level (five such games a
    level); one mistake keeps the level; two mistakes or the 💡 go down half a level. */
export const GAME_STEP = { up: 0.2, down: -0.5 };
const ONCE_PER_GAME = new Set(['syllableHop', 'missingLetter', 'wordBakery']);
export const levelPerGame = (game: string): boolean => game.startsWith('story') || ONCE_PER_GAME.has(game);
export function adjustGameLevel(l: Learner, game: string, mistakes: number, hinted: boolean): Level {
  l.levels ??= {};
  const delta = hinted || mistakes >= 2 ? GAME_STEP.down : mistakes === 1 ? 0 : GAME_STEP.up;
  const r = Math.max(1, Math.min(maxLevel(game) + 0.99, (l.levels[game] ?? 1) + delta));
  l.levels[game] = Math.round(r * 100) / 100;
  return gameLevel(l, game);
}

/** Remember that content was shown now (so it is not repeated soon). Keeps the map bounded. */
export function markSeen(l: Learner, keys: string[], now: number): void {
  l.seen ??= {};
  for (const k of keys) l.seen[k] = now;
  const all = Object.keys(l.seen);
  if (all.length > 3000) for (const k of all.sort((a, b) => l.seen[a] - l.seen[b]).slice(0, all.length - 2500)) delete l.seen[k];
}

/** A hand-written story won, in either story game (owner, 5 Dec 2026): it does not come again until every other story of
    its level (`sameLevel`, their ids) has been won too; then a new round of that level starts, and this one waits again. */
export function winStory(l: Learner, id: string, sameLevel: string[]): void {
  if (!sameLevel.includes(id)) return;
  const won = new Set(l.storiesWon ?? []);
  won.add(id);
  if (sameLevel.every((x) => won.has(x))) for (const x of sameLevel) if (x !== id) won.delete(x);
  l.storiesWon = [...won];
}
/** The stories not won in this round (all of them when none is left). */
export function notWon<T extends { id: string }>(l: Learner, stories: T[]): T[] {
  const won = new Set(l.storiesWon ?? []);
  const left = stories.filter((s) => !won.has(s.id));
  return left.length ? left : stories;
}

export const dayKey = (t: number): string => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function introduce(l: Learner, skill: string, now: number, how: SkillState['how'] = 'demo'): SkillState {
  let st = l.skills[skill];
  if (!st) {
    st = { introducedAt: now, how, att: [], okItems: [], status: 'introduced', box: 0, due: null, masteredAt: null };
    l.skills[skill] = st;
  }
  return st;
}

const independent = (st: SkillState): Attempt[] => st.att.filter((a) => a.help === 0);

/** Accuracy over the last n independent attempts (null when there are none). */
export function accuracy(st: SkillState | undefined, n = MASTERY.window): number | null {
  if (!st) return null;
  const xs = independent(st).slice(-n);
  return xs.length ? xs.filter((a) => a.ok).length / xs.length : null;
}

export function isMasteredNow(skill: string, st: SkillState): boolean {
  const xs = independent(st).filter((a) => !a.review).slice(-MASTERY.window);
  if (xs.length < MASTERY.window) return false;
  const ok = xs.filter((a) => a.ok);
  if (ok.length / xs.length < MASTERY.accuracy) return false;
  const needGames = Math.min(MASTERY.minGames, Math.max(1, gamesFor(skill).length));
  if (new Set(ok.map((a) => a.game)).size < needGames) return false;
  if (new Set(xs.map((a) => dayKey(a.t))).size < MASTERY.minDays) return false;
  if (MASTERY.freshSkills.includes(skill) && ok.filter((a) => a.fresh).length < Math.ceil(ok.length * MASTERY.freshShare)) return false;
  return true;
}

export interface RecordResult { mastered: boolean }

export function record(l: Learner, a: Attempt): RecordResult {
  const st = introduce(l, a.skill, a.t, 'practice');
  const fresh = !st.okItems.includes(a.item);
  const att: Attempt = { ...a, fresh };
  st.att.push(att);
  if (st.att.length > MASTERY.keepPerSkill) st.att.splice(0, st.att.length - MASTERY.keepPerSkill);
  if (a.ok && a.help === 0 && fresh) {
    st.okItems.push(a.item);
    if (st.okItems.length > MASTERY.keepOkItems) st.okItems.splice(0, st.okItems.length - MASTERY.keepOkItems);
  }
  l.recent.push(att);
  if (l.recent.length > MASTERY.keepRecent) l.recent.splice(0, l.recent.length - MASTERY.keepRecent);

  if (st.status === 'mastered') return { mastered: false };
  if (isMasteredNow(a.skill, st)) {
    st.status = 'mastered';
    st.masteredAt = a.t;
    st.box = 1;
    st.due = a.t + MASTERY.reviewDays[0] * DAY;
    return { mastered: true };
  }
  st.status = 'practising';
  return { mastered: false };
}

/** Mastered skills whose review is due, most overdue first. */
export function reviewDue(l: Learner, now: number): string[] {
  return Object.entries(l.skills)
    .filter(([, s]) => s.status === 'mastered' && s.due !== null && s.due <= now)
    .sort((a, b) => (a[1].due ?? 0) - (b[1].due ?? 0))
    .map(([k]) => k);
}

/** Close a review activity: move the review box up, keep it, or send the skill back to practice (SPEC §6.3). */
export function closeReview(l: Learner, skill: string, attempts: Attempt[], now: number): 'passed' | 'failed' | 'repeat' {
  const st = l.skills[skill];
  if (!st || st.status !== 'mastered') return 'repeat';
  const xs = attempts.filter((a) => a.skill === skill);
  const acc = xs.length ? xs.filter((a) => a.ok && a.help === 0).length / xs.length : 0;
  if (xs.length >= MASTERY.reviewMin && acc < MASTERY.reviewFail) {
    st.status = 'practising';
    st.box = 0;
    st.due = null;
    st.masteredAt = null;
    return 'failed';
  }
  if (acc >= MASTERY.reviewPass) {
    st.box = Math.min(st.box + 1, MASTERY.reviewDays.length);
    st.due = now + MASTERY.reviewDays[st.box - 1] * DAY;
    return 'passed';
  }
  st.due = now + DAY;
  return 'repeat';
}

/** Is an in-flight unit ready for the next introduction? (SPEC §7.3: ≥ 60 % of its last 4 answers, at least 3 of them) */
export function isReady(st: SkillState | undefined): boolean {
  if (!st) return false;
  if (st.status === 'mastered') return true;
  const xs = independent(st).slice(-MASTERY.readyWindow);
  if (xs.length < Math.min(3, MASTERY.readyWindow)) return false;
  return xs.filter((a) => a.ok).length / xs.length >= MASTERY.readyAccuracy;
}

export interface Confusion { skill: string; other: string; count: number }
/** Repeated wrong first choices on letter/vowel skills in the last `window` attempts. */
export function confusions(l: Learner, window = 30, min = 3): Confusion[] {
  const counts = new Map<string, Confusion>();
  for (const a of l.recent.slice(-window)) {
    if (a.ok && a.help === 0) continue;
    if (!a.first || !(a.skill.startsWith('L.') || a.skill.startsWith('V.'))) continue;
    const key = a.skill + '|' + a.first;
    const c = counts.get(key) ?? { skill: a.skill, other: a.first, count: 0 };
    c.count++;
    counts.set(key, c);
  }
  return [...counts.values()].filter((c) => c.count >= min).sort((a, b) => b.count - a.count);
}

export type Band = 'notStarted' | 'practising' | 'developing' | 'strong';
export function band(st: SkillState | undefined): { band: Band; needsPractice: boolean } {
  if (!st || st.att.length === 0) return { band: 'notStarted', needsPractice: false };
  if (st.status === 'mastered') return { band: 'strong', needsPractice: false };
  const acc = accuracy(st) ?? 0;
  const last6 = st.att.slice(-6);
  const needsPractice = last6.length >= 6 && last6.filter((a) => a.ok && a.help === 0).length / last6.length < 0.6;
  return { band: acc >= 0.6 ? 'developing' : 'practising', needsPractice };
}
