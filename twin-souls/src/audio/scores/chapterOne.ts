/**
 * Chapter One: Harrowmere. The mode is Mixolydian on G: like a major key, but its seventh note is lowered, which keeps it
 * warm without sounding triumphant. A harp and a wooden flute, over a low drone. About 65 beats a minute.
 */
import type { Score, Section, Tune } from './types';

const HOME: Tune = ['G4 3 D4 3', 'E4 2 F4 1 G4 3', 'A4 3 G4 2 E4 1', 'D4 6', 'G4 3 D4 3', 'E4 2 F4 1 G4 3', 'A4 3 F4 3', 'G4 6'];
const FIELDS: Tune = ['B4 3 D5 3', 'C5 2 B4 1 A4 3', 'B4 2 A4 1 G4 3', 'A4 6', 'C5 3 B4 2 A4 1', 'G4 3 E4 3', 'F4 2 E4 1 F4 3', 'G4 6'];
const EVENING: Tune = ['D5 6', 'C5 3 A4 3', 'B4 6', '- 6', 'G4 3 A4 3', 'C5 3 A4 3', 'G4 6', '- 6'];
const HOME_BASS = ['G2', 'C3', 'C3', 'D3', 'G2', 'C3', 'F2', 'G2'], FIELDS_BASS = ['G2', 'F2', 'G2', 'D3', 'F2', 'C3', 'F2', 'G2'], EVENING_BASS = ['G2', 'F2', 'G2', 'G2', 'C3', 'F2', 'G2', 'G2'];
/** Between verses the tune stops and leaves room for the background sounds. */
const REST: Section = { tune: null, voices: [], bass: ['G2', 'C3', 'F2', 'G2'] };

const LAMP: Tune = ['D4 6', '- 6', 'F4 3 E4 3', 'D4 6', '- 6', 'A3 3 C4 3', 'D4 6', '- 6', 'G4 6', 'F4 3 E4 3', 'D4 6', '- 6'];
const LAMP_BASS = ['D3', 'D3', 'F2', 'G2', 'G2', 'A2', 'D3', 'D3', 'C3', 'A2', 'D3', 'D3'];
const VAULT: Tune = ['G3 6', 'A3 3 C4 3', 'D4 6', 'D4 6', 'E4 3 D4 3', 'C4 6', 'A3 6', 'G3 6', '- 6'];
const VAULT_BASS = ['G2', 'F2', 'G2', 'G2', 'C3', 'C3', 'F2', 'G2', 'G2'];

const STEADY: Tune = ['G4 2 A4 1 B4 3', 'A4 2 G4 1 F4 3', 'G4 2 F4 1 D4 3', 'F4 3 G4 3'], ANSWER: Tune = ['D5 3 B4 3', 'C5 2 A4 1 F4 3', 'G4 2 A4 1 F4 3', 'G4 6'];
const STEADY_BASS = ['G2', 'F2', 'G2', 'G2'], ANSWER_BASS = ['G2', 'F2', 'F2', 'G2'];

export const CHAPTER_ONE: Score = {
  music: {
    surface: { eighth: 0.46, drone: ['G3', 'D4'], sections: [
      REST,
      { tune: HOME, voices: ['harp'], bass: HOME_BASS },
      { tune: HOME, voices: ['flute'], bass: HOME_BASS },
      { tune: FIELDS, voices: ['flute'], bass: FIELDS_BASS },
      REST,
      { tune: EVENING, voices: ['choir'], bass: EVENING_BASS },
      { tune: HOME, voices: ['harp', 'choir'], bass: HOME_BASS },
      { tune: FIELDS, voices: ['harp'], bass: FIELDS_BASS },
      { tune: EVENING, voices: ['bell'], bass: EVENING_BASS },
    ] },
    tunnels: { eighth: 0.56, drone: ['D3', 'A3'], still: true, sections: [{ tune: LAMP, voices: ['harp'], bass: LAMP_BASS }, { tune: LAMP, voices: ['choir'], bass: LAMP_BASS }] },
    sanctuary: { eighth: 0.6, drone: ['G3', 'D4'], still: true, sections: [{ tune: VAULT, voices: ['choir'], bass: VAULT_BASS }, { tune: VAULT, voices: ['choir', 'bell'], bass: VAULT_BASS }] },
  },
  // A fight has a pulse to hold on to, but nothing in it hurries or startles.
  combat: { eighth: 0.27, drone: ['G3', 'D4'], sections: [
    { tune: STEADY, voices: ['harp'], bass: STEADY_BASS, drum: true }, { tune: STEADY, voices: ['harp', 'flute'], bass: STEADY_BASS, drum: true },
    { tune: ANSWER, voices: ['flute'], bass: ANSWER_BASS, drum: true }, { tune: ANSWER, voices: ['harp', 'choir'], bass: ANSWER_BASS, drum: true },
  ] },
  scenes: {
    // No birds at first: in the story, Kael notices that there are none until the chapter is over.
    surface: { wind: 0.7, leaves: 0.8, fire: 1 },
    peace: { wind: 0.5, leaves: 1, fire: 0.6, birds: 2 },
    tunnels: { water: 0.8, drips: 2, hum: 0.6 },
    sanctuary: { water: 0.8, drips: 1.5, hum: 1 },
  },
};
