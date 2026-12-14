/* A hundred and sixty more English stories (owner, 9 Dec 2026, two batches): twenty at each level 1-8, for both story games. A row is
   [id, title, level, paragraphs, questions (right answer first), the sentences the Story Puzzle puts back in order]. */
import type { QType } from '../content/storygen.ts';
import type { StoryLevel } from '../content/stories.ts';
import { EN_ROWS_1 } from './morestories1.ts';
import { EN_ROWS_2 } from './morestories2.ts';
import { EN_ROWS_3 } from './morestories3.ts';
import { EN_ROWS_4 } from './morestories4.ts';
import { EN_ROWS_5 } from './morestories5.ts';
import { EN_ROWS_6 } from './morestories6.ts';
import { EN_ROWS_7 } from './morestories7.ts';
import { EN_ROWS_8 } from './morestories8.ts';
import { EN_ROWS_1B } from './morestories1b.ts';
import { EN_ROWS_2B } from './morestories2b.ts';
import { EN_ROWS_3B } from './morestories3b.ts';
import { EN_ROWS_4B } from './morestories4b.ts';
import { EN_ROWS_5B } from './morestories5b.ts';
import { EN_ROWS_6B } from './morestories6b.ts';
import { EN_ROWS_7B } from './morestories7b.ts';
import { EN_ROWS_8B } from './morestories8b.ts';

export type EnRow = [id: string, title: string, level: StoryLevel, paragraphs: string[][], qs: [q: string, type: QType, options: [emoji: string, label: string][], answer: number][], order: number[]];

export const EN_MORE_ROWS: EnRow[] = [
  ...EN_ROWS_1, ...EN_ROWS_2, ...EN_ROWS_3, ...EN_ROWS_4, ...EN_ROWS_5, ...EN_ROWS_6, ...EN_ROWS_7, ...EN_ROWS_8,
  ...EN_ROWS_1B, ...EN_ROWS_2B, ...EN_ROWS_3B, ...EN_ROWS_4B, ...EN_ROWS_5B, ...EN_ROWS_6B, ...EN_ROWS_7B, ...EN_ROWS_8B,
];
