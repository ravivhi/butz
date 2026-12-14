/* More picture words (owner, 14 Dec 2026): a hundred each of two, three and four syllables, for the Word Bakery, the
   Missing Letter and the Syllable Hop. Same format and checks as words.ts. */
import type { MoreRow } from './words2.ts';
import { WORDS5A_ROWS } from './words5a.ts';
import { WORDS5B_ROWS } from './words5b.ts';
import { WORDS5C_ROWS } from './words5c.ts';
import { WORDS5D_ROWS } from './words5d.ts';
import { WORDS5E_ROWS } from './words5e.ts';
import { WORDS5F_ROWS } from './words5f.ts';

export const WORDS5_ROWS: MoreRow[] = [...WORDS5A_ROWS, ...WORDS5B_ROWS, ...WORDS5C_ROWS, ...WORDS5D_ROWS, ...WORDS5E_ROWS, ...WORDS5F_ROWS];
