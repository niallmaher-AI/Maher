/**
 * What each character looks like. The body and clothes are in a model file; tools/art/wardrobe.py decides what is in it.
 * This list adds what the game controls: size, posture, weapons, cloak and special materials.
 */
import type { AppearanceId } from '../data/enemies';

type Rgb = [number, number, number];
export interface Look {
  /** Name of the file in public/assets/people. */
  model: string;
  /** 1 is 1.8 metres tall. */
  scale?: number;
  /** Leans forward, as the dead do. Radians. */
  hunch?: number;
  /** Replaces the living skin and eyes. */
  dead?: boolean;
  /** Colour of the light in the eyes. */
  eyes?: Rgb;
  cloak?: Rgb;
  weapon?: 'twin' | 'sword' | 'hammer' | 'greatsword' | 'spear';
  shield?: boolean;
  /** Solara's pommel is a lit glass instead of a plain one. */
  dawnglass?: boolean;
  /** Umbra has a broad black cross-guard. */
  nightiron?: boolean;
  /** The fittings from the older city: a noonstone set in rays, and a guard like a moth's wings. */
  noonstone?: boolean; mothguard?: boolean;
  /** From the camp: a caged lamp, a guard of iron thorns, and plates over the shoulders. */
  beacon?: boolean; thornguard?: boolean; plates?: boolean;
  /** From Greywater: a lens for a pommel, a guard of steel feathers, and a red seal over the heart. */
  lens?: boolean; quill?: boolean; seal?: boolean;
  /** From the quarry: a flower in amber, and a guard of black stone with one wing and one hand. */
  amber?: boolean; whinstone?: boolean;
  /** From the quiet country: a lamp-glass with a light in it, and two crossed keys. */
  lampglass?: boolean; keys?: boolean;
  /** From Ostrey, the second time: a caged night-light, a guard of green bell metal with a clapper in it, and the badge of the Ninth. */
  nightlight?: boolean; bell?: boolean; ninth?: boolean;
  /** From below the door: a candle in a gold cup, an iron latch bent into a ring, and a gold thread round every plate. */
  candle?: boolean; latch?: boolean; thread?: boolean;
  /** A robe that covers his knees when he kneels. */
  robe?: boolean;
  /** The crown of Ostrey, or the first one, which was made for a smaller head. */
  crown?: 'king' | 'first';
  /** The sword that has left him. What he carries in her place is plain steel, whatever is fitted to it. */
  lone?: 'solara' | 'umbra';
  /** Carries only this one of the two swords, in the right hand (weapon: 'sword'). For two players: see src/coop/. */
  bearer?: 'solara' | 'umbra';
  /** A burning torch in the left hand. */
  torch?: boolean;
  /** A gold ring on the left hand. */
  ring?: boolean;
  /** Replaces every material: a spirit made of light or shadow, or a statue. */
  spirit?: 'light' | 'shadow';
  stone?: boolean;
}

const EMBER: Rgb = [1, 0.32, 0.06];
/** The dead who remember who they were have a steadier light in their eyes. */
const HEARTH: Rgb = [1, 0.45, 0.15];

/** Those who have answered the voice beneath Ostrey have a violet light. */
const PALE: Rgb = [0.62, 0.42, 1];

/** Those who came to Greywater by water, or never left it. */
const SEA: Rgb = [0.35, 0.85, 0.8];

/** Those who belong to the quiet country, and have no colour left. */
const SILVER: Rgb = [0.75, 0.85, 1];

export const LOOKS: Record<AppearanceId | 'kael' | 'maren' | 'wren' | 'brannoc' | 'corinSaved' | 'tam' | 'hesper' | 'kerrow' | 'pell' | 'ansel' | 'lowrie' | 'garrison' | 'idony' | 'king' | 'idonyArmed' | 'nan' | 'boy' | 'kingAlive' | 'baker' | 'camperMan' | 'camperWoman' | 'camperOld' | 'camperChild' | 'townswoman' | 'marshalAfter' | 'archivistAfter' | 'solaraShade' | 'umbraShade' | 'gran' | 'smith' | 'edda' | 'eddaHome' | 'voss' | 'annis' | 'col' | 'rankAnsel' | 'rankDunn' | 'rankFerris' | 'rankHobb' | 'rankNell' | 'ismay' | 'halAfter' | 'firstKing' | 'wilf', Look> = {
  kael: { model: 'kael', cloak: [0.36, 0.42, 0.40], weapon: 'twin' },
  maren: { model: 'maren', scale: 0.93 },
  wren: { model: 'wren', scale: 0.9 },
  brannoc: { model: 'brannoc' },
  corinSaved: { model: 'corin', scale: 1.02, weapon: 'hammer' },
  tam: { model: 'tam', scale: 0.77 },
  hesper: { model: 'hesper', scale: 0.94 },
  corin: { model: 'corin', scale: 1.02, hunch: 0.3, dead: true, eyes: EMBER, weapon: 'hammer' },
  forsakenVillager: { model: 'forsakenVillager', scale: 0.97, hunch: 0.38, dead: true, eyes: EMBER },
  forsakenSoldier: { model: 'forsakenSoldier', hunch: 0.2, dead: true, eyes: EMBER, weapon: 'sword' },
  kingsman: { model: 'kingsman', scale: 1.02, weapon: 'sword', shield: true },
  spearman: { model: 'spearman', scale: 1.04, hunch: 0.14, dead: true, eyes: [0.35, 0.65, 1], weapon: 'spear', cloak: [0.16, 0.19, 0.24] },
  shieldbearer: { model: 'spearman', scale: 1.14, hunch: 0.1, dead: true, eyes: [0.35, 0.65, 1], weapon: 'sword', shield: true },
  firstRank: { model: 'firstRank', scale: 1.24, hunch: 0.05, dead: true, eyes: [0.45, 0.75, 1], weapon: 'greatsword', cloak: [0.07, 0.085, 0.13] },
  thrale: { model: 'thrale', scale: 1.06, eyes: HEARTH, weapon: 'greatsword', cloak: [0.34, 0.05, 0.06] },
  captain: { model: 'captain', scale: 1.05, weapon: 'sword', shield: true, cloak: [0.5, 0.04, 0.05] },
  kerrow: { model: 'kerrow', scale: 0.96, eyes: HEARTH, cloak: [0.42, 0.45, 0.50] },
  pell: { model: 'pell', scale: 0.98, eyes: HEARTH },
  ansel: { model: 'ansel', scale: 0.92, eyes: HEARTH },
  lowrie: { model: 'lowrie', scale: 1.03, eyes: HEARTH },
  garrison: { model: 'garrison', eyes: HEARTH, cloak: [0.30, 0.33, 0.38] },
  risenWatch: { model: 'garrison', scale: 1.05, hunch: 0.16, dead: true, eyes: PALE, weapon: 'sword', cloak: [0.10, 0.14, 0.13] },
  warden: { model: 'spearman', scale: 1.2, hunch: 0.06, dead: true, eyes: PALE, weapon: 'hammer', cloak: [0.26, 0.19, 0.08] },
  herald: { model: 'captain', scale: 1.16, dead: true, eyes: PALE, weapon: 'greatsword', cloak: [0.42, 0.30, 0.06] },
  idony: { model: 'idony', scale: 0.99, cloak: [0.30, 0.31, 0.33] },
  idonyArmed: { model: 'idony', scale: 0.99, cloak: [0.30, 0.31, 0.33], weapon: 'sword', shield: true },
  counted: { model: 'forsakenVillager', scale: 0.96, hunch: 0.24, dead: true, eyes: PALE },
  tallyGuard: { model: 'kaelBronze', scale: 1.05, hunch: 0.1, dead: true, eyes: PALE, weapon: 'sword', shield: true, cloak: [0.24, 0.17, 0.07] },
  royalGuard: { model: 'royalGuard', scale: 1.08, dead: true, eyes: PALE, weapon: 'greatsword', cloak: [0.44, 0.05, 0.06] },
  nan: { model: 'nurse', scale: 0.88, eyes: HEARTH },
  boy: { model: 'tam', scale: 0.7 },
  risenLevy: { model: 'forsakenSoldier', scale: 1.03, hunch: 0.12, dead: true, eyes: PALE, weapon: 'sword', cloak: [0.17, 0.16, 0.13] },
  marshalsMan: { model: 'kingsman', scale: 1.03, weapon: 'sword', shield: true, cloak: [0.3, 0.31, 0.33] },
  marshal: { model: 'captain', scale: 1.12, weapon: 'greatsword', cloak: [0.27, 0.28, 0.3], torch: true },
  /** Once he has put them down. */
  marshalAfter: { model: 'captain', scale: 1.12 },
  drownedHand: { model: 'forsakenVillager', scale: 1.02, hunch: 0.2, dead: true, eyes: SEA },
  archivePorter: { model: 'lowrie', scale: 1.1, weapon: 'hammer' },
  copyist: { model: 'nurse', scale: 0.84, hunch: 0.34, dead: true, eyes: SEA },
  sealbearer: { model: 'kaelPlate', scale: 1.16, hunch: 0.04, dead: true, eyes: [1, 0.12, 0.06], weapon: 'greatsword', cloak: [0.36, 0.04, 0.035], seal: true },
  archivist: { model: 'archivist', scale: 1, cloak: [0.3, 0.035, 0.04] },
  /** When she has put the long hook down. */
  archivistAfter: { model: 'archivist', scale: 1, cloak: [0.3, 0.035, 0.04] },
  /** What stands up out of a sword that is leaving. They were seventeen. */
  solaraShade: { model: 'wren', scale: 0.88, spirit: 'light' }, umbraShade: { model: 'wren', scale: 0.85, spirit: 'shadow' },
  // The high moor. All of them borrow the figures of others.
  seeker: { model: 'kingsman', scale: 1.01, weapon: 'sword', shield: true, cloak: [0.2, 0.22, 0.17] },
  seekerSerjeant: { model: 'captain', scale: 1.02, weapon: 'sword', shield: true, cloak: [0.2, 0.22, 0.17] },
  drover: { model: 'forsakenVillager', scale: 1, hunch: 0.16, dead: true, eyes: HEARTH, cloak: [0.24, 0.19, 0.13] },
  quarryman: { model: 'forsakenVillager', scale: 1.07, hunch: 0.14, dead: true, eyes: HEARTH, weapon: 'hammer' },
  gran: { model: 'nurse', scale: 0.84, eyes: HEARTH, cloak: [0.3, 0.2, 0.14] },
  smith: { model: 'brannoc', scale: 1.12, eyes: HEARTH, weapon: 'hammer' },
  /** The same two girls, when they have made up their minds to fight. What they hold is what they became. */
  lostSolara: { model: 'wren', scale: 0.92, spirit: 'light', weapon: 'sword' }, lostUmbra: { model: 'wren', scale: 0.89, spirit: 'shadow', weapon: 'sword' },
  halfHewn: { model: 'forsakenSoldier', scale: 1.06, hunch: 0.22, stone: true }, unfinished: { model: 'guardian', scale: 1.5, hunch: 0.1, weapon: 'greatsword', stone: true },
  // Ostrey again. The King has a figure of his own, and everybody else here borrows one.
  lateCourtier: { model: 'king', scale: 0.93, hunch: 0.1, dead: true, eyes: PALE, cloak: [0.36, 0.22, 0.4] }, householdGuard: { model: 'royalGuard', scale: 1.1, dead: true, eyes: PALE, cloak: [0.05, 0.05, 0.07] },
  bellWatchman: { model: 'kaelBronze', scale: 1.02, hunch: 0.16, dead: true, eyes: PALE, cloak: [0.12, 0.26, 0.24] }, longDead: { model: 'forsakenVillager', scale: 1.12, hunch: 0.2, dead: true, eyes: PALE, cloak: [0.3, 0.24, 0.16] },
  oldKing: { model: 'thrale', scale: 1.3, weapon: 'greatsword', stone: true, crown: 'king' }, fallenKing: { model: 'king', scale: 1.24, weapon: 'greatsword', eyes: PALE, crown: 'king' }, halAfter: { model: 'king', scale: 1.01, robe: true },
  ismay: { model: 'tam', scale: 0.66, eyes: SILVER, cloak: [0.62, 0.7, 0.86] }, firstKing: { model: 'king', scale: 4.4, dead: true, eyes: PALE, crown: 'first', cloak: [0.16, 0.1, 0.24] },
  // Below the door. He is only as big as he needs to be: he stoops to fight, and when he has yielded he is a man of an ordinary size.
  hearthKeeper: { model: 'nurse', scale: 1.06, hunch: 0.16, dead: true, eyes: HEARTH, weapon: 'sword', cloak: [0.26, 0.12, 0.08] }, calledKnight: { model: 'kaelBronze', scale: 1.1, dead: true, eyes: SILVER, weapon: 'greatsword', cloak: [0.16, 0.18, 0.26] }, fordMan: { model: 'forsakenVillager', scale: 1.06, hunch: 0.06, dead: true, eyes: SEA, cloak: [0.34, 0.27, 0.16] }, wallBuilder: { model: 'brannoc', scale: 1.1, dead: true, eyes: SILVER, weapon: 'greatsword', cloak: [0.62, 0.6, 0.58] },
  knightBefore: { model: 'kaelPlate', scale: 1.02, dead: true, eyes: SILVER, weapon: 'twin', cloak: [0.4, 0.08, 0.08] }, firstKingNear: { model: 'king', scale: 1.7, dead: true, eyes: PALE, weapon: 'greatsword', crown: 'first', cloak: [0.16, 0.1, 0.24] }, wilf: { model: 'king', scale: 1.08, dead: true, eyes: SILVER, robe: true, cloak: [0.3, 0.32, 0.2] },
  // The quiet country. All of them borrow the figures of others.
  gateUsher: { model: 'garrison', scale: 1.13, dead: true, eyes: SILVER, cloak: [0.62, 0.64, 0.68] }, nameTaker: { model: 'forsakenVillager', scale: 1.02, hunch: 0.26, dead: true, eyes: SILVER, cloak: [0.2, 0.2, 0.24] },
  unrelieved: { model: 'kaelBronze', scale: 1.06, hunch: 0.1, dead: true, eyes: SILVER, cloak: [0.4, 0.42, 0.42] }, gateWarden: { model: 'firstRank', scale: 1.34, dead: true, eyes: SILVER, weapon: 'greatsword', cloak: [0.8, 0.82, 0.88] },
  gatekeeper: { model: 'lowrie', scale: 1.5, hunch: 0.12, eyes: SILVER, cloak: [0.13, 0.19, 0.36] },
  edda: { model: 'maren', scale: 0.96, eyes: HEARTH }, eddaHome: { model: 'maren', scale: 0.96, eyes: HEARTH }, voss: { model: 'hesper', scale: 0.95, eyes: HEARTH }, annis: { model: 'wren', scale: 0.95, eyes: HEARTH }, col: { model: 'brannoc', scale: 0.92, hunch: 0.12, eyes: HEARTH, cloak: [0.45, 0.38, 0.28] },
  rankAnsel: { model: 'ansel', scale: 0.86, eyes: HEARTH }, rankDunn: { model: 'garrison', scale: 0.98, eyes: HEARTH }, rankFerris: { model: 'garrison', scale: 1.08, eyes: HEARTH, cloak: [0.30, 0.33, 0.38] }, rankHobb: { model: 'lowrie', scale: 0.95, eyes: HEARTH }, rankNell: { model: 'kerrow', scale: 0.92, eyes: HEARTH },
  // People of Ostrey who have come home. They borrow the figures of others.
  // People of the camp who do not talk. They borrow figures from elsewhere, at other sizes.
  camperMan: { model: 'lowrie', scale: 0.95, hunch: 0.05 }, camperWoman: { model: 'hesper', scale: 0.91 }, camperOld: { model: 'nurse', scale: 0.86, hunch: 0.12 }, camperChild: { model: 'tam', scale: 0.76 },
  baker: { model: 'lowrie', scale: 1 }, townswoman: { model: 'hesper', scale: 0.97 },
  /** The King himself. `king` below is a statue in the Court of Kings. */
  kingAlive: { model: 'king', scale: 1.01, robe: true },
  king: { model: 'thrale', scale: 1.4, weapon: 'greatsword', stone: true },
  shadeOfLight: { model: 'maren', scale: 1.35, spirit: 'light' },
  shadeOfWrath: { model: 'kael', scale: 1.12, cloak: [0.06, 0.02, 0.1], weapon: 'twin', spirit: 'shadow' },
  guardian: { model: 'guardian', scale: 1.75, weapon: 'greatsword', eyes: [1, 0.75, 0.35], stone: true },
};
/** The figure Kael wears for each armour that is not part of his usual coat. */
export const ARMOUR_MODELS: Record<string, string> = { garrison_mail: 'kaelMail', hauberk: 'kaelMail', thrale_plate: 'kaelPlate', watch_cuirass: 'kaelPlate', bronze_harness: 'kaelBronze', wallwarden_harness: 'kaelMail', sealbearer_harness: 'kaelPlate', quarry_harness: 'kaelMail', front_rank_plate: 'kaelPlate', ninth_harness: 'kaelMail', last_harness: 'kaelPlate' };
export const MODEL_FILES = [...new Set([...Object.values(LOOKS).map((l) => l.model), ...Object.values(ARMOUR_MODELS)])];
