/**
 * Chapter Nine: Ostrey, with people in it. The street tune of Chapter Three, which was in a minor key and kept stopping, has been
 * moved into the major, and somebody finishes it. In the palace a musical box plays the tune of a nursery song, a little too
 * slowly. The fights are the street tune again, with everybody playing. About 70 beats a minute.
 */
import type { Score, Section, Tune } from './types';

const STREET: Tune = ['G4 2 B4 1 D5 3', 'E5 2 D5 1 B4 3', 'C5 3 B4 3', 'A4 6', 'G4 2 B4 1 D5 3', 'C5 2 B4 1 A4 3', 'B4 2 A4 1 G4 3', 'G4 6'];
const BAKERY: Tune = ['D5 1 D5 1 E5 1 D5 3', 'B4 1 C5 1 D5 1 B4 3', 'C5 2 A4 1 B4 3', 'A4 6', 'D5 1 D5 1 E5 1 D5 3', 'E5 2 D5 1 E5 3', 'C5 1 B4 1 A4 1 B4 3', 'G4 6'];
const HOME: Tune = ['G4 3 B4 3', 'D5 4 C5 2', 'B4 3 A4 3', 'G4 6', 'E4 3 G4 3', 'A4 3 B4 3', 'G4 6', '- 6'];
const STREET_BASS = ['G2', 'C3', 'A2', 'D3', 'G2', 'A2', 'D3', 'G2'], BAKERY_BASS = ['G2', 'E3', 'A2', 'D3', 'G2', 'C3', 'D3', 'G2'], HOME_BASS = ['G2', 'G2', 'C3', 'G2', 'C3', 'D3', 'G2', 'G2'];
const REST: Section = { tune: null, voices: [], bass: ['G2', 'C3', 'D3', 'G2'] };

const NURSERY: Tune = ['E5 3 C5 3', 'D5 4 B4 2', 'C5 6', '- 6', 'E5 3 C5 3', 'D5 4 F5 2', 'E5 6', '- 6'], NURSERY_BASS = ['A2', 'E2', 'A2', 'A2', 'A2', 'D3', 'E2', 'E2'];
const HOLD: Tune = ['E4 1 G4 1 B4 1 A4 3', 'G4 1 F#4 1 G4 1 E4 3', 'C5 2 B4 1 A4 3', 'B4 6'], FINISH: Tune = ['G4 2 B4 1 D5 3', 'E5 2 D5 1 B4 3', 'C5 2 B4 1 A4 3', 'E4 6'];
const HOLD_BASS = ['E3', 'C3', 'A2', 'B2'], FINISH_BASS = ['G2', 'E3', 'A2', 'E3'];

export const CHAPTER_NINE: Score = {
  music: {
    city: { eighth: 0.43, drone: ['G2', 'D3'], sections: [
      { tune: STREET, voices: ['harp'], bass: STREET_BASS }, REST, { tune: BAKERY, voices: ['flute'], bass: BAKERY_BASS }, { tune: HOME, voices: ['harp', 'choir'], bass: HOME_BASS },
      REST, { tune: STREET, voices: ['flute', 'harp'], bass: STREET_BASS }, REST,
    ] },
    palace: { eighth: 0.6, drone: ['A2', 'E3'], still: true, sections: [{ tune: NURSERY, voices: ['bell'], bass: NURSERY_BASS }, { tune: null, voices: [], bass: ['A2', 'F2', 'E2', 'A2'] }, { tune: NURSERY, voices: ['harp', 'choir'], bass: NURSERY_BASS }] },
  },
  combat: { eighth: 0.235, drone: ['E3', 'B3'], sections: [
    { tune: HOLD, voices: ['harp'], bass: HOLD_BASS, drum: true }, { tune: HOLD, voices: ['harp', 'flute'], bass: HOLD_BASS, drum: true },
    { tune: FINISH, voices: ['choir', 'harp'], bass: FINISH_BASS, drum: true }, { tune: FINISH, voices: ['flute', 'choir', 'harp'], bass: FINISH_BASS, drum: true },
  ] },
  // Voices are not possible, so a town is made of what goes on round them: fires, water, birds and a bell.
  scenes: { city: { fire: 0.35, water: 0.45, birds: 0.3, chimes: 0.5 }, palace: { hum: 0.5, fire: 0.3 } },
};
