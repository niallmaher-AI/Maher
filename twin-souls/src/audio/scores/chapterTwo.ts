/**
 * Chapter Two: the mountain. The mode is Dorian on A: a minor scale with a raised sixth note (F sharp), which sounds
 * wide and cold but not hopeless. Low voices carry most of it, because the dead here remember. About 56 beats a minute.
 */
import type { Score, Section, Tune } from './types';

const CAIRN: Tune = ['A4 4 E4 2', 'G4 3 F#4 3', 'E4 6', '- 6', 'A4 4 C5 2', 'B4 3 G4 3', 'A4 6', '- 6'];
const SNOW: Tune = ['C5 3 B4 3', 'A4 3 G4 3', 'F#4 4 G4 2', 'A4 6', 'E4 3 G4 3', 'F#4 3 D4 3', 'E4 6', '- 6'];
const HEIGHT: Tune = ['E5 6', 'D5 3 B4 3', 'C5 4 A4 2', 'B4 6', 'A4 3 B4 3', 'G4 3 E4 3', 'A4 6', '- 6'];
const CAIRN_BASS = ['A2', 'D3', 'A2', 'A2', 'A2', 'G2', 'A2', 'A2'], SNOW_BASS = ['A2', 'A2', 'D3', 'D3', 'C3', 'D3', 'A2', 'E3'], HEIGHT_BASS = ['A2', 'G2', 'A2', 'E3', 'D3', 'C3', 'A2', 'A2'];
const REST: Section = { tune: null, voices: [], bass: ['A2', 'D3', 'G2', 'A2'] };

const STEADY: Tune = ['A4 3 E4 3', 'G4 2 A4 1 B4 3', 'A4 2 G4 1 E4 3', 'D4 3 E4 3'], ANSWER: Tune = ['C5 3 B4 3', 'A4 2 B4 1 G4 3', 'F#4 2 G4 1 A4 3', 'A4 6'];
const STEADY_BASS = ['A2', 'G2', 'A2', 'A2'], ANSWER_BASS = ['A2', 'G2', 'D3', 'A2'];

export const CHAPTER_TWO: Score = {
  music: {
    mountain: { eighth: 0.54, drone: ['A3', 'E4'], sections: [
      REST,
      { tune: CAIRN, voices: ['choir'], bass: CAIRN_BASS },
      { tune: CAIRN, voices: ['flute'], bass: CAIRN_BASS },
      { tune: SNOW, voices: ['harp'], bass: SNOW_BASS },
      REST,
      { tune: HEIGHT, voices: ['choir', 'harp'], bass: HEIGHT_BASS },
      { tune: SNOW, voices: ['flute'], bass: SNOW_BASS },
      { tune: CAIRN, voices: ['bell'], bass: CAIRN_BASS },
    ] },
  },
  combat: { eighth: 0.3, drone: ['A3', 'E4'], sections: [
    { tune: STEADY, voices: ['harp'], bass: STEADY_BASS, drum: true }, { tune: STEADY, voices: ['harp', 'choir'], bass: STEADY_BASS, drum: true },
    { tune: ANSWER, voices: ['choir'], bass: ANSWER_BASS, drum: true }, { tune: ANSWER, voices: ['harp', 'flute'], bass: ANSWER_BASS, drum: true },
  ] },
  scenes: { mountain: { wind: 0.75, water: 0.7, chimes: 2 } },
};
