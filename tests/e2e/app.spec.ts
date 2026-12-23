/* End-to-end tests on the web export (SPEC R-Q3). Run: npm run e2e  (builds dist/, serves it, drives Microsoft Edge).
   A fake speech engine records every utterance, so "nothing is spoken unless the child taps" can be checked without audio. */
import { expect, test, type Page } from '@playwright/test';

const FAKE_SPEECH = `(() => {
  const spoken = []; window.__spoken = spoken;
  const voices = [{ name: 'Fake Hebrew', lang: 'he-IL', voiceURI: 'fake-he', localService: true, default: false }, { name: 'Fake English', lang: 'en-US', voiceURI: 'fake-en', localService: true, default: false }];
  const fake = { speaking: false, pending: false, paused: false, onvoiceschanged: null, getVoices: () => voices,
    addEventListener() {}, removeEventListener() {}, cancel() {}, pause() {}, resume() {},
    speak(u) { spoken.push(u.text); setTimeout(() => { u.onstart && u.onstart({}); setTimeout(() => u.onend && u.onend({}), 4); }, 4); } };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t || ''; };
})();`;

// The top scores table is on by default: no test may reach the real Firebase project. Every test starts with its
// addresses cut off (the app then behaves as without a network); the top scores tests answer them themselves.
const FIREBASE = /identitytoolkit\.googleapis\.com|securetoken\.googleapis\.com|firestore\.googleapis\.com/;
test.beforeEach(async ({ page }) => { await page.route(FIREBASE, (route) => route.abort()); });

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  return errors;
}

const visible = (page: Page, id: string) => page.getByTestId(id).first().isVisible().catch(() => false);
const spoken = (page: Page) => page.evaluate(() => (window as any).__spoken as string[]);
const stars = (page: Page) => page.evaluate(() => { const s = (window as any).__butz.getState(); return s.profiles.find((p: any) => p.id === s.currentId).wallet.stars as number; });

interface Pt { x: number; y: number }
interface Snap {
  phase?: string; key: string;
  item?: { id: string; game: string; answer?: string; accept?: string[]; sequence?: string[]; targets?: string[]; count?: number; pages?: boolean; story?: boolean; phrases?: number; options: string[]; gaps?: { answer: string; options: string[] }[]; trace?: Pt[][] };
}
async function snap(page: Page): Promise<Snap> {
  return page.evaluate(() => {
    const g = (window as any).__butzGame;
    if (!g) return { key: 'none' };
    const it = g.item;
    return {
      phase: g.phase, key: `${g.phase}|${g.ai ?? ''}|${g.ii ?? ''}|${it?.id ?? ''}`,
      item: it && {
        id: it.id, game: it.game, answer: it.answer, accept: it.accept, sequence: it.sequence, targets: it.targets, count: it.count, pages: it.pages, story: !!it.story,
        phrases: it.sentence?.phrases.length, options: it.options.map((o: any) => o.id), gaps: it.gaps?.map((x: any) => ({ answer: x.answer, options: x.options.map((o: any) => o.id) })), trace: it.trace?.points,
      },
    };
  });
}

async function tap(page: Page, id: string) {
  await page.getByTestId(id).first().click({ timeout: 8000 });
}

/** Write a letter: drag the mouse along every stroke's checkpoints on the writing board. */
async function trace(page: Page, strokes: Pt[][]) {
  const box = (await page.getByTestId('trace-board').first().boundingBox())!;
  const k = box.width / 300;
  for (const stroke of strokes) {
    await page.mouse.move(box.x + stroke[0].x * k, box.y + stroke[0].y * k);
    await page.mouse.down();
    for (const p of stroke) await page.mouse.move(box.x + p.x * k, box.y + p.y * k, { steps: 2 });
    await page.mouse.up();
  }
}

/** Answer the current item: correctly, or (wrong=true) with a wrong first choice when the mechanic allows it. */
async function answer(page: Page, s: Snap, wrong = false) {
  const it = s.item!;
  if (it.pages) { await tap(page, 'story-done'); return; }
  const right = it.answer ?? it.accept?.[0];
  switch (it.game) {
    // balloons bob all the time, so Playwright's "stable element" wait would never end
    case 'balloonPop': for (const t of it.targets!) await page.getByTestId('cell-' + t).first().click({ force: true, timeout: 8000 }); return;
    case 'memoryMatch': {
      // a pair is two cards of one letter (Hebrew print/cursive, English capital/small); matched cards are disabled, and a
      // pair tapped while two cards were still turning over is tried again
      const pairs = new Map<string, string[]>();
      for (const o of it.options) pairs.set(o.slice(2), [...(pairs.get(o.slice(2)) ?? []), o]);
      for (const [a, b] of pairs.values()) {
        const card = page.getByTestId('card-' + a).first();
        for (let t = 0; t < 3 && !(await card.isDisabled({ timeout: 500 }).catch(() => true)); t++) {
          await tap(page, 'card-' + a);
          await tap(page, 'card-' + b);
          await expect(card).toBeDisabled({ timeout: 1500 }).catch(() => page.waitForTimeout(1200));
        }
      }
      return;
    }
    case 'letterTrace': await trace(page, it.trace!); return;
    case 'wordBakery': for (const b of it.sequence!) await tap(page, 'blk-' + b); return;
    case 'syllableHop': {
      // the word stays on the pond a moment after a right jump: a second answer must not pile stones onto the next word
      const have = await page.locator('[data-testid^="hop-stone-"]').count();
      for (let i = have; i < it.count!; i++) await tap(page, 'stone-add');
      for (let i = have; i > it.count!; i--) await tap(page, 'stone-remove');
      await tap(page, 'jump');
      return;
    }
    case 'missingLetter':
      for (const [j, gp] of it.gaps!.entries()) {
        const miss = gp.options.find((o) => o !== gp.answer);
        if (wrong && j === 0 && miss) await tap(page, 'opt-' + miss);
        await tap(page, 'opt-' + gp.answer);
        await page.waitForTimeout(250);
      }
      return;
    default:
      if (it.sequence) { for (const c of it.sequence) await tap(page, 'card-' + c); return; }
      if (wrong) {
        // a wrong answer that can still be tapped (after a few misses the game greys some out)
        for (const o of it.options.filter((x) => x !== right && !(it.accept ?? []).includes(x))) {
          if (await page.getByTestId('opt-' + o).first().isEnabled({ timeout: 500 }).catch(() => false)) { await tap(page, 'opt-' + o); return; }
        }
      }
      await tap(page, 'opt-' + right);
  }
}

/** Drive the game until a screen with testID `until` shows. */
async function playUntil(page: Page, until: string, opts: { wrong?: boolean; max?: number } = {}) {
  let last = '';
  let since = Date.now();
  const missed = new Set<string>();
  for (let i = 0; i < (opts.max ?? 400); i++) {
    if (await visible(page, until)) return;
    const s = await snap(page);
    const stuck = Date.now() - since > (missed.has(s.key) ? 2500 : 6000);
    if (s.key !== last || stuck) {
      last = s.key;
      since = Date.now();
      // with `wrong`, miss each item once (to exercise hints), then answer it correctly
      const miss = !!opts.wrong && !missed.has(s.key);
      // screens can move on by themselves (an activity's end advances after a moment): a vanished button is not an error
      const safe = (p: Promise<unknown>) => p.catch(() => { last = ''; });
      if (s.phase === 'mission' && await visible(page, 'go')) await safe(tap(page, 'go'));
      else if (s.phase === 'demo' && await visible(page, 'try')) await safe(tap(page, 'try'));
      // the end screen may appear just after the check above: when it is the one waited for, never tap it away
      else if (s.phase === 'done' && until !== 'activity-done' && await visible(page, 'next-activity')) await safe(tap(page, 'next-activity'));
      else if (s.phase === 'play' && s.item) { missed.add(s.key); await safe(answer(page, s, miss)); }
    }
    await page.waitForTimeout(120);
  }
  throw new Error(`never reached ${until}`);
}

const N = (s: string) => s.normalize('NFC');
const state = (page: Page) => page.evaluate(() => (window as any).__butz.getState());
/** Free play of one game, optionally at a hidden level. */
const freePlay = (page: Page, game: string, level?: number) => page.evaluate(([g, lv]) => {
  const s = (window as any).__butz.getState();
  if (lv) s.profiles[0].learner.levels = { ...(s.profiles[0].learner.levels ?? {}), [g as string]: lv };
  (window as any).__spoken.length = 0;
    (window as any).__butz.go({ name: 'play', game: g });
}, [game, level ?? 0] as const);

async function firstRun(page: Page, name: string, wrong = false, gender: 'boy' | 'girl' = 'girl') {
  await page.addInitScript(FAKE_SPEECH);
  await page.goto('/');
  await expect(page.getByTestId('setup')).toBeVisible();
  await tap(page, 'gender-' + gender);
  await expect(page.getByTestId('setup-details')).toBeVisible();
  await page.getByTestId('name').fill(name);
  await page.getByTestId('avatar-🐼').click();
  await page.getByTestId('start').click();
  await expect(page.getByTestId('placement-intro')).toBeVisible();
  await expect(page.getByTestId('placement-text')).toBeVisible();
  await page.getByTestId('placement-start').click();
  await playUntil(page, 'placement-done', { wrong });
}

test('first run: gender first, starting check, a game from the map, a point, hatching and feeding a pet', async ({ page }) => {
  const errors = trackErrors(page);
  await firstRun(page, 'נועה');
  const p0 = (await state(page)).profiles[0];
  expect(p0.gender).toBe('girl');
  expect(p0.wallet.owned).toEqual(['animals', 'magic']);
  expect(await stars(page)).toBe(10);
  await tap(page, 'placement-continue');
  await expect(page.getByTestId('map')).toBeVisible();
  await tap(page, 'game-syllableHop');
  await playUntil(page, 'session-end');
  let said = await spoken(page);
  // Silent by default: no instruction, stimulus, praise or end-of-activity line is read unless the child taps.
  const chatter = ['הַקְשִׁיבִי', 'גְּעִי', 'כָּל הַכָּבוֹד', 'יֹפִי', 'סִיַּמְנוּ', 'אֵיזוֹ הַרְפַתְקָה', 'אֲנִי בּוּטְס'].map(N);
  expect(said.filter((t) => chatter.some((c) => t.includes(c)))).toEqual([]);
  // tapping Butz explains the stars and the points (no 👂 button on this screen)
  await expect(page.getByTestId('session-end').getByText('👂')).toHaveCount(0);
  await tap(page, 'help');
  await expect.poll(async () => (await spoken(page)).join(' ')).toContain(N('כָּל מִשְׂחָק נוֹתֵן מַטְבְּעוֹת כֶּסֶף'));
  said = await spoken(page);
  // a game won without a mistake: stars and a point (the high score); the first egg waits on Home
  expect(await stars(page)).toBe(10 + 1);
  await expect(page.getByTestId('session-points')).toBeVisible();
  expect((await state(page)).profiles[0].pets.points).toBe(1);
  await tap(page, 'home-btn');
  await expect(page.getByTestId('points')).toContainText('1');
  await expect(page.getByTestId('nav-notebooks')).toHaveCount(0);
  await tap(page, 'new-egg-see');
  await expect(page.getByTestId('pets')).toBeVisible();
  await expect(page.getByTestId('egg-need-mimi')).toContainText('10');
  // hatching happens on the pet's own page: no text while it runs, then the new friend
  await tap(page, 'hatch-bobo');
  await expect(page.getByTestId('hatching')).toBeVisible();
  await expect(page.getByTestId('hatch-done')).toBeVisible({ timeout: 10000 });
  await tap(page, 'hatch-done');
  await expect(page.getByTestId('pet')).toBeVisible();
  // one tap feeds: the meal costs 2 stars and is eaten at once (no shop page); the progress moves after the eating
  const before = await stars(page);
  await tap(page, 'pet-feed');
  expect(await stars(page)).toBe(before - 2);
  await expect(page.getByTestId('pet-bubble')).toBeVisible({ timeout: 6000 });
  await expect(page.getByTestId('progress-food')).toContainText('1/3');
  expect(await spoken(page), 'the pets are silent').toEqual(said);
  // progress survives a reload, and the pet is alive on the home screen
  await page.reload();
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.getByTestId('pet-box')).toBeVisible();
  await expect(page.getByTestId('pets-egg')).toBeVisible();
  // a tap tickles the pet in the box: it laughs, and Home stays
  await tap(page, 'box-pet-bobo');
  await expect(page.getByTestId('home')).toBeVisible();
  expect((await state(page)).profiles[0].pets.pets.bobo.fed).toBe(1);
  expect(errors).toEqual([]);
});

test('instructions are written, nothing is spoken unless the child taps 🔊 / 💡, and Butz is said with shuruk', async ({ page }) => {
  const errors = trackErrors(page);
  await firstRun(page, 'רוני');
  expect(await spoken(page), 'the starting check is silent too').toEqual([]);
  await tap(page, 'placement-continue');
  await tap(page, 'close');
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.getByTestId('continue'), 'the map is the only way to a game').toHaveCount(0);
  await page.waitForTimeout(800);
  expect(await spoken(page)).toEqual([]);
  await tap(page, 'nav-map');
  await tap(page, 'close');
  expect(await spoken(page), 'menu buttons do not talk').toEqual([]);
  await tap(page, 'help');
  await expect.poll(async () => (await spoken(page)).join(' ')).toContain(N('גְּעִי בַּכַּפְתּוֹר הַיָּרֹק'));
  const help = (await spoken(page)).join(' ');
  expect(help).toContain(N('בּוּטְס'));
  // later taps: sometimes a funny line (אֲנִי בּוּץ! / בּוּץ! / a long בּוּץ!) with a move
  const before = (await spoken(page)).length;
  let funny = false;
  for (let k = 0; k < 25 && !funny; k++) {
    await tap(page, 'help');
    funny = await page.locator('[data-testid="butz-spin"], [data-testid="butz-shake"], [data-testid="butz-fly"]').count() > 0;
  }
  expect(funny, 'Butz clowns around on some taps').toBeTruthy();
  await expect.poll(async () => (await spoken(page)).slice(before).join(' ')).toContain(N('בּוּטְס!'));
  expect(help).not.toContain(N('בּוּץ'));
  await freePlay(page, 'syllableHop');
  // no instructions card: the game starts at once; its instruction is the line above it, in the girl's form, not read aloud
  await expect(page.getByTestId('instruction')).toContainText(N('הוֹסִיפִי'));
  await expect(page.getByTestId('mission')).toHaveCount(0);
  await expect(page.getByTestId('go')).toHaveCount(0);
  await page.waitForTimeout(1000);
  expect(await spoken(page), 'the stimulus waits for 🔊').toEqual([]);
  // syllable hop: the word is written for the child to read, with nothing to hear (no 🔊, no picture)
  const word = await page.evaluate(() => (window as any).__butzGame.item.word.text);
  await expect(page.getByTestId('hop-word')).toHaveText(word);
  await expect(page.getByTestId('replay')).toHaveCount(0);
  await expect(page.getByTestId('replay-visual')).toHaveCount(0);
  // a game with something to hear waits for 🔊
  await freePlay(page, 'wordBakery');
  await page.waitForTimeout(1000);
  expect(await spoken(page), 'the stimulus waits for 🔊').toEqual([]);
  await tap(page, 'replay');
  await expect.poll(async () => (await spoken(page)).length).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('beginner boy: a letter game on the map starts with a demonstration of the first letter, wrong answers get help', async ({ page }) => {
  const errors = trackErrors(page);
  await firstRun(page, 'יוסי', true, 'boy');
  const learner = (await state(page)).profiles[0].learner;
  expect(Object.keys(learner.skills).some((s: string) => s.startsWith('L.'))).toBeFalsy();
  await tap(page, 'placement-continue');
  await tap(page, 'game-missingLetter');
  await expect(page.getByTestId('play')).toBeVisible();
  const plan = await page.evaluate(() => (window as any).__butzPlan);
  expect(plan.map((a: any) => [a.mode, a.skill])).toEqual([['demo', 'L.mem']]);
  await playUntil(page, 'session-end', { wrong: true });
  const said = await spoken(page);
  const tryAgain = ['כִּמְעַט! נְנַסֶּה שׁוּב?', 'נַקְשִׁיב שׁוּב…', 'לֹא נוֹרָא, עוֹד פַּעַם!', 'נַסֵּה שׁוּב, אַתָּה יָכוֹל!'].map(N);
  expect(said.some((t) => tryAgain.some((x) => t.startsWith(x))), 'misses get visual help, not talk').toBeFalsy();
  expect(said.some((t) => t.includes(N('נַסִּי')) || t.includes(N('אַלּוּפָה'))), 'a boy is never addressed as a girl').toBeFalsy();
  const after = (await state(page)).profiles[0].learner.skills['L.mem'];
  expect(after.how).toBe('demo');
  expect(after.att.some((a: any) => a.help > 0), 'a miss raises the help level').toBeTruthy();
  expect(Object.keys((await state(page)).profiles[0].learner.seen).length).toBeGreaterThan(0);
  // the show-me is written, and speaks when the child taps 🔊
  await freePlay(page, 'wordBakery');
  await expect(page.getByTestId('demo')).toBeVisible();
  await tap(page, 'demo-again');
  await expect.poll(async () => (await spoken(page)).length).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('the map lists every game in learning order (no worlds); each is open, even for a beginner, and can be played', async ({ page }) => {
  test.setTimeout(900_000);
  const errors = trackErrors(page);
  await firstRun(page, 'דנה', true);
  await page.evaluate(() => (window as any).__butz.go({ name: 'map' }));
  const games = await page.locator('[data-testid^="game-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')!.slice(5)));
  expect(games).toEqual(['balloonPop', 'letterTrace', 'memoryMatch', 'missingLetter', 'wordBakery', 'syllableHop', 'storyDetective', 'storyPuzzle']);
  await expect(page.locator('[data-testid^="golden-"]'), 'the two story games are golden').toHaveCount(2);
  await expect(page.getByTestId('golden-storyDetective')).toBeVisible();
  await expect(page.getByTestId('golden-storyPuzzle')).toBeVisible();
  await expect(page.getByText('🔒')).toHaveCount(0);
  for (const g of games) {
    await page.evaluate(() => (window as any).__butz.go({ name: 'map' }));
    await tap(page, 'game-' + g);
    await playUntil(page, 'session-end');
    await tap(page, 'home-btn');
  }
  expect(errors).toEqual([]);
});

test('writing: each letter is written in print and then in cursive, along the strokes', async ({ page }) => {
  const errors = trackErrors(page);
  await firstRun(page, 'עדי', true, 'boy');
  await freePlay(page, 'letterTrace');
  await expect(page.getByTestId('picker')).toBeVisible();
  await expect(page.getByTestId('mission-text')).toHaveCount(0); // no instructions card
  await expect(page.getByTestId('go')).toBeInViewport({ ratio: 1 }); // the start button is on screen without scrolling
  await expect(page.getByTestId('go')).toContainText(N('לַמִּשְׂחָק'));
  await tap(page, 'pick-gimel');
  await tap(page, 'go');
  await expect(page.getByTestId('trace-board')).toBeVisible();
  await expect(page.getByTestId('script-print')).toBeVisible();
  // a scribble that does not start at the red dot writes nothing
  const s0 = await snap(page);
  expect(s0.item!.id).toBe('tr:print:' + N('ג'));
  const box = (await page.getByTestId('trace-board').boundingBox())!;
  await page.mouse.move(box.x + 5, box.y + box.height - 5);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 5, box.y + box.height - 5, { steps: 8 });
  await page.mouse.up();
  expect((await snap(page)).key).toBe(s0.key);
  await trace(page, s0.item!.trace!);
  await expect.poll(async () => (await snap(page)).item?.id).toBe('tr:cursive:' + N('ג'));
  await expect(page.getByTestId('script-cursive')).toBeVisible();
  expect(await page.evaluate(() => (window as any).__butzGame.item.round), 'print and cursive are one round').toBe(0);
  const before = await stars(page);
  await playUntil(page, 'session-end');
  const p = (await state(page)).profiles[0];
  // one letter chosen: three rounds, each in print and in cursive; 1 star and 1 point (owner, 5 Dec 2026)
  expect(p.learner.skills.WRITE.att.length).toBe(6);
  expect(p.learner.skills.WRITE.att.every((a: any) => a.ok)).toBeTruthy();
  expect(await stars(page)).toBe(before + 1);
  await expect(page.getByTestId('session-points')).toContainText('+1');
  expect(p.learner.picks.letterTrace).toEqual(['gimel']);
  expect(errors).toEqual([]);
});

test('balloons: the letter is shown in print, the balloons are in cursive, and the child picks the letters', async ({ page }) => {
  const errors = trackErrors(page);
  await firstRun(page, 'ליה');
  await freePlay(page, 'balloonPop');
  await expect(page.getByTestId('picker')).toBeVisible();
  await expect(page.getByTestId('mission-text')).toHaveCount(0);
  await expect(page.getByTestId('go')).toBeInViewport({ ratio: 1 });
  await tap(page, 'pick-finalMem');
  await tap(page, 'pick-shin');
  await tap(page, 'pick-alef');
  await tap(page, 'pick-gimel');
  await tap(page, 'go');
  const it = await page.evaluate(() => (window as any).__butzGame.item);
  expect([N('ם'), N('ש'), N('א'), N('ג')]).toContain(it.show.letter);
  expect(await page.evaluate(() => (window as any).__butzGame.n), 'more than three letters: one board each').toBe(4);
  expect(it.options.every((o: any) => o.font === 'cursive')).toBeTruthy();
  const font = await page.getByTestId('cell-' + it.targets[0]).first().evaluate((el, ch) => {
    const leaf = [...el.querySelectorAll('*')].find((n) => n.children.length === 0 && n.textContent === ch) as HTMLElement;
    return getComputedStyle(leaf).fontFamily;
  }, it.show.letter);
  expect(font).toContain('DanaYad');
  await expect.poll(() => page.evaluate(() => [...(document as any).fonts].some((f: any) => f.family.replace(/"/g, '') === 'DanaYad' && f.status === 'loaded'))).toBeTruthy();
  await playUntil(page, 'session-end');
  expect((await state(page)).profiles[0].learner.picks.balloonPop).toEqual(['finalMem', 'shin', 'alef', 'gimel']);
  // ten letters: ten boards, 2 stars and 2 points (owner, 5 Dec 2026)
  const before = await stars(page), points = (await state(page)).profiles[0].pets.points;
  await freePlay(page, 'balloonPop');
  for (const id of ['dalet', 'he', 'vav', 'zayin', 'het', 'tet']) await tap(page, 'pick-' + id);
  await tap(page, 'go');
  expect(await page.evaluate(() => (window as any).__butzGame.n)).toBe(10);
  await playUntil(page, 'session-end');
  expect(await stars(page)).toBe(before + 2);
  expect((await state(page)).profiles[0].pets.points).toBe(points + 2);
  await expect(page.getByTestId('session-points')).toContainText('+2');
  expect(errors).toEqual([]);
});

test('stories: the whole story is one page of text, every question can go back to it, hard stories are long, with written answers and two gold coins', async ({ page }) => {
  const errors = trackErrors(page);
  await firstRun(page, 'שירה');
  await freePlay(page, 'storyDetective', 8);
  await expect(page.getByTestId('story-scroll')).toBeVisible();
  await expect.poll(() => page.locator('[data-testid^="sent-"]').count()).toBeGreaterThanOrEqual(30);
  await tap(page, 'story-done');
  const q = await snap(page);
  expect(q.item!.story).toBeTruthy();
  // a hard story's answers are only written, no picture to remember them by (owner, 9 Dec 2026)
  expect(await page.evaluate(() => (window as any).__butzGame.item.options.every((o: any) => !o.emoji && o.label))).toBe(true);
  if (await visible(page, 'story-open')) {
    // phone: the story is one tap away, and the question waits
    await tap(page, 'story-open');
    await expect(page.getByTestId('story-again')).toBeVisible();
    await expect(page.getByTestId('opt-' + q.item!.answer)).toBeHidden();
    await tap(page, 'story-close');
  } else {
    // tablet in landscape: the story stays beside the questions
    await expect(page.getByTestId('story-again')).toBeVisible();
  }
  await tap(page, 'opt-' + q.item!.answer);
  await playUntil(page, 'session-end');
  // a hard story read well (level 8): 8 stars, and with no mistake 8 points (owner, 5 Dec 2026)
  expect(await stars(page)).toBe(10 + 8);
  await expect(page.getByTestId('session-points')).toContainText('+8');
  const points = (await state(page)).profiles[0].pets.points;
  expect(points).toBe(8);
  // and two gold coins, not one, for a hard story with no mistake (owner, 9 Dec 2026)
  await expect(page.getByTestId('session-gold')).toContainText('+2');
  expect((await state(page)).profiles[0].wallet.gold).toBe(2);
  // every question answered wrong first (owner, 7 Dec 2026): two mistakes or more give nothing, and the end only says
  // "nice try" (no reason)
  const before = await stars(page);
  await freePlay(page, 'storyDetective', 3);
  await playUntil(page, 'session-end', { wrong: true });
  await expect(page.getByTestId('nice-try')).toContainText(N('נִסָּיוֹן יָפֶה'));
  expect(await stars(page)).toBe(before);
  expect((await state(page)).profiles[0].pets.points, 'no points for guessing').toBe(points);
  // the child reads the story alone: nothing reads it aloud; level 3 stories have 10-12 sentences
  await freePlay(page, 'storyPuzzle', 3);
  await expect(page.getByTestId('sent-9')).toBeAttached();
  expect(await page.locator('[data-testid^="sent-"]').count()).toBeLessThan(13);
  await expect(page.getByTestId('story-listen')).toHaveCount(0);
  await page.waitForTimeout(800);
  expect(await spoken(page)).toEqual([]);
  await tap(page, 'story-done');
  await playUntil(page, 'session-end');
  expect(errors).toEqual([]);
});

test('hidden levels: a hard Missing Letter has three boxes, success keeps it hard, the child never sees a level', async ({ page }) => {
  const errors = trackErrors(page);
  await firstRun(page, 'אור');
  await freePlay(page, 'missingLetter', 5);
  const s = await snap(page);
  expect(s.item!.gaps!.length).toBe(3);
  await expect(page.getByTestId('gap-2')).toBeVisible();
  await playUntil(page, 'session-end');
  expect((await state(page)).profiles[0].learner.levels.missingLetter).toBeGreaterThanOrEqual(5);
  expect(errors).toEqual([]);
});

test('parents area: ⚙️ → a multiplication question → time, week, a colour and level per game, and an example', async ({ page }) => {
  const errors = trackErrors(page);
  await firstRun(page, 'גל');
  await page.evaluate(() => (window as any).__butz.go({ name: 'home' }));
  await expect(page.getByTestId('home')).toBeVisible();
  await tap(page, 'nav-parent');
  await expect(page.getByTestId('gate')).toBeVisible();
  const ask = async () => (await page.getByTestId('gate-q').innerText()).match(/(\d) × (\d)/)!.slice(1).map(Number);
  // a wrong answer does not open it (and brings a new question); both numbers are 6–9 and different
  let [a, b] = await ask();
  expect(a).toBeGreaterThan(5); expect(b).toBeGreaterThan(5); expect(a).not.toBe(b);
  for (const d of String(a * b + 1)) await tap(page, 'key-' + d);
  await tap(page, 'key-✓');
  await expect(page.getByTestId('parent')).toHaveCount(0);
  [a, b] = await ask();
  for (const d of String(a * b)) await tap(page, 'key-' + d);
  await tap(page, 'key-✓');
  await expect(page.getByTestId('parent')).toBeVisible();
  await expect(page.getByTestId('today')).toContainText('דק׳');
  await expect(page.getByTestId('week')).toHaveCount(1);
  // the starting check played syllable hop etc.: every game has a row with a status
  for (const id of ['syllableHop', 'memoryMatch', 'balloonPop', 'letterTrace', 'missingLetter', 'wordBakery', 'storyDetective', 'storyPuzzle'])
    await expect(page.getByTestId('pg-' + id)).toHaveCount(1);
  // an example at the current level; nothing is recorded
  const before = JSON.stringify((await state(page)).profiles[0].learner);
  await tap(page, 'example-balloonPop');
  await expect(page.getByTestId('preview')).toBeVisible();
  await expect(page.getByTestId('preview-level')).toHaveAttribute('aria-label', /[1-5]/);
  await tap(page, 'preview-next');
  await expect(page.getByTestId('preview')).toBeVisible();
  expect(JSON.stringify((await state(page)).profiles[0].learner)).toBe(before);
  await page.goBack();
  await expect(page.getByTestId('parent')).toBeVisible();
  expect(errors).toEqual([]);
});

test('pets: the high score opens the eggs (10, 30, ...); every meal and play shows its price and is paid; a full row closes; growing brings a new look (the younger ones stay); a grown pet gets clothes; all silent', async ({ page }) => {
  const errors = trackErrors(page);
  await firstRun(page, 'גל');
  await page.evaluate(() => { const s = (window as any).__butz.getState(); s.profiles[0].wallet.stars = 1; s.profiles[0].pets.points = 12; (window as any).__spoken.length = 0; (window as any).__butz.go({ name: 'home' }); });
  await expect(page.getByTestId('nav-notebooks')).toHaveCount(0);
  await expect(page.getByTestId('points')).toContainText('12');
  await tap(page, 'nav-pets');
  // a high score of 10 opens the second egg; only the next locked egg shows the high score that opens it, later ones a lock
  await expect(page.getByTestId('hatch-bobo')).toBeVisible();
  await expect(page.getByTestId('hatch-mimi')).toBeVisible();
  await expect(page.getByTestId('egg-need-pingo')).toContainText('30');
  await expect(page.getByTestId('egg-need-fifi')).toHaveCount(0);
  await expect(page.getByTestId('egg-lock-fifi')).toBeVisible();
  await expect(page.getByTestId('egg-lock-pingo')).toHaveCount(0);
  await page.evaluate(() => { const s = (window as any).__butz.getState(); s.profiles[0].pets.pets.mimi = { stage: 0, fed: 0, played: 0 }; (window as any).__butz.go({ name: 'pet', id: 'mimi' }); });
  await expect(page.getByTestId('pet')).toBeVisible();
  // the price is always on the button
  await expect(page.getByTestId('pet-feed-tag')).toContainText('2');
  await expect(page.getByTestId('pet-play-tag')).toContainText('3');
  // too few stars: nothing is bought, and the way to earn more is one tap away
  await tap(page, 'pet-play');
  await expect(page.getByTestId('no-stars')).toBeVisible();
  expect(await stars(page)).toBe(1);
  await tap(page, 'earn-stars');
  await expect(page.getByTestId('map')).toBeVisible();
  // every play costs 3 stars, the second one too; when this stage has played enough, the toy closes (✅)
  await page.evaluate(() => { const s = (window as any).__butz.getState(); s.profiles[0].wallet.stars = 7; (window as any).__butz.go({ name: 'pet', id: 'mimi' }); });
  await tap(page, 'pet-play');
  expect(await stars(page)).toBe(4);
  await expect(page.getByTestId('progress-play')).toContainText('1/2', { timeout: 8000 });
  await expect(page.getByTestId('pet-bubble')).toBeVisible();
  await expect(page.getByTestId('pet-play')).toBeEnabled({ timeout: 4000 });
  await tap(page, 'pet-play');
  expect(await stars(page)).toBe(1);
  await expect(page.getByTestId('progress-play')).toContainText('2/2', { timeout: 8000 });
  await expect(page.getByTestId('pet-play-tag')).toContainText('✅');
  await expect(page.getByTestId('pet-play')).toBeDisabled();
  // the last meal grows it: a new look; the baby look can still be seen in the strip
  await page.evaluate(() => { const s = (window as any).__butz.getState(); s.profiles[0].wallet.stars = 10; s.profiles[0].pets.pets.mimi.fed = 2; (window as any).__butz.go({ name: 'home' }); });
  await page.evaluate(() => (window as any).__butz.go({ name: 'pet', id: 'mimi' }));
  await expect(page.getByTestId('pet-look-0')).toBeVisible();
  await tap(page, 'pet-feed');
  await expect(page.getByTestId('grew')).toBeVisible({ timeout: 12000 });
  await tap(page, 'grew-ok');
  expect((await state(page)).profiles[0].pets.pets.mimi.stage).toBe(1);
  await expect(page.getByTestId('pet-look-1')).toBeVisible();
  await tap(page, 'stage-0');
  await expect(page.getByTestId('pet-look-0')).toBeVisible();
  await expect(page.getByTestId('stage-2')).toBeDisabled();
  await tap(page, 'stage-1');
  await expect(page.getByTestId('pet-look-1')).toBeVisible();
  // a grown pet eats and plays no more: each look gets its own clothes (bought once, then off and on for free)
  await page.evaluate(() => { const s = (window as any).__butz.getState(); s.profiles[0].wallet.stars = 10; s.profiles[0].pets.pets.mimi.stage = 2; (window as any).__butz.go({ name: 'home' }); });
  await page.evaluate(() => (window as any).__butz.go({ name: 'pet', id: 'mimi' }));
  await expect(page.getByTestId('outfit')).toBeVisible();
  await expect(page.getByTestId('pet-feed')).toHaveCount(0);
  await expect(page.getByTestId('wear-grown-tiara-price')).toContainText('6');
  await tap(page, 'wear-grown-tiara');
  expect(await stars(page)).toBe(4);
  await expect(page.getByTestId('worn-grown-tiara')).toBeVisible();
  await expect(page.getByTestId('pet-bubble')).toBeVisible({ timeout: 4000 });
  await expect(page.getByTestId('pet-bubble')).toHaveCount(0, { timeout: 4000 });
  await tap(page, 'wear-grown-tiara');
  await expect(page.getByTestId('worn-grown-tiara')).toHaveCount(0, { timeout: 3000 });
  // put back on: it just floats back (no cheer, no word), and the buttons stay free
  await tap(page, 'wear-grown-tiara');
  await expect(page.getByTestId('worn-grown-tiara')).toBeVisible();
  await expect(page.getByTestId('wear-grown-pearls')).toBeEnabled();
  await page.waitForTimeout(1600);
  await expect(page.getByTestId('pet-bubble')).toHaveCount(0);
  expect(await stars(page)).toBe(4);
  await expect(page.getByTestId('wear-grown-pearls')).toBeEnabled({ timeout: 4000 });
  await tap(page, 'wear-grown-pearls');
  await expect(page.getByTestId('no-stars')).toBeVisible();
  expect(await stars(page)).toBe(4);
  await page.getByTestId('no-stars').click({ position: { x: 5, y: 5 } }).catch(() => {});
  await page.evaluate(() => { const s = (window as any).__butz.getState(); s.profiles[0].wallet.stars = 10; (window as any).__butz.go({ name: 'home' }); });
  await page.evaluate(() => (window as any).__butz.go({ name: 'pet', id: 'mimi' }));
  // the baby look has baby things of its own
  await tap(page, 'stage-0');
  await expect(page.getByTestId('wear-grown-tiara')).toHaveCount(0);
  await expect(page.getByTestId('wear-baby-bottle-price')).toContainText('3');
  await tap(page, 'wear-baby-bottle');
  expect(await stars(page)).toBe(7);
  await expect(page.getByTestId('worn-baby-bottle')).toBeVisible();
  // Home's carton: every pet as a baby (even a grown one), wearing the baby things that are on
  await page.evaluate(() => (window as any).__butz.go({ name: 'home' }));
  const carton = page.getByTestId('pet-box');
  await expect(carton).toBeVisible();
  await expect(carton.getByTestId('pet-look-0')).toHaveCount(1);
  await expect(carton.getByTestId('pet-look-2')).toHaveCount(0);
  await expect(carton.getByTestId('worn-baby-bottle')).toBeVisible();
  await expect(carton.getByTestId('worn-grown-tiara')).toHaveCount(0);
  expect(await spoken(page)).toEqual([]);
  // Butz stands behind the carton (his head above it): a tap says one of his baby lines with its own move,
  // and about half of them end with his name
  const owl = carton.getByTestId('help');
  const ob = (await owl.boundingBox())!;
  const cb = (await carton.boundingBox())!;
  expect(ob.y, 'his head peeks over the carton').toBeLessThan(cb.y + ob.height * 0.3);
  let called = false;
  for (let k = 0; k < 12 && !called; k++) {
    const n = (await spoken(page)).length;
    await owl.click({ position: { x: ob.width / 2, y: ob.height * 0.2 } });
    await expect(carton.locator('[data-testid^="butz-"]')).toHaveCount(1);
    await expect.poll(async () => (await spoken(page)).length).toBeGreaterThan(n);
    await page.waitForTimeout(800);
    const said = (await spoken(page)).slice(n);
    expect(said[0], 'a baby line, not the explanation').not.toContain(N('בּוּטְס'));
    // his name goes to the speech engine spelled with shuruk (בּוּטְס), said slowly
    called = said.slice(1).some((t) => t.includes(N('בּוּטְס!')));
  }
  expect(called, 'some baby lines end with his name').toBeTruthy();
  expect(errors).toEqual([]);
});

test('memory: a letter in print pairs with the same letter in cursive; nothing to hear', async ({ page }) => {
  const errors = trackErrors(page);
  await firstRun(page, 'מיה');
  await freePlay(page, 'memoryMatch');
  await expect(page.getByTestId('mission')).toHaveCount(0);
  const it = await page.evaluate(() => (window as any).__butzGame.item);
  const L = it.options.filter((o: any) => o.id.startsWith('L:')), P = it.options.filter((o: any) => o.id.startsWith('P:'));
  expect(L.length).toBeGreaterThanOrEqual(3);
  expect(L.every((o: any) => o.font === 'cursive')).toBeTruthy();
  expect(P.every((o: any) => o.font === 'read' && !o.emoji)).toBeTruthy();
  expect(L.map((o: any) => o.text).sort()).toEqual(P.map((o: any) => o.text).sort());
  await expect(page.getByTestId('replay')).toHaveCount(0);
  await expect(page.getByTestId('hint')).toBeVisible();
  await playUntil(page, 'session-end');
  expect(await spoken(page)).toEqual([]);
  expect(errors).toEqual([]);
});

test('the 💡 hint: nothing for that game, only "nice try" (owner, 7 Dec 2026), and the parents area counts it as not right', async ({ page }) => {
  const errors = trackErrors(page);
  await firstRun(page, 'טל');
  const before = await stars(page);
  await freePlay(page, 'missingLetter', 1);
  await expect(page.getByTestId('hint')).toBeVisible();
  await tap(page, 'hint');
  await playUntil(page, 'activity-done');
  await expect(page.getByTestId('nice-try')).toContainText(N('נִסָּיוֹן יָפֶה'));
  await expect(page.getByTestId('activity-done')).not.toContainText(N('רֶמֶז'));
  expect(await stars(page)).toBe(before);
  const hinted = (await state(page)).profiles[0].learner.recent.filter((a: any) => a.game === 'missingLetter' && a.hint);
  expect(hinted.length, 'one answer with the hint').toBe(1);
  expect(hinted[0].ok, 'the hinted answer is logged as not right').toBe(false);
  await playUntil(page, 'session-end');
  // the same game without the hint pays as usual
  await freePlay(page, 'missingLetter', 1);
  await playUntil(page, 'activity-done');
  await expect(page.getByTestId('nice-try')).toHaveCount(0);
  expect(await stars(page)).toBeGreaterThan(before);
  // the parents area shows the hints
  await page.evaluate(() => (window as any).__butz.go({ name: 'parent' }));
  await expect(page.getByTestId('hints-missingLetter')).toContainText('💡 1');
  expect(errors).toEqual([]);
});

test("the phone's back button goes one screen back, and leaves the app only from the first screen", async ({ page }) => {
  const errors = trackErrors(page);
  await firstRun(page, 'אור');
  const screens = () => page.evaluate(() => (window as any).__butz.getState().stack.map((r: any) => r.name).join('>'));
  const guard = () => page.evaluate(() => !!history.state?.butzGuard);
  await tap(page, 'placement-continue');
  await expect(page.getByTestId('map')).toBeVisible();
  expect(await screens()).toBe('home>map');
  await page.goBack(); // the phone's back button in the Android app = browser back
  await expect(page.getByTestId('home')).toBeVisible();
  expect(await screens()).toBe('home');
  await expect.poll(guard, 'on the first screen there is no extra history entry, so back leaves the app').toBe(false);

  await tap(page, 'nav-map');
  await tap(page, 'game-syllableHop');
  await expect.poll(screens).toBe('home>map>play');
  await page.goBack();
  await expect(page.getByTestId('map')).toBeVisible();
  expect(await screens()).toBe('home>map');
  await expect.poll(guard).toBe(true);
  await page.goBack();
  await expect(page.getByTestId('home')).toBeVisible();

  // leaving a screen with the app's own ✕ also drops the extra entry
  await tap(page, 'nav-pets');
  await expect.poll(guard).toBe(true);
  await tap(page, 'close');
  await expect(page.getByTestId('home')).toBeVisible();
  await expect.poll(guard).toBe(false);
  expect(errors).toEqual([]);
});

test('the 🏠 button always goes home, also after too few stars sent the child from a pet to the games', async ({ page }) => {
  const errors = trackErrors(page);
  await firstRun(page, 'גל');
  const screens = () => page.evaluate(() => (window as any).__butz.getState().stack.map((r: any) => r.name).join('>'));
  await page.evaluate(() => {
    const b = (window as any).__butz, s = b.getState();
    s.profiles[0].wallet.stars = 0;
    s.profiles[0].pets.pets.bobo = { stage: 0, fed: 0, played: 0 };
    s.stack = [{ name: 'home' }];
    b.go({ name: 'pets' }); b.go({ name: 'pet', id: 'bobo' });
  });
  await tap(page, 'pet-feed');
  await tap(page, 'earn-stars');
  await expect(page.getByTestId('map')).toBeVisible();
  expect(await screens()).toBe('home>pets>pet>map');
  await tap(page, 'close'); // the games list's 🏠
  await expect(page.getByTestId('home')).toBeVisible();
  expect(await screens()).toBe('home');
  // the pets list's 🏠 too, from under a pet's page
  await page.evaluate(() => { const b = (window as any).__butz; b.go({ name: 'pets' }); b.go({ name: 'pet', id: 'bobo' }); b.go({ name: 'pets' }); });
  await tap(page, 'close');
  await expect(page.getByTestId('home')).toBeVisible();
  expect(await screens()).toBe('home');
  expect(errors).toEqual([]);
});

/* ------------------------------------------------------------------ the English version (owner, 3 Dec 2026) */

/** A child who already played in Hebrew: a few stars, points and pets (no starting check to sit through). */
async function seeded(page: Page, extra: Record<string, unknown> = {}, speech = FAKE_SPEECH) {
  await page.addInitScript(speech);
  await page.addInitScript((p) => { if (!localStorage.getItem('butz:v1')) localStorage.setItem('butz:v1', JSON.stringify({ v: 1, profiles: [p], currentId: 'p1' })); }, {
    id: 'p1', name: 'Noa', avatar: '🐼', gender: 'girl', createdAt: Date.now(), sessions: [], school: [], audioBad: [],
    learner: { skills: { 'L.mem': { status: 'practising', how: 'placement', introducedAt: 1, att: [], okItems: [], box: 0, due: null, masteredAt: null } }, recent: [], placementDone: true, seen: {}, levels: {}, picks: {} },
    pets: { points: 12, told: 2, heard: 2, pets: { bobo: { stage: 1, fed: 1, played: 0 } } }, ...extra,
  });
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  await page.evaluate(() => { (window as any).__butz.getState().profiles[0].wallet.stars = 30; });
}
const EN_GAMES = ['balloonPop', 'letterTrace', 'memoryMatch', 'missingLetter', 'wordBakery', 'storyDetective', 'storyPuzzle'];

test('English: the parent chooses English; the whole app turns English, left to right; every game plays; stars, points and pets stay', async ({ page }) => {
  test.setTimeout(900_000);
  const errors = trackErrors(page);
  await seeded(page);
  await expect(page.getByTestId('nav-map')).toContainText(N('מִשְׂחָק'));
  await page.evaluate(() => (window as any).__butz.go({ name: 'parent' }));
  await expect(page.getByTestId('lang-he')).toHaveAttribute('aria-selected', 'true');
  await tap(page, 'lang-en');
  await expect(page.getByTestId('parent')).toContainText('Parent control');
  await expect(page.getByTestId('today')).toContainText('min');
  // the parents area lists the English games: no Syllable Hop
  for (const id of EN_GAMES) await expect(page.getByTestId('pg-' + id)).toHaveCount(1);
  await expect(page.getByTestId('pg-syllableHop')).toHaveCount(0);
  await tap(page, 'close');
  await expect(page.getByTestId('nav-map')).toContainText('Play');
  await expect(page.getByTestId('nav-pets')).toContainText('Pets');
  // left to right: the child's name at the left, the parents button at the right
  const avatar = (await page.getByTestId('avatar').boundingBox())!, gear = (await page.getByTestId('nav-parent').boundingBox())!;
  expect(avatar.x).toBeLessThan(gear.x);
  // Butz talks English (next to the pets' carton: one of his baby lines), his name said like "boots"; tap his head
  const head = (await page.getByTestId('help').first().boundingBox())!;
  await page.mouse.click(head.x + head.width / 2, head.y + head.height * 0.12);
  await expect.poll(async () => (await spoken(page)).length).toBeGreaterThan(0);
  const said = (await spoken(page)).join(' ');
  expect(said).toMatch(/[a-z]/);
  expect(said).not.toMatch(/[\u0590-\u05FF]/);
  expect(said).not.toContain('Butz');
  // the same stars, points and pets
  await expect(page.getByTestId('points')).toContainText('12');
  expect(await stars(page)).toBe(30);
  await tap(page, 'nav-pets');
  await expect(page.getByTestId('pet-card-bobo')).toContainText('Bobo');
  await tap(page, 'close');
  // the games list in English, and every game plays
  await tap(page, 'nav-map');
  const games = await page.locator('[data-testid^="game-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')!.slice(5)));
  expect(games).toEqual(EN_GAMES);
  await expect(page.getByTestId('game-balloonPop')).toContainText('Letter Balloons');
  for (const g of games) {
    await page.evaluate(() => (window as any).__butz.go({ name: 'map' }));
    await tap(page, 'game-' + g);
    await expect(page.getByTestId('play')).toBeVisible();
    if (g === 'memoryMatch') await expect(page.getByTestId('instruction')).toContainText('capital letter');
    await playUntil(page, 'session-end');
    if (g === games[0]) {
      // the end of a game: tapping Butz explains, in English (no 👂 button)
      await expect(page.getByTestId('session-end').getByText('👂')).toHaveCount(0);
      await tap(page, 'help');
      await expect.poll(async () => (await spoken(page)).join(' ')).toContain('Every game gives silver coins');
      await expect(page.getByTestId('again')).toContainText('More!');
    }
    await tap(page, 'home-btn');
  }
  const p = (await state(page)).profiles[0];
  expect(p.lang).toBe('en');
  // English progress is its own; the Hebrew progress is untouched
  expect(Object.keys(p.learnerEn.skills)).toEqual(expect.arrayContaining(['L.s', 'WRITE', 'COMP.read', 'COMP.seq']));
  expect(Object.keys(p.learner.skills)).toEqual(['L.mem']);
  expect(await stars(page)).toBeGreaterThan(30);
  // and back to Hebrew: the same stars and points, Hebrew again
  const now = await stars(page);
  await page.evaluate(() => (window as any).__butz.go({ name: 'parent' }));
  await tap(page, 'lang-he');
  await tap(page, 'close');
  await expect(page.getByTestId('nav-map')).toContainText(N('מִשְׂחָק'));
  expect(await stars(page)).toBe(now);
  expect(errors).toEqual([]);
});

test('English writing: the capital, then the small letter, along strokes written top-down and left to right; balloons and pairs match capitals with small letters', async ({ page }) => {
  const errors = trackErrors(page);
  await seeded(page, { lang: 'en' });
  await freePlay(page, 'letterTrace');
  await expect(page.getByTestId('go')).toContainText('Let\'s play!');
  await tap(page, 'pick-b');
  await tap(page, 'go');
  await expect(page.getByTestId('script-upper')).toBeVisible();
  const s0 = await snap(page);
  expect(s0.item!.id).toBe('tr:upper:b');
  // B: the first stroke is pulled down from the top line
  const [first] = s0.item!.trace!;
  expect(first[0].y).toBeLessThan(first[first.length - 1].y);
  // writing it from the bottom up does nothing: the checkpoints come in writing order
  await trace(page, [[...first].reverse()]);
  expect((await snap(page)).key).toBe(s0.key);
  await trace(page, s0.item!.trace!);
  await expect.poll(async () => (await snap(page)).item?.id).toBe('tr:lower:b');
  await expect(page.getByTestId('script-lower')).toBeVisible();
  await playUntil(page, 'session-end');
  const current = () => page.evaluate(() => { const g = (window as any).__butzGame; return g?.phase === 'play' ? g.item : null; });
  // balloons: a capital on top, small letters on the balloons
  await freePlay(page, 'balloonPop');
  await tap(page, 'pick-q');
  await tap(page, 'go');
  if (await visible(page, 'try')) await tap(page, 'try');
  await expect.poll(async () => (await current())?.game).toBe('balloonPop');
  await expect(page.getByTestId('replay-visual')).toContainText('Q');
  const pop = await current();
  expect(pop.targets.map((t: string) => pop.options.find((o: any) => o.id === t).text)).toEqual(pop.targets.map(() => 'q'));
  await playUntil(page, 'session-end');
  // pairs: every card has one partner, its capital or small letter
  await freePlay(page, 'memoryMatch');
  await expect.poll(async () => (await current())?.game).toBe('memoryMatch');
  const mem = await current();
  for (const o of mem.options) expect(mem.options.filter((x: any) => x.text.toLowerCase() === o.text.toLowerCase()).length).toBe(2);
  expect(errors).toEqual([]);
});

test('locks: a locked game leaves the games list in both languages; the last open game cannot be locked', async ({ page }) => {
  const errors = trackErrors(page);
  await seeded(page);
  await page.evaluate(() => (window as any).__butz.go({ name: 'parent' }));
  await tap(page, 'lock-balloonPop');
  await expect(page.getByTestId('lock-balloonPop')).toHaveAttribute('aria-checked', 'true');
  await page.evaluate(() => (window as any).__butz.go({ name: 'map' }));
  await expect(page.getByTestId('game-letterTrace')).toBeVisible();
  await expect(page.getByTestId('game-balloonPop')).toHaveCount(0);
  // a locked game cannot be opened another way either
  await page.evaluate(() => (window as any).__butz.go({ name: 'play', game: 'balloonPop' }));
  await expect(page.getByTestId('map')).toBeVisible();
  // lock all but one: the last open game's lock is off limits
  await page.evaluate(() => (window as any).__butz.go({ name: 'parent' }));
  for (const g of ['letterTrace', 'memoryMatch', 'missingLetter', 'wordBakery', 'syllableHop', 'storyDetective']) await tap(page, 'lock-' + g);
  await expect(page.getByTestId('lock-storyPuzzle')).toBeDisabled();
  await tap(page, 'lang-en');
  await expect(page.getByTestId('lock-storyPuzzle')).toBeDisabled();
  await page.evaluate(() => (window as any).__butz.go({ name: 'map' }));
  const games = await page.locator('[data-testid^="game-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')!.slice(5)));
  expect(games).toEqual(['storyPuzzle']);
  // unlocked again: back in the list
  await page.evaluate(() => (window as any).__butz.go({ name: 'parent' }));
  await tap(page, 'lock-memoryMatch');
  await page.evaluate(() => (window as any).__butz.go({ name: 'map' }));
  await expect(page.getByTestId('game-memoryMatch')).toBeVisible();
  expect((await state(page)).profiles[0].locked.sort()).toEqual(['balloonPop', 'letterTrace', 'missingLetter', 'storyDetective', 'syllableHop', 'wordBakery']);
  expect(errors).toEqual([]);
});

/* ------------------------------------------------------------------ sound on Android phones (owner, 3 Dec 2026) */

test('sounds: once the child taps, every effect plays through one Web Audio context, not through <audio> elements', async ({ page }) => {
  const errors = trackErrors(page);
  await page.addInitScript(() => {
    const w = window as any;
    w.__webAudio = 0;
    w.__mediaPlays = [];
    const start = AudioBufferSourceNode.prototype.start;
    // the one-sample silent sound that opens the output is not counted
    AudioBufferSourceNode.prototype.start = function (this: AudioBufferSourceNode, ...a: any[]) { if ((this.buffer?.length ?? 0) > 1) w.__webAudio++; return (start as any).apply(this, a); };
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) { w.__mediaPlays.push(this.src); return Promise.resolve(); };
  });
  await seeded(page);
  await page.waitForTimeout(1500);
  await freePlay(page, 'memoryMatch');
  await playUntil(page, 'session-end');
  expect(await page.evaluate(() => (window as any).__webAudio)).toBeGreaterThan(3);
  expect(await page.evaluate(() => (window as any).__mediaPlays)).toEqual([]);
  expect(errors).toEqual([]);
});

test('speech: on a device with no voices at all (some Xiaomi phones) the parents\' note shows at once, with the way to add one', async ({ page }) => {
  await seeded(page, {}, FAKE_SPEECH.replace('getVoices: () => voices', 'getVoices: () => []'));
  await expect(page.getByText('Xiaomi', { exact: false })).toBeVisible({ timeout: 6000 });
});

/** A speech engine with two Hebrew voices (an online one, which Edge offers, and a local one); `failing` voices report an
    error (an online voice offline, a voice listed but not downloaded) instead of speaking; `stuck` ones take the line and
    never start it (Android Chrome after the phone's engine was changed). '' = no voice given, the language only. */
const TWO_VOICES = (failing: string[], stuck: string[] = []) => `(() => {
  const spoken = []; window.__spoken = spoken; window.__tries = [];
  const voices = [
    { name: 'Microsoft Hila Online (Natural) - Hebrew (Israel)', lang: 'he-IL', voiceURI: 'he-online', localService: false, default: false },
    { name: 'Microsoft Asaf - Hebrew (Israel)', lang: 'he-IL', voiceURI: 'he-local', localService: true, default: false },
    { name: 'Fake English', lang: 'en-US', voiceURI: 'fake-en', localService: true, default: false }];
  const failing = ${JSON.stringify(failing)}, stuck = ${JSON.stringify(stuck)};
  const fake = { speaking: false, pending: false, paused: false, getVoices: () => voices,
    addEventListener() {}, removeEventListener() {}, cancel() {}, pause() {}, resume() {},
    speak(u) {
      const id = u.voice ? u.voice.voiceURI : ''; window.__tries.push(id);
      if (stuck.includes(id)) return;
      setTimeout(() => {
        if (failing.includes(id)) { u.onerror && u.onerror({ error: 'network' }); return; }
        spoken.push(u.text); u.onstart && u.onstart({}); setTimeout(() => u.onend && u.onend({}), 4);
      }, 4);
    } };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  window.SpeechSynthesisUtterance = function (t) { this.text = t || ''; };
})();`;
const tapButzHead = async (page: Page) => {
  const head = (await page.getByTestId('help').first().boundingBox())!;
  await page.mouse.click(head.x + head.width / 2, head.y + head.height * 0.12);
};

test('speech: a Hebrew voice that cannot speak here (an online voice offline) is replaced by the next one at once', async ({ page }) => {
  await seeded(page, {}, TWO_VOICES(['he-online']));
  await tapButzHead(page);
  await expect.poll(async () => (await spoken(page)).length).toBeGreaterThan(0);
  expect(await page.evaluate(() => (window as any).__tries.slice(0, 2)), 'the best voice first, then the next one').toEqual(['he-online', 'he-local']);
  await tapButzHead(page);
  await expect.poll(async () => (await spoken(page)).length).toBeGreaterThan(1);
  expect(await page.evaluate(() => (window as any).__tries.slice(2)), 'the broken voice is not tried again').not.toContain('he-online');
  await expect(page.getByText('Xiaomi', { exact: false })).toHaveCount(0);
});

test('speech: when no Hebrew voice can speak, the parents\' note shows', async ({ page }) => {
  await seeded(page, {}, TWO_VOICES(['he-online', 'he-local', '']));
  await expect(page.getByText('Xiaomi', { exact: false })).toHaveCount(0);
  await tapButzHead(page);
  await expect(page.getByText('Xiaomi', { exact: false })).toBeVisible({ timeout: 6000 });
  // both voices were tried once; after that only the language is given (some phones list no voices yet speak Hebrew)
  const tries: string[] = await page.evaluate(() => (window as any).__tries);
  expect(tries.slice(0, 2)).toEqual(['he-online', 'he-local']);
  expect(tries.slice(2).every((t) => t === '')).toBeTruthy();
});

test('speech: a line the engine takes but never starts (Android Chrome after the speech engine was changed) is said again with the language only (owner, 7 Dec 2026)', async ({ page }) => {
  await seeded(page, {}, TWO_VOICES([], ['he-online', 'he-local']));
  await tapButzHead(page);
  await expect.poll(async () => (await spoken(page)).length, { timeout: 9000 }).toBeGreaterThan(0);
  const tries: string[] = await page.evaluate(() => (window as any).__tries);
  expect(tries.slice(0, 2)).toEqual(['he-online', '']);
  await expect(page.getByText('Xiaomi', { exact: false })).toHaveCount(0);
});

test('speech: an engine that never speaks shows the parents\' note (with the step to close Chrome after changing the engine)', async ({ page }) => {
  await seeded(page, {}, TWO_VOICES([], ['he-online', 'he-local', '']));
  await tapButzHead(page);
  await expect(page.getByText('Xiaomi', { exact: false })).toBeVisible({ timeout: 12000 });
  await expect(page.getByText(N('סגרו את Chrome'), { exact: false })).toBeVisible();
  expect(await spoken(page)).toEqual([]);
});

test('speech: in a browser that cannot speak at all, the parents\' note says to open the app in Chrome', async ({ page }) => {
  await seeded(page, {}, `(() => { window.__spoken = []; Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true }); })();`);
  await expect(page.getByText(N('הדפדפן שבו האפליקציה נפתחת לא יודע לדבר'), { exact: false })).toBeVisible({ timeout: 6000 });
});

test('speech: the parents\' voice check, at the bottom and closed until opened, shows the browser, its voices, and whether a test line started', async ({ page }) => {
  await seeded(page);
  await page.evaluate(() => (window as any).__butz.go({ name: 'parent' }));
  await expect(page.getByTestId('voice-check-open')).toBeVisible();
  await expect(page.getByTestId('voice-check')).toHaveCount(0);
  await expect(page.getByText('Fake Hebrew', { exact: false })).toHaveCount(0);
  // below everything else on the page
  const lock = (await page.locator('[data-testid^="lock-"]').last().boundingBox())!;
  expect((await page.getByTestId('voice-check-open').boundingBox())!.y).toBeGreaterThan(lock.y);
  await tap(page, 'voice-check-open');
  await expect(page.getByTestId('voice-check')).toBeVisible();
  await expect(page.getByText('Fake Hebrew', { exact: false }).first()).toBeVisible();
  await tap(page, 'voice-test');
  await expect(page.getByTestId('voice-result')).toContainText('✅');
  await expect(page.getByText('say: Fake Hebrew', { exact: false })).toBeVisible();
  expect((await spoken(page)).length).toBeGreaterThan(0);
});

test('pairs: more than 7 cards turned over that do not match give no prize (owner, 5 Dec 2026)', async ({ page }) => {
  const errors = trackErrors(page);
  await seeded(page);
  const before = await stars(page), points = (await state(page)).profiles[0].pets.points;
  await freePlay(page, 'memoryMatch');
  if (await visible(page, 'try')) await tap(page, 'try');
  await expect.poll(() => page.evaluate(() => (window as any).__butzGame?.item?.game)).toBe('memoryMatch');
  const ids: string[] = await page.evaluate(() => (window as any).__butzGame.item.options.map((o: any) => o.id));
  const other = ids.find((id) => id.slice(2) !== ids[0].slice(2))!;
  for (let i = 0; i < 8; i++) {
    await tap(page, 'card-' + ids[0]);
    await tap(page, 'card-' + other);
    await page.waitForTimeout(1300);
  }
  await playUntil(page, 'session-end');
  await expect(page.getByTestId('nice-try')).toBeVisible();
  expect(await stars(page)).toBe(before);
  expect((await state(page)).profiles[0].pets.points).toBe(points);
  expect(errors).toEqual([]);
});

/* ------------------------------------------------------------------ gold coins and golden pets (owner, 5 Dec 2026) */

test('golden pets: a story with no mistake gives a gold coin; golden eggs are bought with gold coins in order, explained when tapped; a golden pet costs gold and says yaaay', async ({ page }) => {
  const errors = trackErrors(page);
  await page.addInitScript(() => {
    const w = window as any;
    w.__played = [];
    // without Web Audio the effects use <audio> elements, which this test can watch
    delete w.AudioContext;
    delete w.webkitAudioContext;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) { w.__played.push(this.src); return Promise.resolve(); };
  });
  await seeded(page);
  const wallet = () => page.evaluate(() => { const p = (window as any).__butz.getState().profiles[0]; return { silver: p.wallet.stars as number, gold: (p.wallet.gold ?? 0) as number, points: p.pets.points as number }; });
  // a story with no mistake: its silver coins and points as before, and a gold coin on top
  const before = await wallet();
  await freePlay(page, 'storyDetective', 2);
  await playUntil(page, 'session-end');
  await expect(page.getByTestId('session-gold')).toContainText('+1');
  const after = await wallet();
  expect(after).toEqual({ silver: before.silver + 2, gold: 1, points: before.points + 2 });
  // with a mistake: no gold coin
  await freePlay(page, 'storyDetective', 2);
  await playUntil(page, 'session-end', { wrong: true });
  expect((await wallet()).gold).toBe(1);
  await expect(page.getByTestId('session-gold')).toHaveCount(0);
  // the golden eggs: the first for 5 gold coins, the next ones locked with no price; a tap explains the gold coins
  await page.evaluate(() => (window as any).__butz.go({ name: 'pets' }));
  await expect(page.getByTestId('gold-price-goldie')).toContainText('5');
  await expect(page.getByTestId('gold-price-zohara')).toHaveCount(0);
  await expect(page.getByTestId('gold-lock-zohara')).toBeVisible();
  await tap(page, 'gold-lock-paz');
  await expect(page.getByTestId('gold-info')).toContainText(N('בְּלִי אַף טָעוּת'));
  await page.mouse.click(5, 5);
  await expect(page.getByTestId('gold-info')).toHaveCount(0);
  // too few gold coins: nothing is bought, and how to earn them shows
  await tap(page, 'buy-goldie');
  await expect(page.getByTestId('gold-need')).toBeVisible();
  expect((await wallet()).gold).toBe(1);
  await page.mouse.click(5, 5);
  // enough: the price comes off, and it hatches on its page
  await page.evaluate(() => { (window as any).__butz.getState().profiles[0].wallet.gold = 9; (window as any).__butz.go({ name: 'home' }); (window as any).__butz.go({ name: 'pets' }); });
  await tap(page, 'buy-goldie');
  await expect(page.getByTestId('hatching')).toBeVisible();
  expect((await wallet()).gold).toBe(4);
  await expect(page.getByTestId('hatch-done')).toBeVisible({ timeout: 12000 });
  await tap(page, 'hatch-done');
  // the golden pet sparkles, and its food and toy cost gold coins only
  await expect(page.getByTestId('gold-shine').first()).toBeAttached();
  await expect(page.getByTestId('pet-feed-tag').locator('[aria-label$="מטבעות זהב"]')).toHaveCount(1);
  const silver = (await wallet()).silver;
  await tap(page, 'pet-feed');
  await expect(page.getByTestId('progress-food')).toContainText('1/3', { timeout: 8000 });
  expect(await wallet()).toMatchObject({ gold: 3, silver });
  // the next golden egg now shows its price
  await page.evaluate(() => (window as any).__butz.go({ name: 'pets' }));
  await expect(page.getByTestId('gold-price-zohara')).toContainText('15');
  await expect(page.getByTestId('gold-lock-paz')).toBeVisible();
  // in Home's box, a tap makes the golden pet say its yaaay
  await page.evaluate(() => (window as any).__butz.go({ name: 'home' }));
  await page.getByTestId('box-pet-goldie').click();
  await expect.poll(() => page.evaluate(() => (window as any).__played.some((s: string) => s.includes('laugh-goldie')))).toBeTruthy();
  expect(errors).toEqual([]);
});

/* ------------------------------------------------------------------ story games left before their end (owner, 5 Dec 2026) */

test('story games: left three times in a row (✕, the back button, the app closed), a message says the next game won gives nothing, and it gives nothing; a story won is remembered', async ({ page }) => {
  const errors = trackErrors(page);
  await seeded(page);
  const prof = () => page.evaluate(() => {
    const p = (window as any).__butz.getState().profiles[0];
    return { silver: p.wallet.stars as number, gold: (p.wallet.gold ?? 0) as number, points: p.pets.points as number, quits: (p.wallet.quits ?? 0) as number, noPrize: !!p.wallet.noPrize, won: (p.learner.storiesWon ?? []) as string[] };
  });
  await page.evaluate(() => (window as any).__butz.go({ name: 'map' }));
  // 1: ✕ on the story page
  await freePlay(page, 'storyDetective', 1);
  await expect(page.getByTestId('story-done')).toBeVisible();
  await tap(page, 'close');
  await expect(page.getByTestId('map')).toBeVisible();
  expect((await prof()).quits).toBe(1);
  // 2: the phone's back button
  await freePlay(page, 'storyPuzzle', 1);
  await expect(page.getByTestId('story-done')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('map')).toBeVisible();
  expect((await prof()).quits).toBe(2);
  await expect(page.getByTestId('quit-notice')).toHaveCount(0);
  // 3: the app closed in the middle of a story: the message once it opens again
  await freePlay(page, 'storyDetective', 1);
  await expect(page.getByTestId('story-done')).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('butz:v1')?.includes('"storyOpen":true'))).toBeTruthy();
  await page.reload();
  await expect(page.getByTestId('quit-notice')).toContainText(N('יָצָאת בְּאֶמְצַע סִפּוּר שָׁלֹשׁ פְּעָמִים'));
  await expect(page.getByTestId('quit-notice')).toContainText(N('בַּמִּשְׂחָק הַבָּא'));
  expect(await prof()).toMatchObject({ quits: 0, noPrize: true });
  await tap(page, 'quit-ok');
  await expect(page.getByTestId('quit-notice')).toHaveCount(0);
  // the next game won, of any kind (here the missing letter): no silver coins, no gold coins, no points, and a word about why
  const before = await prof();
  await freePlay(page, 'missingLetter');
  await playUntil(page, 'session-end');
  await expect(page.getByTestId('prize-lost')).toBeVisible();
  await expect(page.getByTestId('session-stars')).toHaveCount(0);
  await expect(page.getByTestId('session-points')).toHaveCount(0);
  expect(await prof()).toMatchObject({ silver: before.silver, gold: before.gold, points: before.points, noPrize: false });
  // only once: the story game after it pays its prize, and the story won is remembered (not chosen again until the
  // others of its level are won)
  await freePlay(page, 'storyDetective', 1);
  await expect(page.getByTestId('story-done')).toBeVisible();
  const id = await page.evaluate(() => (window as any).__butzGame.item.story.id as string);
  await playUntil(page, 'session-end');
  await expect(page.getByTestId('prize-lost')).toHaveCount(0);
  await expect(page.getByTestId('session-stars')).toBeVisible();
  const after = await prof();
  expect(after).toMatchObject({ silver: before.silver + 2, gold: before.gold + 1, points: before.points + 2, quits: 0 });
  expect(after.won).toEqual(id.startsWith('g:') ? [] : [id]);
  expect(errors).toEqual([]);
});

/* ------------------------------------------------------------------ the top scores table (owner, 22 Dec 2026) */

/** Firebase answered by the test (the real project is never reached): rows by their id (the name's key), this device
    signed in as "me1"; a write to another player's row is refused, as the rules do. */
async function fakeFirebase(page: Page, rows: Record<string, any> = {}) {
  const fb = { calls: [] as { method: string; key: string; url: string; body: any; auth: string; status: number }[], rows, down: false };
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  const path = 'projects/ravivh-apps/databases/(default)/documents/butzPlayers/';
  await page.route(FIREBASE, async (route) => {
    const req = route.request();
    const json = (body: unknown, status = 200) => route.fulfill({ status, headers: cors, contentType: 'application/json', body: JSON.stringify(body) });
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (fb.down) return route.abort();
    let body: any = null;
    try { body = req.postDataJSON(); } catch { body = req.postData(); }
    const key = decodeURIComponent(req.url().split('/butzPlayers/')[1] ?? '');
    const call = { method: req.method(), key, url: req.url(), body, auth: req.headers().authorization ?? '', status: 200 };
    fb.calls.push(call);
    if (req.url().includes('accounts:signUp')) return json({ idToken: 'tok', refreshToken: 'ref', expiresIn: '3600', localId: 'me1' });
    if (req.url().includes(':runQuery')) return json(Object.entries(fb.rows).map(([k, fields]) => ({ document: { name: path + k, fields } })));
    const owner = fb.rows[key]?.uid?.stringValue;
    if (req.method() === 'GET') return fb.rows[key] ? json({ name: path + key, fields: fb.rows[key] }) : json({ error: { code: 404 } }, (call.status = 404));
    if (owner && owner !== 'me1') return json({ error: { code: 403, status: 'PERMISSION_DENIED' } }, (call.status = 403));
    if (req.method() === 'PATCH') { fb.rows[key] = body.fields; return json({}); }
    if (req.method() === 'DELETE') { delete fb.rows[key]; return json({}); }
    return json({});
  });
  return fb;
}
const scoreRow = (name: string, uid: string, points: number) => ({ name: { stringValue: name }, uid: { stringValue: uid }, avatar: { stringValue: '🦊' }, points: { integerValue: String(points) } });

test('top scores: on by default; the row\'s id is the name, so a name is one player\'s (a taken name is refused and the parents are told); the points on Home open the top ten with the child\'s own row; a new name moves the row and leaving removes it', async ({ page }) => {
  const errors = trackErrors(page);
  const fb = await fakeFirebase(page, { 'דן': scoreRow('דן', 'other1', 50), gal: scoreRow('Gal', 'other2', 3) });
  const wrote = (key: string, method = 'PATCH') => fb.calls.filter((c) => c.method === method && c.key === key);
  await seeded(page);
  // a child with points is in the table at once, under the name given at setup (lower-cased as the row's id)
  await expect(page.getByTestId('nav-scores')).toBeVisible();
  await expect.poll(() => wrote('noa').length, { timeout: 10_000 }).toBe(1);
  expect(fb.calls[0].url).toContain('accounts:signUp');
  const sent = wrote('noa')[0];
  expect(sent.auth).toBe('Bearer tok');
  expect(Object.keys(sent.body.fields).sort()).toEqual(['at', 'avatar', 'name', 'points', 'uid']);
  expect(sent.body.fields).toMatchObject({ name: { stringValue: 'Noa' }, uid: { stringValue: 'me1' }, avatar: { stringValue: '🐼' }, points: { integerValue: '12' } });
  // Home: the points open the table: the ten highest, the child's own row marked; nothing is said until 👂
  await tap(page, 'nav-scores');
  await expect(page.getByTestId('scores')).toBeVisible();
  await expect(page.getByTestId('score-mine')).toHaveAttribute('aria-label', '2 Noa 12');
  await expect(page.getByTestId('score-row')).toHaveCount(2);
  await expect(page.getByTestId('score-row').first()).toHaveAttribute('aria-label', '1 דן 50');
  expect(await spoken(page)).toEqual([]);
  await tap(page, 'help');
  await expect.poll(async () => (await spoken(page)).length).toBe(1);
  // no network: only "no internet" and 🔄, which loads the table again
  await tap(page, 'close');
  await expect(page.getByTestId('home')).toBeVisible();
  fb.down = true;
  await tap(page, 'nav-scores');
  await expect(page.getByTestId('scores-offline')).toBeVisible();
  await expect(page.getByTestId('score-mine')).toHaveCount(0);
  fb.down = false;
  await tap(page, 'scores-retry');
  await expect(page.getByTestId('score-mine')).toBeVisible();
  // the parents area: another player's name is refused (said there, and in a note on Home); the old row stays
  await page.evaluate(() => (window as any).__butz.go({ name: 'parent' }));
  await expect(page.getByTestId('board-on')).toBeVisible();
  await expect(page.getByTestId('board-name')).toHaveValue('Noa');
  await page.getByTestId('board-name').fill('דן');
  await expect(page.getByTestId('board-taken')).toBeVisible();
  await expect.poll(() => wrote('דן').some((c) => c.status === 403), { timeout: 10_000 }).toBe(true);
  expect(fb.rows['דן'].uid.stringValue).toBe('other1');
  expect(fb.rows.noa).toBeTruthy();
  await page.evaluate(() => (window as any).__butz.go({ name: 'home' }));
  await expect(page.getByTestId('name-taken')).toContainText('דן');
  await tap(page, 'nav-scores');
  await expect(page.getByTestId('score-row')).toHaveCount(3);
  await expect(page.getByTestId('score-mine')).toHaveCount(0);
  // a free name: the row moves to it (the old one is removed), and the note goes
  await page.evaluate(() => (window as any).__butz.go({ name: 'parent' }));
  await page.getByTestId('board-name').fill('נועה');
  await expect(page.getByTestId('board-free')).toBeVisible();
  await expect.poll(() => wrote('noa', 'DELETE').length, { timeout: 10_000 }).toBe(1);
  expect(fb.rows['נועה']).toMatchObject({ name: { stringValue: 'נועה' }, uid: { stringValue: 'me1' } });
  expect(fb.rows.noa).toBeUndefined();
  await page.evaluate(() => (window as any).__butz.go({ name: 'home' }));
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.getByTestId('name-taken')).toHaveCount(0);
  // the parent leaves the table: the row is removed, and the points are no button
  await page.evaluate(() => (window as any).__butz.go({ name: 'parent' }));
  await tap(page, 'board-toggle');
  await expect(page.getByTestId('board-on')).toHaveCount(0);
  await expect.poll(() => wrote('נועה', 'DELETE').length, { timeout: 10_000 }).toBe(1);
  expect(Object.keys(fb.rows).sort()).toEqual(['gal', 'דן']);
  await page.evaluate(() => (window as any).__butz.go({ name: 'home' }));
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.getByTestId('nav-scores')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('top scores: at setup a name that another player has is refused, a free one starts the game; a child with no points yet has no row', async ({ page }) => {
  const errors = trackErrors(page);
  const fb = await fakeFirebase(page, { 'דן': scoreRow('דן', 'other1', 50) });
  await page.addInitScript(FAKE_SPEECH);
  await page.goto('/');
  await tap(page, 'gender-boy');
  await page.getByTestId('name').fill('דן');
  await tap(page, 'start');
  await expect(page.getByTestId('setup-name-taken')).toBeVisible();
  await expect(page.getByTestId('setup-details')).toBeVisible();
  await page.getByTestId('name').fill('גל');
  await expect(page.getByTestId('setup-name-taken')).toHaveCount(0);
  await tap(page, 'start');
  await expect(page.getByTestId('placement-intro')).toBeVisible();
  await page.waitForTimeout(3000);
  expect(fb.calls.filter((c) => c.method === 'PATCH')).toEqual([]);
  expect(errors).toEqual([]);
});

test('parents area: the child\'s name can be changed; the row in the table moves with it, a taken name is refused, and a nickname in the table stays', async ({ page }) => {
  const errors = trackErrors(page);
  const fb = await fakeFirebase(page, { 'דן': scoreRow('דן', 'other1', 50) });
  await seeded(page);
  await expect.poll(() => !!fb.rows.noa, { timeout: 10_000 }).toBe(true);
  const parent = () => page.evaluate(() => (window as any).__butz.go({ name: 'parent' }));
  const childName = () => page.evaluate(() => (window as any).__butz.getState().profiles[0].name as string);
  await parent();
  await expect(page.getByTestId('child-name')).toHaveValue('Noa');
  // another player's name: refused, nothing changes
  await page.getByTestId('child-name').fill('דן');
  await tap(page, 'child-name-save');
  await expect(page.getByTestId('child-name-taken')).toBeVisible();
  expect(await childName()).toBe('Noa');
  // an empty name is never saved
  await page.getByTestId('child-name').fill('  ');
  await page.getByTestId('child-name').press('Enter');
  expect(await childName()).toBe('Noa');
  // a free one: the child's name, the table's name and the row all change; the progress stays
  await page.getByTestId('child-name').fill('מיה');
  await tap(page, 'child-name-save');
  await expect(page.getByTestId('child-name-saved')).toBeVisible();
  await expect(page.getByTestId('board-name')).toHaveValue('מיה');
  await expect.poll(() => Object.keys(fb.rows).sort(), { timeout: 10_000 }).toEqual(['דן', 'מיה'].sort());
  await page.evaluate(() => (window as any).__butz.go({ name: 'home' }));
  await expect(page.getByTestId('avatar')).toHaveAttribute('aria-label', 'מיה');
  expect(await page.evaluate(() => (window as any).__butz.getState().profiles[0].pets.points)).toBe(12);
  // a nickname in the table is kept when the child's name changes
  await parent();
  await page.getByTestId('board-name').fill('כוכב');
  await expect.poll(() => !!fb.rows['כוכב'], { timeout: 10_000 }).toBe(true);
  await page.getByTestId('child-name').fill('נועה');
  await tap(page, 'child-name-save');
  await expect(page.getByTestId('child-name-saved')).toBeVisible();
  await expect(page.getByTestId('board-name')).toHaveValue('כוכב');
  expect(await childName()).toBe('נועה');
  expect(fb.rows['נועה']).toBeUndefined();
  // kept after the app is opened again
  await page.waitForTimeout(1000);
  await page.reload();
  await expect(page.getByTestId('avatar')).toHaveAttribute('aria-label', 'נועה');
  expect(errors).toEqual([]);
});
