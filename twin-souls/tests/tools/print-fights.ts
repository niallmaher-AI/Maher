import type { Difficulty } from '../../src/data/balance';
import { FIGHTS as ALL, KAELS, measure, PLAYERS } from './fights';

/** `npm run fights -- u_ v_ guard` shows only the fights with one of these in their name. */
const words = process.argv.slice(2), FIGHTS = words.length ? ALL.filter((f) => words.some((w) => f.name.includes(w))) : ALL;
const show = (r: { won: number; cost: number; rounds: number }) => `${String(Math.round(r.won * 100)).padStart(3)}% ${String(Math.round(r.cost * 100)).padStart(3)}% ${r.rounds.toFixed(1).padStart(4)}`;
console.log('Each group: fights won, damage taken as a share of full health in the fights won, rounds.\n');
for (const d of ['story', 'normal', 'hard'] as Difficulty[]) {
  console.log(`${d.toUpperCase().padEnd(34)}${Object.keys(PLAYERS).map((p) => p.padEnd(18)).join('')}`);
  for (const f of FIGHTS) console.log(f.name.padEnd(32), (Object.keys(PLAYERS) as (keyof typeof PLAYERS)[]).map((p) => show(measure(f.enemies, KAELS[f.kael], p, d, f))).join('    '));
  console.log('');
}
