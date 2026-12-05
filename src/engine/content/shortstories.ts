/* Thirty short hand-written stories (owner, 5 Dec 2026): 5-10 sentences each, ten at each of story levels 1-3, so the
   story games have more short stories to offer (a story won is not chosen again until the others of its level are won). */
import { storiesFrom } from './familystories.ts';
import { ROWS_S1 } from './shortstories1.ts';
import { ROWS_S2 } from './shortstories2.ts';
import { ROWS_S3 } from './shortstories3.ts';

export const SHORT_STORIES = storiesFrom([...ROWS_S1, ...ROWS_S2, ...ROWS_S3]);
