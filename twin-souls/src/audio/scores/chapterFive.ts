/**
 * Chapter Five: the camp on the south road. It is a song that four thousand people half know. The mode is Mixolydian on G, which
 * is a major scale with one note that will not quite look up, and the tunes are short and plain, as songs are that get sung over
 * a pot. About 66 beats a minute. The fights are the same song, stamped.
 */
import type { Score, Section, Tune } from './types';

const ROUND_THE_FIRE: Tune = ['G4 3 B4 1 D5 2', 'C5 3 B4 1 A4 2', 'G4 3 A4 1 B4 2', 'A4 6', 'G4 3 B4 1 D5 2', 'F4 3 G4 1 A4 2', 'B4 2 A4 2 F4 2', 'G4 6'];
const SOUTH_ROAD: Tune = ['D4 4 G4 2', 'A4 4 B4 2', 'C5 4 A4 2', 'B4 6', 'D5 4 C5 2', 'A4 4 F4 2', 'G4 4 F4 2', 'D4 6'];
const NOBODY_SLEEPS: Tune = ['B4 4 A4 2', 'G4 6', 'A4 4 F4 2', 'E4 6', 'F4 4 G4 2', 'A4 6', 'G4 6', '- 6'];
const FIRE_BASS = ['G2', 'C3', 'G2', 'D3', 'G2', 'F2', 'D3', 'G2'], ROAD_BASS = ['G2', 'D3', 'F2', 'G2', 'C3', 'F2', 'C3', 'D3'], SLEEP_BASS = ['G2', 'E3', 'F2', 'C3', 'F2', 'D3', 'G2', 'G2'];
const REST: Section = { tune: null, voices: [], bass: ['G2', 'F2', 'C3', 'G2'] };

const HOLD: Tune = ['G4 2 G4 1 B4 3', 'A4 2 F4 1 G4 3', 'G4 2 G4 1 D5 3', 'C5 3 A4 3'], TOGETHER: Tune = ['D5 3 B4 3', 'C5 2 A4 1 F4 3', 'B4 2 G4 1 A4 3', 'G4 6'];
const HOLD_BASS = ['G2', 'F2', 'G2', 'D3'], TOGETHER_BASS = ['G2', 'F2', 'C3', 'G2'];

export const CHAPTER_FIVE: Score = {
  music: {
    camp: { eighth: 0.455, drone: ['G2', 'D3'], sections: [
      REST,
      { tune: ROUND_THE_FIRE, voices: ['flute'], bass: FIRE_BASS },
      { tune: SOUTH_ROAD, voices: ['harp'], bass: ROAD_BASS },
      REST,
      { tune: NOBODY_SLEEPS, voices: ['choir'], bass: SLEEP_BASS },
      { tune: ROUND_THE_FIRE, voices: ['harp', 'flute'], bass: FIRE_BASS },
      REST,
      { tune: SOUTH_ROAD, voices: ['choir', 'harp'], bass: ROAD_BASS },
    ] },
  },
  combat: { eighth: 0.27, drone: ['G2', 'D3'], sections: [
    { tune: HOLD, voices: ['harp'], bass: HOLD_BASS, drum: true }, { tune: HOLD, voices: ['harp', 'flute'], bass: HOLD_BASS, drum: true },
    { tune: TOGETHER, voices: ['choir', 'harp'], bass: TOGETHER_BASS, drum: true }, { tune: TOGETHER, voices: ['choir', 'flute'], bass: TOGETHER_BASS, drum: true },
  ] },
  // A great many small fires, and the wind over an open field. Nobody is talking loudly.
  scenes: { camp: { fire: 0.6, wind: 0.4, birds: 0.12 } },
};
