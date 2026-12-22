/* Child-facing spoken/printed phrases (SPEC §8.4, §11.1). One place for the mascot's name and every gendered line, so the
   content validator can lint their nikud. Gendered entries are [boy, girl]. Pure TypeScript. */
import { nfc } from './hebrew.ts';

export type Gender = 'boy' | 'girl';
export type G2 = string | readonly [string, string];

/** The mascot is בּוּץ with SHURUK (Butz), never בּוֹץ (botz = mud). Displayed pointed; spoken through a spelling that
    Hebrew TTS engines cannot turn into "botz" (they often ignore nikud on a familiar word). */
export const BUTZ = nfc('בּוּץ');
export const BUTZ_SAY = nfc('בּוּטְס');
export const APP_NAME = nfc('קוֹרְאִים עִם בּוּץ');

// Every spoken mention of the name goes through BUTZ_SAY (whole word only, so בּוּץ inside another word is untouched).
const NAME = new RegExp(`(^|[^\u0591-\u05C7\u05D0-\u05EA])${BUTZ}(?=$|[^\u0591-\u05C7\u05D0-\u05EA])`, 'g');
/** The exact text handed to a voice (device TTS or the audio generator) for a spoken line. */
export const speakable = (text: string): string => text.normalize('NFC').replace(NAME, `$1${BUTZ_SAY}`);

/** Funny things Butz says when tapped on Home (instead of the instructions, at random), each with its own move. */
export type Trick =
  | 'spin' | 'shake' | 'fly' | 'peek' | 'sway' | 'stomp' | 'grab' | 'puff' | 'tiny' | 'flap' | 'melt' | 'jump' | 'faint' | 'dreamy' | 'reach'
  | 'look' | 'hug';
export const BUTZ_FUN: { text: string; rate?: number; trick: Trick }[] = [
  { text: nfc('אֲנִי בּוּץ!'), trick: 'spin' },
  { text: nfc('בּוּץ!'), trick: 'shake' },
  // "בּוּוּוּוּץ!": the name said very slowly (TTS cannot read a stretched spelling), while he flies up
  { text: nfc('בּוּץ!'), rate: 0.3, trick: 'fly' },
];

/** What Butz says when tapped next to the carton of baby pets on Home (owner, 2 Dec 2026), at random, each line with its
    own funny move. */
export const BUTZ_BABIES: { text: string; trick: Trick }[] = [
  { text: nfc('יֵשׁ פֹּה בֵּייבִּי!'), trick: 'peek' },
  { text: nfc('אוֹי, אֵיזֶה חָמוּד!'), trick: 'sway' },
  { text: nfc('זֶה שֶׁלִּי! שֶׁלִּי!'), trick: 'stomp' },
  { text: nfc('תְּנוּ לִי גּוּר!'), trick: 'grab' },
  { text: nfc('אֲנִי מִתְפּוֹצֵץ מֵחֲמִידוּת!'), trick: 'puff' },
  { text: nfc('כַּמָּה קְטַנְטַנִּים!'), trick: 'tiny' },
  { text: nfc('בּוֹאוּ אֵלַי, פִּיצְקִים!'), trick: 'flap' },
  { text: nfc('הַלֵּב שֶׁלִּי נָמֵס!'), trick: 'melt' },
  { text: nfc('אֲנִי רוֹצֶה אֶחָד!'), trick: 'jump' },
  { text: nfc('דַּי, אֲנִי נָמֵס!'), trick: 'faint' },
  { text: nfc('אֵיזֶה פִּיצְפּוּנִים!'), trick: 'shake' },
  { text: nfc('אֲנִי מְאֹהָב!'), trick: 'dreamy' },
  { text: nfc('אֶפְשָׁר לְלַטֵּף?!'), trick: 'reach' },
  { text: nfc('אֲנִי לֹא עוֹמֵד בָּזֶה!'), trick: 'spin' },
  { text: nfc('מִי הַכִּי מָתוֹק פֹּה?'), trick: 'look' },
  { text: nfc('בָּא לִי לְחַבֵּק!'), trick: 'hug' },
  { text: nfc('אֵיזֶה בּוּבּוֹנִים!'), trick: 'fly' },
];
/** His name called at the end of every other line ("בּוּץץץץ!"): said very slowly, as TTS cannot read a stretched spelling. */
export const BUTZ_CALLS: { text: string; rate: number }[] = [{ text: nfc('בּוּץ!'), rate: 0.3 }, { text: nfc('אֲנִי בּוּץ!'), rate: 0.45 }];

export const g = (v: G2, gender: Gender | undefined): string => nfc(typeof v === 'string' ? v : v[gender === 'girl' ? 1 : 0]);

export const PRAISE: G2[] = [
  'יֹפִי!', 'כָּל הַכָּבוֹד!', 'מְצֻיָּן!', 'נֶהְדָּר!', 'וָואו!', 'בְּדִיּוּק!', 'סוּפֶּר!',
  ['אַלּוּף!', 'אַלּוּפָה!'], ['קוֹרֵא מְצֻיָּן!', 'קוֹרֵאת מְצֻיֶּנֶת!'],
];
export const TRY: G2[] = [
  'כִּמְעַט! נְנַסֶּה שׁוּב?', 'נַקְשִׁיב שׁוּב…', 'לֹא נוֹרָא, עוֹד פַּעַם!',
  ['נַסֵּה שׁוּב, אַתָּה יָכוֹל!', 'נַסִּי שׁוּב, אַתְּ יְכוֹלָה!'],
];
export const MODEL = 'הִנֵּה, זֶה כָּאן!';
export const DONE: G2[] = ['כָּל הַכָּבוֹד! סִיַּמְנוּ!', 'אֵיזֶה יֹפִי! הִצְלַחְנוּ!', ['סִיַּמְתָּ! אַלּוּף!', 'סִיַּמְתְּ! אַלּוּפָה!']];

export const SAY = {
  homeHelp: [
    'שָׁלוֹם! אֲנִי בּוּץ. גַּע בַּכַּפְתּוֹר הַיָּרֹק כְּדֵי לְשַׂחֵק וְלִלְמֹד לִקְרֹא. עַל כָּל מִשְׂחָק תְּקַבֵּל מַטְבְּעוֹת כֶּסֶף, וְעַל מִשְׂחָק בְּלִי טָעוּת גַּם נְקֻדָּה. בְּמַטְבְּעוֹת הַכֶּסֶף קוֹנִים אֹכֶל וְצַעֲצוּעִים לְחַיּוֹת הַמַּחְמָד, וּבַנְּקֻדּוֹת נִפְתָּחוֹת בֵּיצִים חֲדָשׁוֹת! עַל סִפּוּר בְּלִי אַף טָעוּת תְּקַבֵּל גַּם מַטְבֵּעַ זָהָב, לְחַיּוֹת הַזָּהָב!',
    'שָׁלוֹם! אֲנִי בּוּץ. גְּעִי בַּכַּפְתּוֹר הַיָּרֹק כְּדֵי לְשַׂחֵק וְלִלְמֹד לִקְרֹא. עַל כָּל מִשְׂחָק תְּקַבְּלִי מַטְבְּעוֹת כֶּסֶף, וְעַל מִשְׂחָק בְּלִי טָעוּת גַּם נְקֻדָּה. בְּמַטְבְּעוֹת הַכֶּסֶף קוֹנִים אֹכֶל וְצַעֲצוּעִים לְחַיּוֹת הַמַּחְמָד, וּבַנְּקֻדּוֹת נִפְתָּחוֹת בֵּיצִים חֲדָשׁוֹת! עַל סִפּוּר בְּלִי אַף טָעוּת תְּקַבְּלִי גַּם מַטְבֵּעַ זָהָב, לְחַיּוֹת הַזָּהָב!',
  ] as G2,
  notebooksHelp: [
    'כָּאן הַמַּחְבָּרוֹת שֶׁלְּךָ. כְּשֶׁיֵּשׁ לְךָ מַסְפִּיק מַטְבְּעוֹת כֶּסֶף, גַּע בַּמַּעֲטָפָה וְקַבֵּל מַדְבֵּקָה חֲדָשָׁה! גַּע בְּמַדְבֵּקָה, וְהִיא תִּקְפֹּץ. מַחְבֶּרֶת עִם מַנְעוּל קוֹנִים בְּמַטְבְּעוֹת כֶּסֶף: גַּע בָּהּ!',
    'כָּאן הַמַּחְבָּרוֹת שֶׁלָּךְ. כְּשֶׁיֵּשׁ לָךְ מַסְפִּיק מַטְבְּעוֹת כֶּסֶף, גְּעִי בַּמַּעֲטָפָה וְקַבְּלִי מַדְבֵּקָה חֲדָשָׁה! גְּעִי בְּמַדְבֵּקָה, וְהִיא תִּקְפֹּץ. מַחְבֶּרֶת עִם מַנְעוּל קוֹנִים בְּמַטְבְּעוֹת כֶּסֶף: גְּעִי בָּהּ!',
  ] as G2,
  placementHelp: [
    'שָׁלוֹם! אֲנִי בּוּץ, הַיַּנְשׁוּף. בּוֹא נְשַׂחֵק כַּמָּה מִשְׂחָקִים קְטַנִּים, כְּדֵי שֶׁאֵדַע מֵאֵיפֹה לְהַתְחִיל!',
    'שָׁלוֹם! אֲנִי בּוּץ, הַיַּנְשׁוּף. בּוֹאִי נְשַׂחֵק כַּמָּה מִשְׂחָקִים קְטַנִּים, כְּדֵי שֶׁאֵדַע מֵאֵיפֹה לְהַתְחִיל!',
  ] as G2,
  placementDone: [
    'כָּל הַכָּבוֹד! עַכְשָׁיו אֲנִי יוֹדֵעַ מֵאֵיפֹה לְהַתְחִיל. קִבַּלְתָּ עֶשֶׂר מַטְבְּעוֹת כֶּסֶף!',
    'כָּל הַכָּבוֹד! עַכְשָׁיו אֲנִי יוֹדֵעַ מֵאֵיפֹה לְהַתְחִיל. קִבַּלְתְּ עֶשֶׂר מַטְבְּעוֹת כֶּסֶף!',
  ] as G2,
  placementOk: 'יֹפִי!' as G2,
  placementNext: 'תּוֹדָה! נַמְשִׁיךְ.' as G2,
  sessionEnd: 'אֵיזוֹ הַרְפַּתְקָה! כָּל הַכָּבוֹד!' as G2,
  sessionEndEarly: 'עָבַדְנוּ קָשֶׁה הַיּוֹם! מַגִּיעַ לָנוּ לָנוּחַ.' as G2,
  sessionEndHelp: [
    'כָּל מִשְׂחָק נוֹתֵן מַטְבְּעוֹת כֶּסֶף, וּמִשְׂחָק בְּלִי טָעוּת נוֹתֵן גַּם נְקֻדָּה. בְּמַטְבְּעוֹת הַכֶּסֶף קוֹנִים אֹכֶל וְצַעֲצוּעִים לְחַיּוֹת הַמַּחְמָד. בַּלַּשׁ הַסִּפּוּרִים אוֹ פָּאזֶל הַסִּפּוּר בְּלִי אַף טָעוּת נוֹתְנִים גַּם מַטְבֵּעַ זָהָב, לְחַיּוֹת הַזָּהָב. גַּע בְּעוֹד כְּדֵי לְהַמְשִׁיךְ לְשַׂחֵק!',
    'כָּל מִשְׂחָק נוֹתֵן מַטְבְּעוֹת כֶּסֶף, וּמִשְׂחָק בְּלִי טָעוּת נוֹתֵן גַּם נְקֻדָּה. בְּמַטְבְּעוֹת הַכֶּסֶף קוֹנִים אֹכֶל וְצַעֲצוּעִים לְחַיּוֹת הַמַּחְמָד. בַּלַּשׁ הַסִּפּוּרִים אוֹ פָּאזֶל הַסִּפּוּר בְּלִי אַף טָעוּת נוֹתְנִים גַּם מַטְבֵּעַ זָהָב, לְחַיּוֹת הַזָּהָב. גְּעִי בְּעוֹד כְּדֵי לְהַמְשִׁיךְ לְשַׂחֵק!',
  ] as G2,
  newSticker: 'וָואו! מַדְבֵּקָה חֲדָשָׁה!' as G2,
  shinySticker: 'וָואו! מַדְבֵּקָה נוֹצֶצֶת!' as G2,
  // a game that gave nothing (owner, 7 Dec 2026): no reason given, only this
  niceTry: ['נִסָּיוֹן יָפֶה! בּוֹא נְשַׂחֵק שׁוּב.', 'נִסָּיוֹן יָפֶה! בּוֹאִי נְשַׂחֵק שׁוּב.'] as G2,
  // three story games left before their end, in a row: the next game won gives nothing (owner, 5 Dec 2026)
  quitWarn: ['יָצָאתָ בְּאֶמְצַע סִפּוּר שָׁלֹשׁ פְּעָמִים בְּרֶצֶף. לָכֵן בַּמִּשְׂחָק הַבָּא שֶׁתַּצְלִיחַ לֹא תְּקַבֵּל כְּלוּם: לֹא מַטְבְּעוֹת וְלֹא נְקֻדּוֹת.', 'יָצָאת בְּאֶמְצַע סִפּוּר שָׁלֹשׁ פְּעָמִים בְּרֶצֶף. לָכֵן בַּמִּשְׂחָק הַבָּא שֶׁתַּצְלִיחִי לֹא תְּקַבְּלִי כְּלוּם: לֹא מַטְבְּעוֹת וְלֹא נְקֻדּוֹת.'] as G2,
  prizeLost: ['הַפַּעַם בְּלִי מַטְבְּעוֹת וּבְלִי נְקֻדּוֹת, כִּי יָצָאתָ בְּאֶמְצַע סִפּוּר שָׁלֹשׁ פְּעָמִים.', 'הַפַּעַם בְּלִי מַטְבְּעוֹת וּבְלִי נְקֻדּוֹת, כִּי יָצָאת בְּאֶמְצַע סִפּוּר שָׁלֹשׁ פְּעָמִים.'] as G2,
  notebookDone: ['הִשְׁלַמְתָּ אֶת כָּל הַמַּחְבֶּרֶת! הִנֵּה גָּבִיעַ זָהָב!', 'הִשְׁלַמְתְּ אֶת כָּל הַמַּחְבֶּרֶת! הִנֵּה גָּבִיעַ זָהָב!'] as G2,
  allFull: 'כָּל הַמַּחְבָּרוֹת מְלֵאוֹת! אֶפְשָׁר לִקְנוֹת מַחְבֶּרֶת חֲדָשָׁה.' as G2,
  newNotebook: 'מַחְבֶּרֶת חֲדָשָׁה! יֵשׁ!' as G2,
  locked: 'עוֹד מְעַט נַגִּיעַ לְכָאן!' as G2,
  echoTurn: ['עַכְשָׁיו תּוֹרְךָ! קְרָא כְּמוֹ בּוּץ.', 'עַכְשָׁיו תּוֹרֵךְ! קִרְאִי כְּמוֹ בּוּץ.'] as G2,
  oneMore: ['צָרִיךְ עוֹד מַטְבֵּעַ אֶחָד. בּוֹא נְשַׂחֵק!', 'צָרִיךְ עוֹד מַטְבֵּעַ אֶחָד. בּוֹאִי נְשַׂחֵק!'] as G2,
  moreStars: ['צָרִיךְ עוֹד # מַטְבְּעוֹת. בּוֹא נְשַׂחֵק!', 'צָרִיךְ עוֹד # מַטְבְּעוֹת. בּוֹאִי נְשַׂחֵק!'] as G2,
  notebooks: 'הַמַּחְבָּרוֹת שֶׁלִּי' as G2,
  map: 'מַפָּה' as G2,
  // the top scores table (owner, 22 Dec 2026): its title, what 👂 says there, and the line shown without a network
  scores: 'טַבְלַת הַשִּׂיאִים' as G2,
  scoresHelp: 'אֵלֶּה הַיְּלָדִים עִם הֲכִי הַרְבֵּה נְקֻדּוֹת. מִשְׂחָק בְּלִי טָעוּת נוֹתֵן נְקֻדָּה!' as G2,
  scoresOffline: 'אֵין אִינְטֶרְנֶט' as G2,
};

export const needMore = (n: number, gender: Gender | undefined): string =>
  n === 1 ? g(SAY.oneMore, gender) : g(SAY.moreStars, gender).replace('#', String(n));

/** Every phrase in both genders (for the nikud lint). */
export function allPhrases(): string[] {
  const all: G2[] = [MODEL, ...PRAISE, ...TRY, ...DONE, ...Object.values(SAY), APP_NAME, BUTZ, ...BUTZ_FUN.map((f) => f.text), ...BUTZ_BABIES.map((f) => f.text)];
  return all.flatMap((v) => (typeof v === 'string' ? [nfc(v)] : [nfc(v[0]), nfc(v[1])]));
}
