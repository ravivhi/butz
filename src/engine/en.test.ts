import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EN_LETTERS, EN_LETTER, EN_SAME_SOUND, EN_SPINE } from './en/letters.ts';
import { EN_WORDS } from './en/words.ts';
import { MORE_EN_WORD_ROWS } from './en/morewords.ts';
import { EXTRA_EN_WORD_ROWS } from './en/extrawords.ts';
import { EN_STORIES } from './en/stories.ts';
import { EN_GAMES, EN_MAP_ORDER, enOpenPlaySpec } from './en/games.ts';
import { enGenerate } from './en/generators.ts';
import { EN_LINES, EN_STROKE_CHARS, enStrokes } from './en/strokes.ts';
import { EN_OUTFITS, EN_PETS, EN_PET_SAY, EN_SAY } from './en/phrases.ts';
import { PACKS } from './pack.ts';
import { PETS, PET_SAY } from './content/pets.ts';
import { OUTFITS } from './content/outfits.ts';
import { SAY } from './phrases.ts';
import { introduce, newLearner, type Learner, type Level } from './learner.ts';
import { knownUnits } from './gating.ts';
import { makeRng } from './rng.ts';
import { samplePath, type Pt } from './strokes.ts';
import { storySentences } from './content/stories.ts';
import { tooNewEmoji } from './validate.ts';
import type { GameId } from './curriculum.ts';
import { GAME, GAMES } from './curriculum.ts';
import type { GenCtx, Item } from './generators.ts';

const learnerWith = (units: string[]): Learner => {
  const l = newLearner();
  for (const u of units) introduce(l, u, Date.now() - 1000, 'practice');
  return l;
};
const ctxFor = (l: Learner, seed: number): GenCtx => ({ learner: l, known: knownUnits(l), rng: makeRng(seed), fewerChoices: false, audioBad: new Set() });
const STATES: [string, string[]][] = [['nothing', []], ['first six letters', EN_SPINE.slice(0, 6)], ['all letters', EN_SPINE]];
const levelsOf = (game: GameId): Level[] => (game.startsWith('story') || game === 'wordBakery' ? [1, 2, 3, 4, 5, 6, 7, 8] : [1, 2, 3, 4, 5]);

test('english: 26 letters with a picture each, introduced once each; look-alike and same-sound groups are symmetric', () => {
  assert.equal(EN_LETTERS.length, 26);
  assert.deepEqual(EN_LETTERS.map((l) => l.upper + l.lower).join(''), 'AaBbCcDdEeFfGgHhIiJjKkLlMmNnOoPpQqRrSsTtUuVvWwXxYyZz');
  assert.equal(new Set(EN_SPINE).size, 26);
  assert.deepEqual([...EN_SPINE].sort(), EN_LETTERS.map((l) => 'L.' + l.id));
  for (const l of EN_LETTERS) {
    assert.ok(l.word.includes(l.id), l.id);
    assert.deepEqual(tooNewEmoji(l.emoji), [], l.id);
  }
  for (const [a, bs] of Object.entries(EN_SAME_SOUND)) for (const b of bs) assert.ok(EN_SAME_SOUND[b].includes(a), `${a}/${b}`);
});

test('english: picture words are lower case, join their syllables, each has its own picture, and every letter but x starts some word', () => {
  assert.ok(EN_WORDS.length >= 200, String(EN_WORDS.length));
  assert.equal(new Set(EN_WORDS.map((w) => w.id)).size, EN_WORDS.length, 'unique words');
  assert.equal(new Set(EN_WORDS.map((w) => w.emoji)).size, EN_WORDS.length, 'unique pictures');
  for (const w of EN_WORDS) {
    assert.match(w.text, /^[a-z]+( [a-z]+)*$/, w.text);
    assert.equal(w.syl.join(''), w.text.replace(/ /g, ''));
    assert.deepEqual(tooNewEmoji(w.emoji), [], w.text);
  }
  for (const l of EN_LETTERS) if (l.id !== 'x') assert.ok(EN_WORDS.some((w) => w.text[0] === l.id), l.id);
  for (const l of EN_LETTERS) assert.ok(EN_WORDS.some((w) => w.text.includes(l.id)), l.id);
  assert.ok(EN_WORDS.filter((w) => w.syl.length >= 4).length >= 4, 'long words for the top bakery level');
});

test('more English words (owner, 14 Dec 2026): three hundred more for every level of the Word Bakery and the Missing Letter', () => {
  const texts = new Set([...MORE_EN_WORD_ROWS, ...EXTRA_EN_WORD_ROWS].map((r) => r[0].replace(/\|/g, '')));
  const ws = EN_WORDS.filter((w) => texts.has(w.text));
  for (const k of [1, 2, 3, 4]) assert.equal(ws.filter((w) => w.syl.length === k).length, 300, `${k} syllables`);
  const single = ws.filter((w) => !w.text.includes(' '));
  [[3, 4], [3, 5], [4, 6], [4, 7], [5, 12]].forEach(([lo, hi], i) =>
    assert.ok(single.filter((w) => w.text.length >= lo && w.text.length <= hi).length >= 300, `Missing Letter L${i + 1}`));
  [[2, 2], [2, 2], [2, 3], [2, 3], [3, 3], [3, 3], [3, 4], [4, 4]].forEach(([lo, hi], i) =>
    assert.ok(ws.filter((w) => w.syl.length >= lo && w.syl.length <= hi).length >= 300, `Word Bakery L${i + 1}`));
});

test('english: stories at every level, with enough questions, three answers with their own pictures, and puzzle sentences in order', () => {
  const CARDS = [3, 4, 4, 5, 5, 6, 6, 7];
  const QUESTIONS = [2, 3, 3, 4, 4, 5, 5, 6];
  for (let lv = 1; lv <= 8; lv++) assert.ok(EN_STORIES.filter((s) => s.level === lv).length >= 2, `level ${lv}`);
  for (const s of EN_STORIES) {
    const ss = storySentences(s);
    assert.equal(new Set(ss).size, ss.length, s.id);
    assert.ok(s.questions.length >= QUESTIONS[s.level - 1], s.id);
    assert.equal(s.order.length, CARDS[s.level - 1], s.id);
    assert.ok(s.order.every((i, j) => i >= 0 && i < ss.length && (j === 0 || i > s.order[j - 1])), s.id);
    for (const q of s.questions) {
      assert.ok(q.options.length >= 3, `${s.id}: ${q.q}`);
      assert.ok(q.answer >= 0 && q.answer < q.options.length, `${s.id}: ${q.q}`);
      assert.equal(new Set(q.options.map((o) => o.emoji)).size, q.options.length, `${s.id}: ${q.q}`);
      assert.equal(new Set(q.options.map((o) => o.label)).size, q.options.length, `${s.id}: ${q.q}`);
      assert.deepEqual(tooNewEmoji(q.options.map((o) => o.emoji).join('')), [], `${s.id}: ${q.q}`);
    }
  }
});

function checkItem(it: Item, game: GameId): void {
  assert.equal(it.game, game);
  switch (game) {
    case 'balloonPop': {
      const t = it.skill.slice(2);
      assert.equal(it.show?.letter, EN_LETTER[t].upper);
      assert.ok(it.targets!.length >= 2);
      for (const o of it.options) assert.equal(it.targets!.includes(o.id), o.text === t, `${it.id}: ${o.text}`);
      break;
    }
    case 'memoryMatch': {
      for (const o of it.options) {
        const other = it.options.filter((x) => x.id !== o.id && x.id.slice(2) === o.id.slice(2));
        assert.equal(other.length, 1, it.id);
        assert.equal(other[0].text!.toLowerCase(), o.text!.toLowerCase());
      }
      break;
    }
    case 'missingLetter': {
      const letters = it.show!.clusters!;
      assert.equal(letters.join(''), it.enWord!.text);
      for (const g of it.gaps!) {
        assert.equal(letters[g.at], g.answer);
        const ids = g.options.map((o) => o.id);
        assert.ok(ids.includes(g.answer), it.id);
        assert.equal(new Set(ids).size, ids.length, it.id);
        for (const a of ids) for (const b of ids) assert.ok(a === b || !(EN_SAME_SOUND[a] ?? []).includes(b), `${it.id}: ${a}/${b} sound alike`);
      }
      break;
    }
    case 'letterTrace': assert.ok(it.trace!.strokes.length >= 1 && it.trace!.points.every((p) => p.length >= 8), it.id); break;
    case 'wordBakery': {
      const w = it.enWord!;
      assert.equal(it.sequence!.map((id) => it.options.find((o) => o.id === id)!.text).join(''), w.text.replace(/ /g, ''));
      for (const o of it.options) if (o.id.startsWith('x')) assert.ok(!w.syl.includes(o.text!), `${it.id}: extra ${o.text}`);
      break;
    }
    default: {
      assert.ok(it.story, it.id);
      for (const q of it.questions ?? []) assert.ok(q.options.some((o) => o.id === q.answer), q.id);
      if (it.puzzle) assert.equal(it.puzzle.sequence!.length, it.story!.order.length);
    }
  }
}

test('english: every game makes good items at every level, for a beginner and for a child who knows every letter', () => {
  for (const def of EN_GAMES) {
    for (const [name, units] of STATES) {
      for (const level of levelsOf(def.id)) {
        for (let seed = 1; seed <= 6; seed++) {
          const l = learnerWith(units);
          const spec = { ...enOpenPlaySpec(def.id, l, knownUnits(l), makeRng(seed)), level };
          const ctx = ctxFor(l, seed);
          spec.known?.forEach((u) => ctx.known.add(u));
          const items = enGenerate(spec, ctx, def.items);
          assert.ok(items.length > 0, `${def.id} ${name} L${level}`);
          for (const it of items) checkItem(it, def.id);
        }
      }
    }
  }
});

test('english: the letter games bring in s first; writing shows the capital, then the small letter; the picker letters work', () => {
  const l = newLearner();
  for (const game of ['balloonPop', 'missingLetter'] as GameId[]) {
    const spec = enOpenPlaySpec(game, l, knownUnits(l), makeRng(1));
    assert.equal(spec.skill, 'L.s', game);
    assert.equal(spec.mode, 'demo', game);
  }
  const tr = enGenerate({ game: 'letterTrace', skill: 'WRITE', mode: 'independent', letters: ['b', 'q'] }, ctxFor(l, 2), 3);
  assert.deepEqual(tr.map((it) => it.show?.letter), ['B', 'b', 'Q', 'q', 'B', 'b']);
  assert.deepEqual(tr.map((it) => it.trace?.script), ['upper', 'lower', 'upper', 'lower', 'upper', 'lower']);
  assert.deepEqual(tr.map((it) => it.round), [0, 0, 1, 1, 2, 2], 'a capital and its small letter are one round; 3 rounds');
  const pops = enGenerate({ game: 'balloonPop', skill: 'L.a', mode: 'independent', letters: ['m', 'w'] }, ctxFor(l, 3), 3);
  assert.deepEqual([...new Set(pops.map((it) => it.skill))].sort(), ['L.m', 'L.w']);
  assert.equal(PACKS.en.mapOrder.includes('syllableHop'), false, 'no syllable hop in English');
  assert.deepEqual(EN_MAP_ORDER.slice().sort(), EN_GAMES.map((g) => g.id).sort());
  // the rounds of each game (owner, 5 Dec 2026), the same as in Hebrew
  for (const g of EN_GAMES) assert.equal(g.items, GAME[g.id].items, g.id);
  assert.deepEqual(Object.fromEntries(GAMES.map((g) => [g.id, g.items])), { storyDetective: 1, storyPuzzle: 1, syllableHop: 4, balloonPop: 3, memoryMatch: 2, letterTrace: 3, wordBakery: 4, missingLetter: 4 });
});

/* ------------------------------------------------------------------ writing direction */

const START_TOP = 0.4;
const pathPts = (d: string) => samplePath(d, 80);
/** Turning of a polyline, + clockwise on the screen (y points down). */
const turning = (ps: Pt[]) => {
  let t = 0;
  for (let i = 2; i < ps.length; i++) {
    const a = { x: ps[i - 1].x - ps[i - 2].x, y: ps[i - 1].y - ps[i - 2].y }, b = { x: ps[i].x - ps[i - 1].x, y: ps[i].y - ps[i - 1].y };
    t += Math.atan2(a.x * b.y - a.y * b.x, a.x * b.x + a.y * b.y);
  }
  return t;
};
const near = (p: Pt, ps: Pt[]) => Math.min(...ps.map((q) => Math.hypot(p.x - q.x, p.y - q.y)));
const isBar = (ps: Pt[]) => Math.abs(ps.at(-1)!.y - ps[0].y) < 4 && ps.every((p) => Math.abs(p.y - ps[0].y) < 4);

test('english writing: every stroke goes the way it is written in school (down, right, circling back), in order, left to right', () => {
  assert.equal(EN_STROKE_CHARS.length, 52);
  const { top, mid, base, desc } = EN_LINES;
  for (const ch of EN_STROKE_CHARS) {
    const strokes = enStrokes(ch).map(pathPts);
    assert.ok(strokes.length >= 1 && strokes.length <= 4, ch);
    const all = strokes.flat();
    const minY = Math.min(...all.map((p) => p.y)), maxY = Math.max(...all.map((p) => p.y));
    for (const p of all) assert.ok(p.x >= 10 && p.x <= 290 && p.y >= top - 3 && p.y <= desc + 3, `${ch} leaves the board`);
    // between the right guide lines
    if (ch === ch.toUpperCase()) assert.ok(minY <= top + 2 && maxY <= base + 12, `${ch}: capitals stand on the baseline and reach the top line`);
    else if ('bdfhklt'.includes(ch)) assert.ok(minY <= mid - 40 && Math.abs(maxY - base) <= 3, `${ch}: tall letter`);
    else if ('gjpqy'.includes(ch)) assert.ok(maxY >= base + 40, `${ch}: tail below the baseline`);
    else assert.ok(minY >= (('ij'.includes(ch)) ? mid - 50 : mid - 3) && Math.abs(maxY - base) <= 3, `${ch}: small letter between the middle line and the baseline`);
    strokes.forEach((ps, k) => {
      const what = `${ch} stroke ${k + 1}`;
      const v = { x: ps[3].x - ps[0].x, y: ps[3].y - ps[0].y };
      const ys = ps.map((p) => p.y);
      const sTop = Math.min(...ys), sH = Math.max(...ys) - sTop;
      const fromLine = k > 0 && near(ps[0], strokes.slice(0, k).flat()) < 4;
      const early = turning(ps.slice(0, Math.ceil(ps.length / 4)));
      if (isBar(ps)) { assert.ok(v.x > 0, `${what}: a line across goes left to right`); return; }
      if (v.y > 0) {
        // pulls down (straight, slanted or round): from the top of the stroke
        assert.ok(ps[0].y - sTop <= START_TOP * sH || (ch === 'e' && k === 0), `${what}: starts at its top`);
      } else if (v.x > 0 && Math.abs(v.y) < 0.5 * v.x) {
        assert.ok(ps[0].y - sTop <= START_TOP * sH || ch === 'e', `${what}: slides right from its top`);
      } else if (v.x < 0) {
        assert.ok(early < -0.3, `${what}: going up, it must circle back (counter-clockwise)`);
        assert.ok(ps[0].y - sTop <= START_TOP * sH, `${what}: a circle back starts near the top`);
        assert.ok(ps[0].x >= Math.min(...ps.map((p) => p.x)) + 0.5 * (Math.max(...ps.map((p) => p.x)) - Math.min(...ps.map((p) => p.x))), `${what}: a circle back starts on the right`);
      } else {
        assert.ok(fromLine && early > 0.3, `${what}: going up only out of a line already written, curving forward (clockwise)`);
      }
      // left to right: a later stroke never starts left of the first one (lines across excepted)
      if (k > 0) assert.ok(ps[0].x >= strokes[0][0].x - 12, `${what}: starts left of the first stroke`);
    });
  }
});

test('english: lines for every screen - the same keys as Hebrew, pets and clothes all named, buttons one or two words', () => {
  assert.deepEqual(Object.keys(EN_SAY).sort(), Object.keys(SAY).sort());
  assert.deepEqual(Object.keys(EN_PET_SAY).sort(), Object.keys(PET_SAY).sort());
  for (const p of PETS) assert.ok(EN_PETS[p.id]?.name, p.id);
  for (const looks of Object.values(OUTFITS)) for (const look of looks) for (const o of look) assert.ok(EN_OUTFITS[o.kind], o.kind);
  for (const b of [EN_PET_SAY.hatch, EN_PET_SAY.feed, EN_PET_SAY.play, EN_PET_SAY.see, EN_PET_SAY.yay, EN_PET_SAY.letsGo, ...Object.values(EN_OUTFITS)]) assert.ok(b.split(' ').length <= 2, b);
  const text = JSON.stringify([EN_SAY, EN_PET_SAY, EN_PETS, EN_OUTFITS, EN_GAMES, EN_STORIES, PACKS.en.BUTZ_BABIES, PACKS.en.BUTZ_FUN]);
  assert.doesNotMatch(text, /[\u0590-\u05FF]/, 'no Hebrew in the English version');
});
