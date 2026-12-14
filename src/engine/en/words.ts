/* English picture words (the English version, owner 3 Dec 2026): everyday things a child knows, one picture each,
   split into syllables (the Word Bakery's blocks). Lower case. Every emoji exists in Unicode 13 (validate.ts).
   Pure TypeScript. */
import { enUnits } from './letters.ts';
import { MORE_EN_WORD_ROWS } from './morewords.ts';
import { EXTRA_EN_WORD_ROWS } from './extrawords.ts';

export interface EnWord { id: string; text: string; syl: string[]; emoji: string; units: string[]; level: 'W1' | 'W2' | 'W3' }

const ROWS: [string, string][] = [
  // animals
  ['cat', '🐱'], ['dog', '🐶'], ['pig', '🐷'], ['cow', '🐮'], ['hen', '🐔'], ['fox', '🦊'], ['bat', '🦇'], ['bee', '🐝'],
  ['ant', '🐜'], ['owl', '🦉'], ['ox', '🐂'], ['ram', '🐏'], ['fish', '🐟'], ['frog', '🐸'], ['duck', '🦆'], ['bear', '🐻'],
  ['goat', '🐐'], ['sheep', '🐑'], ['horse', '🐴'], ['mouse', '🐭'], ['snake', '🐍'], ['crab', '🦀'], ['bird', '🐦'],
  ['shark', '🦈'], ['whale', '🐋'], ['snail', '🐌'], ['worm', '🪱'], ['deer', '🦌'], ['wolf', '🐺'], ['seal', '🦭'],
  ['chick', '🐤'], ['squid', '🦑'], ['skunk', '🦨'], ['sloth', '🦥'],
  ['li|on', '🦁'], ['rab|bit', '🐰'], ['mon|key', '🐵'], ['pan|da', '🐼'], ['ti|ger', '🐯'], ['ze|bra', '🦓'], ['cam|el', '🐫'],
  ['par|rot', '🦜'], ['tur|tle', '🐢'], ['spi|der', '🕷️'], ['hip|po', '🦛'], ['lla|ma', '🦙'], ['pen|guin', '🐧'],
  ['dol|phin', '🐬'], ['squir|rel', '🐿️'], ['bea|ver', '🦫'], ['bad|ger', '🦡'], ['pup|py', '🐕'], ['kit|ten', '🐈'],
  ['liz|ard', '🦎'], ['drag|on', '🐉'], ['ea|gle', '🦅'], ['pea|cock', '🦚'], ['gi|raffe', '🦒'], ['rhi|no', '🦏'],
  ['ot|ter', '🦦'], ['hedge|hog', '🦔'], ['rac|coon', '🦝'], ['mam|moth', '🦣'], ['bi|son', '🦬'], ['do|do', '🦤'],
  ['bee|tle', '🪲'], ['crick|et', '🦗'], ['oc|to|pus', '🐙'], ['ko|a|la', '🐨'], ['go|ril|la', '🦍'], ['fla|min|go', '🦩'],
  ['la|dy|bug', '🐞'], ['but|ter|fly', '🦋'], ['di|no|saur', '🦕'], ['kan|ga|roo', '🦘'], ['el|e|phant', '🐘'],
  ['al|li|ga|tor', '🐊'], ['cat|er|pil|lar', '🐛'],
  // food
  ['egg', '🥚'], ['nut', '🥜'], ['corn', '🌽'], ['cake', '🎂'], ['milk', '🥛'], ['bread', '🍞'], ['cheese', '🧀'], ['pear', '🍐'],
  ['grapes', '🍇'], ['peach', '🍑'], ['ice', '🧊'],
  ['ap|ple', '🍎'], ['lem|on', '🍋'], ['mel|on', '🍈'], ['cher|ry', '🍒'], ['car|rot', '🥕'], ['on|ion', '🧅'], ['pep|per', '🌶️'],
  ['man|go', '🥭'], ['cook|ie', '🍪'], ['can|dy', '🍬'], ['piz|za', '🍕'], ['do|nut', '🍩'], ['cup|cake', '🧁'], ['pop|corn', '🍿'],
  ['waf|fle', '🧇'], ['pret|zel', '🥨'], ['ba|con', '🥓'], ['but|ter', '🧈'], ['hon|ey', '🍯'], ['or|ange', '🍊'], ['ol|ive', '🫒'],
  ['ki|wi', '🥝'], ['sand|wich', '🥪'], ['hot|dog', '🌭'], ['ta|co', '🌮'], ['noo|dles', '🍜'], ['pump|kin', '🎃'],
  ['mush|room', '🍄'], ['ba|na|na', '🍌'], ['to|ma|to', '🍅'], ['po|ta|to', '🥔'], ['broc|co|li', '🥦'], ['co|co|nut', '🥥'],
  ['ham|bur|ger', '🍔'], ['spa|ghet|ti', '🍝'], ['lol|li|pop', '🍭'], ['straw|ber|ry', '🍓'], ['pine|ap|ple', '🍍'],
  ['av|o|ca|do', '🥑'], ['wa|ter|mel|on', '🍉'],
  // things
  ['hat', '🎩'], ['cap', '🧢'], ['sock', '🧦'], ['shoe', '👟'], ['dress', '👗'], ['coat', '🧥'], ['ring', '💍'], ['bed', '🛏️'],
  ['box', '📦'], ['bus', '🚌'], ['car', '🚗'], ['van', '🚐'], ['train', '🚆'], ['ship', '🚢'], ['boat', '⛵'], ['kite', '🪁'],
  ['ball', '⚽'], ['drum', '🥁'], ['bell', '🔔'], ['key', '🔑'], ['lock', '🔒'], ['book', '📖'], ['pen', '🖊️'], ['cup', '🥤'],
  ['gift', '🎁'], ['flag', '🚩'], ['map', '🗺️'], ['web', '🕸️'], ['sled', '🛷'], ['bike', '🚲'], ['plane', '✈️'], ['fork', '🍴'],
  ['spoon', '🥄'], ['bowl', '🥣'], ['dice', '🎲'], ['crown', '👑'], ['saw', '🪚'], ['axe', '🪓'], ['hook', '🪝'], ['broom', '🧹'],
  ['soap', '🧼'], ['sponge', '🧽'], ['glove', '🧤'], ['scarf', '🧣'], ['boot', '👢'], ['shirt', '👕'], ['jeans', '👖'],
  ['bag', '👜'], ['chair', '🪑'], ['door', '🚪'], ['clock', '⏰'], ['watch', '⌚'], ['phone', '📱'], ['log', '🪵'], ['tent', '⛺'],
  ['house', '🏠'], ['king', '🤴'], ['queen', '👸'], ['ghost', '👻'], ['gem', '💎'], ['yarn', '🧶'],
  ['ro|bot', '🤖'], ['rock|et', '🚀'], ['pen|cil', '✏️'], ['cray|on', '🖍️'], ['can|dle', '🕯️'], ['bas|ket', '🧺'],
  ['ted|dy', '🧸'], ['puz|zle', '🧩'], ['mag|net', '🧲'], ['lad|der', '🪜'], ['ham|mer', '🔨'], ['scis|sors', '✂️'],
  ['bal|loon', '🎈'], ['win|dow', '🪟'], ['tea|pot', '🫖'], ['bot|tle', '🍼'], ['tooth|brush', '🪥'], ['gui|tar', '🎸'],
  ['trum|pet', '🎺'], ['hel|met', '⛑️'], ['neck|tie', '👔'], ['glass|es', '👓'], ['lip|stick', '💄'], ['com|pass', '🧭'],
  ['lap|top', '💻'], ['trac|tor', '🚜'], ['tax|i', '🚕'], ['an|chor', '⚓'], ['ba|by', '👶'], ['nin|ja', '🥷'],
  ['joy|stick', '🕹️'], ['yo|yo', '🪀'], ['ze|ro', '0️⃣'], ['pi|an|o', '🎹'], ['vi|o|lin', '🎻'], ['u|ni|corn', '🦄'],
  ['um|brel|la', '☂️'], ['com|pu|ter', '🖥️'], ['tel|e|phone', '☎️'], ['cal|en|dar', '📅'], ['en|ve|lope', '✉️'],
  ['tel|e|scope', '🔭'], ['mi|cro|scope', '🔬'], ['am|bu|lance', '🚑'], ['hel|i|cop|ter', '🚁'], ['mo|tor|cy|cle', '🏍️'],
  // body and nature
  ['hand', '✋'], ['foot', '🦶'], ['nose', '👃'], ['eye', '👁️'], ['ear', '👂'], ['tooth', '🦷'], ['bone', '🦴'], ['leg', '🦵'],
  ['lips', '👄'], ['heart', '❤️'], ['sun', '☀️'], ['moon', '🌙'], ['star', '⭐'], ['tree', '🌳'], ['leaf', '🍃'], ['rose', '🌹'],
  ['rain', '🌧️'], ['snow', '❄️'], ['fire', '🔥'], ['wave', '🌊'], ['rock', '🪨'],
  ['rain|bow', '🌈'], ['snow|man', '⛄'], ['flow|er', '🌸'], ['tu|lip', '🌷'], ['cac|tus', '🌵'], ['is|land', '🏝️'],
  ['sun|flow|er', '🌻'], ['vol|ca|no', '🌋'], ['tor|na|do', '🌪️'],
];

const toWord = ([parts, emoji]: [string, string]): EnWord => {
  // a name of two or three words (morewords7-8.ts, extrawords13-16.ts) has spaces between its words, which also part syllables
  const syl = parts.split(/[| ]/);
  const text = parts.replace(/\|/g, '');
  return { id: 'en_' + text.replace(/ /g, '_'), text, syl, emoji, units: enUnits(text), level: syl.length === 1 ? 'W1' : syl.length === 2 ? 'W2' : 'W3' };
};

export const EN_WORDS: EnWord[] = [...ROWS, ...MORE_EN_WORD_ROWS, ...EXTRA_EN_WORD_ROWS].map(toWord);
export const EN_WORD: Record<string, EnWord> = Object.fromEntries(EN_WORDS.map((w) => [w.id, w]));
