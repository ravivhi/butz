import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DAY, LEVELS, adjustGameLevel, adjustLevel, closeReview, confusions, gameLevel, introduce, isMasteredNow, levelPerGame, markSeen, newLearner, notWon, record, reviewDue, winStory, type Attempt } from './learner.ts';
import { buyNotebook, envelopePrice, gameReward, goldCoins, itemCredit, newWallet, notebookPrice, openEnvelope, PRICES, prizeLost, storyBegins, storyEnds, storyLeft } from './economy.ts';
import { NOTEBOOK, isShiny, notebooksFor } from './content/stickers.ts';
import { makeRng } from './rng.ts';

const T0 = new Date(2026, 10, 2, 10).getTime();
const at = (skill: string, i: number, ok: boolean, game = i % 2 ? 'missingLetter' : 'balloonPop', day = 0, help: 0 | 1 | 2 = 0): Attempt =>
  ({ t: T0 + day * DAY + i * 1000, skill, game, item: `${skill}#${i}`, ok, help, ms: 1000 });

test('mastery needs 8 independent answers at ≥85%, 2 games and 2 days', () => {
  const l = newLearner();
  for (let i = 0; i < 8; i++) record(l, at('L.mem', i, true, 'missingLetter', 0));
  assert.equal(l.skills['L.mem'].status, 'practising', 'one game, one day is not enough');
  const l2 = newLearner();
  let mastered = false;
  for (let i = 0; i < 8; i++) mastered = record(l2, at('L.mem', i, i !== 3, undefined, i < 4 ? 0 : 1)).mastered || mastered;
  assert.ok(mastered, '7/8 correct across 2 games and 2 days');
  assert.equal(l2.skills['L.mem'].status, 'mastered');
  const l3 = newLearner();
  for (let i = 0; i < 8; i++) record(l3, at('L.mem', i, i > 1, undefined, i < 4 ? 0 : 1));
  assert.equal(l3.skills['L.mem'].status, 'practising', '6/8 = 75% is not mastery');
});

test('hinted answers never count towards mastery', () => {
  const l = newLearner();
  for (let i = 0; i < 12; i++) record(l, at('L.lamed', i, true, undefined, i < 6 ? 0 : 1, 1));
  assert.notEqual(l.skills['L.lamed'].status, 'mastered');
});

test('fresh-item rule for word skills', () => {
  const l = newLearner();
  for (let i = 0; i < 8; i++) record(l, { ...at('W2', i, true, undefined, i < 4 ? 0 : 1), item: 'w:dag' });
  assert.ok(!isMasteredNow('W2', l.skills.W2), 'the same word 8 times is not mastery');
});

test('review boxes: pass moves up, fail returns to practice without losing anything else', () => {
  const l = newLearner();
  for (let i = 0; i < 8; i++) record(l, at('L.mem', i, true, undefined, i < 4 ? 0 : 1));
  assert.equal(l.skills['L.mem'].status, 'mastered');
  const due = l.skills['L.mem'].due!;
  assert.deepEqual(reviewDue(l, due - 1), []);
  assert.deepEqual(reviewDue(l, due), ['L.mem']);
  assert.equal(closeReview(l, 'L.mem', [at('L.mem', 20, true), at('L.mem', 21, true), at('L.mem', 22, true)], due), 'passed');
  assert.equal(l.skills['L.mem'].box, 2);
  assert.equal(closeReview(l, 'L.mem', [at('L.mem', 30, false), at('L.mem', 31, false), at('L.mem', 32, true)], due), 'failed');
  assert.equal(l.skills['L.mem'].status, 'practising');
});

test('confusions are counted from wrong first choices', () => {
  const l = newLearner();
  for (let i = 0; i < 3; i++) record(l, { ...at('L.bet', i, false), first: 'kaf', help: 1 });
  record(l, at('L.bet', 9, true));
  assert.deepEqual(confusions(l).map((c) => [c.skill, c.other, c.count]), [['L.bet', 'kaf', 3]]);
});

test('introduce is idempotent and keeps how', () => {
  const l = newLearner();
  introduce(l, 'V.a', T0, 'placement');
  introduce(l, 'V.a', T0 + 5, 'demo');
  assert.equal(l.skills['V.a'].how, 'placement');
});

test('envelopes: never duplicates, gold sticker on completion, never negative, slowly pricier as the collection grows', () => {
  const w = newWallet('boy');
  const rng = makeRng(1);
  assert.deepEqual(openEnvelope(w, rng), { ok: false, reason: 'stars' });
  assert.equal(envelopePrice(w), 5, 'the first envelope costs 5 stars');
  w.stars = PRICES.envelopeMax * 40;
  const got = new Set<string>();
  const total = NOTEBOOK[w.active].stickers.length;
  let completed = false;
  let lastPrice = 0;
  for (let i = 0; i < total; i++) {
    const r = openEnvelope(w, rng);
    assert.ok(r.ok);
    if (r.ok) {
      assert.ok(!got.has(r.sticker), 'duplicate sticker');
      assert.ok(r.price >= lastPrice && r.price <= PRICES.envelopeMax, 'price never drops and is capped');
      lastPrice = r.price;
      got.add(r.sticker);
      completed = r.completed;
    }
  }
  assert.ok(completed);
  assert.equal(lastPrice, 5 + Math.floor((total - 1) / 3), '+1 star every 3 stickers');
  for (let i = 0; i < 200; i++) openEnvelope(w, rng);
  assert.ok(envelopePrice(w) <= PRICES.envelopeMax);
  assert.ok(w.stickers.animals.includes('animals:gold'));
  assert.ok(w.stickers.dino?.length, 'a full notebook moves on to another owned one');
  assert.ok(w.stars >= 0);
});

test('starter notebooks and the shop follow the gender', () => {
  assert.deepEqual(newWallet('boy').owned, ['animals', 'dino']);
  assert.deepEqual(newWallet('girl').owned, ['animals', 'magic']);
  const boys = notebooksFor('boy').map((n) => n.id), girls = notebooksFor('girl').map((n) => n.id);
  assert.ok(boys.includes('sports') && !boys.includes('princess'));
  assert.ok(girls.includes('princess') && !girls.includes('sports'));
  assert.ok(boys.includes('sea') && girls.includes('sea'), 'shared notebooks are offered to everyone');
  assert.equal(boys.length, 11);
  assert.equal(girls.length, 11);
});

test('buying notebooks: the first costs 5 stars, each next one 5 more', () => {
  const w = newWallet('girl');
  assert.deepEqual(buyNotebook(w, 'garden'), { ok: false, reason: 'stars' });
  assert.equal(notebookPrice(w), 5);
  w.stars = 7;
  assert.deepEqual(buyNotebook(w, 'garden'), { ok: true });
  assert.equal(w.stars, 2);
  assert.deepEqual(buyNotebook(w, 'garden'), { ok: false, reason: 'owned' });
  assert.equal(notebookPrice(w), 10);
  w.stars = 1000;
  for (const n of notebooksFor('girl')) buyNotebook(w, n.id);
  assert.ok(notebookPrice(w) <= PRICES.notebookMax);
});

/** Stars and points of a finished game: `game`, rounds, rounds with a mistake, mistakes, share right, story level. */
const reward = (game: string, rounds: number, missedRounds: number, mistakes: number, success = 1, storyLevel?: number) =>
  gameReward({ game, rounds, missedRounds, mistakes, success, storyLevel });
const sp = (stars: number, points: number) => ({ stars, points });

test('balloons (owner, 5 Dec 2026): 1 star and 1 point, 2 from 10 rounds; nothing when more than half the rounds had a mistake', () => {
  assert.deepEqual(reward('balloonPop', 3, 0, 0), sp(1, 1));
  assert.deepEqual(reward('balloonPop', 3, 1, 2), sp(1, 1), 'a mistake in 1 round of 3');
  assert.deepEqual(reward('balloonPop', 3, 2, 2), sp(0, 0), 'mistakes in 2 rounds of 3');
  assert.deepEqual(reward('balloonPop', 10, 0, 0), sp(2, 2));
  assert.deepEqual(reward('balloonPop', 10, 5, 7), sp(2, 2), 'half the rounds');
  assert.deepEqual(reward('balloonPop', 10, 6, 6), sp(0, 0));
});

test('pairs: 1 star and 1 point unless more than 7 cards were turned over that do not match', () => {
  assert.deepEqual(reward('memoryMatch', 2, 0, 0), sp(1, 1));
  assert.deepEqual(reward('memoryMatch', 2, 0, 7), sp(1, 1));
  assert.deepEqual(reward('memoryMatch', 2, 0, 8), sp(0, 0));
});

test('missing letter, word bakery, syllable hop (owner, 7 Dec 2026): 1 and 1 up to one mistake, nothing from two', () => {
  for (const g of ['missingLetter', 'wordBakery', 'syllableHop']) {
    assert.deepEqual([0, 1, 2, 3, 4, 6].map((m) => reward(g, 4, Math.min(4, m), m)), [sp(1, 1), sp(1, 1), sp(0, 0), sp(0, 0), sp(0, 0), sp(0, 0)], g);
  }
});

test('stories: 2, 4 or 8 by level, all of it up to one mistake, nothing from two (owner, 7 Dec 2026)', () => {
  for (const g of ['storyDetective', 'storyPuzzle']) {
    assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map((L) => reward(g, 1, 0, 0, 1, L).stars), [2, 2, 2, 4, 4, 4, 8, 8], g);
    assert.deepEqual([0, 1, 2, 3, 4, 5].map((m) => reward(g, 1, 1, m, 1, 8)), [sp(8, 8), sp(8, 8), sp(0, 0), sp(0, 0), sp(0, 0), sp(0, 0)], g);
    assert.deepEqual(reward(g, 1, 1, 2, 1, 2), sp(0, 0), 'an easy story with two mistakes');
  }
});

test('writing: 1 (2 from 10 rounds) when at least half was done without guessing; the point only with no mistake', () => {
  assert.deepEqual(reward('letterTrace', 3, 0, 0), sp(1, 1));
  assert.deepEqual(reward('letterTrace', 10, 0, 0), sp(2, 2));
  assert.deepEqual(reward('letterTrace', 3, 1, 1, 0.8), sp(1, 0));
  assert.deepEqual(reward('letterTrace', 3, 3, 6, 0.3), sp(0, 0));
});

test('gold coins (owner, 5 Dec 2026): one for the story detective or the story puzzle with no mistake, on top of its prize; two for a hard story (9 Dec 2026)', () => {
  for (const g of ['storyDetective', 'storyPuzzle']) {
    assert.equal(goldCoins(g, 0, false), 1, g);
    assert.equal(goldCoins(g, 1, false), 0, `${g}: one mistake, no gold coin`);
    assert.equal(goldCoins(g, 0, true), 0, `${g}: the 💡 hint`);
    for (const L of [1, 3, 6]) assert.equal(goldCoins(g, 0, false, L), 1, `${g}: level ${L}`);
    for (const L of [7, 8]) {
      assert.equal(goldCoins(g, 0, false, L), 2, `${g}: a hard story (level ${L})`);
      assert.equal(goldCoins(g, 1, false, L), 0, `${g}: a hard story with one mistake`);
      assert.equal(goldCoins(g, 0, true, L), 0, `${g}: a hard story with the 💡 hint`);
    }
    assert.deepEqual(reward(g, 1, 0, 0, 1, 8), sp(8, 8), 'the silver coins and points stay as they are');
  }
  for (const g of ['balloonPop', 'letterTrace', 'memoryMatch', 'missingLetter', 'wordBakery', 'syllableHop']) assert.equal(goldCoins(g, 0, false, 8), 0, g);
});

test('story games left before their end (owner, 5 Dec 2026): the third time in a row, the next game won gives nothing, once', () => {
  const w = newWallet('boy');
  const leave = () => { storyBegins(w); return storyLeft(w); };
  assert.equal(leave(), false);
  assert.equal(leave(), false);
  storyEnds(w);
  assert.equal(prizeLost(w, 2), false, 'a story played to its end keeps its prize');
  assert.equal(leave(), false, 'played to the end: the count started again');
  assert.equal(leave(), false);
  assert.equal(leave(), true, 'three in a row');
  assert.ok(w.noPrize && w.quitNotice && !w.storyOpen);
  assert.equal(prizeLost(w, 0), false, 'a game with no prize does not use the penalty up');
  assert.equal(w.noPrize, true);
  assert.equal(prizeLost(w, 1), true, 'the next game won, of any kind, gives nothing');
  assert.equal(prizeLost(w, 8), false, 'only once');
  assert.equal(w.quits, 0);
});

test('stories won (owner, 5 Dec 2026): not chosen again until every other story of the level is won; then a new round', () => {
  const l = newLearner();
  const level = ['a', 'b', 'c'].map((id) => ({ id }));
  const ids = level.map((s) => s.id);
  const left = () => notWon(l, level).map((s) => s.id);
  assert.deepEqual(left(), ['a', 'b', 'c']);
  winStory(l, 'b', ids);
  assert.deepEqual(left(), ['a', 'c']);
  winStory(l, 'g:plan:1', ids);
  assert.deepEqual(left(), ['a', 'c'], 'a made-up story is not remembered');
  winStory(l, 'a', ids);
  assert.deepEqual(left(), ['c']);
  winStory(l, 'c', ids);
  assert.deepEqual(left(), ['a', 'b'], 'a new round: the last one won waits again');
  winStory(l, 'z', ['z']);
  assert.deepEqual(notWon(l, [{ id: 'z' }]).map((s) => s.id), ['z'], 'a level with one story still has it');
});

test('a task counts as done without guessing when a single choice was right at once, or a task of steps had one slip at most', () => {
  assert.equal(itemCredit(true, 0), 1, 'a question right on the first try');
  assert.equal(itemCredit(true, 1), 0, 'a question right only after a wrong answer or a hint is a guess');
  assert.equal(itemCredit(false, 1), 1, 'a task of several steps with one slip still counts');
  assert.equal(itemCredit(false, 2), 0);
});

test('a golden envelope costs no stars and holds a sparkling sticker', () => {
  const w = newWallet('girl');
  const rng = makeRng(4);
  assert.deepEqual(openEnvelope(w, rng, true), { ok: false, reason: 'stars' }, 'no golden envelope yet');
  w.golden = 2;
  for (let i = 0; i < 2; i++) {
    const r = openEnvelope(w, rng, true);
    assert.ok(r.ok && isShiny(r.sticker) && r.price === 0);
  }
  assert.equal(w.golden, 0);
  assert.equal(w.stars, 0);
});

test('seen content is remembered and bounded', () => {
  const l = newLearner();
  markSeen(l, ['w:dag', 's:s_dag'], 5);
  assert.equal(l.seen['w:dag'], 5);
  markSeen(l, Array.from({ length: 3100 }, (_, i) => 'w:x' + i), 10);
  assert.ok(Object.keys(l.seen).length <= 3000);
});

test('hidden levels per answer (balloons, memory, writing): every game starts easy, successes raise it, misses lower it, within its levels', () => {
  const l = newLearner();
  assert.equal(gameLevel(l, 'balloonPop'), 1);
  const ups = Math.ceil(1 / LEVELS.up);
  for (let i = 0; i < ups; i++) adjustLevel(l, 'balloonPop', 0);
  assert.equal(gameLevel(l, 'balloonPop'), 2, `${ups} right answers in a row move up one level`);
  assert.equal(gameLevel(l, 'memoryMatch'), 1, 'levels are per game');
  adjustLevel(l, 'balloonPop', 1);
  assert.equal(gameLevel(l, 'balloonPop'), 2, 'one slip right after a level change does not undo it');
  for (let i = 0; i < 4; i++) adjustLevel(l, 'balloonPop', 2);
  assert.equal(gameLevel(l, 'balloonPop'), 1, 'repeated misses make it easier');
  for (let i = 0; i < 100; i++) adjustLevel(l, 'balloonPop', 0);
  assert.equal(gameLevel(l, 'balloonPop'), 5, 'capped at the hardest level (these games have 5)');
  for (let i = 0; i < 100; i++) adjustLevel(l, 'balloonPop', 2);
  assert.equal(gameLevel(l, 'balloonPop'), 1, 'never below the easiest level');
});

test('hidden levels: a child who mostly succeeds climbs, one who mostly needs help stays low', () => {
  const rng = makeRng(3);
  const good = newLearner(), weak = newLearner();
  for (let i = 0; i < 60; i++) {
    adjustLevel(good, 'balloonPop', rng.chance(0.85) ? 0 : 1);
    adjustLevel(weak, 'balloonPop', rng.chance(0.4) ? 0 : 2);
  }
  assert.ok(gameLevel(good, 'balloonPop') >= 4, `good: ${gameLevel(good, 'balloonPop')}`);
  assert.ok(gameLevel(weak, 'balloonPop') <= 2, `weak: ${gameLevel(weak, 'balloonPop')}`);
});

test('story games (owner, 14 Dec 2026): the level moves once per story, five perfect stories a level; one mistake keeps it, two or the hint lower it', () => {
  const l = newLearner();
  const level = () => gameLevel(l, 'storyDetective');
  const perfect = (n: number) => { for (let i = 0; i < n; i++) adjustGameLevel(l, 'storyDetective', 0, false); };
  perfect(4);
  assert.equal(level(), 1, 'four perfect stories stay at level 1');
  perfect(1);
  assert.equal(level(), 2, 'the fifth moves up');
  adjustGameLevel(l, 'storyDetective', 1, false);
  assert.equal(l.levels?.storyDetective, 2, 'one mistake keeps the level');
  perfect(10);
  assert.equal(level(), 4, 'five perfect stories at level 2 and five at level 3');
  perfect(20);
  assert.equal(level(), 8, 'and so on up to level 8');
  adjustGameLevel(l, 'storyDetective', 2, false);
  assert.equal(level(), 7, 'two mistakes go down');
  adjustGameLevel(l, 'storyDetective', 0, true);
  assert.equal(l.levels?.storyDetective, 7, 'so does the hint');
  assert.equal(gameLevel(l, 'storyPuzzle'), 1, 'levels are per game');
  perfect(100);
  assert.equal(level(), 8, 'capped at level 8');
  for (let i = 0; i < 100; i++) adjustGameLevel(l, 'storyDetective', 3, false);
  assert.equal(level(), 1, 'never below level 1');
});

test('the Syllable Hop, the Missing Letter and the Word Bakery (owner, 14 Dec 2026): the level moves once per game, as in the story games', () => {
  for (const game of ['storyDetective', 'storyPuzzle', 'syllableHop', 'missingLetter', 'wordBakery']) assert.ok(levelPerGame(game), game);
  for (const game of ['balloonPop', 'memoryMatch', 'letterTrace']) assert.ok(!levelPerGame(game), game);
  for (const [game, max] of [['syllableHop', 5], ['missingLetter', 5], ['wordBakery', 8]] as const) {
    const l = newLearner();
    for (let i = 0; i < 4; i++) adjustGameLevel(l, game, 0, false);
    assert.equal(gameLevel(l, game), 1, `${game}: four perfect games stay at level 1`);
    adjustGameLevel(l, game, 0, false);
    assert.equal(gameLevel(l, game), 2, `${game}: the fifth moves up`);
    adjustGameLevel(l, game, 1, false);
    assert.equal(gameLevel(l, game), 2, `${game}: one mistake keeps the level`);
    adjustGameLevel(l, game, 0, true);
    assert.equal(gameLevel(l, game), 1, `${game}: the hint goes down`);
    for (let i = 0; i < 100; i++) adjustGameLevel(l, game, 0, false);
    assert.equal(gameLevel(l, game), max, `${game}: capped at level ${max}`);
  }
});
