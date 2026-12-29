/** Solara, the Sword of Light: protection and healing. Numbers come from data/abilities.ts. */
import { ABILITIES } from '../data/abilities';
import type { AbilityContext } from '../combat/CombatTurn';

export const SOLARA_EFFECTS: Record<string, (c: AbilityContext) => void> = {
  solara_whisper(c) {
    c.say('Pale light runs down the blade. For a moment the air smells of bread and cut hay.');
    c.strike(c.target, ABILITIES.solara_whisper.power, 'light', true);
  },
  solara_heal(c) {
    c.say('Solara\'s light closes the wound.');
    c.heal(ABILITIES.solara_heal.power + c.spiritPower);
  },
  solara_shield(c) {
    c.say('A disc of dawn-coloured light opens before Kael.');
    c.raiseShield(ABILITIES.solara_shield.power);
  },
};
/** Light damage dealt to anything that strikes the Dawn Shield. */
export const SHIELD_BURN = 8;
