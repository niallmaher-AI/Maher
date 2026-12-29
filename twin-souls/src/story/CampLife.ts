/**
 * What Kael can work in the camp, apart from building: the sign at each gap, the iron that begins the night, the bundles and
 * the five pitches, and the hints. The rules of both are in CampDefence.ts, and the great scenes are in CampFinale.ts.
 */
import { CAMP_HINTS, CAMP_PILES } from '../data/camp';
import { controls } from '../game/Controls';
import type { Game } from '../game/Game';
import type { Restart } from './StartAgain';
import { CART, GAPS, IRON, KX, PITCHES, type GapId } from '../world/CampShape';
import { allPlaced, allSettled, HELPER_IDS, HOUSEHOLDS, PITCH_NAMES, readPitches, SETTLED, verdict, WISHES, type Night, type Situation } from './CampDefence';

interface Offer { x: number; y: number; z: number; radius: number; prompt: string; use: () => void; quiet: boolean }

export class CampLife {
  /** Whose bundle Kael has in his arms. It goes back on the cart if he walks off with it. */
  private carried: number | null = null;
  /** The last one that he put back, so that every bundle on the cart can be reached in turn. */
  private passed = -1;
  private told = 0;
  constructor(private readonly game: Game) {}
  private get here(): boolean { return this.game.chapter === 5; }
  private get at() { return readPitches(this.game.state.data.flags.c_pitches); }

  reset(): void { this.carried = null; this.passed = -1; this.told = 0; if (this.here) this.count(); }

  // --- The defence ----------------------------------------------------------------

  /** Which night comes next, or null once all three are over. */
  get night(): Night | null { const s = this.game.state; return !s.has('c_wave1') ? 1 : !s.has('c_wave2') ? 2 : !s.has('c_wave3') ? 3 : null; }
  get situation(): Situation {
    const { state: s, build, settings } = this.game, f = s.data.flags;
    return {
      night: this.night ?? 3, pieces: build.plan.pieces, settled: s.has('camp_settled'), dead: f.camp_dead === 'in' || f.camp_dead === 'out' ? f.camp_dead : null, difficulty: settings.difficulty,
      posted: Object.fromEntries(HELPER_IDS.flatMap((h) => (f[`post_${h}`] ? [[h, f[`post_${h}`] as GapId]] : []))),
    };
  }
  /** Tam's count, and what each gap holds, as the conversations tell it. */
  count(): void { const now = this.situation; for (const g of GAPS) controls.words[g.id] = verdict(now, g.id); }
  /** Why the night cannot begin yet, or null if it can. */
  private notYet(): string | null {
    const s = this.game.state; if (!s.has('c_hesper_met')) return 'A bar of iron on a chain, and a hammer. Somebody has written on the post: NOT UNLESS YOU MEAN IT. I had better see the wall first.';
    if (this.night === 2 && !s.has('c_wren_told')) return 'Not yet. Wren has been waiting beside the well since it got light.';
    if (this.night === 2 && !s.has('camp_settled')) return 'Not yet. Nobody here has slept, and there are five families still arguing beside a cart.';
    if (this.night === 3 && !s.has('camp_dead')) return 'Not yet. There is a drum on the south road, and everybody is looking at me.';
    return null;
  }
  private async strike(): Promise<void> {
    const g = this.game, no = this.notYet(); if (no) { g.hud.think(no); return; }
    this.count(); await g.playScene(() => g.dialogue.run('strike_iron')); if (g.state.data.flags.c_stand) g.story.run('wave');
  }
  /** Overnight people bring in more timber and stone, and leave it in the same places. */
  refill(): void { const ours = new Set(CAMP_PILES.map((p) => p.id)), d = this.game.state.data; d.gathered = d.gathered.filter((id) => !ours.has(id)); this.game.gathering.restore(); }

  // --- The five households ------------------------------------------------------------

  private get settling(): boolean { const s = this.game.state; return this.here && s.has('c_wave1') && !s.has('camp_settled'); }

  offers(): Offer[] {
    if (!this.here) return []; const s = this.game.state, out: Offer[] = [], y = 0;
    if (this.night) {
      out.push({ x: IRON.x, y, z: IRON.z, radius: 2, prompt: 'Strike the iron, and begin the night', use: () => { void this.strike(); }, quiet: false });
      if (s.has('c_hesper_met')) for (const g of GAPS) out.push({ x: g.x, y, z: -9.4, radius: 3.4, prompt: `See how ${g.id === 'road' ? 'the road gap' : g.name} stands`, use: () => { this.count(); void this.game.playScene(() => this.game.dialogue.run(`gap_${g.id}`)).then(() => this.game.saveSoon()); }, quiet: false });
    }
    if (!this.settling) return out;
    const at = this.at, held = this.carried, cart = { x: CART.x, y, z: CART.z, radius: 2.6, quiet: false };
    if (held !== null) out.push({ ...cart, prompt: `Put ${HOUSEHOLDS[held].bundle} back on the cart`, use: () => this.putBack() });
    else { const next = HOUSEHOLDS.map((_, n) => (this.passed + 1 + n) % 5).find((i) => at[i] < 0); if (next !== undefined) out.push({ ...cart, prompt: `Take ${HOUSEHOLDS[next].bundle}`, use: () => this.take(next) }); }
    PITCHES.forEach((p, i) => {
      const who = at.indexOf(i), spot = { x: p.x, y, z: p.z - 2.4, radius: 2.2, quiet: false };
      if (held !== null) out.push({ ...spot, prompt: `Give ${HOUSEHOLDS[held].name} the pitch ${PITCH_NAMES[i]}${who >= 0 ? `, and take ${HOUSEHOLDS[who].bundle}` : ''}`, use: () => this.pitch(i) });
      else if (who >= 0) out.push({ ...spot, prompt: `Move ${HOUSEHOLDS[who].name}`, use: () => this.take(who) });
    });
    return out;
  }
  private write(at: number[]): void { this.game.state.set('c_pitches', at.join()); this.game.saveSoon(); }
  private take(i: number): void { const g = this.game; g.kael.play('reach'); g.audio.play('pickup'); this.carried = i; this.write(this.at.map((p, n) => (n === i ? -1 : p))); g.hud.think(HOUSEHOLDS[i].look); }
  private putBack(): void { const g = this.game; if (this.carried === null) return; g.kael.play('reach'); g.audio.play('step'); this.passed = this.carried; this.carried = null; g.world.sync(false); }
  private pitch(i: number): void {
    const g = this.game, held = this.carried!, before = this.at, other = before.indexOf(i); g.kael.play('reach'); g.audio.play('step');
    this.carried = other >= 0 ? other : null; const at = before.map((p, n) => (n === held ? i : n === other ? -1 : p)); this.write(at);
    // Nobody pitches a tent on top of Kael.
    if (g.world.collision.push(g.player.x, g.player.z, 0, 0.35).hit) g.player.place(PITCHES[i].x, 0, PITCHES[i].z - 2.6);
    if (allSettled(at)) { g.state.set('camp_settled'); this.count(); g.audio.play('light'); void g.playScene(async () => { await g.dialogue.run('settled_done'); g.consequences.apply([{ give: 'timber', count: 10 }]); }).then(() => g.save()); return; }
    g.again.turned('pitches');
    if (other >= 0) g.hud.think(HOUSEHOLDS[other].look);
    else if (allPlaced(at)) g.hud.think(`Everybody has somewhere, and nobody is asleep. ${WISHES.find((w) => !w.ok(at))!.says}`);
  }

  /** Every bundle back on the cart, for whoever would rather begin again. Offered among the pitches, once one has been moved. */
  get restart(): Restart {
    if (!this.nearPitches || (this.carried === null && this.at.every((p) => p < 0))) return null;
    return () => { this.carried = null; this.passed = -1; this.told = 0; this.write([-1, -1, -1, -1, -1]); this.game.world.sync(false); };
  }
  private get nearPitches(): boolean { const p = this.game.player; return this.settling && Math.abs(p.x - KX) <= 28 && p.z >= 14 && p.z <= 39; }

  // --- Hints ------------------------------------------------------------------------------

  /** As everywhere: a small hint, a plainer one, and then the next step. */
  hint(): string | null {
    const g = this.game; if (!this.nearPitches) return null;
    const cat = g.cityLife.withKael, step = g.again.isLost('pitches') ? 2 : this.told || (cat ? 1 : 0); this.told = Math.min(2, step + 1); if (step === 0) return CAMP_HINTS.pitches.small;
    const wrong = this.at.findIndex((x, i) => x !== SETTLED[i]), i = this.carried ?? Math.max(0, wrong), to = PITCHES[SETTLED[i]]; if (cat) g.cityLife.showTheWay(to.x, to.z - 2.6);
    return step === 1 ? CAMP_HINTS.pitches.plain : `Umbra: "Put ${HOUSEHOLDS[i].name} ${PITCH_NAMES[SETTLED[i]]}. Then ask me again, if you must."`;
  }

  /** In every mode: what Kael is holding is not on the cart. */
  animate(): void {
    if (!this.here || this.carried === null) return; const p = this.game.player;
    if (Math.abs(p.x - KX) > 32 || p.z < 8 || p.z > 46) this.putBack(); else this.game.world.camp!.households[this.carried].hold();
  }
}
