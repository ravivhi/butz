/* Stories about Noga and her family (owner, 14 Dec 2026): ten at each level 1-8. Noga is the star; her younger sister
   Mia, her younger brother Idan, Mom (Liron) and Dad (Sagi). Rows as in morestories.ts. */
import type { EnRow } from './morestories.ts';
import { EN_ROWS_NOGA1 } from './nogastories1.ts';
import { EN_ROWS_NOGA2 } from './nogastories2.ts';
import { EN_ROWS_NOGA3 } from './nogastories3.ts';
import { EN_ROWS_NOGA4 } from './nogastories4.ts';
import { EN_ROWS_NOGA5 } from './nogastories5.ts';
import { EN_ROWS_NOGA6 } from './nogastories6.ts';
import { EN_ROWS_NOGA7 } from './nogastories7.ts';
import { EN_ROWS_NOGA8 } from './nogastories8.ts';

export const EN_NOGA_ROWS: EnRow[] = [
  ...EN_ROWS_NOGA1, ...EN_ROWS_NOGA2, ...EN_ROWS_NOGA3, ...EN_ROWS_NOGA4,
  ...EN_ROWS_NOGA5, ...EN_ROWS_NOGA6, ...EN_ROWS_NOGA7, ...EN_ROWS_NOGA8,
];
