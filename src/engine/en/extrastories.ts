/* Two hundred and forty more English stories (owner, 14 Dec 2026): thirty more at each level 1-8. Rows as in morestories.ts. */
import type { EnRow } from './morestories.ts';
import { EN_ROWS_X1A } from './extrastories1a.ts';
import { EN_ROWS_X2A } from './extrastories2a.ts';
import { EN_ROWS_X3A } from './extrastories3a.ts';
import { EN_ROWS_X3B } from './extrastories3b.ts';
import { EN_ROWS_X4A } from './extrastories4a.ts';
import { EN_ROWS_X4B } from './extrastories4b.ts';
import { EN_ROWS_X5A } from './extrastories5a.ts';
import { EN_ROWS_X5B } from './extrastories5b.ts';
import { EN_ROWS_X6A } from './extrastories6a.ts';
import { EN_ROWS_X6B } from './extrastories6b.ts';
import { EN_ROWS_X7A } from './extrastories7a.ts';
import { EN_ROWS_X7B } from './extrastories7b.ts';
import { EN_ROWS_X8A } from './extrastories8a.ts';
import { EN_ROWS_X8B } from './extrastories8b.ts';
import { EN_ROWS_X8C } from './extrastories8c.ts';

export const EN_EXTRA_ROWS: EnRow[] = [
  ...EN_ROWS_X1A, ...EN_ROWS_X2A, ...EN_ROWS_X3A, ...EN_ROWS_X3B, ...EN_ROWS_X4A, ...EN_ROWS_X4B, ...EN_ROWS_X5A, ...EN_ROWS_X5B,
  ...EN_ROWS_X6A, ...EN_ROWS_X6B, ...EN_ROWS_X7A, ...EN_ROWS_X7B, ...EN_ROWS_X8A, ...EN_ROWS_X8B, ...EN_ROWS_X8C,
];
