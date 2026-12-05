import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GOLDEN, PETS, PET_SAY, REGULAR, allPetTexts } from './content/pets.ts';
import { newWallet } from './economy.ts';
import { lintText, nfc } from './hebrew.ts';
import {
  EGG_POINTS, GROW, PET_PRICES, addPoint, buyEgg, canCare, carePrice, dress, eggWaiting, eggsOpen, feed, hatch, newPets, pay, petStatus,
  play, tellEggs, untoldEggs, upgradeOutfits, worn,
} from './pets.ts';
import { OUTFITS, allOutfitEmoji, allOutfitTexts } from './content/outfits.ts';
import { LINT_OK, tooNewEmoji } from './validate.ts';

test('pets: thirteen pets and three golden ones, each with its own food and toy; names, foods, toys and lines are pointed and pass the nikud lint', () => {
  assert.equal(REGULAR.length, 13);
  assert.deepEqual(GOLDEN.map((p) => [p.id, p.gold]), [['goldie', 5], ['zohara', 15], ['paz', 30]]);
  assert.equal(EGG_POINTS.length, REGULAR.length);
  assert.equal(new Set(PETS.map((p) => p.id)).size, 16);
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
      // a baby sits in its eggshell: nothing on its feet or belly; on its head a wool hat (owner, 5 Dec 2026)
      if (look === 0) assert.ok(items.every((o) => o.slot !== 'feet' && o.slot !== 'body'), pet.id);
      if (look === 0) assert.equal(items.find((o) => o.slot === 'head')?.kind, 'woolhat', pet.id);
      assert.ok(items.every((o) => o.price > 0), pet.id);
    }
  }
  // each baby's wool hat is knitted for it (Clothes.tsx WOOL), so it does not make two babies alike
  const kinds = (id: string, look: number) => OUTFITS[id][look].map((o) => o.kind).filter((k) => k !== 'woolhat');
  for (let look = 0; look < 3; look++) {
    for (const a of PETS) for (const b of PETS) {
      if (a.id >= b.id) continue;
      const kb = new Set(kinds(b.id, look));
      const same = kinds(a.id, look).filter((k) => kb.has(k)).length;
      assert.ok(same <= 3, `${a.id} and ${b.id} (look ${look}) share ${same} things`);
    }
  }
  // a grown look is not a baby look dressed again
  for (const pet of PETS) {
    const baby = new Set(OUTFITS[pet.id][0].map((o) => o.kind));
    assert.ok(OUTFITS[pet.id][2].filter((o) => baby.has(o.kind)).length <= 1, pet.id);
  }
});

test('pets: a game\'s prize comes in points at once (a hard story: 8)', () => {
  const s = newPets();
  assert.equal(addPoint(s, 8), false);
  assert.equal(addPoint(s, 2), true, '10 points open the second egg');
  assert.equal(s.points, 10);
});

test('golden pets (owner, 5 Dec 2026): bought with gold coins in order (the next one waits behind a lock until the one before hatches), and cared for with gold coins only', () => {
  const w = newWallet('girl');
  const s = newPets();
  s.points = 1000;
  // the first golden egg is for sale from the start; the next two are locked (no price shown)
  assert.deepEqual(GOLDEN.map((p) => petStatus(s, p.id)), ['shop', 'locked', 'locked']);
  w.stars = 500;
  w.gold = 4;
  assert.equal(buyEgg(w, s, 'goldie'), 'coins', 'silver coins do not buy a golden egg');
  assert.deepEqual([w.stars, w.gold], [500, 4]);
  w.gold = 6;
  assert.equal(buyEgg(w, s, 'zohara'), 'none', 'a locked golden egg cannot be bought');
  assert.equal(buyEgg(w, s, 'goldie'), 'ok');
  assert.equal(w.gold, 1, 'the price comes off like silver coins');
  assert.equal(petStatus(s, 'goldie'), 'egg');
  assert.equal(eggWaiting(s), true);
  assert.equal(petStatus(s, 'zohara'), 'locked', 'bought is not enough: the egg before must hatch');
  assert.equal(hatch(s, 'goldie'), true);
  assert.equal(petStatus(s, 'zohara'), 'shop');
  assert.equal(petStatus(s, 'paz'), 'locked');
  // a golden pet's food, play and clothes cost 1-3 gold coins, never silver
  assert.deepEqual([carePrice('goldie', 'food'), carePrice('goldie', 'toy')], [1, 2]);
  assert.deepEqual([carePrice('bobo', 'food'), carePrice('bobo', 'toy')], [PET_PRICES.food, PET_PRICES.toy]);
  for (const g of GOLDEN) for (const look of OUTFITS[g.id]) for (const o of look) assert.ok(o.gold && o.price >= 1 && o.price <= 3, `${g.id} ${o.id}`);
  assert.equal(pay(w, s, 'goldie', 'food'), 'ok');
  assert.deepEqual([w.stars, w.gold], [500, 0]);
  assert.equal(pay(w, s, 'goldie', 'toy'), 'stars', 'no gold coins left: silver coins do not pay');
  assert.equal(w.stars, 500);
  // the regular eggs still open with points
  assert.equal(petStatus(s, 'mimi'), 'egg');
});

test('pets: a baby hat bought before the wool hats becomes the wool hat, free, and stays on if it was on', () => {
  const s = newPets();
  s.pets.bobo = { stage: 2, fed: 0, played: 0, outfit: { 'baby-bonnet': true, 'baby-pacifier': false } };
  s.pets.mimi = { stage: 2, fed: 0, played: 0, outfit: { 'baby-bow': false } };
  s.pets.pingo = { stage: 2, fed: 0, played: 0, outfit: { 'baby-beanie': true, 'baby-woolhat': false } };
  s.pets.oliver = { stage: 2, fed: 0, played: 0, outfit: { 'young-beanie': true } };
  upgradeOutfits(s);
  assert.deepEqual(s.pets.bobo.outfit, { 'baby-pacifier': false, 'baby-woolhat': true });
  assert.deepEqual(s.pets.mimi.outfit, { 'baby-woolhat': false });
  assert.deepEqual(s.pets.pingo.outfit, { 'baby-woolhat': false }, 'a wool hat already bought stays as it was');
  assert.deepEqual(s.pets.oliver.outfit, { 'young-beanie': true }, 'the young owl keeps its beanie');
  assert.deepEqual(worn('bobo', s.pets.bobo, 0), ['baby-woolhat']);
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
