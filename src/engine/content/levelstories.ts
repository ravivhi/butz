/* A hundred and sixty more hand-written stories (owner, 9 Dec 2026, two batches): twenty at each story level 1-8, for both story games. */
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
import { ROWS_LV1C } from './levelstories1c.ts';
import { ROWS_LV2C } from './levelstories2c.ts';
import { ROWS_LV3C } from './levelstories3c.ts';
import { ROWS_LV4C } from './levelstories4c.ts';
import { ROWS_LV5C } from './levelstories5c.ts';
import { ROWS_LV6C } from './levelstories6c.ts';
import { ROWS_LV7C } from './levelstories7c.ts';
import { ROWS_LV7D } from './levelstories7d.ts';
import { ROWS_LV8C } from './levelstories8c.ts';
import { ROWS_LV8D } from './levelstories8d.ts';

export const LEVEL_STORIES = storiesFrom([
  ...ROWS_LV1, ...ROWS_LV2, ...ROWS_LV3, ...ROWS_LV4, ...ROWS_LV5, ...ROWS_LV6, ...ROWS_LV7, ...ROWS_LV7B, ...ROWS_LV8, ...ROWS_LV8B,
  ...ROWS_LV1C, ...ROWS_LV2C, ...ROWS_LV3C, ...ROWS_LV4C, ...ROWS_LV5C, ...ROWS_LV6C, ...ROWS_LV7C, ...ROWS_LV7D, ...ROWS_LV8C, ...ROWS_LV8D,
]);
