/** What the puzzles ask of two, chapter by chapter. See Together.ts for how it is used. */
import type { Chapter } from '../../game/GameState';
import type { Condition } from '../../story/Script';
import type { Who } from './Messages';

export interface Plate { at: [number, number, number]; sign: 'sun' | 'moon' }
export interface Gate {
  chapter: Chapter;
  /** Which deeds: `i:` and the name of an interaction, or the words on the screen for anything else. */
  keys: RegExp;
  if?: Condition[];
  /** Only this hero can do it. Kael is 0 and Umbra is 1. */
  only?: Who; wrong?: string;
  /** The other one has to stand here meanwhile. */
  hold?: Plate;
  /** Both have to be within so many metres of each other. */
  near?: number;
  missing?: string;
  /** Here Umbra cannot take Kael along when she dashes: x from, x to, z from, z to. */
  apart?: [number, number, number, number];
}
const KAEL = 0, UMBRA = 1, HALL = -20;
const LIGHT: Plate = { at: [17.6, HALL, 62.9], sign: 'sun' }, EDGE: Plate = { at: [20, HALL, 17.2], sign: 'sun' };

export const GATES: Gate[] = [
  // Chapter One. The signs over the crypt: the sun answers to one sword, the moon to the other, and the blades to both.
  { chapter: 1, keys: /^i:rune_sun$/, only: KAEL, wrong: 'The sun does not know Umbra\'s hand. It is waiting for Solara, and Kael carries her.' },
  { chapter: 1, keys: /^i:rune_moon$/, only: UMBRA, wrong: 'The moon stays cold under Kael\'s hand. It is waiting for Umbra.' },
  { chapter: 1, keys: /^i:rune_blades$/, near: 3.5, missing: 'Two blades, crossed. One hand is not enough: both of you have to stand here.' },
  // The light comes in only while somebody stands on the plate beside the flame. Two of the mirrors know Kael, and one knows Umbra.
  { chapter: 1, keys: /^i:mirror_[02]$/, only: KAEL, wrong: 'This mirror is bright, and turns only for Kael.', hold: LIGHT, missing: 'The mirror will not move while the flame is covered. Umbra has to stand on the plate with the sun, beside the flame.' },
  { chapter: 1, keys: /^i:mirror_1$/, only: UMBRA, wrong: 'This mirror is dark, and turns only for Umbra.', hold: LIGHT, missing: 'The mirror will not move while the flame is covered. Kael has to stand on the plate with the sun, beside the flame.' },
  // The far stone breaks only for Umbra, while Kael keeps the light at the edge of the chasm. Then he has little time for the other two.
  { chapter: 1, keys: /^i:obelisk_2$/, if: [{ flag: 'trial_light' }, { notFlag: 'shadow_solved' }], only: UMBRA, wrong: 'Light passes straight through this stone. It breaks only for Umbra.', hold: EDGE, missing: 'The stone drinks the dark as fast as Umbra strikes it. Kael has to stand on the plate with the sun, at the edge of the chasm.', apart: [11, 29, 2, 24] },
  { chapter: 1, keys: /^i:obelisk_[01]$/, only: KAEL, wrong: 'This stone is as dark as Umbra is. It breaks only for Kael.' },

  // Chapter Two. Two beds in one ward, one ring of iron on the black door, and things that are too bright or too dark for one of them.
  { chapter: 2, keys: /^i:ansel_letter$/, only: UMBRA, wrong: 'It has slipped down behind the boards. Kael\'s hand is too big. Umbra\'s is hardly there at all.' },
  { chapter: 2, keys: /^i:dawnglass$/, only: KAEL, wrong: 'The glass is still full of morning. Umbra cannot touch it.' },
  { chapter: 2, keys: /^i:old_plate$/, near: 5, missing: 'It was made for a giant. One lifts, and the other holds the stand. Both of you have to be here.' },
  { chapter: 2, keys: /^i:roll_fire$/, near: 6, missing: 'She will not begin while somebody is missing. Both of you have to be at the fire.' },
  { chapter: 2, keys: /^i:vault_door$/, near: 5, missing: 'There are two rings on this door, too far apart for one pair of arms. Both of you have to pull.' },
  { chapter: 2, keys: /^i:nightiron$/, only: UMBRA, wrong: 'The iron is colder than the dead. It would take the skin off Kael\'s hand. Umbra does not mind it.' },
  // Chapter Three. The canal: a wheel for each, and a pump with two handles.
  { chapter: 3, keys: /^i:sluice_0$/, only: KAEL, wrong: 'There is a sun on this wheel, and it will not turn for Umbra.' },
  { chapter: 3, keys: /^i:sluice_1$/, only: UMBRA, wrong: 'The leaf wheel lies in the shadow of the wall, and Kael cannot shift it. Umbra can.' },
  { chapter: 3, keys: /^i:sluice_2$/, near: 3.5, missing: 'The pump has two handles, one on each side. Both of you have to work it.' },
  // The ropes are taken in turn, as ringers do.
  { chapter: 3, keys: /^i:pull_[02]$/, only: KAEL, wrong: 'The knot on this rope is tied for a right-handed man. Kael can hold it.' },
  { chapter: 3, keys: /^i:pull_[13]$/, only: UMBRA, wrong: 'This rope is worn as thin as a thread. Only Umbra is light enough for it.' },
  { chapter: 3, keys: /^i:king_\d$/, near: 3.5, missing: 'A king is heavier than one person. Both of you have to push.' },

  // Chapter Four. The five taps, the two beds, and the gate with a slot for each sword.
  { chapter: 4, keys: /^i:tap_[024]$/, only: KAEL, wrong: 'There is a sun on this tap. It turns for Kael.' },
  { chapter: 4, keys: /^i:tap_[13]$/, only: UMBRA, wrong: 'There is a moon on this tap. It turns for Umbra.' },
  { chapter: 4, keys: /^Lay .* on the bed with the sun/, only: KAEL, wrong: 'That is Solara\'s bed. Let the one who carries her put it there.' },
  { chapter: 4, keys: /^Lay .* on the bed with the moon/, only: UMBRA, wrong: 'That is Umbra\'s bed. She would like to do it herself.' },
  { chapter: 4, keys: /^i:gate_open$/, near: 3.5, missing: 'Two slots, one sword each. Both of you have to stand here.' },

  // Chapter Five. Nobody begins the night while the other is still out.
  { chapter: 5, keys: /^Strike the iron/, near: 9, missing: 'Not yet. Both of you should be at the iron when the night begins.' },

  // Chapter Six. One takes a letter down, and the other hangs it. The wheels: one each, and one for both.
  { chapter: 6, keys: /^Take down /, only: KAEL, wrong: 'The clips are stiff, and they bite. Kael has the gloves for it.' },
  { chapter: 6, keys: /^Hang it /, only: UMBRA, wrong: 'The clip is high up between two shelves. Only Umbra can slip in there.' },
  { chapter: 6, keys: /^Turn the wheel: WHERE BORN/, only: KAEL, wrong: 'This wheel answers to Kael. It is his file.' },
  { chapter: 6, keys: /^Turn the wheel: WHICH BANNER/, only: UMBRA, wrong: 'This wheel runs backwards in the dark behind the board. Umbra can reach it.' },
  { chapter: 6, keys: /^Turn the wheel: WHAT HE DID/, near: 3.5, missing: 'This one asks for a witness. Both of you have to stand here.' },

  // Chapter Seven. The heavy weight, and the two light ones.
  { chapter: 7, keys: /^The nine /, only: KAEL, wrong: 'Umbra puts both arms round the nine, and it does not move. Kael can lift it.' },
  { chapter: 7, keys: /^The (three|one) /, only: UMBRA, wrong: 'The small weights are cold enough to burn. They do not hurt Umbra.' },
  { chapter: 7, keys: /^i:mq_hooter$/, near: 3.5, missing: 'One has to lift the other to reach the hook. Both of you have to stand here.' },

  // Chapter Eight. The rank listens to a knight, if somebody vouches for him.
  { chapter: 8, keys: /Ask to change places with/, near: 7, only: KAEL, wrong: 'He looks straight through Umbra. He is waiting for an order from a knight.', missing: '"Who says so?" The rank wants to see two of you.' },

  // Chapter Nine. One reads the street, the other carries the loaf. Kael brings the light, and Umbra keeps the dark off it.
  { chapter: 9, keys: /Pick up /, only: KAEL, wrong: 'The trays are still hot. Kael has the gloves for it.' },
  { chapter: 9, keys: /(Change with |Put it back)/, only: UMBRA, wrong: 'Kael has his hands full. Umbra has to clear the place.' },
  { chapter: 9, keys: /^Light the lamp/, only: KAEL, near: 6, wrong: 'The taper goes out in Umbra\'s hand. It is Kael who carries the light.', missing: 'The wind takes the flame. Umbra has to stand close, and keep it off.' },

  // Chapter Ten. The candle is Umbra's, the book is read to somebody, and boots come in pairs.
  { chapter: 10, keys: /^i:ln_bed_candle$/, only: UMBRA, wrong: 'It lights itself again under Kael\'s hand. It wants the dark, and Umbra is the dark.' },
  { chapter: 10, keys: /^i:ln_bed_book$/, only: KAEL, near: 6, wrong: 'The pages stay grey for Umbra. Somebody has to read by a light.', missing: 'A story needs somebody to listen. Both of you have to be here.' },
  { chapter: 10, keys: /^i:ln_bed_boots$/, near: 6, missing: 'A left boot, and a right boot. One for each of you.' },
];
