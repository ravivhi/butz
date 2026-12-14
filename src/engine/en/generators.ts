/* English item generators (the English version, owner 3 Dec 2026): one per game, the same Item shapes and hidden levels
   as the Hebrew generators, so the same game screens play them. Content never repeats while there is fresh content
   (byFreshness); a missing-letter box never offers two letters that can make its sound. Pure TypeScript. */
import { byFreshness, levelOf, mixTargets, puzzleItem, type ActivitySpec, type Gap, type GenCtx, type Guide, type Item, type Option } from '../generators.ts';
import type { GameId } from '../curriculum.ts';
import { notWon, type Level } from '../learner.ts';
import type { Rng } from '../rng.ts';
import type { Story, StoryQuestion } from '../content/stories.ts';
import { HARD_STORY, storyPool } from '../content/storygen.ts';
import { canRead } from '../gating.ts';
import { pathLength, samplePath } from '../strokes.ts';
import { EN_LETTER, EN_LETTERS, EN_LOOKALIKE, EN_SAME_SOUND, EN_SPINE, enUnits, type EnLetter } from './letters.ts';
import { EN_WORDS, type EnWord } from './words.ts';
import { EN_STORIES, EN_STORY } from './stories.ts';
import { EN_LINES, enStrokes } from './strokes.ts';

const byLevel = <T>(xs: readonly T[], L: Level): T => xs[Math.min(L, xs.length) - 1];
const wKey = (w: EnWord) => 'w:' + w.id;
const knownLetters = (ctx: GenCtx): string[] => EN_LETTERS.filter((l) => ctx.known.has('L.' + l.id)).map((l) => l.id);
const focusOf = (spec: ActivitySpec): string | undefined => spec.target ?? (spec.skill.startsWith('L.') ? spec.skill.slice(2) : undefined);
const saysLetter = (l: EnLetter) => `The letter ${l.upper}.`;

export function enLetterDemo(l: EnLetter): Item['demo'] {
  const kw = l.word.startsWith(l.id) ? `${l.upper} is for ${l.word}!` : `You can hear ${l.upper} in ${l.word}.`;
  return { big: `${l.upper}${l.lower}`, emoji: l.emoji, lines: [`This is the letter ${l.upper}.`, kw] };
}

function letterPool(ctx: GenCtx, spec: ActivitySpec): string[] {
  const pool = knownLetters(ctx);
  const focus = focusOf(spec);
  if (focus && EN_LETTER[focus] && !pool.includes(focus)) pool.push(focus);
  return pool.length ? pool : EN_SPINE.slice(0, 3).map((u) => u.slice(2));
}

/* ------------------------------------------------------------------ balloons: capital on top, small letters on the balloons */

const BALLOON_COLORS = ['#E53935', '#1E88E5', '#43A047', '#FB8C00', '#8E24AA', '#00ACC1', '#F06292', '#6D4C41'];
const BALLOONS = { n: [6, 8, 9, 10, 12], targets: [2, 3, 3, 3, 4], look: [0, 0.25, 0.4, 0.6, 0.8] };

function gBalloons(spec: ActivitySpec, ctx: GenCtx, n: number): Item[] {
  const L = levelOf(spec, ctx);
  const picked = spec.letters?.filter((id) => EN_LETTER[id]) ?? [];
  const targets = picked.length
    ? ctx.rng.shuffle(Array.from({ length: Math.max(n, picked.length) }, (_, i) => picked[i % picked.length]))
    : mixTargets(letterPool(ctx, spec), focusOf(spec), n, ctx, 'L.');
  return targets.map((tid, i) => {
    const t = EN_LETTER[tid];
    const size = ctx.fewerChoices ? 6 : byLevel(BALLOONS.n, L);
    const nT = Math.min(byLevel(BALLOONS.targets, L), size - 3);
    const look = EN_LOOKALIKE[tid] ?? [];
    const nLook = look.length ? Math.round((size - nT) * byLevel(BALLOONS.look, L)) : 0;
    const lookPool = ctx.rng.shuffle(look);
    const others = ctx.rng.shuffle(EN_LETTERS.map((l) => l.id).filter((id) => id !== tid && !look.includes(id)));
    const fillers = [...Array.from({ length: nLook }, (_, j) => lookPool[j % lookPool.length]), ...others.slice(0, size - nT - nLook)];
    const cells = ctx.rng.shuffle([...Array<string>(nT).fill(tid), ...fillers]);
    const colors = ctx.rng.shuffle(BALLOON_COLORS);
    const options: Option[] = cells.map((c, j) => ({ id: 'b' + j, text: c, font: 'read', color: colors[j % colors.length] }));
    return {
      id: `pop:${tid}:${i}`, skill: 'L.' + tid, game: 'balloonPop', level: L, say: [saysLetter(t)], show: { letter: t.upper },
      options, targets: options.filter((o) => o.text === tid).map((o) => o.id),
      demo: i === 0 && spec.mode === 'demo' ? enLetterDemo(t) : undefined,
    };
  });
}

/* ------------------------------------------------------------------ pairs: a capital and its small letter */

const MEMORY_PAIRS = [3, 4, 5, 6, 6];

function gMemory(spec: ActivitySpec, ctx: GenCtx, n: number): Item[] {
  const L = levelOf(spec, ctx);
  const focus = focusOf(spec);
  const pool = letterPool(ctx, spec);
  const all = EN_LETTERS.map((l) => l.id);
  const pairs = ctx.fewerChoices ? 3 : byLevel(MEMORY_PAIRS, L);
  return Array.from({ length: n }, (_, i) => {
    const lead = focus && EN_LETTER[focus] && (i === 0 || ctx.rng.chance(0.6)) ? focus : ctx.rng.pick(pool);
    const alike = L >= 5 ? ctx.rng.shuffle(EN_LOOKALIKE[lead] ?? []) : [];
    const chosen: string[] = [];
    for (const id of [lead, ...alike, ...ctx.rng.shuffle(pool), ...ctx.rng.shuffle(all)]) {
      if (chosen.length >= pairs) break;
      if (!chosen.includes(id)) chosen.push(id);
    }
    // U: the capital, L: the small letter; a pair is one letter (nothing to hear)
    const cards: Option[] = chosen.flatMap((id) => [
      { id: 'U:' + id, text: EN_LETTER[id].upper, font: 'read' as const },
      { id: 'L:' + id, text: EN_LETTER[id].lower, font: 'read' as const },
    ]);
    return { id: `mem:${lead}:${i}`, skill: 'L.' + lead, game: 'memoryMatch', level: L, options: ctx.rng.shuffle(cards), supported: true };
  });
}

/* ------------------------------------------------------------------ the missing letter */

/** By level: word length (letters), empty boxes, choices per box. Level 1 hides the first letter only. */
const MISS = { len: [[3, 4], [3, 5], [4, 6], [4, 7], [5, 12]] as [number, number][], gaps: [1, 1, 1, 2, 3], k: [3, 3, 4, 4, 4] };

/** Choices for one box: the right letter and letters that cannot make its sound; look-alikes first when `hard`. */
function letterOptions(answer: string, ctx: GenCtx, k: number, hard: boolean): string[] {
  const banned = new Set([answer, ...(EN_SAME_SOUND[answer] ?? [])]);
  const alike = new Set(EN_LOOKALIKE[answer] ?? []);
  const known = ctx.rng.shuffle(knownLetters(ctx));
  const ordered = hard ? [...known.filter((c) => alike.has(c)), ...known.filter((c) => !alike.has(c))] : known.filter((c) => !alike.has(c));
  const rest = ctx.rng.shuffle(EN_LETTERS.map((l) => l.id).filter((c) => !known.includes(c) && (hard || !alike.has(c))));
  const out = [answer];
  for (const c of [...ordered, ...rest]) {
    if (out.length >= k) break;
    if (banned.has(c) || out.some((o) => (EN_SAME_SOUND[o] ?? []).includes(c))) continue;
    out.push(c);
  }
  return ctx.rng.shuffle(out);
}

/** k box positions, spread out (no two neighbours) when the word allows it; `must` is always one of them. */
function chooseGaps(slots: number[], k: number, must: number | undefined, rng: Rng): number[] {
  const combos: number[][] = [];
  const walk = (from: number, cur: number[]) => {
    if (cur.length === k) { combos.push([...cur]); return; }
    for (let i = from; i < slots.length; i++) walk(i + 1, [...cur, slots[i]]);
  };
  walk(0, []);
  const ok = combos.filter((c) => must === undefined || c.includes(must));
  const spread = ok.filter((c) => !c.some((x, j) => j > 0 && x - c[j - 1] === 1));
  return rng.pick(spread.length ? spread : ok) ?? slots.slice(0, k);
}

/** The Missing Letter hides letters of single words (names of two words are for the Word Bakery). */
const MISS_WORDS = EN_WORDS.filter((w) => !w.text.includes(' '));

function gMissing(spec: ActivitySpec, ctx: GenCtx, n: number): Item[] {
  const L = levelOf(spec, ctx);
  const focus = focusOf(spec);
  const [lo, hi] = byLevel(MISS.len, L);
  const nGaps = byLevel(MISS.gaps, L);
  const k = ctx.fewerChoices ? 2 : byLevel(MISS.k, L);
  const inRange = (w: EnWord) => w.text.length >= lo && w.text.length <= hi;
  const fits = (w: EnWord, id?: string) => w.text.length > nGaps && (!id || (L === 1 ? w.text[0] === id : w.text.includes(id)));
  const used = new Set<string>();
  const items: Item[] = [];
  for (let i = 0; i < n; i++) {
    const want = focus && EN_LETTER[focus] && (i === 0 || ctx.rng.chance(0.6)) ? focus : undefined;
    let pool = MISS_WORDS.filter((w) => !used.has(w.id) && inRange(w) && fits(w, want));
    if (!pool.length && want) pool = MISS_WORDS.filter((w) => !used.has(w.id) && w.text.includes(want) && w.text.length > nGaps);
    if (!pool.length) pool = MISS_WORDS.filter((w) => !used.has(w.id) && inRange(w) && fits(w));
    if (!pool.length) break;
    const w = byFreshness(pool, wKey, ctx)[0];
    used.add(w.id);
    const letters = [...w.text];
    const slots = L === 1 ? [0] : letters.map((_, j) => j);
    const must = want ? slots.find((j) => letters[j] === want) : undefined;
    const at = chooseGaps(slots, Math.min(nGaps, slots.length), must, ctx.rng);
    const gaps: Gap[] = at.map((j) => ({
      at: j, answer: letters[j],
      options: letterOptions(letters[j], ctx, k, L >= 3).map((c) => ({ id: c, text: c, font: 'read' as const })),
    }));
    const skillLetter = want && gaps.some((g) => g.answer === want) ? want : gaps[0].answer;
    items.push({
      id: `miss:${w.id}:${at.join('.')}`, skill: 'L.' + skillLetter, game: 'missingLetter', level: L, enWord: w, say: [w.text],
      show: { clusters: letters, emoji: w.emoji }, gaps, options: gaps[0].options, answer: gaps[0].answer,
      reveal: [w.text], hint: [w.text],
      demo: i === 0 && spec.mode === 'demo' && want ? enLetterDemo(EN_LETTER[want]) : undefined,
    });
  }
  return items;
}

/* ------------------------------------------------------------------ writing: the capital, then the small letter */

const TRACE_START = ['s', 'a', 't', 'p', 'i', 'n', 'm', 'd'];
/** How much of the letter is drawn for the child, by level: [capital, small]. */
const GUIDES: [Guide, Guide][] = [['full', 'full'], ['full', 'dots'], ['dots', 'dots'], ['dots', 'ghost'], ['ghost', 'ghost']];

function traceItem(id: string, script: 'upper' | 'lower', guide: Guide, L: Level): Item | null {
  const l = EN_LETTER[id];
  const ch = script === 'upper' ? l.upper : l.lower;
  const strokes = enStrokes(ch);
  if (!strokes.length) return null;
  return {
    id: `tr:${script}:${id}`, skill: 'WRITE', game: 'letterTrace', level: L, say: [saysLetter(l)], show: { letter: ch, script }, options: [],
    trace: { strokes, points: strokes.map((d) => samplePath(d, Math.max(8, Math.round(pathLength(d) / 14)))), guide, script, lines: [EN_LINES.top, EN_LINES.mid, EN_LINES.base, EN_LINES.desc], base: EN_LINES.base },
    reveal: [saysLetter(l)],
  };
}

/** A round is one letter written as a capital and then as a small letter; like the Hebrew writing (generators.ts),
    `n` rounds at least and each chosen letter gets one. */
function gTrace(spec: ActivitySpec, ctx: GenCtx, n: number): Item[] {
  const L = levelOf(spec, ctx);
  const [gu, gl] = byLevel(GUIDES, L);
  let letters = spec.letters?.filter((id) => EN_LETTER[id]) ?? [];
  if (!letters.length) {
    const want = n;
    const pool = knownLetters(ctx);
    for (const id of TRACE_START) if (pool.length < want + 2 && !pool.includes(id)) pool.push(id);
    const order = byFreshness(pool, (id) => 'tr:' + id, ctx);
    const focus = focusOf(spec);
    const fi = focus ? order.indexOf(focus) : -1;
    if (fi > 0) order.unshift(...order.splice(fi, 1));
    letters = order.slice(0, want);
  }
  const rounds = Array.from({ length: Math.max(n, letters.length) }, (_, i) => letters[i % letters.length]);
  return rounds.flatMap((id, round) => [traceItem(id, 'upper', gu, L), traceItem(id, 'lower', gl, L)].filter((x): x is Item => !!x).map((it) => ({ ...it, round })));
}

/* ------------------------------------------------------------------ the word bakery: a word's syllables in order */

const BAKE = {
  syl: [[2, 2], [2, 2], [2, 3], [2, 3], [3, 3], [3, 3], [3, 4], [4, 4]] as [number, number][],
  extra: [1, 2, 2, 3, 3, 4, 4, 5], near: [0, 0, 1, 1, 2, 2, 3, 3],
};
const BAKE_WORDS = EN_WORDS.filter((w) => w.syl.length >= 2);
const ALL_SYL = [...new Set(BAKE_WORDS.flatMap((w) => w.syl))];

function gBakery(spec: ActivitySpec, ctx: GenCtx, n: number): Item[] {
  const L = levelOf(spec, ctx);
  const [lo, hi] = byLevel(BAKE.syl, L);
  const inRange = (w: EnWord) => w.syl.length >= lo && w.syl.length <= hi;
  let pool = BAKE_WORDS.filter(inRange);
  // the easiest level keeps to words the child can read (when there are enough of them)
  if (L === 1) {
    const mine = pool.filter((w) => canRead(w.units, ctx.known));
    if (mine.length >= 6) pool = mine;
  }
  const ws = byFreshness(pool, wKey, ctx).slice(0, n);
  const nExtra = ctx.fewerChoices ? 1 : byLevel(BAKE.extra, L);
  const nNear = Math.min(nExtra, byLevel(BAKE.near, L));
  return ws.map((w) => {
    const firsts = new Set(w.syl.map((s) => s[0]));
    const near = ctx.rng.shuffle(ALL_SYL.filter((s) => !w.syl.includes(s) && firsts.has(s[0]))).slice(0, nNear);
    const rest = ctx.rng.shuffle(ALL_SYL.filter((s) => !w.syl.includes(s) && !near.includes(s))).slice(0, nExtra - near.length);
    const blocks: Option[] = ctx.rng.shuffle([
      ...w.syl.map((s, j) => ({ id: 'b' + j, text: s, font: 'read' as const })),
      ...[...near, ...rest].map((s, j) => ({ id: 'x' + j, text: s, font: 'read' as const })),
    ]);
    return {
      id: 'w:' + w.id, skill: w.syl.length >= 3 ? 'W3' : 'W2', game: 'wordBakery', level: L, enWord: w, say: [w.text], show: { emoji: w.emoji },
      options: blocks, sequence: w.syl.map((_, j) => 'b' + j), reveal: [w.text],
    };
  });
}

/* ------------------------------------------------------------------ stories */

const STORY_Q: Record<'storyDetective' | 'storyPuzzle', number[]> = { storyDetective: [2, 3, 3, 4, 4, 5, 5, 6], storyPuzzle: [0, 0, 0, 0, 0, 0, 0, 0] };

/** Share of a story's words the child can read with the letters met so far. */
export const enStoryCoverage = (s: Story, known: Set<string>): number => {
  const ok = s.words.filter((w) => canRead(enUnits(w), known)).length;
  return s.words.length ? ok / s.words.length : 0;
};

function chooseStory(spec: ActivitySpec, ctx: GenCtx, game: 'storyDetective' | 'storyPuzzle', L: Level): Story | undefined {
  if (spec.target && EN_STORY[spec.target]) return EN_STORY[spec.target];
  // the child's level, or the nearest level that has stories (not won yet); the easiest level prefers stories the child can read;
  // the hard levels (7-8) choose from both together, the child's own level first (owner, 9 Dec 2026)
  const levels = [...new Set(EN_STORIES.map((s) => s.level))].sort((a, b) => Math.abs(a - L) - Math.abs(b - L) || a - b);
  const atLevel = notWon(ctx.learner, storyPool(EN_STORIES, levels[0]));
  const mine = atLevel.filter((s) => s.level === levels[0]);
  const readable = game === 'storyDetective' && L === 1 ? atLevel.filter((s) => enStoryCoverage(s, ctx.known) >= 0.9) : [];
  return byFreshness(readable.length ? readable : mine.length ? mine : atLevel, (x) => 'st:' + x.id, ctx)[0];
}

/** Some of the story's questions (in story order), each with its answers shuffled. */
function withQuestions(s: Story, nQ: number, rng: Rng): Story {
  const keep = new Set(rng.shuffle(s.questions).slice(0, nQ));
  const questions = s.questions.filter((q) => keep.has(q)).map((q): StoryQuestion => {
    const order = rng.shuffle(q.options.map((_, j) => j));
    return { ...q, options: order.map((j) => q.options[j]), answer: order.indexOf(q.answer) };
  });
  return { ...s, questions };
}

function gStory(spec: ActivitySpec, ctx: GenCtx, game: 'storyDetective' | 'storyPuzzle'): Item[] {
  const L = levelOf(spec, ctx);
  const chosen = chooseStory(spec, ctx, game, L);
  if (!chosen) return [];
  const story = withQuestions(chosen, byLevel(STORY_Q[game], L), ctx.rng);
  const skill = game === 'storyDetective' ? 'COMP.read' : 'COMP.seq';
  // a hard story's answers are only written (owner, 9 Dec 2026): no picture to remember them by
  const pic = story.level < HARD_STORY;
  const questions: Item[] = story.questions.map((q, qi) => ({
    id: `q:${story.id}:${qi}`, skill, game, story, say: [q.q],
    options: q.options.map((o, j) => ({ id: String(j), emoji: pic ? o.emoji : undefined, say: o.label, label: o.label })), answer: String(q.answer),
    reveal: [q.options[q.answer].label],
  }));
  const puzzle = game === 'storyPuzzle' && story.order.length >= 2 ? puzzleItem(story, game) : undefined;
  return [{ id: 'story:' + story.id, skill, game, level: L, story, options: [], questions, puzzle, reading: true }];
}

/* ------------------------------------------------------------------ dispatch */

export function enGenerate(spec: ActivitySpec, ctx: GenCtx, items: number): Item[] {
  const game: GameId = spec.game;
  switch (game) {
    case 'balloonPop': return gBalloons(spec, ctx, items);
    case 'memoryMatch': return gMemory(spec, ctx, items);
    case 'missingLetter': return gMissing(spec, ctx, items);
    case 'letterTrace': return gTrace(spec, ctx, items);
    case 'wordBakery': return gBakery(spec, ctx, items);
    case 'storyDetective': return gStory(spec, ctx, 'storyDetective');
    case 'storyPuzzle': return gStory(spec, ctx, 'storyPuzzle');
    default: return [];
  }
}
