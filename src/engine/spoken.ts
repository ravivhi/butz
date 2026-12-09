/* Everything the app can say (SPEC R-T4): the input of the audio generator (scripts/make-audio.ts) and the parent's
   "recorded N of M" line. Keys are the exact NFC strings passed to say(); kind sets the speaking rate. Pure TS. */
import { LETTERS, VOWELS, VOWEL, SIGN, cvSay, nfc, textWords } from './hebrew.ts';
import { GAMES } from './curriculum.ts';
import { LONG_WORDS, WORDS } from './content/words.ts';
import { STORIES } from './content/texts.ts';
import { NOTEBOOKS } from './content/stickers.ts';
import { storySentences } from './content/stories.ts';
import { SCHEMAS, makeStory } from './content/storygen.ts';
import { DEMO_FEATURE, letterDemo, speakSyllable, vowelDemo } from './generators.ts';
import { BUTZ, SAY, allPhrases, g, needMore } from './phrases.ts';

export type SpokenKind = 'sound' | 'word' | 'talk';
export interface Spoken { text: string; kind: SpokenKind }

let cache: Spoken[] | null = null;

export function allSpokenTexts(): Spoken[] {
  if (cache) return cache;
  const out = new Map<string, SpokenKind>();
  const add = (kind: SpokenKind, ...xs: (string | undefined)[]) => {
    for (const x of xs) {
      const t = x ? nfc(x).trim() : '';
      if (t && !t.includes('#') && !out.has(t)) out.set(t, kind);
    }
  };
  // letter and vowel sounds, צירופים
  for (const l of LETTERS) {
    add('sound', l.say);
    add('talk', l.name, nfc(`${l.name}.`), nfc(`${l.name}. ${l.say}.`));
    add('talk', ...(letterDemo(l)?.lines ?? []));
  }
  for (const v of VOWELS) {
    add('sound', v.sayAlone);
    add('talk', v.name, ...VOWEL[v.id].signs.map((s) => SIGN[s].name));
    for (const l of LETTERS.filter((x) => !x.final && x.id !== 'vav')) {
      add('sound', cvSay(l.id, v.id));
      add('talk', ...(vowelDemo(v.id, l)?.lines ?? []));
    }
  }
  for (const d of Object.values(DEMO_FEATURE)) add('talk', ...(d?.lines ?? []));
  // words, syllables, memory-card prompts
  for (const w of WORDS) {
    add('word', w.say ?? w.text, w.text);
    add('sound', ...w.syl.map(speakSyllable));
    add('talk', ...LETTERS.filter((l) => l.id === w.firstLetter).map((l) => nfc(`${l.say}, כְּמוֹ ${w.text}`)));
  }
  for (const w of LONG_WORDS) {
    add('word', w.say ?? w.text);
    add('sound', ...w.syl.map(speakSyllable));
  }
  // stories: the child reads them (their sentences, titles and answers are never spoken); a tapped word and the question
  // (🔊) are
  for (const st of STORIES) {
    for (const q of st.questions) add('talk', q.q);
    for (const t of storySentences(st)) add('word', ...textWords(t));
  }
  // made-up stories (storygen.ts) are endless, but their words and questions come from lists: 100 of each plan and level
  // cover nearly all of them (the rest fall back to the device voice)
  for (const sc of SCHEMAS) for (const level of [1, 2, 3, 4, 5, 6, 7, 8] as const) for (let seed = 1; seed <= 100; seed++) {
    const gs = makeStory(sc, level, seed);
    for (const t of gs.paragraphs.flat()) add('word', ...textWords(t));
    for (const f of gs.facts) add('talk', f.q);
  }
  // game names and Butz's lines, both genders (v1.3: instructions are written, not spoken)
  for (const gm of GAMES) add('talk', gm.name);
  for (const n of NOTEBOOKS) add('talk', n.name);
  add('talk', ...allPhrases(), BUTZ);
  for (const gender of ['boy', 'girl'] as const) {
    for (let n = 1; n <= 45; n++) add('talk', needMore(n, gender));
  }
  cache = [...out].map(([text, kind]) => ({ text, kind }));
  return cache;
}
