/**
 * The great scenes of Chapter Ten: the foot of the stair, the first who was sent down before Kael, a name on a mug, the lamps, the
 * First King, and the morning after. The words are in data/lastTalk.ts, the films in cinema/films.ts, and the rules of the fights in
 * combat/BossRules.ts.
 *
 * `last_end` says how it ended: free, hold or crown. The First King, the choice and the way home are one scene, and nothing is saved until
 * Kael (or somebody else) is standing in Harrowmere. A copy of the game from just before it is kept in `lastStand`, so that a player who
 * has seen one ending can go back and choose another.
 */
import { CreateDisc, StandardMaterial, Vector3, type Mesh } from '@babylonjs/core';
import { playBossDeath } from '../cinema/bossDeaths';
import { firstKingRule, knightRule } from '../combat/BossRules';
import { FOOT_AT, KNIGHT_AT, NAN_AT, PELL_AT, type Ending } from '../data/last';
import type { Game } from '../game/Game';
import type { LookId } from '../player/PersonModel';
import type { Actor } from '../world/Actor';
import { AX, ISLAND } from '../world/ArchiveShape';
import { LAST_FLOOR, LOWER_Y as L, NAMELESS, NX, POST_FLOOR, UPPER_Y as U } from '../world/LastShape';
import { helpers, readCalled } from './LastPuzzles';
import type { StoryManager } from './StoryManager';

type Place = readonly [number, number, number, number];
interface Wanted { id: string; name: string; look: LookId; talk: string; at: Place }
/** The hour of the light in Harrowmere, when it is over. The sun is properly up in only one of the three. */
const MORNING: Record<Ending, number> = { free: 7.2, hold: 6.3, crown: 6.1 };
const NAMED = { osric: 'Osric', elfled: 'Elfled', godwin: 'Godwin', bertha: 'Bertha' } as const;
const FORGOTTEN: [string, LookId][] = [['an old man', 'drover'], ['a small round woman', 'copyist'], ['a thin man', 'nameTaker'], ['a tall woman', 'counted']];
/** Who comes down through the hall in the end, and which of the dead each of them goes to. The places are measured from the level floor. */
const HANDS: [LookId, LookId, number, number][] = [['wren', 'drover', -7.4, 1.6], ['maren', 'risenLevy', 7.2, 0.4], ['baker', 'longDead', 8.6, 4.8], ['brannoc', 'quarryman', -9.2, 5.4], ['hesper', 'counted', 6.6, 8.8], ['idonyArmed', 'calledKnight', -6.4, 9.6]];

export class LastFinale {
  constructor(private readonly game: Game, private readonly story: StoryManager) {}
  private add(id: string, look: LookId, at: Place, name = '', talk = ''): Actor { const actor = this.story.person(look, ...at); actor.model.drawWeapons(false); this.story.people.push({ id, name, talk, actor }); return actor; }
  private find(id: string): Actor | undefined { return this.story.people.find((p) => p.id === id)?.actor; }
  private dismiss(...ids: string[]): void { for (const id of ids) { const a = this.find(id); if (a) this.story.drop(a); } }
  /** `right` puts his friend on the other side of him, where the camera is not. */
  private arrive(x: number, z: number, yaw: number, y: number, right = false): void {
    const g = this.game, side = [Math.cos(yaw), -Math.sin(yaw)], back = [-Math.sin(yaw), -Math.cos(yaw)]; g.player.place(x, y, z, yaw); g.camera.yaw = yaw; g.camera.snap();
    if (g.cityLife.withKael) g.cityLife.cat?.place(x + side[0] * 1.1 + back[0] * 0.5, y, z + side[1] * 1.1 + back[1] * 0.5, yaw); const a = this.story.ally, w = right ? 1.7 : -1.5; if (a) { a.stand(); a.place(x + side[0] * w + back[0] * 0.6, y, z + side[1] * w + back[1] * 0.6, yaw); }
  }
  private frame(from: [number, number, number], to: [number, number, number]): void { this.game.camera.frame(new Vector3(...from), new Vector3(...to)); }
  private full(): void { const g = this.game; g.stats.restore(); g.energy.fill(); g.hud.notice('Your health and Spirit Energy are full', 'story'); }

  // --- Who is where ----------------------------------------------------------------------------

  /** The friends who came down behind Kael, by what became of them in the chapters before. */
  private get friends(): { id: string; name: string; look: LookId; talk: string; at: Place }[] {
    const s = this.game.state, f = s.data.flags, all: [keyof typeof FOOT_AT, string, LookId][] = [['wren', 'Wren', 'wren'], ['brannoc', 'Brannoc', 'brannoc'], ['maren', 'Maren', 'maren'], ['hesper', 'Hesper', 'hesper'], ['baker', 'the baker', 'baker']];
    if (f.king_fate !== 'judged') all.push(['hal', 'Hal', 'halAfter']); if (f.archivist_fate === 'spared') all.push(['keeper', 'Constance Vellacott', 'archivistAfter']);
    if (!s.has('with_idony')) all.push(['idony', 'Dame Idony', 'idonyArmed']); if (s.has('corin_saved') && !s.has('with_corin')) all.push(['corin', 'Corin', 'corinSaved']);
    // `idony` and `corin` have the same names as the allies, so that they set off from where they stand.
    return all.map(([who, name, look]) => ({ id: who === 'idony' || who === 'corin' ? who : `ln_${who}`, name, look, talk: `ln_${who}`, at: FOOT_AT[who] }));
  }
  populate(): void { this.settle(); }
  /** Puts everybody where the flags say that they are. Whoever is there already is left alone. */
  settle(): void {
    const s = this.game.state, wanted: Wanted[] = [], named = s.has('ln_names_done'), called = readCalled(s.data.flags);
    if (s.has('ln_arrived')) wanted.push(...this.friends);
    wanted.push({ id: 'ln_nan', name: 'Nan', look: 'nan', talk: 'ln_nan', at: NAN_AT }, { id: 'ln_pell', name: 'Quartermaster Pell', look: 'pell', talk: 'ln_pell', at: PELL_AT });
    FORGOTTEN.forEach(([plain, look], i) => { const n = called[i], at: Place = named ? [NX - 29 + i * 1.35, U, 31.5, 0] : [NAMELESS[i].x, U, NAMELESS[i].z, NAMELESS[i].yaw]; wanted.push({ id: `ln_who_${i}`, name: n ? NAMED[n] : plain, look, talk: `ln_who_${i}`, at }); });
    if (!s.has('ln_knight_down')) wanted.push({ id: 'ln_emeric', name: '', look: 'knightBefore', talk: '', at: KNIGHT_AT });
    if (s.has('ln_knight_down')) wanted.push({ id: 'ln_first', name: '', look: 'firstKing', talk: '', at: [NX, L, LAST_FLOOR.z + 7, Math.PI] });
    const mine = (id: string) => id === 'idony' || id === 'corin' || id.startsWith('ln_');
    for (const p of [...this.story.people]) if (mine(p.id) && !wanted.some((w) => w.id === p.id && w.talk === p.talk)) this.story.drop(p.actor);
    for (const w of wanted) { const old = this.story.people.find((p) => p.id === w.id); if (!old) this.add(w.id, w.look, w.at, w.name, w.talk); else { old.name = w.name; if (old.actor.distanceTo(w.at[0], w.at[2]) > 0.1) { old.actor.stand(); old.actor.place(...w.at); } } }
    for (const i of named ? [0, 1, 2, 3] : [0, 2]) this.find(`ln_who_${i}`)?.model.play('kneel');
  }

  // --- Going down ----------------------------------------------------------------------------------------

  async opening(): Promise<void> {
    const g = this.game;
    await g.playScene(async () => {
      await g.fade(async () => { this.arrive(NX, 9.4, 0, U); this.frame([NX - 1.6, U + 2.1, 5.2], [NX + 0.5, U + 1.2, 15]); g.director.title('ln_open'); });
      await g.dialogue.run('ln_open'); await g.fade(async () => { this.dismiss(...['wren', 'baker', 'maren', 'brannoc', 'hesper'].map((x) => `ln_down_${x}`)); this.story.refresh(); this.settle(); this.arrive(NX, 11.6, 0, U); });
    });
    g.save();
  }
  /** In the middle of what is said there: he turns round, and there they all are. */
  turn(): void {
    const { player, kael } = this.game; player.place(NX, U, 9.4, Math.PI); kael.clear();
    for (const [look, x, z] of [['baker', 0.7, 6.4], ['wren', -0.9, 6.2], ['maren', 2.1, 5.7], ['brannoc', -2.3, 5.5], ['hesper', 0.1, 4.9]] as const) this.add(`ln_down_${look}`, look, [NX + x, U, z, 0]);
    this.game.audio.play('step'); this.frame([NX + 1.9, U + 1.9, 11.6], [NX - 0.1, U + 1.3, 6]);
  }
  /** One of the three that can still be put right. */
  late(): void { const g = this.game; g.lastLife.count(); if (g.state.has('ln_arrived')) g.audio.play('light'); }

  /** The first who was sent down before Kael. */
  async knight(): Promise<void> {
    const g = this.game, s = g.state, { x, z } = POST_FLOOR; if (s.has('ln_knight_down')) return; let him!: Actor;
    const place = () => { him.place(x, L, z + 2.6, Math.PI); };
    await g.playScene(async () => {
      this.story.clearNear(x, z, 34);
      await g.fade(async () => { him = this.find('ln_emeric') ?? this.add('ln_emeric', 'knightBefore', KNIGHT_AT); this.arrive(x, z - 2, 0, L); place(); this.frame([x + 2.2, L + 1.75, z - 5], [x - 0.2, L + 1.4, z + 2.6]); });
      await g.dialogue.run('ln_knight'); this.full(); await this.story.untilWon(['knight_before'], [him], knightRule, place, POST_FLOOR); g.rewards(['knight_before']);
      await g.fade(async () => { place(); him.model.clear(); him.model.guard = false; him.model.drawWeapons(false); him.model.play('kneel'); g.stats.restore(); this.arrive(x, z - 0.2, 0, L); this.frame([x + 1.9, L + 1.6, z - 1.8], [x - 0.1, L + 1, z + 2.6]); });
      await g.dialogue.run('ln_knight_yields'); g.audio.play('whisper'); await g.fade(async () => { this.dismiss('ln_emeric'); this.settle(); this.arrive(x, z, 0, L); });
    });
    this.story.reset(); g.save();
  }
  async mug(): Promise<void> { const g = this.game; await g.playScene(() => g.dialogue.run('ln_mug')); g.save(); }
  async lamps(): Promise<void> {
    const g = this.game; g.lastLife.count();
    await g.playScene(async () => { await g.fade(async () => { this.arrive(NX, 107.4, 0, L); this.frame([NX - 1.4, L + 2.2, 103.4], [NX + 0.3, L + 1.6, 124]); }); await g.dialogue.run('ln_lamps'); });
    g.save();
  }

  // --- The First King ------------------------------------------------------------------------------------------

  async king(): Promise<void> {
    const g = this.game, s = g.state, { x, z } = LAST_FLOOR; if (s.has('chapter_ten_complete')) return; let him!: Actor;
    const { x: px, y: py, z: pz, yaw } = g.player, before = structuredClone({ ...s.data, lastStand: undefined, player: { x: px, y: py, z: pz, yaw } });
    const place = () => { him.place(x, L, z + 2.9, Math.PI); };
    await g.playScene(async () => {
      g.lastLife.count(); s.set('ln_king_met'); this.story.clearPatrols();
      await g.fade(async () => { him = this.find('ln_first') ?? this.add('ln_first', 'firstKing', [x, L, z + 7, Math.PI]); him.place(x, L, z + 5.6, Math.PI); this.arrive(x + 0.4, z - 2.6, 0, L, true); this.frame([x - 3, L + 1.5, z - 6.4], [x + 0.5, L + 3.9, z + 5.6]); });
      await g.dialogue.run('ln_king');
      await g.fade(async () => { this.dismiss('ln_first'); him = this.add('ln_first', 'firstKingNear', [x, L, z + 2.9, Math.PI]); this.arrive(x, z - 2, 0, L); this.story.ally?.place(x - 6.4, L, z + 8.2, 0.6); place(); });
      const minnow = s.has('rd_minnow') || s.has('fk_minnow_held'); this.full(); await this.story.untilWon(['first_king'], [him], () => firstKingRule(helpers(g.lastLife.lamps), minnow), place, LAST_FLOOR, null); g.rewards(['first_king']);
      await g.fade(async () => { this.dismiss('ln_first'); him = this.add('ln_first', 'wilf', [x, L, z + 2.6, Math.PI]); him.model.play('kneel'); g.stats.restore(); this.arrive(x, z - 0.2, 0, L); this.frame([x + 1.9, L + 1.7, z - 2], [x - 0.1, L + 1, z + 2.6]); });
      await g.dialogue.run('ln_yields'); const end = this.end;
      const twins = end === 'free' ? [this.add('ln_sunny', 'solaraShade', [x + 1, L, z + 2, Math.PI]), this.add('ln_moth', 'umbraShade', [x - 1, L, z + 2, Math.PI])] : [];
      this.story.ally?.place(x - 6.4, L, z + 8.2, 0.6); // Out of the picture, and among the others who are busy.
      await playBossDeath(g, `first_king_${end}`, him, twins);
      await g.fade(async () => { this.dismiss('ln_first', 'ln_sunny', 'ln_moth'); await this.after(end); }); await g.dialogue.run(`ln_after_${end}`);
    });
    await this.goHome(end(s.data.flags.last_end), before);
  }
  private get end(): Ending { return end(this.game.state.data.flags.last_end); }
  /** He was about to be taken by the hand, and somebody says OI. */
  come(): void {
    const { x, z } = LAST_FLOOR; this.game.audio.play('step');
    HANDS.forEach(([friend, dead, dx, dz], i) => { if (friend === 'idonyArmed' && this.game.state.has('with_idony')) return; const side = dx < 0 ? 1 : -1; this.add(`ln_hand${i}`, friend, [x + dx, L, z + dz, side * Math.PI / 2]); this.add(`ln_held${i}`, dead, [x + dx + side * 0.95, L, z + dz, -side * Math.PI / 2]); this.find(`ln_hand${i}`)!.model.play('reach'); });
    this.frame([x + 0.6, L + 2.4, z - 5.4], [x - 5.4, L + 1.1, z + 2.8]);
  }
  /** What the hall looks like when it is over. */
  private async after(end: Ending): Promise<void> {
    const g = this.game, { x, z } = LAST_FLOOR, held = HANDS.map((_, i) => `ln_held${i}`);
    if (end === 'free') { const f = g.state.data.flags; this.add('ln_leader', f.m_choice === 'accept' && !f.thrale_freed ? 'thrale' : 'kerrow', [x + 0.9, L, z + 2, Math.PI]); this.arrive(x, z, 0, L); this.frame([x + 2.3, L + 1.7, z - 2.6], [x - 0.6, L + 1.3, z + 3.4]); return; }
    if (end === 'hold') { this.dismiss(...HANDS.map((_, i) => `ln_hand${i}`), ...held); g.player.place(x, L, 189.4, Math.PI); g.kael.guard = true; this.frame([x + 0.4, L + 2, 183.4], [x, L + 1.7, 189.6]); return; }
    this.arrive(x, z + 1, Math.PI, L, true); this.frame([x + 1.9, L + 0.9, z - 2.2], [x - 0.2, L + 1.5, z + 1.2]);
  }
  private async goHome(end: Ending, before: NonNullable<Game['state']['data']['lastStand']>): Promise<void> {
    const g = this.game;
    await g.travel(1, (d) => { d.lastStand = before; Object.assign(d.flags, { ln_home: true, chapter_ten_complete: true, with_idony: false, with_corin: false, [`ln_seen_${end}`]: true }); d.sky.hour = MORNING[end]; });
    await g.playScene(async () => { await g.fade(async () => { this.frame([14.4, 2.3, 47.8], [6, 0.9, 30]); }); await g.dialogue.run(`ln_home_${end}`); });
    g.save();
  }

  // --- Harrowmere, at dawn -----------------------------------------------------------------------------------------

  /** Who is up. Everybody whom Kael did not lose. */
  atHome(): void {
    const s = this.game.state, f = s.data.flags, end = this.end, talk = { free: 'f', hold: 'o', crown: 'c' }[end], add = (id: string, name: string, look: LookId, at: Place) => { this.add(`ln_${id}`, look, at, name, `ln_${talk}_${id}`); };
    add('maren', 'Maren', 'maren', [-0.4, 0, 6.4, 0]); add('tam', 'Tam', 'tam', [-3.4, 0, 6.2, 0.4]); add('hesper', 'Hesper', 'hesper', [2.4, 0, 6.4, 0]); add('baker', 'the baker', 'baker', [0.9, 0, 10.8, Math.PI]); add('brannoc', 'Brannoc', 'brannoc', [20.4, 0, 49.6, 2.6]); add('idony', 'Dame Idony', 'idonyArmed', [-3.2, 0, 10.9, 2.7]);
    if (end !== 'hold') add('wren', 'Wren', 'wren', [5.8, 0, 7.4, -1.2]); if (s.has('corin_saved')) add('corin', 'Corin', 'corinSaved', [6.4, 0, 1.6, 0.4]); if (s.has('boy_home')) add('boy', 'the boy', 'boy', [-4.8, 0, 4.4, 1.2]);
    if (f.king_fate !== 'judged' && end !== 'crown') add('hal', 'Hal', 'halAfter', [-8.2, 0, 1.4, -1.4]); if (f.archivist_fate === 'spared' && end !== 'crown') add('keeper', 'Constance Vellacott', 'archivistAfter', [4.2, 0, 10.9, 3.4]);
    if (end !== 'crown') return;
    add('leader', this.game.state.data.flags.m_choice === 'accept' && !f.thrale_freed ? 'General Thrale' : 'Sergeant Kerrow', f.m_choice === 'accept' && !f.thrale_freed ? 'thrale' : 'kerrow', [9.6, 0, 40.2, 0.6]);
    // They have all come home, and they are standing where they were asked to stand.
    ([['garrison', 7.4, 41.2], ['drover', 3.1, 30.6], ['longDead', -3.2, 27.8], ['calledKnight', 3.3, 23.4], ['counted', -3.3, 19.6], ['quarryman', -8.6, 7.8], ['risenLevy', 9, 4.8]] as [LookId, number, number][]).forEach(([look, x, z], i) => { this.add(`ln_dead${i}`, look, [x, 0, z, Math.abs(x) > 5 ? Math.atan2(-x, 8 - z) : x > 0 ? -Math.PI / 2 : Math.PI / 2]); });
    if (!s.has('ln_story_over')) this.add('ln_perrin', 'drover', [15.4, 0, 54.2, Math.PI]);
  }
  /** The last of it, and then the last page. */
  async close(): Promise<void> {
    const g = this.game, s = g.state, end = this.end, { x, y, z, yaw } = g.player; if (s.has('ln_story_over')) return; let prints: Mesh[] = [];
    await g.playScene(async () => {
      await g.fade(async () => {
        if (end === 'free') prints = this.shore();
        else if (end === 'hold') { this.arrive(0, 40.4, 0, 0); this.frame([-2.1, 1.9, 36.6], [0.1, 1.2, 42.6]); }
        else { this.arrive(15.4, 52, 0, 0); this.frame([17.4, 1.7, 49.6], [15.2, 1.2, 54.2]); }
      });
      await g.dialogue.run(`ln_close_${end}`); g.audio.play('bell'); s.set('ln_story_over');
      await g.fade(async () => { if (prints.length) { prints.forEach((m) => m.dispose()); g.world.enter(1); g.world.sync(true); } g.kael.clear(); this.dismiss('ln_perrin'); if (end === 'free') this.arrive(0, -1.6, 0, 0); else this.arrive(x, z, yaw, y); });
    });
    g.save(); await this.lastPage();
  }
  /** It is three days to the sea. The shore is that of Greywater, seen from the other side. */
  private shore(): Mesh[] {
    const g = this.game, x = AX + 14, z = ISLAND.minZ + 1.4, ink = new StandardMaterial('footprint', g.scene); ink.diffuseColor.set(0.16, 0.14, 0.12); ink.specularColor.set(0, 0, 0); ink.alpha = 0.55; g.world.enter(6); this.arrive(x, z, Math.PI, 0.05); g.cityLife.cat?.place(x + 1.4, 0.05, z + 1.6, Math.PI);
    this.frame([x - 1.6, 2.1, z + 4.6], [x + 0.5, 0.9, z - 5]);
    return Array.from({ length: 36 }, (_, i) => { const m = CreateDisc('footprint', { radius: 0.1, tessellation: 10 }, g.scene), who = i % 2, k = Math.floor(i / 2), px = x + 1.1 + k * 0.44, pz = z + 1.5 + who * 0.55 + Math.sin(k * 0.6 + who) * 0.3 + (k % 2 ? 0.1 : -0.1); m.rotation.x = Math.PI / 2; m.scaling.y = 0.55; m.position.set(px, Math.max(0.02, g.world.collision.groundAt(px, pz, 1, 2)) + 0.012, pz); m.material = ink; m.isPickable = false; return m; });
  }
  async lastPage(): Promise<void> {
    const g = this.game, ways = { stay: () => {}, again: () => g.standAgain(), menu: () => { g.save(); g.toMenu(); } }; let next: keyof typeof ways = 'stay';
    await g.playScene(async () => { next = await g.menu.lastPage(); }); ways[next]();
  }
}
const end = (flag: unknown): Ending => (flag === 'hold' || flag === 'crown' ? flag : 'free');
