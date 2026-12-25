// The whole wardrobe, by number, and where each part likes to go.
import type { Bi } from '../i18n';
import { EYES, HAIR, MOUTHS } from './face';
import { BODIES, SKINS } from './hide';
import type { Cat, Part } from './kit';
import { ARMS, LEGS, TAILS, WINGS } from './limbs';
import { AURAS, THINGS } from './stuff';
import { HATS, TOPS, WEARS } from './top';

export const PARTS: Part[] = [...EYES, ...MOUTHS, ...HAIR, ...TOPS, ...HATS, ...WEARS, ...ARMS, ...LEGS, ...WINGS, ...TAILS, ...SKINS, ...BODIES, ...THINGS, ...AURAS];
const BY: Part[] = []; for (const p of PARTS) BY[p.id] = p;
/** Unknown numbers, from a newer version for instance, become freckles. */
export const partOf = (id: number): Part => BY[id] ?? BY[198];
export const hasPart = (id: number) => !!BY[id];
export const ofCat = (c: Cat) => PARTS.filter((p) => p.cat === c);

export const CAT_TXT: Record<Cat, { n: Bi; icon: number }> = {
  eyes: { n: ['Yeux', 'Eyes'], icon: 1 }, mouth: { n: ['Bouches', 'Mouths'], icon: 22 }, hair: { n: ['Nez et poils', 'Noses and hair'], icon: 42 }, top: { n: ['Cornes et oreilles', 'Horns and ears'], icon: 60 }, hat: { n: ['Chapeaux', 'Hats'], icon: 76 }, wear: { n: ['Accessoires', 'Accessories'], icon: 100 }, arms: { n: ['Bras', 'Arms'], icon: 118 },
  legs: { n: ['Pattes', 'Legs'], icon: 132 }, wings: { n: ['Ailes et dos', 'Wings and backs'], icon: 149 }, tail: { n: ['Queues', 'Tails'], icon: 165 }, skin: { n: ['Peaux', 'Skins'], icon: 181 }, body: { n: ['Corps en plus', 'Spare bodies'], icon: 203 }, thing: { n: ['Objets absurdes', 'Absurd objects'], icon: 224 }, aura: { n: ['Auras', 'Auras'], icon: 238 },
};

type At = [number, number, number?][];
/** Resting places on a round body of about 62, for the right side when parts come in pairs. */
const CAT_AT: Record<Cat, At> = {
  eyes: [[20, -16], [43, -20], [15, -42], [33, 6], [52, 0], [30, -44]], mouth: [[0, 18], [0, 40], [-28, 24], [28, 24], [-36, -8], [36, -8]], hair: [[0, 2], [0, 24], [-26, 4], [26, 4]], top: [[34, -48], [16, -57], [52, -30], [60, -8]], hat: [[0, -54]], wear: [[0, 34], [0, 6]],
  arms: [[56, 8], [50, 30], [55, -16], [40, 44], [46, -34]], legs: [[24, 46], [43, 36], [8, 52], [54, 20]], wings: [[42, -14], [44, 10], [30, -36]], tail: [[46, 30], [54, 8], [30, 48], [50, -18]], skin: [[0, 0], [26, -20], [-28, 18], [24, 28], [-26, -24], [0, 38]], body: [[0, -66], [36, -48], [-38, -46], [58, -6], [-58, -4]],
  thing: [[38, -34], [-40, 26], [58, 14], [-34, -44], [0, -62], [-60, -6], [30, 40], [0, 34], [0, -30], [-20, 48], [62, -20]], aura: [[0, 0]],
};
const AT: Record<number, At> = {
  4: [[0, -20], [-34, -30], [36, -28], [0, 6]], 5: [[0, -20], [-34, -24], [36, -26], [0, -50]], 13: [[-22, -16], [24, -16], [0, -40]], 26: [[0, 4], [-34, 6], [34, 6]], 29: [[0, 18], [-26, 26]],
  41: [[0, -2], [-24, 2], [24, 2], [0, 26]], 42: [[0, 12], [0, 34], [0, -34]], 43: [[0, 22], [0, 40]], 44: [[0, -34]], 45: [[0, -54], [26, -48], [-26, -48]], 46: [[0, -58], [24, -52], [-24, -52]], 47: [[0, -34]], 49: [[19, -36], [40, -40], [16, -56]], 50: [[0, 54], [-22, 48], [22, 48]], 51: [[0, -34]], 52: [[54, -4], [46, 20]], 53: [[0, -48]],
  62: [[0, -56], [24, -50], [-24, -50], [0, -34]], 68: [[0, -58], [28, -50], [-28, -50]], 69: [[0, -58], [26, -52], [-26, -52]], 70: [[-4, -56], [22, -52]], 72: [[0, -58], [-28, -50]], 73: [[22, -50], [-24, -50], [0, -54]], 74: [[0, -56]], 75: [[-20, -52], [26, -48], [0, -56]], 92: [[0, -66]],
  100: [[0, 48], [0, 62], [-32, -46]], 101: [[21, -16], [-21, -16]], 102: [[0, -16], [0, -42]], 103: [[0, 42]], 104: [[0, 34]], 105: [[0, 26], [0, 40]], 106: [[0, -8]], 107: [[0, 38]], 108: [[0, 26]], 109: [[0, 36]], 110: [[0, 30]], 111: [[0, 48]], 112: [[60, 2], [56, 18]], 113: [[-32, 16], [32, 18], [-16, 30], [18, 32]], 114: [[36, -36], [-38, 10], [-34, -36], [20, 40]], 115: [[0, -14]],
  135: [[0, 40]], 137: [[0, 50]], 142: [[0, 50]], 143: [[0, 54]], 147: [[0, 46]], 152: [[0, 2]], 153: [[14, -6], [-60, -6]], 154: [[0, 0]], 155: [[0, 0]], 157: [[0, -50], [30, -42]], 158: [[0, 0]], 159: [[0, 0]], 161: [[0, -44]], 162: [[0, -36], [-34, -26]], 163: [[28, -44], [-30, -42]], 168: [[0, 6]],
  200: [[36, -40], [-40, -38], [0, -48]], 201: [[24, -38], [-28, -36]], 209: [[0, 28]], 210: [[-24, -42], [22, -44]], 211: [[0, 14]], 212: [[54, -14], [-54, 6]], 213: [[0, 26], [0, 4]], 214: [[0, 14]], 215: [[46, 12]],
  223: [[0, -18], [0, 14], [0, 36]], 229: [[60, 30], [-64, 26]], 233: [[-24, 30], [26, 30], [0, -40]], 219: [[-30, 14], [32, 14]], 237: [[0, 28], [0, -56]], 220: [[0, -56], [30, 26], [-30, 26]],
};
export const restsOf = (p: Part): At => AT[p.id] ?? CAT_AT[p.cat];
