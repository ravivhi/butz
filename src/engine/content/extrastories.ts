/* Two hundred and forty easier stories (owner, 14 Dec 2026): forty more at each story level 1-6, for children who stay
   longer at the first levels (a perfect story climbs only 0.2 of a level, see GAME_STEP). */
import { storiesFrom } from './familystories.ts';
import { ROWS_X1A } from './extrastories1a.ts';
import { ROWS_X1B } from './extrastories1b.ts';
import { ROWS_X2A } from './extrastories2a.ts';
import { ROWS_X2B } from './extrastories2b.ts';
import { ROWS_X3A } from './extrastories3a.ts';
import { ROWS_X3B } from './extrastories3b.ts';
import { ROWS_X3C } from './extrastories3c.ts';
import { ROWS_X4A } from './extrastories4a.ts';
import { ROWS_X4B } from './extrastories4b.ts';
import { ROWS_X4C } from './extrastories4c.ts';
import { ROWS_X4D } from './extrastories4d.ts';
import { ROWS_X5A } from './extrastories5a.ts';
import { ROWS_X5B } from './extrastories5b.ts';
import { ROWS_X5C } from './extrastories5c.ts';
import { ROWS_X5D } from './extrastories5d.ts';
import { ROWS_X6A } from './extrastories6a.ts';
import { ROWS_X6B } from './extrastories6b.ts';
import { ROWS_X6C } from './extrastories6c.ts';
import { ROWS_X6D } from './extrastories6d.ts';

export const EXTRA_STORIES = storiesFrom([
  ...ROWS_X1A, ...ROWS_X1B, ...ROWS_X2A, ...ROWS_X2B, ...ROWS_X3A, ...ROWS_X3B, ...ROWS_X3C,
  ...ROWS_X4A, ...ROWS_X4B, ...ROWS_X4C, ...ROWS_X4D, ...ROWS_X5A, ...ROWS_X5B, ...ROWS_X5C, ...ROWS_X5D,
  ...ROWS_X6A, ...ROWS_X6B, ...ROWS_X6C, ...ROWS_X6D,
]);
