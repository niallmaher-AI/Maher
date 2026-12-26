/** Chooses an enemy's next move. Kept tiny on purpose: smarter behaviour can replace this one function. */
import type { EnemyDef, EnemyMove } from '../data/enemies';

export function chooseMove(def: EnemyDef, turnsTaken: number, previous: EnemyMove | null, random: () => number): EnemyMove {
  if (def.pattern) return def.moves[def.pattern[turnsTaken % def.pattern.length]];
  // Never two heavy attacks in a row: the player needs a turn to recover.
  const options = def.moves.filter((m) => !(m.heavy && previous?.heavy));
  let roll = random() * options.reduce((sum, m) => sum + (m.weight ?? 1), 0);
  for (const move of options) {
    roll -= move.weight ?? 1;
    if (roll <= 0) return move;
  }
  return options[0];
}
