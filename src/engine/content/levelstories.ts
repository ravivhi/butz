/* Eighty more hand-written stories (owner, 9 Dec 2026): ten at each story level 1-8, for both story games. */
import { storiesFrom } from './familystories.ts';
import { ROWS_LV1 } from './levelstories1.ts';
import { ROWS_LV2 } from './levelstories2.ts';
import { ROWS_LV3 } from './levelstories3.ts';
import { ROWS_LV4 } from './levelstories4.ts';
import { ROWS_LV5 } from './levelstories5.ts';
import { ROWS_LV6 } from './levelstories6.ts';
import { ROWS_LV7 } from './levelstories7.ts';
import { ROWS_LV7B } from './levelstories7b.ts';
import { ROWS_LV8 } from './levelstories8.ts';
import { ROWS_LV8B } from './levelstories8b.ts';

export const LEVEL_STORIES = storiesFrom([
  ...ROWS_LV1, ...ROWS_LV2, ...ROWS_LV3, ...ROWS_LV4, ...ROWS_LV5, ...ROWS_LV6, ...ROWS_LV7, ...ROWS_LV7B, ...ROWS_LV8, ...ROWS_LV8B,
]);
