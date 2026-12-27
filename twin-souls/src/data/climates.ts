/** Which weather each chapter has. */
import type { Climate } from '../world/DayNight';

export const climateOf = (chapter: number | undefined): Climate => (chapter === 3 || chapter === 4 ? 'city' : chapter === 2 ? 'mountain' : 'village');
