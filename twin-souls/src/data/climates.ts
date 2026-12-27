/** Which weather each chapter has. */
import type { Climate } from '../world/DayNight';

export const climateOf = (chapter: number | undefined): Climate => (chapter === 8 ? 'quiet' : chapter === 7 ? 'village' : chapter && chapter >= 3 ? 'city' : chapter === 2 ? 'mountain' : 'village');
