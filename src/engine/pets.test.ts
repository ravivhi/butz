import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PETS, PET_SAY, allPetTexts } from './content/pets.ts';
import { newWallet } from './economy.ts';
import { lintText, nfc } from './hebrew.ts';
import type { Attempt } from './learner.ts';
import {
  EGG_POINTS, GROW, PET_PRICES, addPoint, canCare, dress, eggsOpen, feed, hatch, newPets, noMistakes, pay, petStatus,
  play, tellEggs, untoldEggs, worn,
} from './pets.ts';
import { OUTFITS, allOutfitEmoji, allOutfitTexts } from './content/outfits.ts';
import { LINT_OK, tooNewEmoji } from './validate.ts';

const att = (o: Partial<Attempt>): Attempt => ({ t: 0, skill: 'L.alef', game: 'soundSafari', item: 'x', ok: true, help: 0, ms: 1, review: false, ...o } as Attempt);

test('pets: thirteen pets, each with its own food and toy; names, foods, toys and lines are pointed and pass the nikud lint', () => {
  assert.equal(PETS.length, 13);
  assert.equal(EGG_POINTS.length, PETS.length);
  assert.equal(new Set(PETS.map((p) => p.id)).size, 13);
  for (const t of allPetTexts()) {
    assert.equal(t, nfc(t));
    assert.deepEqual(lintText(t, LINT_OK), [], t);
  }
  for (const p of PETS) assert.deepEqual(tooNewEmoji(p.spark.join('')), [], p.id);
  // one or two words on a button
  for (const b of [PET_SAY.hatch, PET_SAY.feed, PET_SAY.play, PET_SAY.see, PET_SAY.yay, PET_SAY.letsGo, ...allOutfitTexts()]) assert.ok(b.split(' ').length <= 2, b);
  for (const t of allOutfitTexts()) assert.deepEqual(lintText(t, LINT_OK), [], t);
  assert.deepEqual(tooNewEmoji(allOutfitEmoji().join('')), []);
});

test('pets: a point only for a game without a mistake or a hint (memory flips are not mistakes)', () => {
  assert.equal(noMistakes([att({}), att({})], false), true);
  assert.equal(noMistakes([att({}), att({ ok: false, help: 1 })], false), false);
  assert.equal(noMistakes([att({}), att({ help: 1 })], false), false, 'right on the second try is a mistake');
  assert.equal(noMistakes([att({ help: 1, alone: true })], false), true, 'a memory card found with no real help');
  assert.equal(noMistakes([att({})], true), false, 'the 💡 hint');
  assert.equal(noMistakes([], false), false, 'nothing answered');
});

test('pets: the first egg is open at once; the high score opens the others at 10, 30, 60, 100, then every 50; it only grows', () => {
  assert.deepEqual(EGG_POINTS, [0, 10, 30, 60, 100, 150, 200, 250, 300, 350, 400, 450, 500]);
  const s = newPets();
  assert.equal(eggsOpen(0), 1);
  assert.equal(petStatus(s, 'bobo'), 'egg');
  assert.equal(petStatus(s, 'mimi'), 'locked');
  assert.equal(untoldEggs(s), 1);
  tellEggs(s);
  assert.equal(untoldEggs(s), 0);
  for (let i = 0; i < 9; i++) assert.equal(addPoint(s), false);
  assert.equal(addPoint(s), true, 'the tenth point opens the second egg');
  assert.equal(petStatus(s, 'mimi'), 'egg');
  assert.equal(untoldEggs(s), 1);
  assert.equal(hatch(s, 'pingo'), false, 'a locked egg cannot hatch');
  assert.equal(hatch(s, 'mimi'), true);
  assert.equal(hatch(s, 'mimi'), false, 'only once');
  assert.equal(s.points, 10, 'hatching spends no points');
  assert.equal(petStatus(s, 'mimi'), 'mine');
  s.points = 1000;
  assert.equal(eggsOpen(s.points), 13);
});

test('pets: every meal (2 stars) and every play (3 stars) is paid when tapped; too few stars changes nothing', () => {
  const w = newWallet('girl');
  const s = newPets();
  hatch(s, 'bobo');
  w.stars = 1;
  assert.equal(pay(w, s, 'bobo', 'food'), 'stars');
  assert.equal(pay(w, s, 'bobo', 'toy'), 'stars');
  assert.equal(w.stars, 1);
  w.stars = 100;
  for (let i = 0; i < 2; i++) {
    assert.equal(pay(w, s, 'bobo', 'food'), 'ok');
    assert.equal(feed(s, 'bobo').ok, true);
    assert.equal(pay(w, s, 'bobo', 'toy'), 'ok');
    assert.equal(play(s, 'bobo').ok, true);
  }
  assert.equal(w.stars, 100 - 2 * (PET_PRICES.food + PET_PRICES.toy), 'the second time costs the same as the first');
  assert.equal(pay(w, s, 'mimi', 'food'), 'none', 'not hatched');
});

test('pets: food and play grow a pet from baby to young to grown; a full row closes, and a grown pet eats and plays no more', () => {
  const w = newWallet('girl');
  w.stars = 1000;
  const s = newPets();
  hatch(s, 'bobo');
  const p = s.pets.bobo;
  for (const [stage, goal] of GROW.entries()) {
    assert.equal(p.stage, stage);
    for (let i = 0; i < goal.food; i++) assert.equal((feed(s, 'bobo') as { grew: boolean }).grew, false);
    assert.equal(canCare(p, 'food'), false, 'enough food for this stage');
    const before = w.stars;
    assert.equal(pay(w, s, 'bobo', 'food'), 'done');
    assert.equal(w.stars, before, 'nothing paid for a full row');
    assert.deepEqual(feed(s, 'bobo'), { ok: false });
    for (let i = 0; i < goal.play - 1; i++) play(s, 'bobo');
    assert.deepEqual(play(s, 'bobo'), { ok: true, grew: true });
    assert.equal(p.fed + p.played, 0);
  }
  assert.equal(p.stage, 2);
  assert.equal(pay(w, s, 'bobo', 'food'), 'done');
  assert.equal(pay(w, s, 'bobo', 'toy'), 'done');
  assert.deepEqual(feed(s, 'bobo'), { ok: false });
  assert.deepEqual(play(s, 'bobo'), { ok: false });
});

test('pets: every look of every pet has five things of its own, each in its own place, and no two pets dress a look alike', () => {
  for (const pet of PETS) {
    const looks = OUTFITS[pet.id];
    assert.equal(looks?.length, 3, pet.id);
    for (const [look, items] of looks.entries()) {
      assert.equal(items.length, 5, `${pet.id} ${look}`);
      assert.equal(new Set(items.map((o) => o.slot)).size, 5, `${pet.id} ${look}: one thing per place`);
      // a baby sits in its eggshell: nothing on its feet or belly
      if (look === 0) assert.ok(items.every((o) => o.slot !== 'feet' && o.slot !== 'body'), pet.id);
      assert.ok(items.every((o) => o.price > 0), pet.id);
    }
  }
  for (let look = 0; look < 3; look++) {
    for (const a of PETS) for (const b of PETS) {
      if (a.id >= b.id) continue;
      const kb = new Set(OUTFITS[b.id][look].map((o) => o.kind));
      const same = OUTFITS[a.id][look].filter((o) => kb.has(o.kind)).length;
      assert.ok(same <= 3, `${a.id} and ${b.id} (look ${look}) share ${same} things`);
    }
  }
  // a grown look is not a baby look dressed again
  for (const pet of PETS) {
    const baby = new Set(OUTFITS[pet.id][0].map((o) => o.kind));
    assert.ok(OUTFITS[pet.id][2].filter((o) => baby.has(o.kind)).length <= 1, pet.id);
  }
});

test('pets: once grown, each look gets clothes: the first tap buys and puts it on, later taps take it off and on for free', () => {
  const w = newWallet('girl');
  const s = newPets();
  hatch(s, 'bobo');
  w.stars = 50;
  const [baby, , grown] = OUTFITS.bobo;
  assert.equal(dress(w, s, 'bobo', grown[0].id), 'none', 'only a grown pet');
  s.pets.bobo.stage = 2;
  assert.equal(dress(w, s, 'bobo', grown[0].id), 'bought');
  assert.equal(w.stars, 50 - grown[0].price);
  assert.deepEqual(worn('bobo', s.pets.bobo), [grown[0].id]);
  assert.deepEqual(worn('bobo', s.pets.bobo, 0), [], 'the baby look has its own clothes');
  assert.equal(dress(w, s, 'bobo', baby[1].id), 'bought');
  assert.deepEqual(worn('bobo', s.pets.bobo, 0), [baby[1].id]);
  const left = w.stars;
  assert.equal(dress(w, s, 'bobo', grown[0].id), 'off');
  assert.deepEqual(worn('bobo', s.pets.bobo), []);
  assert.equal(dress(w, s, 'bobo', grown[0].id), 'on');
  assert.equal(w.stars, left, 'taking it off and on is free');
  w.stars = 1;
  assert.equal(dress(w, s, 'bobo', grown[3].id), 'stars');
  assert.deepEqual(worn('bobo', s.pets.bobo), [grown[0].id]);
  assert.equal(dress(w, s, 'bobo', 'grown-nothing'), 'none');
});
