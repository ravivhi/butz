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
  noVoice: (butz: string) => `🔈 להורים: לא נמצא במכשיר קול עברי שעובד, ולכן ${butz} לא יכול לדבר. ` +
    'Android (גם Xiaomi): הגדרות ← חיפוש "טקסט לדיבור" ← מנוע מועדף: Google ← שפה: עברית (אם צריך, התקינו את הקול העברי). ' +
    'אחר כך סגרו את Chrome לגמרי (או הפעילו מחדש את הטלפון) ופתחו שוב את האפליקציה. ' +
    'אם האפליקציה נפתחת בדפדפן אחר (למשל Mi Browser), הגדירו את Chrome כדפדפן ברירת המחדל. ' +
    'iPhone/iPad: הגדרות ← נגישות ← תוכן מוקרא ← קולות ← עברית. במחשב: פתחו ב-Edge. בדיקת קול: בבקרת הורים.',
  noEngine: (butz: string) => `🔈 להורים: הדפדפן שבו האפליקציה נפתחת לא יודע לדבר, ולכן ${butz} לא יכול לדבר. ` +
    'בטלפון: הגדרות ← אפליקציות ← אפליקציות ברירת מחדל ← דפדפן ← Chrome, ואז פתחו שוב את האפליקציה.',
  voiceCheck: 'בדיקת קול', voiceTest: 'בדיקה', voiceHeard: '✅ המכשיר התחיל לדבר. לא שמעתם? הגבירו את עוצמת הקול.', voiceSilent: '❌ המכשיר לא דיבר.',
  voiceLabels: { browser: 'דפדפן', voices: 'קולות', chosen: 'קול נבחר', log: 'מה קרה' },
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
  childName: 'שם הילד/ה', save: 'שמירה', nameSaved: '✓ השם נשמר',
  boardTaken: '✗ השם תפוס: בחרו שם אחר', boardFree: '✓ השם פנוי', boardNoName: 'בלי שם אין שורה בטבלה',
  nameTaken: (name: string) => `🏆 להורים: השם "${name}" כבר תפוס בטבלת השיאים, ולכן הנקודות לא מופיעות בה. אפשר לבחור שם אחר בבקרת הורים.`,
  setupTaken: 'השם הזה כבר תפוס בטבלת השיאים. בחרו שם אחר.',
  board: 'טבלת השיאים', boardName: 'השם בטבלה (אפשר כינוי; כל שם שייך לשחקן אחד)', boardJoin: 'הצטרפות', boardLeave: 'יציאה מהטבלה', boardOn: '✓ בטבלה',
  boardNote: 'השם שכאן, הדמות והנקודות 🏆 נשמרים בשרת (Google Firebase) ומוצגים לילדים אחרים שבטבלה, מהנקודה הראשונה. '
    + 'לחיצה על הנקודות 🏆 במסך הבית פותחת את עשרת הראשונים. יציאה מהטבלה מוחקת את השורה מהשרת, ושום דבר לא נשלח עוד.',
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
  noVoice: (butz: string) => `🔈 For parents: there is no working English voice on this device, so ${butz} cannot talk. ` +
    'Android (Xiaomi too): Settings → search "Text-to-speech" → preferred engine: Google → language: English (install the voice if needed). ' +
    'Then close Chrome completely (or restart the phone) and open the app again. ' +
    'If the app opens in another browser (for example Mi Browser), make Chrome the default browser. ' +
    'iPhone/iPad: Settings → Accessibility → Spoken Content → Voices → English. On a computer: open the app in Edge. Voice check: in Parent control.',
  noEngine: (butz: string) => `🔈 For parents: the browser this app opens in cannot speak, so ${butz} cannot talk. ` +
    'On the phone: Settings → Apps → Default apps → Browser → Chrome, then open the app again.',
  voiceCheck: 'Voice check', voiceTest: 'Test', voiceHeard: '✅ The device started speaking. Heard nothing? Turn the volume up.', voiceSilent: '❌ The device did not speak.',
  voiceLabels: { browser: 'Browser', voices: 'Voices', chosen: 'Chosen voice', log: 'What happened' },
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
  childName: 'Child\'s name', save: 'Save', nameSaved: '✓ The name is saved',
  boardTaken: '✗ This name is taken: choose another', boardFree: '✓ The name is free', boardNoName: 'Without a name there is no row in the table',
  nameTaken: (name: string) => `🏆 For parents: the name "${name}" is already taken in the top scores table, so the points do not show there. You can choose another name in Parent control.`,
  setupTaken: 'This name is already taken in the top scores table. Choose another.',
  board: 'Top scores table', boardName: 'Name in the table (a nickname is fine; each name belongs to one player)', boardJoin: 'Join', boardLeave: 'Leave the table', boardOn: '✓ In the table',
  boardNote: 'The name here, the friend picture and the points 🏆 are kept on a server (Google Firebase) and shown to the other children in the table, from the first point. '
    + 'A tap on the points 🏆 on the home screen opens the top ten. Leaving the table deletes the row from the server, and nothing more is sent.',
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
