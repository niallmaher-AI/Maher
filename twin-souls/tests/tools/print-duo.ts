/**
 * Every fight for two, beside the same fight for one: node tests/tools/run.mjs print-duo.ts [words]
 * Two pretend players choose as the one does, each with their own sword, and help each other up.
 */
import type { Difficulty, Grade } from '../../src/data/balance';
import { TwinCombat, type Choice } from '../../src/coop/twin/TwinCombat';
import { newSecond, twoHeroes } from '../../src/coop/twin/SecondHero';
import type { Who } from '../../src/coop/twin/Messages';
import { FIGHTS as ALL, KAELS, make, measure, PLAYERS, sensible, type Player } from './fights';

type Fight = (typeof ALL)[number];
export function measureTwo(f: Fight, player: Player, difficulty: Difficulty, times = 400) {
  const [perfect, good] = PLAYERS[player]; let won = 0, cost = 0, rounds = 0, falls = 0, twins = 0, seed = 7; const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
  for (let n = 0; n < times; n++) {
    const k = make(KAELS[f.kael]); newSecond(k.state, k.inventory); const two = twoHeroes(k.state, k.inventory, k.souls, k), c = new TwinCombat(f.enemies, [{ name: 'Kael', sword: 'solara', player: two[0] }, { name: 'Umbra', sword: 'umbra', player: two[1] }], f.rule?.() ?? {}, random, f.ally, () => difficulty); let hurt = 0;
    while (c.outcome === 'ongoing' && c.round < 60) {
      const pick = (who: Who): Choice | null => {
        const list = c.choices(who); if (!list.length) return null; const can = (id: string) => list.some((a) => a.id === id && !a.blocked), alive = c.enemies.map((e, i) => ({ h: e.health, i })).filter((e) => e.h > 0).sort((a, b) => (f.even ? b.h - a.h : a.h - b.h));
        const heavy = c.enemies.findIndex((_, i) => c.canBreak(i)), id = can('help') ? 'help' : can('twin') ? 'twin' : (f.plan ?? sensible)(c, can); return { action: can(id) ? id : 'attack', target: heavy >= 0 && id === 'umbra_strike' ? heavy : f.first && c.alive(0) ? 0 : alive[0].i };
      };
      const chosen: [Choice | null, Choice | null] = [pick(0), pick(1)]; if (chosen[0]?.action === 'twin') { if (chosen[1]) chosen[1] = { ...chosen[0] }; twins++; }
      for (const e of c.actBoth(chosen, () => { const r = random(); return (r < perfect ? 'perfect' : r < perfect + good ? 'good' : 'ordinary') as Grade; }, random() < 0.5 ? 0 : 1)) { if (e.t === 'playerHurt') hurt += e.amount; if (e.t === 'down') falls++; }
    }
    if (c.outcome === 'victory' || c.outcome === 'saved') { won++; cost += hurt / k.stats.maxHealth / 2; rounds += c.round; }
  }
  return { won: won / times, cost: won ? cost / won : 0, rounds: won ? rounds / won : 0, falls: falls / times, twins: twins / times };
}
if (process.argv[2] === 'print-duo.ts') {
  const words = process.argv.slice(3), list = ALL.filter((f) => !words.length || words.some((w) => f.name.toLowerCase().includes(w.toLowerCase())));
  const n = (v: number) => `${String(Math.round(v * 100)).padStart(3)}%`;
  console.log(`${'NORMAL: one player, then two'.padEnd(46)}won cost rounds   ordinary | good`);
  for (const f of list) console.log(f.name.padEnd(46), (['ordinary', 'good'] as Player[]).map((p) => { const a = measure(f.enemies, KAELS[f.kael], p, 'normal', { ...f, times: 400 }), b = measureTwo(f, p, 'normal', 300); return `${n(a.won)} ${n(a.cost)} ${a.rounds.toFixed(1).padStart(4)}  ->${n(b.won)} ${n(b.cost)} ${b.rounds.toFixed(1).padStart(4)} f${b.falls.toFixed(1)} t${b.twins.toFixed(1)}`; }).join('  |  '));
}
