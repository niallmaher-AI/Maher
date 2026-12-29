/**
 * Chapter Seven: the high moor and the quarry. It is written in the Dorian mode on D, at about 50 beats a minute. The tune on the
 * moor is made for two voices, a question and an answer, and for most of the time only one of them is there. In the quarry it is
 * taken to pieces, a note at a time. The fights are the same question, asked again and again by somebody who will not wait.
 */
import type { Score, Section, Tune } from './types';

const ASKS: Tune = ['D4 4 F4 2', 'A4 6', 'G4 4 A4 2', 'C5 6', 'B4 4 G4 2', 'A4 6', '- 6', '- 6'];
const ANSWERS: Tune = ['F5 4 E5 2', 'D5 6', 'C5 4 B4 2', 'A4 6', 'G4 4 B4 2', 'A4 4 F4 2', 'E4 4 F4 2', 'D4 6'];
const CHIPS: Tune = ['D4 3 - 3', 'A4 3 - 3', 'F4 3 - 3', 'G4 3 - 3', 'D4 3 - 3', 'C5 3 - 3', 'B4 3 - 3', 'A4 6'];
const NAMES: Tune = ['A4 2 B4 1 C5 3', 'B4 6', 'G4 2 A4 1 B4 3', 'A4 6', 'F4 2 G4 1 A4 3', 'G4 6', 'E4 2 F4 1 G4 3', 'D4 6'];
const ASK_BASS = ['D3', 'D3', 'G2', 'C3', 'G2', 'D3', 'A2', 'D3'], ANSWER_BASS = ['D3', 'G2', 'C3', 'D3', 'G2', 'D3', 'A2', 'D3'], CHIP_BASS = ['D3', 'D3', 'F2', 'G2', 'D3', 'C3', 'G2', 'D3'], NAME_BASS = ['A2', 'G2', 'C3', 'F2', 'D3', 'G2', 'A2', 'D3'];
const WIND: Section = { tune: null, voices: [], bass: ['D3', 'C3', 'G2', 'D3'] }, ROCK: Section = { tune: null, voices: [], bass: ['D3', 'D3', 'F2', 'G2'] };

const WILL_NOT_WAIT: Tune = ['D4 1 F4 1 A4 1 A4 3', 'G4 1 A4 1 C5 1 C5 3', 'B4 1 G4 1 B4 1 A4 3', 'F4 2 E4 1 D4 3'], ONCE_MORE: Tune = ['F5 2 E5 1 D5 3', 'C5 2 B4 1 A4 3', 'G4 2 B4 1 A4 3', 'E4 3 D4 3'];
const WAIT_BASS = ['D3', 'C3', 'G2', 'D3'], MORE_BASS = ['D3', 'C3', 'G2', 'A2'];

export const CHAPTER_SEVEN: Score = {
  music: {
    moor: { eighth: 0.6, drone: ['D2', 'A2'], sections: [
      WIND, { tune: ASKS, voices: ['flute'], bass: ASK_BASS }, WIND, { tune: ASKS, voices: ['harp'], bass: ASK_BASS },
      { tune: ANSWERS, voices: ['choir'], bass: ANSWER_BASS }, WIND, { tune: ASKS, voices: ['flute', 'harp'], bass: ASK_BASS }, { tune: ANSWERS, voices: ['harp', 'choir'], bass: ANSWER_BASS },
    ] },
    quarry: { eighth: 0.62, drone: ['D2', 'A2'], still: true, sections: [
      { tune: CHIPS, voices: ['harp'], bass: CHIP_BASS }, ROCK, { tune: NAMES, voices: ['choir'], bass: NAME_BASS },
      ROCK, { tune: CHIPS, voices: ['bell'], bass: CHIP_BASS }, { tune: NAMES, voices: ['flute', 'choir'], bass: NAME_BASS }, ROCK,
    ] },
  },
  combat: { eighth: 0.25, drone: ['D2', 'A2'], sections: [
    { tune: WILL_NOT_WAIT, voices: ['harp'], bass: WAIT_BASS, drum: true }, { tune: WILL_NOT_WAIT, voices: ['harp', 'choir'], bass: WAIT_BASS, drum: true },
    { tune: ONCE_MORE, voices: ['flute', 'harp'], bass: MORE_BASS, drum: true }, { tune: ONCE_MORE, voices: ['choir', 'harp'], bass: MORE_BASS, drum: true },
  ] },
  // A great deal of wind, and a lark. In the quarry the wind goes over the top, and something under the floor hums.
  scenes: { moor: { wind: 0.95, birds: 0.25, leaves: 0.15 }, quarry: { wind: 0.35, drips: 0.2, hum: 0.35 } },
};
