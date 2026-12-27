/**
 * Chapter Eight: the quiet country. It is written in the Aeolian mode on A, at about 44 beats a minute, and it is mostly made of the
 * spaces. The tune is one that somebody is trying to remember: each time it gets a little further before it stops. At the gate it is
 * a very slow bell and a choir. The fights are the same tune with all of its notes, and in time.
 */
import type { Score, Section, Tune } from './types';

const HALF_OF_IT: Tune = ['A4 3 C5 3', 'B4 4 G4 2', 'A4 6', '- 6', 'A4 3 C5 3', 'D5 6', '- 6', '- 6'];
const MORE_OF_IT: Tune = ['A4 3 C5 3', 'B4 4 G4 2', 'A4 6', 'E4 6', 'A4 3 C5 3', 'D5 4 C5 2', 'B4 6', 'A4 6'];
const LAMP: Tune = ['E5 4 D5 2', 'C5 6', 'D5 4 B4 2', 'A4 6', 'C5 4 B4 2', 'G4 6', 'A4 6', '- 6'];
const LETTERS: Tune = ['A4 6', '- 6', 'E4 6', '- 6', 'F4 6', '- 6', 'E4 6', '- 6'];
const TUNE_BASS = ['A2', 'G2', 'F2', 'E2', 'A2', 'D3', 'E2', 'A2'], LAMP_BASS = ['A2', 'F2', 'G2', 'D3', 'F2', 'C3', 'D3', 'A2'], LETTER_BASS = ['A2', 'A2', 'E2', 'E2', 'F2', 'F2', 'E2', 'E2'];
const SPACE: Section = { tune: null, voices: [], bass: ['A2', 'F2', 'G2', 'A2'] };

const ALL_OF_IT: Tune = ['A4 1 C5 1 B4 1 A4 3', 'B4 1 G4 1 A4 1 E4 3', 'A4 1 C5 1 D5 1 C5 3', 'B4 2 G4 1 A4 3'], ONE_AT_A_TIME: Tune = ['E5 2 D5 1 C5 3', 'D5 2 B4 1 A4 3', 'C5 2 B4 1 G4 3', 'A4 6'];
const ALL_BASS = ['A2', 'E2', 'F2', 'G2'], ONE_BASS = ['A2', 'G2', 'F2', 'E2'];

export const CHAPTER_EIGHT: Score = {
  music: {
    quiet: { eighth: 0.68, drone: ['A2', 'E3'], still: true, sections: [
      SPACE, { tune: HALF_OF_IT, voices: ['harp'], bass: TUNE_BASS }, SPACE, { tune: LAMP, voices: ['flute'], bass: LAMP_BASS },
      SPACE, { tune: MORE_OF_IT, voices: ['harp'], bass: TUNE_BASS }, SPACE, { tune: LAMP, voices: ['harp', 'choir'], bass: LAMP_BASS },
    ] },
    gate: { eighth: 0.7, drone: ['A2', 'E3'], still: true, sections: [
      { tune: LETTERS, voices: ['bell'], bass: LETTER_BASS }, SPACE, { tune: LETTERS, voices: ['choir'], bass: LETTER_BASS }, { tune: MORE_OF_IT, voices: ['choir'], bass: TUNE_BASS }, SPACE,
    ] },
  },
  combat: { eighth: 0.25, drone: ['A2', 'E3'], sections: [
    { tune: ALL_OF_IT, voices: ['harp'], bass: ALL_BASS, drum: true }, { tune: ALL_OF_IT, voices: ['harp', 'choir'], bass: ALL_BASS, drum: true },
    { tune: ONE_AT_A_TIME, voices: ['flute', 'harp'], bass: ONE_BASS, drum: true }, { tune: ONE_AT_A_TIME, voices: ['choir', 'harp'], bass: ONE_BASS, drum: true },
  ] },
  // Hardly anything at all: no birds, no leaves, and a river that makes no sound.
  scenes: { quiet: { hum: 0.22 }, gate: { hum: 0.4, chimes: 0.15 } },
};
