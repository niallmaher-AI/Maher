/**
 * Chapter Four: the older city. It is a lullaby. The mode is Dorian on D, which is a sad scale with one hopeful note in it, and
 * the tune only ever rocks between a few neighbours, as somebody does who has sung it ten thousand times. About 52 beats a
 * minute. Beside the door there is only the beginning of it, over and over, because he has forgotten how it goes on.
 */
import type { Score, Section, Tune } from './types';

const CRADLE: Tune = ['A4 4 G4 2', 'A4 4 F4 2', 'G4 4 E4 2', 'D4 6', 'F4 4 G4 2', 'A4 4 C5 2', 'B4 4 G4 2', 'A4 6'];
const ROCKING: Tune = ['D5 4 C5 2', 'A4 4 B4 2', 'C5 4 A4 2', 'G4 6', 'F4 3 G4 3', 'A4 4 F4 2', 'E4 4 C4 2', 'D4 6'];
const LAMPS: Tune = ['D4 3 A4 3', '- 6', 'G4 3 B4 3', '- 6', 'F4 3 C5 3', 'A4 6', 'G4 3 E4 3', 'D4 6'];
const TWO_BEDS: Tune = ['F4 2 A4 1 D5 3', 'C5 4 A4 2', 'B4 2 G4 1 E4 3', 'F4 6', 'D4 2 F4 1 A4 3', 'G4 4 F4 2', 'E4 3 C4 3', 'D4 6'];
const CRADLE_BASS = ['D3', 'D3', 'C3', 'D3', 'F2', 'F2', 'G2', 'A2'], ROCKING_BASS = ['D3', 'F2', 'A2', 'G2', 'F2', 'D3', 'C3', 'D3'], LAMPS_BASS = ['D3', 'D3', 'G2', 'G2', 'F2', 'F2', 'C3', 'D3'], BEDS_BASS = ['D3', 'F2', 'G2', 'F2', 'D3', 'G2', 'C3', 'D3'];
const REST: Section = { tune: null, voices: [], bass: ['D3', 'C3', 'F2', 'G2'] };

const FORGOTTEN: Tune = ['A4 6', 'G4 6', '- 6', 'A4 4 F4 2', '- 6', '- 6', 'A4 6', '- 6'], FORGOTTEN_BASS = ['D3', 'D3', 'C3', 'F2', 'F2', 'C3', 'D3', 'D3'];

const COUNTED: Tune = ['D4 2 F4 1 A4 3', 'G4 2 E4 1 C4 3', 'D4 2 F4 1 G4 3', 'A4 6'], TOGETHER: Tune = ['D5 3 A4 3', 'C5 2 B4 1 G4 3', 'A4 3 F4 3', 'E4 3 D4 3'];
const COUNTED_BASS = ['D3', 'C3', 'G2', 'A2'], TOGETHER_BASS = ['D3', 'G2', 'F2', 'D3'];

export const CHAPTER_FOUR: Score = {
  music: {
    undercity: { eighth: 0.575, drone: ['D3', 'A3'], sections: [
      REST,
      { tune: CRADLE, voices: ['bell'], bass: CRADLE_BASS },
      REST,
      { tune: ROCKING, voices: ['harp'], bass: ROCKING_BASS },
      { tune: LAMPS, voices: ['flute'], bass: LAMPS_BASS },
      REST,
      { tune: TWO_BEDS, voices: ['harp', 'flute'], bass: BEDS_BASS },
      { tune: CRADLE, voices: ['choir'], bass: CRADLE_BASS },
    ] },
    door: { eighth: 0.66, drone: ['D3', 'F3'], still: true, sections: [REST, { tune: FORGOTTEN, voices: ['choir'], bass: FORGOTTEN_BASS }, REST, { tune: FORGOTTEN, voices: ['bell'], bass: FORGOTTEN_BASS }] },
  },
  combat: { eighth: 0.285, drone: ['D3', 'A3'], sections: [
    { tune: COUNTED, voices: ['harp'], bass: COUNTED_BASS, drum: true }, { tune: COUNTED, voices: ['harp', 'bell'], bass: COUNTED_BASS, drum: true },
    { tune: TOGETHER, voices: ['flute', 'harp'], bass: TOGETHER_BASS, drum: true }, { tune: TOGETHER, voices: ['choir', 'harp'], bass: TOGETHER_BASS, drum: true },
  ] },
  // Lamps burning, and a very old, very large quiet. A thread of water below. Nothing alive, and nothing that means harm.
  scenes: { undercity: { fire: 0.55, hum: 0.35, water: 0.18, chimes: 0.35 }, door: { hum: 0.85, wind: 0.2, drips: 0.35 } },
};
