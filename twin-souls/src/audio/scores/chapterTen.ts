/**
 * Chapter Ten: below the door. A tune that counts: the same three notes over and over, like somebody going round a house at night to
 * see who is in. Between the lamps it finds a fourth note. In the hall of the roll the choir has it, and in the last fight the
 * street tune of Ostrey and the counting tune are played one after the other, as if they were having an argument. Harrowmere at
 * dawn has the music of peace that it has had since the end of Chapter One. About 66 beats a minute.
 */
import type { Score, Section, Tune } from './types';

const COUNT: Tune = ['D4 2 F4 1 A4 3', 'D4 2 F4 1 A4 3', 'D4 2 E4 1 G4 3', 'A4 6', 'D4 2 F4 1 A4 3', 'C5 3 A4 3', 'G4 2 F4 1 E4 3', 'D4 6'];
const LAMPS: Tune = ['D4 1 F4 1 A4 1 D5 3', 'C5 3 A4 3', 'F4 1 A4 1 C5 1 F5 3', 'E5 6', 'D5 3 C5 3', 'A4 3 G4 3', 'F4 2 G4 1 A4 3', 'D5 6'];
const BEDTIME: Tune = ['F4 3 A4 3', 'G4 4 E4 2', 'F4 6', '- 6', 'A4 3 C5 3', 'Bb4 4 G4 2', 'A4 6', '- 6'];
const COUNT_BASS = ['D3', 'D3', 'C3', 'A2', 'D3', 'F2', 'G2', 'D3'], LAMPS_BASS = ['D3', 'F2', 'F2', 'A2', 'G2', 'F2', 'C3', 'D3'], BEDTIME_BASS = ['F2', 'C3', 'F2', 'F2', 'F2', 'G2', 'D3', 'D3'];
const REST: Section = { tune: null, voices: [], bass: ['D3', 'F2', 'G2', 'D3'] };
const HOLD: Tune = ['D4 1 F4 1 A4 1 D4 1 F4 1 A4 1', 'D4 1 E4 1 G4 1 A4 3', 'Bb4 2 A4 1 G4 3', 'A4 6'], ANSWER: Tune = ['F4 2 A4 1 C5 3', 'D5 2 C5 1 A4 3', 'Bb4 2 A4 1 G4 3', 'D4 6'], OPEN: Tune = ['D5 3 F5 3', 'E5 2 D5 1 C5 3', 'A4 2 C5 1 D5 3', 'D5 6'];
const HOLD_BASS = ['D3', 'C3', 'G2', 'A2'], ANSWER_BASS = ['F2', 'Bb2', 'G2', 'D3'], OPEN_BASS = ['Bb2', 'C3', 'F2', 'D3'];

export const CHAPTER_TEN: Score = {
  music: {
    below: { eighth: 0.46, drone: ['D3', 'A3'], still: true, sections: [{ tune: COUNT, voices: ['harp'], bass: COUNT_BASS }, REST, { tune: BEDTIME, voices: ['bell'], bass: BEDTIME_BASS }, REST, { tune: COUNT, voices: ['flute'], bass: COUNT_BASS }, REST] },
    lamps: { eighth: 0.44, drone: ['D3', 'A3'], sections: [{ tune: LAMPS, voices: ['harp'], bass: LAMPS_BASS }, { tune: LAMPS, voices: ['flute', 'harp'], bass: LAMPS_BASS }, REST] },
    calling: { eighth: 0.55, drone: ['D3', 'A3'], still: true, sections: [{ tune: COUNT, voices: ['choir'], bass: COUNT_BASS }, REST, { tune: COUNT, voices: ['choir', 'bell'], bass: COUNT_BASS }] },
  },
  combat: { eighth: 0.225, drone: ['D3', 'A3'], sections: [
    { tune: HOLD, voices: ['harp'], bass: HOLD_BASS, drum: true }, { tune: HOLD, voices: ['harp', 'choir'], bass: HOLD_BASS, drum: true },
    { tune: ANSWER, voices: ['flute', 'harp'], bass: ANSWER_BASS, drum: true }, { tune: OPEN, voices: ['flute', 'choir', 'harp'], bass: OPEN_BASS, drum: true },
  ] },
  scenes: { below: { hum: 0.6, drips: 0.4, fire: 0.3 }, lamps: { hum: 0.3, fire: 0.6 }, calling: { hum: 0.9, wind: 0.3 } },
};
