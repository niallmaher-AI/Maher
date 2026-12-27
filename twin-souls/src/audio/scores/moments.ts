/**
 * Music for the great moments of the story, whichever chapter they are in. Because the same five pieces come back from the
 * first chapter to the last, the player learns what they mean. The scenes are chosen in data/scenes.ts.
 *
 * They are slower than anything else in the game and leave a great deal of space, because people are speaking.
 */
import type { Piece, Section, Tune } from './types';

export type MomentId = 'grief' | 'mercy' | 'wonder' | 'dread' | 'farewell';

/** Falls by steps and never gets home. Dorian on D. */
const GRIEF: Tune = ['A4 4 G4 2', 'F4 3 E4 3', 'F4 4 D4 2', 'E4 6', 'A4 4 B4 2', 'C5 3 A4 3', 'G4 4 F4 2', 'E4 6'], GRIEF_BASS = ['D3', 'A2', 'B2', 'A2', 'D3', 'F2', 'C3', 'A2'];
/** The same falling steps, turned over so that they rise, and this time they do get home. */
const MERCY: Tune = ['D4 2 F4 4', 'G4 3 A4 3', 'C5 4 A4 2', 'B4 6', 'A4 2 B4 4', 'C5 3 D5 3', 'B4 4 G4 2', 'A4 6'], MERCY_BASS = ['D3', 'C3', 'F2', 'G2', 'D3', 'A2', 'G2', 'D3'];
/** Open fifths going up, like looking up. Lydian on G. */
const WONDER: Tune = ['G4 3 D5 3', 'E5 6', 'D5 3 A4 3', 'B4 6', 'G4 3 D5 3', 'E5 4 B4 2', 'D5 6', '- 6'], WONDER_BASS = ['G2', 'E3', 'D3', 'G2', 'G2', 'A2', 'D3', 'G2'];
/** Two notes that lie too close together, and a long wait. Phrygian on E. */
const DREAD: Tune = ['E4 6', 'F4 6', 'E4 6', '- 6', 'E4 6', 'F4 3 G4 3', 'F4 6', '- 6'], DREAD_BASS = ['E2', 'E2', 'E2', 'F2', 'E2', 'D3', 'F2', 'E2'];
/** A slow march for people who are going away, with the last bar left for them to be gone in. */
const FAREWELL: Tune = ['D4 3 A4 3', 'G4 2 F4 1 G4 3', 'A4 4 C5 2', 'A4 6', 'D5 3 C5 3', 'A4 2 G4 1 F4 3', 'G4 3 E4 3', 'D4 6'], FAREWELL_BASS = ['D3', 'C3', 'F2', 'D3', 'G2', 'D3', 'A2', 'D3'];
const wait = (...bass: string[]): Section => ({ tune: null, voices: [], bass });

export const MOMENTS: Record<MomentId, Piece> = {
  grief: { eighth: 0.62, drone: ['D3', 'A3'], still: true, sections: [{ tune: GRIEF, voices: ['harp'], bass: GRIEF_BASS }, wait('D3', 'A2'), { tune: GRIEF, voices: ['flute', 'choir'], bass: GRIEF_BASS }, wait('D3', 'A2')] },
  mercy: { eighth: 0.56, drone: ['D3', 'A3'], sections: [{ tune: MERCY, voices: ['harp'], bass: MERCY_BASS }, { tune: MERCY, voices: ['flute', 'harp'], bass: MERCY_BASS }, wait('D3', 'G2')] },
  wonder: { eighth: 0.6, drone: ['G2', 'D3'], sections: [{ tune: WONDER, voices: ['choir'], bass: WONDER_BASS }, wait('G2', 'D3'), { tune: WONDER, voices: ['harp', 'choir'], bass: WONDER_BASS }] },
  dread: { eighth: 0.72, drone: ['E2', 'B2'], still: true, sections: [{ tune: DREAD, voices: ['choir'], bass: DREAD_BASS }, wait('E2', 'E2'), { tune: DREAD, voices: ['bell', 'choir'], bass: DREAD_BASS }] },
  farewell: { eighth: 0.54, drone: ['D3', 'A3'], sections: [{ tune: FAREWELL, voices: ['harp'], bass: FAREWELL_BASS }, { tune: FAREWELL, voices: ['choir', 'harp'], bass: FAREWELL_BASS }, wait('D3', 'A2')] },
};
