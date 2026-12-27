/**
 * Eclipse: both swords at once. It needs the two of them, and they have to have forgiven each other (Chapter Seven). Whoever is struck
 * takes light and shadow together, and everybody else who is standing takes a part of it.
 */
import { ABILITIES } from '../data/abilities';
import type { AbilityContext } from '../combat/CombatTurn';

/** The share of the blow that each sword brings, and how much of it reaches the others. */
export const ECLIPSE = { light: 0.45, shadow: 0.55, others: 0.4 };

export function eclipse(c: AbilityContext): void {
  const whole = ABILITIES.eclipse.power + c.spiritPower;
  c.say('Both of them, together. The light goes out, and stays out for as long as it takes to breathe in.');
  c.strike(c.target, whole * ECLIPSE.light, 'light', true); c.strike(c.target, whole * ECLIPSE.shadow, 'shadow', true);
  for (const other of c.others()) c.strike(other, whole * ECLIPSE.others, 'shadow', true);
}
