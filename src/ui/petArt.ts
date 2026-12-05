/* The pets' art (assets/pets, cut from docs/pets/board.png by scripts/cut-pets.py): a static require per picture
   (Metro needs them literal) and its size in pixels, so a sprite can stand on its feet. The baby and grown-up pictures
   are made from the pet's picture (the young one) by scripts/grow-pets.py (petGrown.ts). */
import type { ImageSourcePropType } from 'react-native';
import type { Stage } from '../engine/pets';
import { GROWN } from './petGrown';

export type ArtKind = 'egg' | 'pet' | 'food' | 'toy';
export type SpriteKind = ArtKind | 'baby' | 'adult';
export interface Art { src: ImageSourcePropType; w: number; h: number }

/** The picture of each stage: baby, young, grown. */
export const STAGE_KIND = ['baby', 'pet', 'adult'] as const;
export const stageArt = (id: string, stage: Stage): Art => artOf(id, STAGE_KIND[stage]);
export function artOf(id: string, kind: SpriteKind): Art {
  if (kind === 'baby' || kind === 'adult') return GROWN[id][kind];
  return ART[id][kind];
}

export const ART: Record<string, Record<ArtKind, Art>> = {
  bobo: {
    egg: { src: require('../../assets/pets/egg-bobo.png'), w: 133, h: 156 },
    pet: { src: require('../../assets/pets/pet-bobo.png'), w: 153, h: 209 },
    food: { src: require('../../assets/pets/food-bobo.png'), w: 116, h: 96 },
    toy: { src: require('../../assets/pets/toy-bobo.png'), w: 133, h: 112 },
  },
  mimi: {
    egg: { src: require('../../assets/pets/egg-mimi.png'), w: 129, h: 157 },
    pet: { src: require('../../assets/pets/pet-mimi.png'), w: 117, h: 222 },
    food: { src: require('../../assets/pets/food-mimi.png'), w: 103, h: 113 },
    toy: { src: require('../../assets/pets/toy-mimi.png'), w: 106, h: 115 },
  },
  pingo: {
    egg: { src: require('../../assets/pets/egg-pingo.png'), w: 131, h: 163 },
    pet: { src: require('../../assets/pets/pet-pingo.png'), w: 141, h: 185 },
    food: { src: require('../../assets/pets/food-pingo.png'), w: 84, h: 115 },
    toy: { src: require('../../assets/pets/toy-pingo.png'), w: 101, h: 108 },
  },
  fifi: {
    egg: { src: require('../../assets/pets/egg-fifi.png'), w: 120, h: 156 },
    pet: { src: require('../../assets/pets/pet-fifi.png'), w: 124, h: 209 },
    food: { src: require('../../assets/pets/food-fifi.png'), w: 90, h: 110 },
    toy: { src: require('../../assets/pets/toy-fifi.png'), w: 111, h: 113 },
  },
  luna: {
    egg: { src: require('../../assets/pets/egg-luna.png'), w: 123, h: 163 },
    pet: { src: require('../../assets/pets/pet-luna.png'), w: 126, h: 214 },
    food: { src: require('../../assets/pets/food-luna.png'), w: 97, h: 99 },
    toy: { src: require('../../assets/pets/toy-luna.png'), w: 109, h: 122 },
  },
  splash: {
    egg: { src: require('../../assets/pets/egg-splash.png'), w: 126, h: 163 },
    pet: { src: require('../../assets/pets/pet-splash.png'), w: 185, h: 200 },
    food: { src: require('../../assets/pets/food-splash.png'), w: 115, h: 112 },
    toy: { src: require('../../assets/pets/toy-splash.png'), w: 117, h: 124 },
  },
  sunny: {
    egg: { src: require('../../assets/pets/egg-sunny.png'), w: 122, h: 157 },
    pet: { src: require('../../assets/pets/pet-sunny.png'), w: 143, h: 193 },
    food: { src: require('../../assets/pets/food-sunny.png'), w: 101, h: 107 },
    toy: { src: require('../../assets/pets/toy-sunny.png'), w: 109, h: 123 },
  },
  twinkle: {
    egg: { src: require('../../assets/pets/egg-twinkle.png'), w: 122, h: 163 },
    pet: { src: require('../../assets/pets/pet-twinkle.png'), w: 117, h: 122 },
    food: { src: require('../../assets/pets/food-twinkle.png'), w: 101, h: 105 },
    toy: { src: require('../../assets/pets/toy-twinkle.png'), w: 110, h: 140 },
  },
  bubbles: {
    egg: { src: require('../../assets/pets/egg-bubbles.png'), w: 118, h: 163 },
    pet: { src: require('../../assets/pets/pet-bubbles.png'), w: 132, h: 160 },
    food: { src: require('../../assets/pets/food-bubbles.png'), w: 94, h: 96 },
    toy: { src: require('../../assets/pets/toy-bubbles.png'), w: 96, h: 115 },
  },
  coco: {
    egg: { src: require('../../assets/pets/egg-coco.png'), w: 113, h: 157 },
    pet: { src: require('../../assets/pets/pet-coco.png'), w: 117, h: 185 },
    food: { src: require('../../assets/pets/food-coco.png'), w: 100, h: 111 },
    toy: { src: require('../../assets/pets/toy-coco.png'), w: 106, h: 113 },
  },
  oliver: {
    egg: { src: require('../../assets/pets/egg-oliver.png'), w: 110, h: 152 },
    pet: { src: require('../../assets/pets/pet-oliver.png'), w: 138, h: 171 },
    food: { src: require('../../assets/pets/food-oliver.png'), w: 94, h: 95 },
    toy: { src: require('../../assets/pets/toy-oliver.png'), w: 107, h: 98 },
  },
  tiko: {
    egg: { src: require('../../assets/pets/egg-tiko.png'), w: 110, h: 159 },
    pet: { src: require('../../assets/pets/pet-tiko.png'), w: 111, h: 151 },
    food: { src: require('../../assets/pets/food-tiko.png'), w: 104, h: 97 },
    toy: { src: require('../../assets/pets/toy-tiko.png'), w: 109, h: 97 },
  },
  fluffy: {
    egg: { src: require('../../assets/pets/egg-fluffy.png'), w: 110, h: 152 },
    pet: { src: require('../../assets/pets/pet-fluffy.png'), w: 110, h: 202 },
    food: { src: require('../../assets/pets/food-fluffy.png'), w: 81, h: 100 },
    toy: { src: require('../../assets/pets/toy-fluffy.png'), w: 89, h: 121 },
  },
  // the golden pets (scripts/gild-pets.py)
  goldie: {
    egg: { src: require('../../assets/pets/egg-goldie.png'), w: 113, h: 157 },
    pet: { src: require('../../assets/pets/pet-goldie.png'), w: 117, h: 185 },
    food: { src: require('../../assets/pets/food-goldie.png'), w: 100, h: 111 },
    toy: { src: require('../../assets/pets/toy-goldie.png'), w: 106, h: 113 },
  },
  zohara: {
    egg: { src: require('../../assets/pets/egg-zohara.png'), w: 123, h: 163 },
    pet: { src: require('../../assets/pets/pet-zohara.png'), w: 126, h: 214 },
    food: { src: require('../../assets/pets/food-zohara.png'), w: 97, h: 99 },
    toy: { src: require('../../assets/pets/toy-zohara.png'), w: 109, h: 122 },
  },
  paz: {
    egg: { src: require('../../assets/pets/egg-paz.png'), w: 133, h: 156 },
    pet: { src: require('../../assets/pets/pet-paz.png'), w: 153, h: 209 },
    food: { src: require('../../assets/pets/food-paz.png'), w: 116, h: 96 },
    toy: { src: require('../../assets/pets/toy-paz.png'), w: 133, h: 112 },
  },
};
