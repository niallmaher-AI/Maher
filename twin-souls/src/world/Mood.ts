/**
 * The feeling of a picture: a little lighter or darker, more or less colour, and how dark the corners are. Story scenes use it
 * (data/scenes.ts), and Atmosphere.ts blends it in and out. It never changes where the light falls, so nothing is ever hidden.
 */
export type Mood = 'warm' | 'cold' | 'candle' | 'wonder' | 'grief' | 'dread';
/** `light` and `contrast` multiply the usual picture, `colour` is added to its colourfulness (-100 to 100), and `corners` multiplies the darkness of the corners. */
export interface Tone { light: number; contrast: number; colour: number; corners: number }
export const PLAIN: Tone = { light: 1, contrast: 1, colour: 0, corners: 1 };
export const MOODS: Record<Mood, Tone> = {
  warm: { light: 1.05, contrast: 1, colour: 12, corners: 1.3 },
  cold: { light: 0.98, contrast: 1.04, colour: -22, corners: 1.6 },
  candle: { light: 1, contrast: 1.06, colour: 8, corners: 2.3 },
  wonder: { light: 1.08, contrast: 1.02, colour: 16, corners: 1.4 },
  grief: { light: 1, contrast: 1.02, colour: -30, corners: 1.8 },
  dread: { light: 1, contrast: 1.06, colour: -34, corners: 2.3 },
};
/** The light on a face in a close picture: a soft lamp that nobody sees. */
export const FACE_LIGHT: Record<Mood, [r: number, g: number, b: number]> = {
  warm: [1, 0.82, 0.6], cold: [0.72, 0.85, 1], candle: [1, 0.72, 0.42], wonder: [1, 0.9, 0.72], grief: [0.82, 0.88, 1], dread: [0.72, 0.8, 1],
};
