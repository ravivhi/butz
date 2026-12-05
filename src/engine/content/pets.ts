/* The pets (חַיּוֹת הַמַּחְמָד): 13 collectible pets and 3 golden ones (bought with gold coins), each with its egg, favourite food and favourite toy, and the short
   lines of the pets area. Art: assets/pets/{egg,pet,food,toy}-<id>.png, cut from docs/pets/board.png by
   scripts/cut-pets.py (a new pet: docs/pets/HOW-TO-MAKE-PETS.md). The pets area is silent and uses as few words as possible (request of 1 Dec 2026): one or
   two words per button, no text during an animation, never hunger, sadness or "must". Lines said to the child are
   [boy, girl]; lines that depend on the pet's gender come as { m, f }. Pure TypeScript. */
import type { G2 } from '../phrases.ts';

/** Tap reactions (never the same twice in a row). */
export type TapMove = 'jump' | 'spin' | 'dance' | 'tumble' | 'flip' | 'float' | 'wiggle' | 'squish';
/** What the favourite toy does when the child plays with it. */
export type ToyMove = 'bubbles' | 'roll' | 'jumpOver' | 'open' | 'fly' | 'bounce' | 'swing' | 'stars' | 'bob' | 'toss' | 'ride' | 'notes';

export interface PetInfo {
  id: string;
  name: string;
  gender: 'm' | 'f';
  food: string;
  toy: string;
  /** soft background colour of the pet's world */
  color: string;
  /** its little surprises (emoji, or 'bubble' for a drawn soap bubble) */
  spark: string[];
  taps: TapMove[];
  toyMove: ToyMove;
  /** a golden pet (owner, 5 Dec 2026): its egg's price in gold coins (its eggs open one after another, not by points) */
  gold?: number;
}

const LIST: PetInfo[] = [
  { id: 'bobo', name: 'בּוֹבּוֹ', gender: 'm', food: 'פֵּרוֹת קֶסֶם', toy: 'מַפְרִיחַ בּוּעוֹת', color: '#E4D7FF', spark: ['✨', '💜'], taps: ['jump', 'spin', 'tumble'], toyMove: 'bubbles' },
  { id: 'mimi', name: 'מִימִי', gender: 'f', food: 'עוּגַת גֶּזֶר', toy: 'כַּדּוּר צֶמֶר', color: '#FFDDEB', spark: ['💗'], taps: ['jump', 'wiggle', 'spin'], toyMove: 'roll' },
  { id: 'pingo', name: 'פִּינְגּוֹ', gender: 'm', food: 'גְּלִידָה', toy: 'כַּדּוּר שֶׁלֶג', color: '#D8EAFF', spark: ['❄️'], taps: ['tumble', 'wiggle', 'dance'], toyMove: 'jumpOver' },
  { id: 'fifi', name: 'פִיפִי', gender: 'f', food: 'תַּפּוּחַ זָהָב', toy: 'תֵּבַת אוֹצָר', color: '#FFE3CC', spark: ['✨'], taps: ['flip', 'jump', 'spin'], toyMove: 'open' },
  { id: 'luna', name: 'לוּנָה', gender: 'f', food: 'עוּגִיּוֹת כּוֹכָבִים', toy: 'עֲפִיפוֹן קֶשֶׁת', color: '#FBE0FF', spark: ['🌈', '✨'], taps: ['spin', 'float', 'jump'], toyMove: 'fly' },
  { id: 'splash', name: 'סְפְּלָאשׁ', gender: 'm', food: 'שֵׁיק בּוּעוֹת', toy: 'כַּדּוּר מַיִם', color: '#D2F4FA', spark: ['bubble', '💧'], taps: ['float', 'dance', 'jump'], toyMove: 'bounce' },
  { id: 'sunny', name: 'סַאנִי', gender: 'm', food: 'פְּרִי הַשֶּׁמֶשׁ', toy: 'פַּעֲמוֹן זָהָב', color: '#FFEFC2', spark: ['🔥', '✨'], taps: ['spin', 'jump', 'dance'], toyMove: 'swing' },
  { id: 'twinkle', name: 'טְוִינְקֶל', gender: 'm', food: 'סֻכָּרִיַּת יָרֵחַ', toy: 'טֶלֶסְקוֹףּ', color: '#E2DCFF', spark: ['⭐', '✨'], taps: ['float', 'spin', 'flip'], toyMove: 'stars' },
  { id: 'bubbles', name: 'בּוּעוֹת', gender: 'f', food: 'סֻכָּרִיּוֹת גֶ׳לִי', toy: 'בַּרְוָז גּוּמִי', color: '#FFDFF0', spark: ['bubble'], taps: ['wiggle', 'float', 'dance'], toyMove: 'bob' },
  { id: 'coco', name: 'קוֹקוֹ', gender: 'm', food: 'עוּגִיּוֹת דְּבַשׁ', toy: 'כַּדּוּר דֻּבִּי', color: '#F3E1CF', spark: ['💛'], taps: ['dance', 'tumble', 'jump'], toyMove: 'toss' },
  { id: 'oliver', name: 'אוֹלִיבֶר', gender: 'm', food: 'קְרֶקֶרֵי כּוֹכָבִים', toy: 'טֶלֶסְקוֹףּ קְסָמִים', color: '#F1E4D6', spark: ['⭐'], taps: ['flip', 'jump', 'wiggle'], toyMove: 'stars' },
  { id: 'tiko', name: 'טִיקוֹ', gender: 'm', food: 'אֲבַטִּיחַ', toy: 'סְקֵיטְבּוֹרְד', color: '#DDF5DC', spark: ['🍃'], taps: ['squish', 'dance', 'spin'], toyMove: 'ride' },
  { id: 'fluffy', name: 'פְלַאפִי', gender: 'f', food: 'קַאפְּקֵיק תּוּת', toy: 'תֵּבַת נְגִינָה', color: '#FFF1DC', spark: ['💕'], taps: ['jump', 'wiggle', 'dance'], toyMove: 'notes' },
  // the golden pets: shiny gold versions of the bear, the unicorn and the dragon (scripts/gild-pets.py)
  { id: 'goldie', name: 'גּוֹלְדִּי', gender: 'f', food: 'עוּגִיּוֹת זָהָב', toy: 'כַּדּוּר זָהָב', color: '#FFF3C4', spark: ['✨', '💛'], taps: ['jump', 'spin', 'dance'], toyMove: 'toss', gold: 5 },
  { id: 'zohara', name: 'זָהֳרָה', gender: 'f', food: 'עוּגִיּוֹת נוֹצְצוֹת', toy: 'עֲפִיפוֹן זָהָב', color: '#FFF0CC', spark: ['✨', '🌟'], taps: ['spin', 'float', 'jump'], toyMove: 'fly', gold: 15 },
  { id: 'paz', name: 'פָּז', gender: 'm', food: 'פֵּרוֹת זָהָב', toy: 'בּוּעוֹת זָהָב', color: '#FFEBB8', spark: ['✨', '🌟'], taps: ['jump', 'spin', 'flip'], toyMove: 'bubbles', gold: 30 },
];

export const PETS: PetInfo[] = LIST.map((p) => ({ ...p, name: p.name.normalize('NFC'), food: p.food.normalize('NFC'), toy: p.toy.normalize('NFC') }));

/** The regular pets (their eggs open with points) and the golden ones (bought with gold coins, one after another). */
export const REGULAR = PETS.filter((p) => !p.gold);
export const GOLDEN = PETS.filter((p) => p.gold);

export const PET: Record<string, PetInfo> = Object.fromEntries(PETS.map((p) => [p.id, p]));

/** A line that depends on the pet's gender. */
export type ByPet<T> = { m: T; f: T };

/** Every line of the pets area (all printed, none spoken). */
export const PET_SAY = {
  home: 'חַיּוֹת הַמַּחְמָד',
  title: 'הַחַיּוֹת שֶׁלִּי',
  /** the four states of a pet in the collection (accessibility labels; the cards show 🥚 🐣 🐾 🔒) */
  egg: 'בֵּיצָה', hatching: 'בְּקִיעָה', mine: 'שֶׁלִּי', locked: 'נָעוּל',
  yourEgg: ['הַבֵּיצָה שֶׁלְּךָ!', 'הַבֵּיצָה שֶׁלָּךְ!'] as G2,
  letsHatch: 'בּוֹאוּ נִבְקַע!',
  hatch: 'לִבְקֹעַ!',
  cute: { m: 'אֵיזֶה חָמוּד!', f: 'אֵיזוֹ חֲמוּדָה!' } as ByPet<G2>,
  newFriend: { m: ['הֶחָבֵר הֶחָדָשׁ שֶׁלְּךָ!', 'הֶחָבֵר הֶחָדָשׁ שֶׁלָּךְ!'], f: ['הַחֲבֵרָה הַחֲדָשָׁה שֶׁלְּךָ!', 'הַחֲבֵרָה הַחֲדָשָׁה שֶׁלָּךְ!'] } as ByPet<G2>,
  letsGo: 'לְשַׂחֵק!',
  stages: { m: ['תִּינוֹק', 'צָעִיר', 'בּוֹגֵר'], f: ['תִּינוֹקֶת', 'צְעִירָה', 'בּוֹגֶרֶת'] } as ByPet<string[]>,
  almost: 'עוֹד קְצָת וּגְדֵלִים!',
  feed: 'לְהַאֲכִיל',
  play: 'לְשַׂחֵק',
  yum: ['יַאמִי!', 'טָעִים!'],
  eating: ['בְּתֵאָבוֹן!', 'יַאמִי!', 'עוֹד בִּיס!'],
  fun: ['אֵיזֶה כֵּיף!', 'שׁוּב!'],
  noStars: 'חֲסֵרִים מַטְבְּעוֹת',
  /** a golden egg: how to earn gold coins (shown when it is tapped) */
  goldEgg: ['בֵּיצַת זָהָב! קוֹנִים אוֹתָהּ בְּמַטְבְּעוֹת זָהָב. מַטְבֵּעַ זָהָב מְקַבְּלִים עַל בַּלַּשׁ הַסִּפּוּרִים אוֹ עַל פָּאזֶל הַסִּפּוּר בְּלִי אַף טָעוּת!', 'בֵּיצַת זָהָב! קוֹנִים אוֹתָהּ בְּמַטְבְּעוֹת זָהָב. מַטְבֵּעַ זָהָב מְקַבְּלִים עַל בַּלַּשׁ הַסִּפּוּרִים אוֹ עַל פָּאזֶל הַסִּפּוּר בְּלִי אַף טָעוּת!'] as G2,
  goldEggLocked: 'קֹדֶם בּוֹקְעִים אֶת בֵּיצַת הַזָּהָב שֶׁלִּפְנֶיהָ.',
  buy: 'לִקְנוֹת!',
  grew: ['גָּדַלְנוּ!', 'וָואו!'],
  big: { m: 'עַכְשָׁיו אֲנִי גָּדוֹל!', f: 'עַכְשָׁיו אֲנִי גְּדוֹלָה!' } as ByPet<G2>,
  yay: 'אֵיזֶה כֵּיף!',
  newEgg: 'בֵּיצָה חֲדָשָׁה!',
  newEggFriend: ['יֵשׁ לְךָ חָבֵר חָדָשׁ!', 'יֵשׁ לָךְ חָבֵר חָדָשׁ!'] as G2,
  see: 'לִרְאוֹת!',
  allStarsGone: 'כָּל הַמַּטְבְּעוֹת נִגְמְרוּ!',
  goOn: 'בּוֹאוּ נַמְשִׁיךְ!',
  nice: 'אֵיזֶה יֹפִי!',
  fancy: { m: 'אֵיזֶה יָפֶה!', f: 'אֵיזוֹ יָפָה!' } as ByPet<string>,
};

/** Every pet line in every form (for the nikud lint). */
export function allPetTexts(): string[] {
  const out: string[] = [];
  const add = (v: unknown): void => {
    if (typeof v === 'string') out.push(v.normalize('NFC'));
    else if (Array.isArray(v)) v.forEach(add);
    else if (v && typeof v === 'object') Object.values(v).forEach(add);
  };
  add(Object.values(PET_SAY));
  for (const p of PETS) add([p.name, p.food, p.toy]);
  return out;
}
