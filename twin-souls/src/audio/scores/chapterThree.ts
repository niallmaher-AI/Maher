/**
 * Chapter Three: the King's city. The mode is Aeolian on E, a plain minor scale, with long pauses, as if somebody were trying
 * to remember a tune that used to be played in the square. A harp in an empty street, answered from another one. About 54
 * beats a minute, and slower in the palace, where there is hardly a tune at all.
 */
import type { Score, Section, Tune } from './types';

const STREET: Tune = ['E4 3 B4 3', 'G4 4 A4 2', 'B4 6', '- 6', 'C5 3 B4 3', 'G4 2 F#4 1 E4 3', 'F#4 6', '- 6'];
const LANTERNS: Tune = ['B4 2 A4 1 G4 3', 'A4 3 B4 3', 'E4 6', '- 3 E4 3', 'G4 3 A4 3', 'B4 3 D5 3', 'B4 6', '- 6'];
const WATER: Tune = ['D5 4 B4 2', 'C5 3 A4 3', 'B4 4 G4 2', 'A4 6', 'G4 3 E4 3', 'F#4 4 D4 2', 'E4 6', '- 6'];
const HOME: Tune = ['G4 3 B4 3', 'D5 4 C5 2', 'B4 3 A4 3', 'G4 6', 'E4 3 G4 3', 'A4 3 F#4 3', 'E4 6', '- 6'];
const STREET_BASS = ['E3', 'C3', 'G2', 'G2', 'A2', 'C3', 'B2', 'B2'], LANTERN_BASS = ['E3', 'A2', 'C3', 'C3', 'E3', 'G2', 'B2', 'B2'], WATER_BASS = ['G2', 'A2', 'E3', 'D3', 'C3', 'D3', 'E3', 'E3'], HOME_BASS = ['E3', 'G2', 'G2', 'C3', 'C3', 'D3', 'E3', 'E3'];
const REST: Section = { tune: null, voices: [], bass: ['E3', 'C3', 'G2', 'B2'] };

const THRONE: Tune = ['E4 6', '- 6', 'F#4 3 G4 3', '- 6', 'B4 6', 'A4 6', 'E4 6', '- 6'], THRONE_BASS = ['E3', 'E3', 'C3', 'C3', 'G2', 'A2', 'E3', 'E3'];

const CALLED: Tune = ['E4 2 G4 1 B4 3', 'A4 3 F#4 3', 'G4 2 A4 1 B4 3', 'E4 6'], NAMES: Tune = ['D5 3 B4 3', 'C5 2 B4 1 A4 3', 'G4 3 F#4 3', 'E4 3 B4 3'];
const CALLED_BASS = ['E3', 'D3', 'C3', 'E3'], NAMES_BASS = ['G2', 'A2', 'B2', 'E3'];

export const CHAPTER_THREE: Score = {
  music: {
    city: { eighth: 0.555, drone: ['E3', 'B3'], sections: [
      REST,
      { tune: STREET, voices: ['harp'], bass: STREET_BASS },
      REST,
      { tune: LANTERNS, voices: ['flute'], bass: LANTERN_BASS },
      { tune: WATER, voices: ['harp', 'choir'], bass: WATER_BASS },
      REST,
      { tune: HOME, voices: ['flute', 'harp'], bass: HOME_BASS },
      { tune: STREET, voices: ['bell'], bass: STREET_BASS },
    ] },
    palace: { eighth: 0.64, drone: ['E3', 'G3'], still: true, sections: [REST, { tune: THRONE, voices: ['choir'], bass: THRONE_BASS }, REST, { tune: THRONE, voices: ['bell'], bass: THRONE_BASS }] },
  },
  combat: { eighth: 0.29, drone: ['E3', 'B3'], sections: [
    { tune: CALLED, voices: ['harp'], bass: CALLED_BASS, drum: true }, { tune: CALLED, voices: ['harp', 'choir'], bass: CALLED_BASS, drum: true },
    { tune: NAMES, voices: ['flute'], bass: NAMES_BASS, drum: true }, { tune: NAMES, voices: ['choir', 'harp'], bass: NAMES_BASS, drum: true },
  ] },
  // Water moving under the stones, a slow wind, and a vane or a shop sign turning somewhere. No birds: they have gone too.
  scenes: { city: { wind: 0.4, water: 0.55, chimes: 1, owl: 0.5 }, palace: { hum: 0.7, wind: 0.2, drips: 0.5 } },
};
