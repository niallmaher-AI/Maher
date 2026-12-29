/** What the two heroes look like. PLACEHOLDERS: they borrow figures from the one-player game until they have their own. */
import type { Look } from '../player/Appearance';
import type { Side } from './rules/Heroes';

type Rgb = [number, number, number];
/** Cloak colours to choose from. The first is the hero's own. */
export const CLOAKS: Record<Side, { name: string; colour: Rgb }[]> = {
  flame: [{ name: 'Ember', colour: [0.62, 0.3, 0.08] }, { name: 'Barley', colour: [0.6, 0.48, 0.2] }, { name: 'Brick', colour: [0.5, 0.13, 0.08] }, { name: 'Moss', colour: [0.24, 0.34, 0.13] }],
  shade: [{ name: 'Dusk', colour: [0.2, 0.11, 0.4] }, { name: 'Slate', colour: [0.16, 0.24, 0.36] }, { name: 'Soot', colour: [0.09, 0.09, 0.1] }, { name: 'Teal', colour: [0.05, 0.3, 0.3] }],
};
const FIGURE: Record<Side, Partial<Look>> = { flame: { model: 'wren', scale: 0.96, bearer: 'solara' }, shade: { model: 'idony', scale: 0.98, bearer: 'umbra' } };
export const lookOf = (side: Side, cloak: number): Partial<Look> => ({ ...FIGURE[side], cloak: (CLOAKS[side][cloak] ?? CLOAKS[side][0]).colour, weapon: 'sword' });
