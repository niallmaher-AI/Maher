/** Umbra, the Sword of Shadow: destruction and speed. Numbers come from data/abilities.ts. */
import { ABILITIES } from '../data/abilities';
import type { AbilityContext } from '../combat/CombatTurn';

export const UMBRA_EFFECTS: Record<string, (c: AbilityContext) => void> = {
  umbra_whisper(c) {
    c.say('The dark sword pulls Kael\'s arm forward, hungry and glad.');
    c.strike(c.target, ABILITIES.umbra_whisper.power, 'shadow', true);
  },
  umbra_strike(c) {
    c.say('Umbra falls like a door closing.');
    c.strike(c.target, ABILITIES.umbra_strike.power + c.spiritPower, 'shadow', true);
  },
  umbra_dash(c) {
    c.say('Kael steps sideways into his own shadow.');
    c.prepareDash(ABILITIES.umbra_dash.power);
  },
};
