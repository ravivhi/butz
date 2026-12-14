/* Stories about Mia and her family (owner, 14 Dec 2026): ten at each story level 1-8. Mia is the star; her older sister
   Noga, her younger brother Idan, Ima Liron and Abba Sagi. */
import { storiesFrom } from './familystories.ts';
import { ROWS_MIA1 } from './miastories1.ts';
import { ROWS_MIA2 } from './miastories2.ts';
import { ROWS_MIA3 } from './miastories3.ts';
import { ROWS_MIA4 } from './miastories4.ts';
import { ROWS_MIA5A } from './miastories5a.ts';
import { ROWS_MIA5B } from './miastories5b.ts';
import { ROWS_MIA6A } from './miastories6a.ts';
import { ROWS_MIA6B } from './miastories6b.ts';
import { ROWS_MIA7A } from './miastories7a.ts';
import { ROWS_MIA7B } from './miastories7b.ts';
import { ROWS_MIA8A } from './miastories8a.ts';
import { ROWS_MIA8B } from './miastories8b.ts';

export const MIA_STORIES = storiesFrom([
  ...ROWS_MIA1, ...ROWS_MIA2, ...ROWS_MIA3, ...ROWS_MIA4, ...ROWS_MIA5A, ...ROWS_MIA5B,
  ...ROWS_MIA6A, ...ROWS_MIA6B, ...ROWS_MIA7A, ...ROWS_MIA7B, ...ROWS_MIA8A, ...ROWS_MIA8B,
]);
