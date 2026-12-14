/* Even more names of several words (owner, 14 Dec 2026): a hundred more of six parts and fifty of seven, so the hardest
   Word Bakery levels get three hundred new words too. Same format and checks as LONG_ROWS in words2.ts. */
import type { MoreRow } from './words2.ts';
import { LONG8A_ROWS } from './words8a.ts';
import { LONG8B_ROWS } from './words8b.ts';
import { LONG8C_ROWS } from './words8c.ts';

export const LONG8_ROWS: MoreRow[] = [...LONG8A_ROWS, ...LONG8B_ROWS, ...LONG8C_ROWS];
