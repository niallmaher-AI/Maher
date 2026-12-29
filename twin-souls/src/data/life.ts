/** What makes Harrowmere feel lived in: where people walk, what they say as Kael passes, animals, and passing events. */
import type { SoundName } from '../audio/AudioManager';
import type { Condition } from '../story/Script';

type Spot = [x: number, z: number];

/** Short walks people take when Kael is not near them. The first set whose conditions are met is used. */
export const ROUTINES: Record<string, { if?: Condition[]; spots: Spot[] }[]> = {
  maren: [{ spots: [[42.3, 19.2], [43.6, 18.2], [44.6, 19.6]] }],
  wren: [{ if: [{ flag: 'chapter_complete' }, { flag: 'corin_saved' }], spots: [] }, { spots: [[-41, -19.4], [-39.2, -19.2], [-42.4, -18.8]] }],
  tam: [{ if: [{ flag: 'chapter_complete' }], spots: [[-3.4, 5.4], [-5, 1], [-2.4, -4.2], [4, -3.4]] }, { if: [{ flag: 'tam_safe' }], spots: [[41, 13.6], [45.4, 12.6], [43.2, 14.6]] }, { spots: [] }],
  hesper: [{ if: [{ flag: 'chapter_complete' }], spots: [] }, { spots: [[-56, 45.6], [-55, 48.2], [-57, 45.4]] }],
};

/** Places where someone starts out or ends up, apart from their walks: Tam's hiding place and Hesper's stone. */
const HOMES: Spot[] = [[-47.2, -3.2], [-56, 45.6]];

/** Said aloud as Kael passes. Each line is used once, in order, when its conditions are met. */
export interface Bark { who: string; if?: Condition[]; text: string }
export const BARKS: Bark[] = [
  { who: 'maren', if: [{ flag: 'maren_met' }, { flag: 'tam_safe' }, { notFlag: 'chapter_complete' }], text: '"Tam! Neck. And behind the ears."' },
  { who: 'maren', if: [{ flag: 'maren_met' }, { flag: 'corin_saved' }], text: '"I saw Corin go by. I waved. He waved. I had to sit down."' },
  { who: 'maren', if: [{ flag: 'maren_met' }, { flag: 'corin_lost' }], text: '"The hammering has stopped, up on the chapel road. I heard it stop."' },
  { who: 'maren', if: [{ flag: 'maren_met' }, { flag: 'dog_friend' }], text: '"Is that Garrick\'s dog? She\'s not coming in. Oh, all right, she can come in."' },
  { who: 'maren', if: [{ flag: 'maren_met' }, { flag: 'graves_named' }], text: '"Edda, Col and Anneke. I said them over again last night. It helps."' },
  { who: 'wren', if: [{ flag: 'dog_friend' }], text: '"Bramble! You great daft lump."' },
  { who: 'wren', if: [{ flag: 'used_secret_box' }], text: '"You opened the box. It said keep out. It was very clear."' },
  { who: 'wren', if: [{ flag: 'corin_saved' }, { notFlag: 'chapter_complete' }], text: '"I keep listening for his step. It\'s the left one that drags."' },
  { who: 'tam', if: [{ flag: 'tam_safe' }, { flag: 'dog_friend' }], text: '"Bramble likes you! She only likes people with food."' },
  { who: 'tam', if: [{ flag: 'tam_safe' }, { flag: 'beat_kings_patrol' }], text: '"I saw you get the soldiers. I was not watching through the fence. I was guarding the fence."' },
  { who: 'tam', if: [{ flag: 'tam_safe' }, { flag: 'patrol_dismissed' }], text: '"Those soldiers ran off! Did you do a scary face? Do the face."' },
  { who: 'tam', if: [{ flag: 'tam_safe' }, { notFlag: 'chapter_complete' }], text: '"That hen\'s called Sir Kael. No reason."' },
  { who: 'hesper', if: [{ flag: 'ewe_thanked' }], text: '"Look at her. Not a word of thanks to either of us."' },
  { who: 'hesper', if: [{ flag: 'hesper_met' }, { flag: 'corin_resolved' }], text: '"There\'s one fewer humming today. I don\'t know if that\'s good news."' },
  { who: 'brannoc', if: [{ flag: 'brannoc_met' }, { notFlag: 'brannoc_helped' }], text: '"Still not dead. I\'ll let you know."' },
  { who: 'brannoc', if: [{ flag: 'letter_given' }], text: '"Bees. He\'s written four pages about bees."' },
  // New lines go at the end. A line that has been said is remembered by its place in this list.
  { who: 'tam', if: [{ flag: 'tam_safe' }, { known: 'mercy' }], text: '"Sir Kael the hen let a worm go this morning. I think it\'s catching."' },
  { who: 'tam', if: [{ flag: 'tam_safe' }, { known: 'fear' }], text: '"Are you cross? You look cross. I\'m going to stand behind this hen."' },
  { who: 'tam', if: [{ flag: 'tam_safe' }, { known: 'deceit' }], text: '"Is that true, or is it true the way you say things to soldiers?"' },
];

/** Things that happen around Kael on the surface. `once` events also give him something to think about. */
export interface Ambient { id: string; if?: Condition[]; sound: SoundName; thought?: string; once?: boolean; /** Happens this many seconds after the flag in `if` is first seen, instead of at random. */ after?: number }
export const AMBIENT: Ambient[] = [
  { id: 'bell', if: [{ flag: 'corin_resolved' }], after: 14, sound: 'bell', once: true, thought: 'The chapel bell. That bell is lying in the grass. I walked past it.' },
  { id: 'cooper', if: [{ flag: 'reached_square' }, { notFlag: 'corin_resolved' }], after: 40, sound: 'knock', once: true, thought: 'Hammering, up towards the chapel. Three blows and a rest. That is how you set a barrel hoop.' },
  { id: 'horn', if: [{ flag: 'beat_kings_patrol' }], after: 30, sound: 'horn', once: true, thought: 'A royal horn, a long way off. Somebody has noticed that a patrol is late.' },
  { id: 'horn_kind', if: [{ flag: 'patrol_dismissed' }], after: 30, sound: 'horn', once: true, thought: 'A royal horn, far down the road. Two men are not answering it. Good.' },
  { id: 'voices', if: [{ flag: 'swords_stirred' }, { notFlag: 'chapter_complete' }], sound: 'whisper', once: true, thought: 'Voices under the road. They are not talking to me. They are practising my name.' },
  { id: 'crow', if: [{ notFlag: 'chapter_complete' }], sound: 'crow' },
  { id: 'whisper', if: [{ flag: 'reached_square' }, { notFlag: 'chapter_complete' }], sound: 'whisper' },
  { id: 'birdsong', if: [{ flag: 'chapter_complete' }], sound: 'bird', once: true, thought: 'A thrush. I had not noticed there were none until now.' },
  { id: 'bird', if: [{ flag: 'chapter_complete' }], sound: 'bird' },
];

export const ANIMALS = {
  /** Where the smith's dog hides until somebody feeds her. */
  dog: [22, -6.4] as Spot,
  ewe: { caught: [58, -28] as Spot, home: [-54, 44.4] as Spot },
  hens: [[40.6, 14.4], [42, 13.2], [44.4, 14.2]] as Spot[],
  /** Flocks that take off when Kael comes close. */
  crows: [[3.5, -20], [-6.5, 4], [18, 52], [-24, 15], [2, 34], [36, 8], [-50, 14]] as Spot[],
  deer: [[-70, -26], [-72, -24], [74, 24]] as Spot[],
};

/** Every spot that people and animals here depend on. Nothing can be built on them, and no heap of materials is left there. */
export const LIFE_CLEAR: Spot[] = [...HOMES, ...Object.values(ROUTINES).flatMap((sets) => sets.flatMap((r) => r.spots)), ANIMALS.dog, ANIMALS.ewe.caught, ANIMALS.ewe.home];
