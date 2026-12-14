/* More names of several words (owner, 14 Dec 2026): a hundred of five parts, a hundred of six and fifty of seven, for the
   hardest levels of the Word Bakery and the Syllable Hop. Same format and checks as LONG_ROWS in words2.ts. */
import type { MoreRow } from './words2.ts';
import { LONG6A_ROWS } from './words6a.ts';
import { LONG6B_ROWS } from './words6b.ts';
import { LONG6C_ROWS } from './words6c.ts';
import { LONG6D_ROWS } from './words6d.ts';
import { LONG6E_ROWS } from './words6e.ts';

export const LONG6_ROWS: MoreRow[] = [...LONG6A_ROWS, ...LONG6B_ROWS, ...LONG6C_ROWS, ...LONG6D_ROWS, ...LONG6E_ROWS];
