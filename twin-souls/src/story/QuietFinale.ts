/**
 * The great scenes of Chapter Eight: how Kael comes to be dead, how his place in the front rank is met, the Gatekeeper, and the way
 * back. The words are in data/quietTalk.ts, and the rules of the fights are in combat/BossRules.ts.
 *
 * His death is part of the story. No lost fight leads to it, and he is alive again at the end. The two scenes in the quarry are
 * played in Chapter Seven's own place, which is shown for as long as they last: see World.enter().
 *
 * `debt` says how the place was met. After Chapter Two's `accept` it is served, won or stood, and after `refuse` guest or paid_other.
 */
import { Vector3 } from '@babylonjs/core';
import { playBossDeath } from '../cinema/bossDeaths';
import { gatekeeperRule, thraleRule, watchRule } from '../combat/BossRules';
import { ANNIS_AT, COL_AT, CORIN_AT, EDDA_AT, GATEKEEPER_AT, KERROW_AT, QUIET_START, THRALE_AT, VOSS_AT, VOUCHERS } from '../data/quiet';
import type { Game } from '../game/Game';
import type { LookId } from '../player/PersonModel';
import type { Onward } from '../ui/PauseMenu';
import type { Actor } from '../world/Actor';
import { SOLARA_COLOUR, UMBRA_COLOUR } from '../world/Materials';
import { FIRST_CUT, MX } from '../world/MoorShape';
import { FLOOR, GATE, LINE, MUSTER, QX, SPACE } from '../world/QuietShape';
import { SOLDIER_NAMES } from './QuietLife';
import { readRank, type Soldier } from './QuietPuzzles';
import type { StoryManager } from './StoryManager';

type Place = readonly [number, number, number, number];
interface Wanted { id: string; name: string; look: LookId; talk: string; at: Place }
interface Offer { x: number; y: number; z: number; radius: number; prompt: string; use: () => void; quiet: boolean }
const SOLDIER_LOOKS: Record<Soldier, LookId> = { ansel: 'rankAnsel', dunn: 'rankDunn', ferris: 'rankFerris', hobb: 'rankHobb', nell: 'rankNell' };
/** Everybody whom settle() looks after. `edda` has the same name as the ally, so that she sets off from where she stands. */
const RESIDENT = ['edda', 'rd_voss', 'rd_annis', 'rd_corin', 'rd_col', 'rd_kerrow', 'rd_thrale', 'rd_porter', ...Object.keys(SOLDIER_LOOKS).map((s) => `rd_${s}`)];
/** Who is in the quarry when it happens. */
const WATCHERS = ['rd_hesper', 'rd_smith', 'rd_living', 'rd_body'];
/** The hour of the light on the morning when it happens, in the quiet country, on the way home, on waking, and on the evening after. */
const HOURS = { morning: 11, still: 6.4, home: 21.3, waking: 11.5, evening: 19.6 };
/** Who comes to take his place in the line, and where from. */
const NIGHT = [{ id: 'name_taker', look: 'nameTaker', x: 0 }, { id: 'gate_usher', look: 'gateUsher', x: -2.6 }, { id: 'gate_usher', look: 'gateUsher', x: 2.6 }] as const;

export class QuietFinale {
  constructor(private readonly game: Game, private readonly story: StoryManager) {}
  private add(id: string, look: LookId, at: Place, name = '', talk = ''): Actor { const actor = this.story.person(look, ...at); actor.model.drawWeapons(false); this.story.people.push({ id, name, talk, actor }); return actor; }
  private find(id: string): Actor | undefined { return this.story.people.find((p) => p.id === id)?.actor; }
  private dismiss(...ids: string[]): void { for (const id of ids) { const a = this.find(id); if (a) this.story.drop(a); } }
  private arrive(x: number, z: number, yaw: number): void {
    const g = this.game, back = Math.cos(yaw) * 0.6; g.player.place(x, 0, z, yaw); g.camera.yaw = yaw; g.camera.snap(); if (g.cityLife.withKael) g.cityLife.cat?.place(x + 1, 0, z - back, yaw);
    // Edda belongs to the quiet country, and stays in it.
    const a = this.story.ally; if (a) { a.stand(); if (x > QX - 500) a.place(x - 1.5, 0, z - back, yaw); else a.place(...EDDA_AT); }
  }
  private get accepted(): boolean { return this.game.state.data.flags.m_choice === 'accept'; }

  // --- Who is where --------------------------------------------------------------------

  /** Travelling back from somewhere with a clock must not bring the time of day with it. */
  populate(): void { this.game.state.data.sky.hour = this.game.quietLife.leading ? HOURS.home : HOURS.still; this.settle(); }
  /** Puts everybody where the flags say that they are. Whoever is there already is left alone. */
  settle(): void {
    const s = this.game.state, { debt, gate_fate: fate } = s.data.flags, wanted: Wanted[] = [];
    if (!s.has('with_edda')) wanted.push({ id: 'edda', name: 'Edda Marsh', look: 'eddaHome', talk: 'rd_edda', at: EDDA_AT });
    wanted.push({ id: 'rd_voss', name: 'the woman at the table', look: 'voss', talk: 'rd_voss', at: VOSS_AT }, { id: 'rd_annis', name: 'the woman with the net', look: 'annis', talk: 'rd_annis', at: ANNIS_AT }, { id: 'rd_col', name: 'Col Reeve', look: 'col', talk: 'rd_col', at: COL_AT });
    if (s.has('corin_lost')) wanted.push({ id: 'rd_corin', name: 'Corin', look: 'corinSaved', talk: 'rd_corin', at: CORIN_AT });
    // While there is a place to be filled, talking to her is offered by kerrowWaits() below, because it begins the scene.
    wanted.push({ id: 'rd_kerrow', name: 'Sergeant Kerrow', look: 'kerrow', talk: this.waiting ? '' : 'rd_kerrow', at: debt === 'stood' ? [SPACE.x, 0, SPACE.z, Math.PI] : KERROW_AT });
    if (this.accepted && !s.has('thrale_freed')) wanted.push({ id: 'rd_thrale', name: 'General Thrale', look: 'thrale', talk: 'rd_thrale', at: THRALE_AT });
    readRank(s.data.flags.rd_rank_at).forEach((who, i) => wanted.push({ id: `rd_${who}`, name: SOLDIER_NAMES[who], look: SOLDIER_LOOKS[who], talk: s.has('rd_line_done') && !(who === 'ansel' && s.has('ansel_relieved')) ? 'rd_soldier' : '', at: who === 'ansel' && s.has('ansel_relieved') ? [MUSTER.x + 4.9, 0, MUSTER.z + 3.4, Math.PI / 2] : [LINE[i].x, 0, LINE[i].z, Math.PI] }));
    if (!fate || fate === 'left') wanted.push({ id: 'rd_porter', name: 'the Gatekeeper', look: 'gatekeeper', talk: '', at: fate ? [QX + 3.4, 0, GATE.z - 1.5, Math.PI] : GATEKEEPER_AT });
    for (const p of [...this.story.people]) if (RESIDENT.includes(p.id) && !wanted.some((w) => w.id === p.id && w.talk === p.talk)) this.story.drop(p.actor);
    for (const w of wanted) { const old = this.find(w.id); if (!old) this.add(w.id, w.look, w.at, w.name, w.talk); else if (old.distanceTo(w.at[0], w.at[2]) > 0.1) { old.stand(); old.place(...w.at); } }
    if (s.has('ansel_relieved')) this.find('rd_ansel')?.model.play('kneel'); if (fate === 'left') this.find('rd_porter')?.model.play('kneel');
  }

  // --- How he comes here ------------------------------------------------------------------

  /** The quarry, on the morning after. Everybody who came up on to the moor with him is there. */
  private quarry(body: boolean): void {
    const g = this.game, s = g.state; g.world.enter(7); g.world.sync(true);
    this.add('rd_hesper', 'hesper', [MX - 2.6, 0, 93.4, 0.6]); this.add('rd_smith', 'smith', [MX + 2.9, 0, 93, -0.6]);
    if (s.has('with_idony')) this.add('rd_living', 'idonyArmed', [MX + 1.9, 0, 91, -0.3]); else if (s.has('with_corin')) this.add('rd_living', 'corinSaved', [MX + 1.9, 0, 91, -0.3]);
    if (body) { this.find('rd_hesper')!.place(MX - 1.3, 0, 95.4, 1.2); this.find('rd_smith')!.place(MX + 1.4, 0, 95.6, -1.2); for (const id of ['rd_hesper', 'rd_smith']) this.find(id)!.model.play('kneel'); }
  }
  private leaveQuarry(): void { this.dismiss(...WATCHERS); this.game.state.data.sky.hour = HOURS.still; this.game.world.enter(8); this.game.world.sync(true); }

  async opening(): Promise<void> {
    const g = this.game, z0 = 93.6, z1 = FIRST_CUT.z - 1.3;
    await g.playScene(async () => {
      await g.fade(async () => { g.state.data.sky.hour = HOURS.morning; this.quarry(false); this.arrive(MX, z0, 0); g.camera.frame(new Vector3(MX + 3.6, 2.1, 87.6), new Vector3(MX - 0.3, 1.3, 97)); g.director.title('rd_fetch'); });
      await g.dialogue.run('rd_fetch');
      // No sudden noise and no shout: it leans on him, slowly, and he will not let go.
      g.audio.play('stone'); g.kael.drawWeapons(true); g.kael.guard = true; for (const s of [-1, 1]) g.world.atmosphere.burst(MX + s * 0.72, 1.1, FIRST_CUT.z - 0.8, s < 0 ? SOLARA_COLOUR : UMBRA_COLOUR, 50, true);
      g.camera.frame(new Vector3(MX - 2.4, 1.6, 91.4), new Vector3(MX, 1.1, 97.4));
      void g.clock.tween(9, (k) => { if (g.player.x < QX - 500) g.player.place(MX, 0, z0 + (z1 - z0) * k * k, 0); });
      await g.dialogue.run('rd_held');
      await g.fade(async () => { this.leaveQuarry(); g.kael.guard = false; g.kael.drawWeapons(false); this.arrive(QUIET_START.x, QUIET_START.z, 0); g.kael.play('kneel'); g.camera.frame(new Vector3(QX + 2.4, 1.7, -53.6), new Vector3(QX - 0.3, 0.9, -59)); });
      await g.dialogue.run('rd_over'); g.kael.clear();
    });
    g.save();
  }

  // --- The space at the end of the rank -----------------------------------------------------------

  /** The roll has been called, and the place has not been settled. */
  private get waiting(): boolean { const s = this.game.state; return s.has('rd_line_done') && !s.has('debt'); }
  get kerrowWaits(): Offer | null { return this.game.chapter === 8 && this.waiting ? { x: KERROW_AT[0], y: 0, z: KERROW_AT[2], radius: 2.4, prompt: 'Speak to Sergeant Kerrow', use: () => { void this.debt(); }, quiet: false } : null; }

  /** Nothing is saved until it is settled, so a scene that is left half way begins again. */
  private async debt(): Promise<void> {
    const g = this.game, s = g.state;
    await g.playScene(async () => {
      s.set('rd_asked', false); s.set('rd_pick', false); const kerrow = this.find('rd_kerrow'); if (kerrow) g.focusOn(kerrow); await g.dialogue.run('rd_kerrow'); if (!s.has('rd_asked')) return;
      await g.fade(async () => { this.arrive(SPACE.x - 1.6, SPACE.z - 3, 0.5); kerrow?.place(SPACE.x + 1.7, 0, SPACE.z - 1.6, -2.5); this.find('rd_thrale')?.place(SPACE.x - 0.4, 0, SPACE.z - 0.9, Math.PI + 0.2); g.camera.frame(new Vector3(SPACE.x - 3, 1.9, SPACE.z - 5.6), new Vector3(SPACE.x, 1.15, SPACE.z)); });
      await g.dialogue.run(this.accepted ? 'rd_debt' : 'rd_guest'); const pick = s.data.flags.rd_pick;
      if (pick === 'served' || pick === 'paid_other') await this.watch(); else if (pick === 'won') await this.duel();
      else if (pick === 'stood') { await g.fade(async () => { kerrow?.place(SPACE.x, 0, SPACE.z, Math.PI); this.find('rd_thrale')?.place(...THRALE_AT); }); await g.dialogue.run('rd_stood_after'); } else await g.dialogue.run('rd_guest_after');
      await g.fade(async () => { this.settle(); this.arrive(SPACE.x - 1.6, SPACE.z - 3.4, Math.PI / 4); });
    });
    if (s.has('debt')) g.save();
  }
  /** One night on the stone. He stands it alone, and does not have to beat what comes: only still be there. */
  private async watch(): Promise<void> {
    const g = this.game; let foes: Actor[] = [];
    await g.fade(async () => { foes = NIGHT.map((n, i) => this.add(`rd_night${i}`, n.look, [SPACE.x + n.x, 0, SPACE.z - 6.4, 0])); this.find('rd_kerrow')?.place(SPACE.x + 5.6, 0, SPACE.z + 1.2, Math.PI); this.find('rd_thrale')?.place(SPACE.x + 4, 0, SPACE.z + 1.6, Math.PI); this.arrive(SPACE.x, SPACE.z, Math.PI); this.standAside(); g.stats.restore(); g.energy.fill(); });
    g.hud.notice('Your health and Spirit Energy are full', 'story');
    const place = () => foes.forEach((a, i) => a.place(SPACE.x + NIGHT[i].x, 0, SPACE.z - 4, 0)), ids = NIGHT.map((n) => n.id);
    await this.story.untilWon([...ids], foes, () => watchRule(), place, { x: SPACE.x, z: SPACE.z - 2 }, null); g.rewards([...ids]);
    await g.fade(async () => { this.dismiss(...foes.map((_, i) => `rd_night${i}`)); g.stats.restore(); this.arrive(SPACE.x, SPACE.z, Math.PI); this.find('rd_kerrow')?.place(SPACE.x + 1.6, 0, SPACE.z - 1.5, -2.2); this.find('rd_thrale')?.place(SPACE.x - 1.6, 0, SPACE.z - 1.7, 0.8); g.camera.frame(new Vector3(SPACE.x + 0.6, 1.8, SPACE.z - 5.4), new Vector3(SPACE.x, 1.2, SPACE.z)); });
    await g.dialogue.run('rd_watch_done');
  }
  private standAside(): void { const g = this.game, a = this.story.ally; if (a) { a.stand(); a.place(QX - 9.6, 0, 27.6, 1.2); } if (g.cityLife.withKael) g.cityLife.cat?.place(QX - 10.4, 0, 28.2, 1.2); }
  /** On the open grass in front of the whole garrison, the two of them alone. */
  private async duel(): Promise<void> {
    const g = this.game, at = { x: QX, z: 24 }, him = this.find('rd_thrale'); if (!him) return;
    const place = () => { him.place(at.x, 0, at.z + 2.2, Math.PI); this.standAside(); };
    await g.fade(async () => { this.arrive(at.x, at.z - 2, 0); place(); this.find('rd_kerrow')?.place(QX + 7, 0, 27.6, -2.4); g.stats.restore(); g.energy.fill(); }); g.hud.notice('Your health and Spirit Energy are full', 'story');
    await this.story.untilWon(['thrale_again'], [him], thraleRule, place, at, null); g.rewards(['thrale_again']);
    him.model.clear(); him.model.guard = false; him.model.play('kneel'); await g.clock.wait(0.8); g.focusOn(him); await g.dialogue.run('rd_duel_yields'); await playBossDeath(g, 'thrale_again', him);
    await g.fade(async () => { this.dismiss('rd_thrale'); g.stats.restore(); this.arrive(at.x, at.z, 0.6); const k = this.find('rd_kerrow'); k?.place(at.x + 1.5, 0, at.z + 2.2, -2.5); if (k) g.focusOn(k); }); await g.dialogue.run('rd_duel_after');
  }

  // --- The Gatekeeper --------------------------------------------------------------------------------

  /** Whoever can speak for him has said so already: each of them takes one letter out of the book again. */
  async gate(): Promise<void> {
    const g = this.game, s = g.state, him = this.find('rd_porter'); if (!him || s.has('gate_fate')) return;
    const place = () => { him.place(FLOOR.x, 0, FLOOR.z + 2.4, Math.PI); };
    await g.playScene(async () => {
      this.story.clearNear(FLOOR.x, FLOOR.z, 16);
      await g.fade(async () => { this.arrive(FLOOR.x, FLOOR.z - 2.2, 0); place(); g.camera.frame(new Vector3(FLOOR.x + 1.9, 1.5, FLOOR.z - 4.8), new Vector3(FLOOR.x, 1.9, FLOOR.z + 2.4)); }); await g.dialogue.run('rd_gate');
      const vouchers = VOUCHERS.filter((v) => s.has(v)); g.stats.restore(); g.energy.fill(); g.hud.notice('Your health and Spirit Energy are full', 'story');
      if (vouchers.length) g.hud.notice(`${vouchers.length} ${vouchers.length === 1 ? 'person' : 'people'} on the way here will say who you are`, 'story');
      await this.story.untilWon(['gatekeeper'], [him], () => gatekeeperRule(vouchers), place, FLOOR); g.rewards(['gatekeeper']);
      him.model.clear(); him.model.guard = false; await g.fade(async () => { place(); him.model.play('kneel'); g.stats.restore(); this.arrive(FLOOR.x, FLOOR.z - 0.6, 0); g.camera.frame(new Vector3(FLOOR.x + 1.6, 1.6, FLOOR.z - 2.4), new Vector3(FLOOR.x, 1.1, FLOOR.z + 2.4)); });
      await g.dialogue.run('rd_gate_yields'); const fate = s.data.flags.gate_fate; if (fate === 'named' || fate === 'slain') await playBossDeath(g, `gatekeeper_${fate}`, him);
      await g.fade(async () => { this.settle(); this.arrive(QX - 3.6, GATE.z - 3.6, 0); g.camera.frame(new Vector3(QX - 1.7, 1.75, GATE.z - 5.6), new Vector3(QX - 3.7, 1.15, GATE.z - 2.4)); }); await g.dialogue.run('rd_out');
      await g.fade(async () => { s.data.sky.hour = HOURS.home; this.arrive(QX, -9, Math.PI); g.quietLife.landed(); this.story.refresh(); }); await g.dialogue.run('rd_way');
    });
    g.save();
  }

  // --- Back ----------------------------------------------------------------------------------------------

  async awake(): Promise<void> {
    const g = this.game, s = g.state, { sky } = s.data; if (!s.has('gate_fate') || s.has('chapter_eight_complete')) return; let next: Onward = 'stay';
    await g.playScene(async () => {
      await g.fade(async () => { sky.hour = HOURS.waking; this.quarry(true); this.arrive(MX, 97, Math.PI); g.kael.play('kneel'); g.camera.frame(new Vector3(MX + 0.9, 2.2, 91.6), new Vector3(MX, 0.7, 97)); });
      await g.dialogue.run('rd_wakes');
      await g.fade(async () => { sky.hour = HOURS.evening; this.dismiss(...WATCHERS); this.quarry(false); g.kael.clear(); this.arrive(MX, 91.4, 0.2); this.find('rd_hesper')!.place(MX - 1.5, 0, 93, 2.2); this.find('rd_smith')!.place(MX + 1.7, 0, 93.4, -2.4); g.camera.frame(new Vector3(MX + 2.6, 1.9, 88.4), new Vector3(MX, 1.2, 93.2)); });
      await g.dialogue.run('rd_last'); s.set('chapter_eight_complete'); g.stats.restore();
      // The save belongs to the quiet country, so it is written as if he were standing on its doorstep.
      const { x, y, z, yaw } = g.player, evening = sky.hour; sky.hour = HOURS.still; g.player.place(QUIET_START.x, 0, QUIET_START.z, 0); g.save(); g.player.place(x, y, z, yaw); sky.hour = evening;
      next = await g.menu.quietEnd(); sky.hour = HOURS.still; g.player.place(QUIET_START.x, 0, QUIET_START.z, 0); this.leaveQuarry(); this.settle();
    });
    if (next === 'stay') await g.travel(7); else this.story.leaveFor(next);
  }
}
