/** What each character looks like. Colours are linear RGB, 0 to 1. */
import type { AppearanceId } from '../data/enemies';
import type { MaterialKey } from '../world/Materials';

type Rgb = [number, number, number];
export interface Look {
  scale?: number;
  /** Width multiplier for the body. */
  bulk?: number;
  /** Leans forward, as the dead do. Radians. */
  hunch?: number;
  skin: Rgb;
  hair?: Rgb; beard?: boolean; longHair?: boolean; bald?: boolean;
  torso: Rgb; torsoMaterial?: MaterialKey;
  sleeves: Rgb; legs: Rgb; boots: Rgb;
  /** Length of the tunic below the belt, in metres. */
  skirt?: number;
  leatherwork?: boolean;
  mail?: boolean; helmet?: boolean; tabard?: Rgb; apron?: Rgb;
  cloak?: Rgb; hood?: Rgb;
  weapon?: 'twin' | 'sword' | 'hammer' | 'greatsword' | 'none';
  shield?: boolean;
  /** Colour of the light in the eyes, for the dead. */
  eyes?: Rgb;
  /** Replaces every material: a spirit made of light or shadow, or a statue. */
  spirit?: 'light' | 'shadow';
  stone?: boolean;
}

const DEAD: Rgb = [0.34, 0.36, 0.32];
const EMBER_EYES: Rgb = [1, 0.32, 0.06];

export const LOOKS: Record<AppearanceId | 'kael' | 'maren' | 'wren' | 'brannoc' | 'corinSaved' | 'tam' | 'hesper' | 'kerrow', Look> = {
  kael: { skin: [0.62, 0.41, 0.29], hair: [0.05, 0.03, 0.02], beard: true, longHair: true, torso: [0.23, 0.13, 0.075], torsoMaterial: 'leather', sleeves: [0.13, 0.12, 0.11],
    legs: [0.09, 0.08, 0.075], boots: [0.11, 0.065, 0.04], skirt: 0.34, leatherwork: true, cloak: [0.075, 0.09, 0.085], weapon: 'twin' },
  maren: { scale: 0.93, skin: [0.6, 0.42, 0.32], hair: [0.42, 0.4, 0.38], longHair: true, torso: [0.2, 0.13, 0.1], sleeves: [0.26, 0.22, 0.17], legs: [0.12, 0.1, 0.09], boots: [0.08, 0.05, 0.04], skirt: 0.78, hood: [0.17, 0.09, 0.07] },
  wren: { scale: 0.88, bulk: 0.88, skin: [0.66, 0.45, 0.34], hair: [0.24, 0.1, 0.04], longHair: true, torso: [0.17, 0.21, 0.14], sleeves: [0.3, 0.27, 0.21], legs: [0.13, 0.11, 0.09], boots: [0.09, 0.06, 0.04], skirt: 0.4 },
  tam: { scale: 0.72, bulk: 0.95, skin: [0.64, 0.44, 0.33], hair: [0.3, 0.17, 0.07], torso: [0.24, 0.17, 0.08], sleeves: [0.3, 0.27, 0.2], legs: [0.12, 0.11, 0.1], boots: [0.08, 0.055, 0.04], skirt: 0.28 },
  hesper: { scale: 0.9, hunch: 0.16, skin: [0.58, 0.4, 0.31], hair: [0.6, 0.58, 0.55], longHair: true, torso: [0.15, 0.17, 0.2], sleeves: [0.22, 0.21, 0.19], legs: [0.11, 0.1, 0.09], boots: [0.08, 0.05, 0.04], skirt: 0.8, cloak: [0.16, 0.14, 0.11], hood: [0.3, 0.28, 0.24] },
  brannoc: { skin: [0.6, 0.4, 0.3], hair: [0.14, 0.09, 0.05], beard: true, torso: [0.2, 0.2, 0.2], torsoMaterial: 'metal', mail: true, sleeves: [0.17, 0.17, 0.17], legs: [0.1, 0.09, 0.09], boots: [0.07, 0.05, 0.04], skirt: 0.32, tabard: [0.17, 0.02, 0.025], weapon: 'none' },
  corinSaved: { bulk: 1.12, skin: [0.52, 0.4, 0.32], hair: [0.2, 0.17, 0.14], beard: true, torso: [0.24, 0.2, 0.15], sleeves: [0.24, 0.2, 0.15], legs: [0.1, 0.09, 0.08], boots: [0.07, 0.05, 0.04], skirt: 0.3, apron: [0.17, 0.11, 0.07], weapon: 'hammer' },
  corin: { bulk: 1.12, hunch: 0.3, skin: DEAD, hair: [0.14, 0.13, 0.12], beard: true, torso: [0.15, 0.13, 0.1], sleeves: [0.15, 0.13, 0.1], legs: [0.07, 0.06, 0.06], boots: [0.05, 0.04, 0.03], skirt: 0.3, apron: [0.11, 0.07, 0.05], weapon: 'hammer', eyes: EMBER_EYES },
  forsakenVillager: { hunch: 0.38, bulk: 0.88, skin: DEAD, hair: [0.12, 0.11, 0.1], longHair: true, torso: [0.14, 0.115, 0.1], sleeves: [0.12, 0.1, 0.085], legs: [0.06, 0.055, 0.05], boots: [0.05, 0.04, 0.035], skirt: 0.5, apron: [0.2, 0.17, 0.13], weapon: 'none', eyes: EMBER_EYES },
  forsakenSoldier: { hunch: 0.2, skin: [0.28, 0.29, 0.26], bald: true, torso: [0.13, 0.115, 0.1], torsoMaterial: 'metal', mail: true, helmet: true, sleeves: [0.1, 0.09, 0.08], legs: [0.06, 0.055, 0.05], boots: [0.045, 0.04, 0.035], skirt: 0.34, tabard: [0.07, 0.03, 0.03], weapon: 'sword', eyes: EMBER_EYES },
  kingsman: { bulk: 1.04, skin: [0.62, 0.42, 0.32], hair: [0.1, 0.06, 0.04], torso: [0.3, 0.3, 0.32], torsoMaterial: 'metal', mail: true, helmet: true, sleeves: [0.2, 0.2, 0.21], legs: [0.09, 0.085, 0.09], boots: [0.06, 0.04, 0.03], skirt: 0.34, tabard: [0.33, 0.025, 0.03], weapon: 'sword', shield: true },
  spearman: { scale: 1.04, bulk: 0.9, hunch: 0.14, skin: [0.2, 0.23, 0.26], bald: true, torso: [0.1, 0.12, 0.14], torsoMaterial: 'metal', mail: true, sleeves: [0.07, 0.08, 0.09], legs: [0.05, 0.055, 0.065], boots: [0.035, 0.035, 0.04], skirt: 0.62, hood: [0.09, 0.1, 0.12], cloak: [0.07, 0.08, 0.1], weapon: 'none', eyes: [0.35, 0.65, 1] },
  kerrow: { scale: 0.97, skin: [0.42, 0.42, 0.42], hair: [0.36, 0.35, 0.34], longHair: true, torso: [0.27, 0.27, 0.28], torsoMaterial: 'metal', mail: true, sleeves: [0.2, 0.2, 0.21], legs: [0.1, 0.1, 0.11], boots: [0.07, 0.05, 0.04], skirt: 0.5, tabard: [0.2, 0.06, 0.06], cloak: [0.2, 0.21, 0.23], weapon: 'none', eyes: [1, 0.45, 0.15] },
  shadeOfLight: { scale: 1.35, skin: [1, 1, 1], torso: [1, 1, 1], sleeves: [1, 1, 1], legs: [1, 1, 1], boots: [1, 1, 1], skirt: 0.85, hood: [1, 1, 1], weapon: 'none', spirit: 'light' },
  shadeOfWrath: { scale: 1.12, skin: [1, 1, 1], hair: [1, 1, 1], beard: true, longHair: true, torso: [1, 1, 1], sleeves: [1, 1, 1], legs: [1, 1, 1], boots: [1, 1, 1], skirt: 0.34, leatherwork: true, cloak: [0.03, 0.01, 0.06], weapon: 'twin', spirit: 'shadow' },
  guardian: { scale: 1.75, bulk: 1.3, skin: [0.8, 0.8, 0.85], bald: true, torso: [0.9, 0.9, 0.95], sleeves: [0.8, 0.8, 0.85], legs: [0.75, 0.75, 0.8], boots: [0.7, 0.7, 0.75], skirt: 0.36, mail: true, helmet: true, weapon: 'greatsword', eyes: [1, 0.75, 0.35], stone: true },
};
