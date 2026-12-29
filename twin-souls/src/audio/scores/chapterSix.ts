/**
 * Chapter Six: Greywater. It is written in the Aeolian mode on E, the plain minor, at about 52 beats a minute. Out of doors
 * it is a rowing song with most of the rowers gone. Inside the rock the same notes come one at a time, with a rest after
 * each, like somebody turning pages. The fights are the tune of the pages, read faster than anybody ought to read.
 */
import type { Score, Section, Tune } from './types';

const ROW: Tune = ['E4 4 G4 2', 'B4 4 A4 2', 'G4 4 F#4 2', 'E4 6', 'G4 4 A4 2', 'B4 4 D5 2', 'C5 4 A4 2', 'B4 6'];
const NOBODY_CAME: Tune = ['B4 4 C5 2', 'B4 4 G4 2', 'A4 4 F#4 2', 'G4 6', 'E4 4 F#4 2', 'G4 4 E4 2', 'D4 4 F#4 2', 'E4 6'];
const PAGES: Tune = ['E4 2 - 1 B4 3', '- 6', 'G4 2 - 1 D5 3', '- 6', 'C5 2 - 1 A4 3', '- 6', 'B4 2 - 1 F#4 3', '- 6'];
const HER_HAND: Tune = ['G4 2 A4 2 B4 2', 'E4 6', 'A4 2 B4 2 C5 2', 'F#4 6', 'B4 2 A4 2 G4 2', 'D4 6', 'E4 6', '- 6'];
const ROW_BASS = ['E2', 'G2', 'C3', 'E2', 'C3', 'G2', 'A2', 'B2'], CAME_BASS = ['E2', 'G2', 'D3', 'G2', 'C3', 'E3', 'D3', 'E2'], PAGE_BASS = ['E2', 'E2', 'G2', 'G2', 'A2', 'A2', 'B2', 'B2'], HAND_BASS = ['E2', 'C3', 'A2', 'D3', 'G2', 'B2', 'E2', 'E2'];
const WATER: Section = { tune: null, voices: [], bass: ['E2', 'C3', 'G2', 'D3'] }, SHELVES: Section = { tune: null, voices: [], bass: ['E2', 'E2', 'C3', 'B2'] };

const QUICKLY: Tune = ['E4 2 B4 1 G4 3', 'F#4 2 A4 1 B4 3', 'E4 2 B4 1 D5 3', 'C5 2 B4 1 F#4 3'], INDEX: Tune = ['G4 1 A4 1 B4 1 E5 3', 'D5 2 B4 1 A4 3', 'G4 1 A4 1 B4 1 C5 3', 'B4 6'];
const QUICK_BASS = ['E2', 'D3', 'G2', 'B2'], INDEX_BASS = ['E2', 'G2', 'C3', 'B2'];

export const CHAPTER_SIX: Score = {
  music: {
    island: { eighth: 0.575, drone: ['E2', 'B2'], sections: [
      WATER, { tune: ROW, voices: ['flute'], bass: ROW_BASS }, WATER, { tune: NOBODY_CAME, voices: ['choir'], bass: CAME_BASS },
      { tune: ROW, voices: ['harp', 'choir'], bass: ROW_BASS }, WATER, { tune: NOBODY_CAME, voices: ['flute', 'harp'], bass: CAME_BASS },
    ] },
    archive: { eighth: 0.56, drone: ['E2', 'B2'], still: true, sections: [
      { tune: PAGES, voices: ['harp'], bass: PAGE_BASS }, SHELVES, { tune: HER_HAND, voices: ['flute'], bass: HAND_BASS },
      SHELVES, { tune: PAGES, voices: ['harp', 'choir'], bass: PAGE_BASS }, { tune: HER_HAND, voices: ['choir'], bass: HAND_BASS }, SHELVES,
    ] },
  },
  combat: { eighth: 0.255, drone: ['E2', 'B2'], sections: [
    { tune: QUICKLY, voices: ['harp'], bass: QUICK_BASS, drum: true }, { tune: QUICKLY, voices: ['harp', 'flute'], bass: QUICK_BASS, drum: true },
    { tune: INDEX, voices: ['choir', 'harp'], bass: INDEX_BASS, drum: true }, { tune: INDEX, voices: ['choir', 'flute'], bass: INDEX_BASS, drum: true },
  ] },
  // The sea on every side, and then, below, a great deal of paper and one slow drip.
  scenes: { island: { water: 0.8, wind: 0.75, birds: 0.1 }, archive: { fire: 0.22, hum: 0.25, drips: 0.12 } },
};
