/**
 * What Kael can work in the quiet country: the boat, the front rank, the way home in the dark, and the hints. The rules of the
 * two puzzles are in QuietPuzzles.ts, and the great scenes are in QuietFinale.ts.
 */
import { QUIET_HINTS } from '../data/quiet';
import { controls } from '../game/Controls';
import type { Game } from '../game/Game';
import type { Actor } from '../world/Actor';
import { Animal } from '../world/Animals';
import { DOORSTEP, LINE, NORTH_LANDING, QX, SOUTH_LANDING } from '../world/QuietShape';
import type { Restart } from './StartAgain';
import { crossed, CROSSING_START, nextSwap, PASSENGERS, RANK_START, rankRight, readCrossing, readRank, row, saveCrossing, swap, trouble, wayAcross, type Bank, type Crossing, type Passenger, type Soldier } from './QuietPuzzles';

type Puzzle = keyof typeof QUIET_HINTS;
interface Offer { x: number; y: number; z: number; radius: number; prompt: string; use: () => void; quiet: boolean }
type Spot = readonly [x: number, z: number, yaw: number];

const NAMES: Record<Passenger, string> = { dog: 'the dog', ewe: 'the sheep', barley: 'the barley' };
export const SOLDIER_NAMES: Record<Soldier, string> = { ansel: 'Ansel', dunn: 'Dunn', ferris: 'Ferris', hobb: 'Hobb', nell: 'Nell' };
/** Where each of the three waits, on either bank, and where the dog and the sheep stay once their shepherd has them again. */
const WAITING: Record<Bank, Record<Passenger, Spot>> = {
  south: { dog: [QX + 3.2, -9.4, 0.3], ewe: [QX - 3.2, -9.8, 0.5], barley: [QX + 5.4, -8.2, 0] }, north: { dog: [QX + 3.2, 11.6, 3], ewe: [QX - 2.8, 12.2, 2.8], barley: [QX + 5.4, 10.4, 0] },
};
const AT_HOME: Record<'dog' | 'ewe', Spot> = { dog: [QX - 4.1, 12.9, 2.6], ewe: [QX - 6, 13.9, 2] };
/** Where the boat lies at each landing, how low it sits, and how long the river takes. */
const BERTH: Record<Bank, number> = { south: -4.3, north: 6.3 }, AFLOAT = -0.24, ROWING = 4.5;
const LANDING: Record<Bank, { x: number; z: number }> = { south: SOUTH_LANDING, north: NORTH_LANDING };
const REFUSED = { dog: 'Those two cannot be left together. The dog would have that sheep round and round the bank until neither of them could stand.', ewe: 'I cannot leave the sheep with the barley. There would be no barley.' };
/** On the way home: how far ahead of Kael the guide keeps, and how often the cat is told so. */
const AHEAD = 7, REMIND = 1.5;

export class QuietLife {
  private dog: Animal | null = null;
  private ewe: Animal | null = null;
  /** The boat or the front rank is on the move, and nobody else may be asked for anything. */
  /** Something here is still going on after it was asked for. */
  busy = false;
  private told: Partial<Record<Puzzle, number>> = {};
  private remind = 0;
  constructor(private readonly game: Game) {}
  private get here(): boolean { return this.game.chapter === 8; }
  private get crossing(): Crossing { return readCrossing(this.game.state.data.flags.rd_boat_at); }
  private get rank(): Soldier[] { return readRank(this.game.state.data.flags.rd_rank_at); }
  /** Is somebody showing Kael the way out, in the dark? */
  get leading(): boolean { const s = this.game.state; return this.here && s.has('gate_fate') && !s.has('chapter_eight_complete'); }

  reset(): void {
    this.busy = false; this.told = {}; this.remind = 0; const g = this.game; controls.words.guide = g.cityLife.withKael ? g.cityLife.catName : 'Fly';
    if (!this.here) { this.dog?.setVisible(false); this.ewe?.setVisible(false); return; }
    if (!this.dog) { this.dog = new Animal(g.scene, g.world.materials, 'dog', QX, 0, 0); this.ewe = new Animal(g.scene, g.world.materials, 'ewe', QX, 0, 0); g.world.atmosphere.castShadow([...this.dog.meshes, ...this.ewe!.meshes]); }
    this.settle();
  }
  /** Puts the boat and its passengers where the crossing says that they are. */
  settle(): void {
    const parts = this.game.world.quiet; if (!parts || !this.dog || !this.ewe) return;
    const at = this.crossing, home = this.game.state.has('rd_crossed'), put = (a: Animal, s: Spot) => { a.speed = 0; a.place(s[0], 0, s[1], s[2]); };
    put(this.dog, home ? AT_HOME.dog : WAITING[at.dog].dog); put(this.ewe, home ? AT_HOME.ewe : WAITING[at.ewe].ewe); const [x, z] = WAITING[home ? 'north' : at.barley].barley; parts.barley.position.set(x, 0, z); parts.boat.position.set(QX, AFLOAT, BERTH[at.kael]);
    if (this.leading && !this.game.cityLife.withKael) { const p = this.game.player; this.dog.place(p.x + 0.8, 0, p.z - 1.6, Math.PI); }
  }
  /** Brings the boat to Kael's own bank, whenever a scene has moved him over the river. */
  landed(): void { const at = this.crossing, side: Bank = this.game.player.z > 1 ? 'north' : 'south'; if (at.kael !== side && this.game.state.has('rd_crossed')) { this.game.state.set('rd_boat_at', saveCrossing({ dog: 'north', ewe: 'north', barley: 'north', kael: side })); } this.settle(); }

  // --- Things to use -------------------------------------------------------------------

  offers(): Offer[] {
    if (!this.here || this.busy || !this.game.state.has('rd_arrived') || this.leading) return [];
    return [...this.boatOffers(), ...this.rankOffers()];
  }
  private boatOffers(): Offer[] {
    const at = this.crossing, side = at.kael, pier = LANDING[side], out: Offer[] = [{ x: pier.x, y: 0, z: pier.z + (side === 'south' ? 0.6 : -0.6), radius: 1.9, prompt: this.game.state.has('rd_crossed') ? 'Row across' : 'Row across alone', use: () => { void this.cross(null); }, quiet: false }];
    if (!this.game.state.has('rd_crossed')) for (const who of PASSENGERS) if (at[who] === side) { const [x, z] = WAITING[side][who]; out.push({ x, y: 0, z, radius: 1.9, prompt: side === 'south' ? `Take ${NAMES[who]} over the river` : `Bring ${NAMES[who]} back over the river`, use: () => { void this.cross(who); }, quiet: false }); }
    return out;
  }
  private async cross(who: Passenger | null): Promise<void> {
    const g = this.game, from = this.crossing, free = g.state.has('rd_crossed'), to = row(from, who); if (!to || this.busy) return;
    const wrong = free ? null : trouble(to); if (wrong) { g.hud.think(REFUSED[wrong]); g.again.turned('boat'); return; }
    this.busy = true; const boat = g.world.quiet!.boat, z0 = BERTH[from.kael], z1 = BERTH[to.kael], ahead = Math.sign(z1 - z0), yaw = ahead > 0 ? 0 : Math.PI;
    await g.playScene(async () => {
      const seat = (z: number) => {
        boat.position.set(QX, AFLOAT + Math.sin(z * 1.4) * 0.03, z); g.player.place(QX, AFLOAT - 0.1, z - ahead * 0.55, yaw);
        if (who === 'barley') g.world.quiet!.barley.position.set(QX, AFLOAT - 0.1, z + ahead * 0.75); else if (who) (who === 'dog' ? this.dog! : this.ewe!).place(QX, AFLOAT - 0.1, z + ahead * 0.8, yaw);
        if (g.cityLife.withKael) g.cityLife.cat?.place(QX + 0.36, AFLOAT - 0.1, z + ahead * 0.1, yaw);
      };
      await g.fade(async () => { g.kael.play('kneel'); seat(z0); g.camera.yaw = yaw + 0.5; g.camera.snap(); });
      await g.clock.tween(ROWING, (k) => { const e = k * k * (3 - 2 * k); seat(z0 + (z1 - z0) * e); });
      g.state.set('rd_boat_at', saveCrossing(to)); const pier = LANDING[to.kael];
      await g.fade(async () => { g.kael.clear(); g.player.place(pier.x, 0, pier.z + ahead * 0.9, yaw); g.camera.yaw = yaw; g.camera.snap(); const a = g.story.ally; if (a) { a.stand(); a.place(pier.x + 1.5, 0, pier.z + ahead * 0.9, yaw); } if (g.cityLife.withKael) g.cityLife.cat?.place(pier.x - 1, 0, pier.z + ahead * 1.2, yaw); this.settle(); });
      if (!free && crossed(to)) { g.state.set('rd_crossed'); await g.dialogue.run('rd_boat_done'); this.settle(); g.story.refresh(); }
    });
    this.busy = false; if (!free && !crossed(to)) { g.again.turned('boat'); if (g.story.ally && !g.state.has('rd_edda_swam')) { g.state.set('rd_edda_swam'); g.hud.think('Edda is on the bank before me, wringing out her skirt. "I was born beside a mill race," she says. "I do not need a boat."'); } }
    g.save();
  }

  private rankOffers(): Offer[] {
    const s = this.game.state; if (!s.has('rd_kerrow_met') || s.has('rd_line_done')) return []; const r = this.rank;
    return r.map((who, i): Offer => ({ x: LINE[i].x, y: 0, z: LINE[i].z - 0.9, radius: 1.45, prompt: i < r.length - 1 ? `${SOLDIER_NAMES[who]}. Ask to change places with ${SOLDIER_NAMES[r[i + 1]]}, on the right` : `${SOLDIER_NAMES[who]}. There is nobody on the right to change with`, use: () => { if (i < r.length - 1) void this.change(i); }, quiet: false }));
  }
  /** Two of them walk round one another, and stand still again. */
  private async change(i: number): Promise<void> {
    const g = this.game, r = this.rank, now = swap(r, i), find = (who: Soldier): Actor | undefined => g.story.people.find((p) => p.id === `rd_${who}`)?.actor, a = find(r[i]), b = find(r[i + 1]); if (this.busy) return;
    this.busy = true; g.state.set('rd_rank_at', now.join()); g.audio.play('step'); const from = LINE[i], to = LINE[i + 1];
    await g.clock.tween(1.3, (k) => { const e = k * k * (3 - 2 * k), bow = Math.sin(e * Math.PI) * 0.75, still = k >= 1; for (const [who, p, q, side] of [[a, from, to, -1], [b, to, from, 1]] as const) if (who) { who.model.speed = still ? 0 : 1.6; who.place(p.x + (q.x - p.x) * e, 0, p.z + bow * side, still ? Math.PI : q.x > p.x ? Math.PI / 2 : -Math.PI / 2); } });
    this.busy = false; if (!rankRight(now)) { g.again.turned('rank'); g.saveSoon(); return; }
    await g.playScene(async () => { g.audio.play('horn'); const k = g.story.people.find((p) => p.id === 'rd_kerrow'); if (k) g.focusOn(k.actor); await g.dialogue.run('rd_line_right'); g.story.refresh(); }); g.save();
  }

  // --- Every frame ----------------------------------------------------------------------------

  /** In every mode. On the way home somebody walks a little way in front, and waits when Kael does not keep up. */
  animate(dt: number): void {
    if (!this.here || !this.dog || !this.ewe) return; const g = this.game, p = g.player;
    if (this.leading && g.state.mode === 'explore') {
      const z = Math.max(DOORSTEP.z + 2.6, p.z - AHEAD);
      if (g.cityLife.withKael) { if ((this.remind -= dt) < 0) { this.remind = REMIND; g.cityLife.showTheWay(QX, z); } }
      else if (this.dog.distanceTo(QX, z) > 0.8) this.dog.walk(QX, z, this.dog.distanceTo(QX, z) > 4 ? 5.4 : 3, dt, g.world.collision); else { this.dog.speed = 0; this.dog.turn(Math.atan2(p.x - this.dog.x, p.z - this.dog.z), dt); }
    }
    for (const a of [this.dog, this.ewe]) { const near = a.distanceTo(p.x, p.z) < 60 && !g.cinema.playing; a.setVisible(near); if (near) a.update(dt); }
  }

  // --- Beginning again, and hints -----------------------------------------------------------------

  private get puzzle(): Puzzle | null {
    if (!this.here || this.busy) return null; const { player: p, state: s } = this.game; if (!s.has('rd_arrived') || s.has('gate_fate')) return null;
    if (!s.has('rd_crossed') && p.z > -14 && p.z < 17 && Math.abs(p.x - QX) < 14) return 'boat';
    return s.has('rd_kerrow_met') && !s.has('rd_line_done') && p.z > 20 && p.z < 36 && Math.abs(p.x - QX) < 15 ? 'rank' : null;
  }
  get restart(): Restart {
    const g = this.game, id = this.puzzle;
    if (id === 'boat' && saveCrossing(this.crossing) !== saveCrossing(CROSSING_START)) return () => { g.state.set('rd_boat_at', saveCrossing(CROSSING_START)); g.player.place(SOUTH_LANDING.x, 0, SOUTH_LANDING.z - 1.6, 0); g.camera.yaw = 0; g.camera.snap(); this.settle(); };
    if (id === 'rank' && this.rank.join() !== RANK_START.join()) return () => { g.state.set('rd_rank_at', RANK_START.join()); g.story.refresh(); };
    return null;
  }
  /** As everywhere: a small hint, a plainer one, and then the next step. A cat saves him the first, and walks to the last. */
  hint(): string | null {
    const id = this.puzzle; if (!id) return null; const g = this.game, cat = g.cityLife.withKael, step = g.again.isLost(id) ? 2 : this.told[id] ?? (cat ? 1 : 0); this.told[id] = Math.min(2, step + 1);
    if (step === 0) return QUIET_HINTS[id].small; const next = this.nextStep(id); if (cat) g.cityLife.showTheWay(next.x, next.z);
    return step === 1 ? QUIET_HINTS[id].plain : next.text;
  }
  private nextStep(id: Puzzle): { x: number; z: number; text: string } {
    if (id === 'rank') { const r = this.rank, i = Math.max(0, nextSwap(r)); return { x: LINE[i].x, z: LINE[i].z - 1.4, text: `Solara: "Ask ${SOLDIER_NAMES[r[i]]} to change places with ${SOLDIER_NAMES[r[i + 1]]}."` }; }
    const at = this.crossing, who = wayAcross(at)[0]; if (!who) return { ...LANDING[at.kael], text: 'Umbra: "Now go back by yourself. Take nobody."' };
    const [x, z] = WAITING[at.kael][who]; return { x, z, text: at.kael === 'south' ? `Umbra: "Take ${NAMES[who]} over next."` : `Umbra: "Bring ${NAMES[who]} back with you. Yes, back."` };
  }
}
