/* Even more picture words (owner, 14 Dec 2026): with words5*.ts, three hundred new words for every level of the Word
   Bakery and the Missing Letter (two hundred more each of two, three and four syllables). Same format and checks as words.ts. */
import type { MoreRow } from './words2.ts';
import { WORDS7A_ROWS } from './words7a.ts';
import { WORDS7B_ROWS } from './words7b.ts';
import { WORDS7C_ROWS } from './words7c.ts';
import { WORDS7D_ROWS } from './words7d.ts';
import { WORDS7E_ROWS } from './words7e.ts';
import { WORDS7F_ROWS } from './words7f.ts';
import { WORDS7G_ROWS } from './words7g.ts';
import { WORDS7H_ROWS } from './words7h.ts';
import { WORDS7I_ROWS } from './words7i.ts';
import { WORDS7J_ROWS } from './words7j.ts';
import { WORDS7K_ROWS } from './words7k.ts';
import { WORDS7L_ROWS } from './words7l.ts';

export const WORDS7_ROWS: MoreRow[] = [
  ...WORDS7A_ROWS, ...WORDS7B_ROWS, ...WORDS7C_ROWS, ...WORDS7D_ROWS, ...WORDS7E_ROWS, ...WORDS7F_ROWS,
  ...WORDS7G_ROWS, ...WORDS7H_ROWS, ...WORDS7I_ROWS, ...WORDS7J_ROWS, ...WORDS7K_ROWS, ...WORDS7L_ROWS,
];
