/* The app's language (the English version, owner 3 Dec 2026): Hebrew by default, English when a parent chooses it.
   `P` is the language's pack (games, items, child-facing lines), `T` the screens' own labels. setLang also turns the
   layout (right-to-left or left-to-right), the reading font and the voice; App re-mounts the screens when the
   language changes, so every screen reads the new values. */
import { PACKS, type Lang, type Pack } from '../engine/pack';
import { setDirection } from './theme';
import { setSpeechLang } from '../services/speech';

const HE = {
  explain: 'הסבר', listen: 'הקשבה', close: 'סגירה', back: 'חזרה', hint: 'רמז', card: 'קלף',
  games: 'מִשְׂחָקִים', game: 'מִשְׂחָק', toGame: 'לַמִּשְׂחָק!', tryIt: 'נְנַסֶּה!', next: 'מַמְשִׁיכִים', more: 'עוֹד!', gotIt: 'הֵבַנְתִּי',
  readIt: 'קָרָאתִי!', toStory: 'לַסִּפּוּר', backToGame: 'חֲזָרָה', jump: 'קְפֹץ!',
  script: { print: '🔤 דְּפוּס', cursive: '✍️ כְּתָב', upper: '🔠 ABC', lower: '🔡 abc' },
  parents: 'בקרת הורים',
  silverCoins: 'מטבעות כסף', goldCoins: 'מטבעות זהב',
  noVoice: (butz: string) => `🔈 להורים: לא נמצא במכשיר קול עברי, ולכן ${butz} לא יכול לדבר. ` +
    'iPhone/iPad: הגדרות ← נגישות ← תוכן מוקרא ← קולות ← עברית. ' +
    'Android (גם Xiaomi): הגדרות ← חיפוש "טקסט לדיבור" ← מנוע מועדף: Google ← התקנת קול עברית. במחשב: פתחו ב-Edge.',
  gateTitle: '🔒 בקרת הורים', gateSub: 'כדי להיכנס, פתרו את התרגיל',
  today: 'היום', min: 'דק׳', week: 'השבוע', hints: (n: number) => `💡 ${n} רמזים`, example: 'צפה בדוגמה',
  status: {
    good: ['מצליח', 'מצליחה'], ok: ['מתרגל', 'מתרגלת'], hard: ['מתקשה', 'מתקשה'], new: ['רק התחיל', 'רק התחילה'], none: ['עוד לא שיחק', 'עוד לא שיחקה'],
  } as Record<'good' | 'ok' | 'hard' | 'new' | 'none', [string, string]>,
  doingIn: (word: string, n: number) => `${word} ב־${n}`,
  days: ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'],
  legend: '🟢 מצליח · 🟡 מתרגל · 🔴 מתקשה · 🔵 רק התחיל · ●●○ הרמה במשחק · 💡 תשובה עם רמז נחשבת כלא הצלחה',
  levelOf: (l: number, max: number) => `רמה ${l} מתוך ${max}`,
  previewNote: '👀 דוגמה ברמה הנוכחית. אפשר לנסות; שום דבר לא נשמר.', noExample: 'אין דוגמה כרגע', anotherExample: 'דוגמה נוספת',
  language: 'שפת המשחק', languageNote: 'מטבעות הכסף והזהב, הנקודות וחיות המחמד משותפים לשתי השפות. ההתקדמות נשמרת לכל שפה בנפרד.',
  lock: 'נעילה', locked: '🔒 נעול', open: '🔓 פתוח', lockNote: 'משחק נעול לא מופיע ברשימת המשחקים. משחק אחד לפחות נשאר פתוח.',
};
for (const [k, v] of Object.entries(HE)) if (typeof v === 'string') (HE as Record<string, unknown>)[k] = v.normalize('NFC');
HE.script = { print: HE.script.print.normalize('NFC'), cursive: HE.script.cursive.normalize('NFC'), upper: HE.script.upper, lower: HE.script.lower };

const EN: typeof HE = {
  explain: 'Explain', listen: 'Listen', close: 'Close', back: 'Back', hint: 'Hint', card: 'Card',
  games: 'Games', game: 'Play', toGame: 'Let\'s play!', tryIt: 'Let\'s try!', next: 'Next', more: 'More!', gotIt: 'Got it',
  readIt: 'I read it!', toStory: 'Story', backToGame: 'Back', jump: 'Jump!',
  script: HE.script,
  parents: 'Parent control',
  silverCoins: 'silver coins', goldCoins: 'gold coins',
  noVoice: (butz: string) => `🔈 For parents: there is no English voice on this device, so ${butz} cannot talk. ` +
    'iPhone/iPad: Settings → Accessibility → Spoken Content → Voices → English. ' +
    'Android (Xiaomi too): Settings → search "Text-to-speech" → preferred engine: Google → install an English voice. On a computer: open the app in Edge.',
  gateTitle: '🔒 Parent control', gateSub: 'To come in, solve this',
  today: 'Today', min: 'min', week: 'This week', hints: (n: number) => `💡 ${n} hints`, example: 'See an example',
  status: { good: ['doing well', 'doing well'], ok: ['practising', 'practising'], hard: ['finding it hard', 'finding it hard'], new: ['just started', 'just started'], none: ['not played yet', 'not played yet'] },
  doingIn: (word: string, n: number) => `${word}: ${n}`,
  days: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
  legend: '🟢 doing well · 🟡 practising · 🔴 finding it hard · 🔵 just started · ●●○ level in the game · 💡 an answer with a hint counts as not right',
  levelOf: (l: number, max: number) => `level ${l} of ${max}`,
  previewNote: '👀 An example at the current level. You can try it; nothing is saved.', noExample: 'No example right now', anotherExample: 'Another example',
  language: 'Game language', languageNote: 'Silver and gold coins, points and pets are shared by both languages. Progress is kept for each language.',
  lock: 'Lock', locked: '🔒 Locked', open: '🔓 Open', lockNote: 'A locked game is not in the games list. At least one game stays open.',
};

export let LANG: Lang = 'he';
export let T: typeof HE = HE;
export let P: Pack = PACKS.he;

export function setLang(lang: Lang): void {
  LANG = lang;
  T = lang === 'en' ? EN : HE;
  P = PACKS[lang];
  setDirection(lang);
  setSpeechLang(lang);
}
