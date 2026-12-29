/**
 * The end of Chapter Two: going down to the vault, the First Rank, the General's offer, the duel or the battle at the gate,
 * and the march. The words are in data/finale.ts and the rules of the fights in combat/BossRules.ts. This file only puts
 * people in their places and plays things in the right order.
 *
 * Everything after the choice can be interrupted by closing the page. Each part therefore sets a flag when it is won, and
 * run() starts again from the first part that has not been.
 */
import { Color3, Vector3 } from '@babylonjs/core';
import { playBossDeath } from '../cinema/bossDeaths';
import { captainRule, firstRankRule, thraleRule } from '../combat/BossRules';
import { THRALE_AT } from '../data/finale';
import type { Game } from '../game/Game';
import type { LookId } from '../player/PersonModel';
import { Actor } from '../world/Actor';
import { WARD } from '../world/CairnholdShape';
import { mountainHeight } from '../world/MountainShape';
import { HALL, HALL_X, VAULT_Y } from '../world/VaultShape';
import type { Onward } from '../ui/PauseMenu';
import type { StoryManager } from './StoryManager';

const COLD_LIGHT = new Color3(0.35, 0.6, 1);
type Spot = readonly [number, number, number, number];
/** The two men of the west watch, side by side in a niche. */
const WATCH: Spot[] = [[1110.75, VAULT_Y, 48.5, -Math.PI / 2], [1110.75, VAULT_Y, 49.35, -Math.PI / 2]];
/** Where the General fights in the ward, and where the King's men stop on the road. */
const YARD = { x: 1001, z: 99 }, ROAD = { x: 1001, z: 41 };
/** The people of the ward who march. Pell and Lowrie stay behind. */
export const MARCHERS = ['kerrow', 'ansel', 'jem', 'piers'];

export class Finale {
  /** Figures who are only here for a scene. */
  private extras: Actor[] = [];
  constructor(private readonly game: Game, private readonly story: StoryManager) {}

  /** Called whenever the chapter is set up, after the ward has been filled. */
  populate(): void {
    this.extras = []; const s = this.game.state;
    if (!s.has('m_choice')) this.stand('thrale', 'thrale', THRALE_AT);
    if (!s.has('watch_called')) for (const at of WATCH) this.stand('watch', 'garrison', at);
  }
  private stand(id: string, look: LookId, at: Spot): Actor { const actor = this.story.person(look, ...at); this.story.people.push({ id, name: '', talk: '', actor }); if (look === 'thrale') actor.model.drawWeapons(false); return actor; }
  private extra(look: LookId, x: number, y: number, z: number, yaw: number): Actor { const a = this.stand('extra', look, [x, y, z, yaw]); this.extras.push(a); return a; }
  private dismiss(id: string): void { for (const p of this.story.people.filter((q) => q.id === id)) this.story.drop(p.actor); if (id === 'extra') this.extras = []; }

  // --- Going up and down ---------------------------------------------------

  private async go(x: number, y: number, z: number, yaw: number, sound: 'stone' | 'knock'): Promise<void> {
    const g = this.game; await g.playScene(async () => { g.audio.play(sound); await g.fade(async () => { this.arrive(x, y, z, yaw); }); }); g.save();
  }
  private arrive(x: number, y: number, z: number, yaw: number): void { const g = this.game; g.player.place(x, y, z, yaw); g.camera.yaw = yaw; g.camera.snap(); }
  goDown(): void { void this.go(1100, VAULT_Y, 4, 0, 'stone'); }
  goUp(): void { void this.go(1017, WARD.y, 131.4, Math.PI, 'stone'); }
  enterHall(): void { void this.go(HALL_X, HALL.y, 2.6, 0, 'knock'); }
  leaveHall(): void { void this.go(1000, WARD.y, 130.6, Math.PI, 'knock'); }

  async westWatch(): Promise<void> {
    const g = this.game;
    await g.playScene(async () => { const man = this.story.people.find((p) => p.id === 'watch'); if (man) g.focusOn(man.actor); await g.dialogue.run('west_watch'); await g.fade(async () => { this.dismiss('watch'); }); });
    g.save();
  }

  /** Nobody should have to begin one of the great fights already half beaten. */
  private rest(): void { const g = this.game; g.stats.restore(); g.energy.fill(); g.hud.notice('The swords are awake. Your health and Spirit Energy are full', 'story'); }
  /** The film of a boss's death if there is one, and otherwise a plain end. The figure is gone afterwards. */
  private async dies(id: string, a: Actor, others: Actor[] = []): Promise<void> {
    const g = this.game; a.model.clear(); a.model.guard = false;
    if (!await playBossDeath(g, id, a, others)) { a.model.play('kneel'); await g.clock.wait(1.2); g.world.atmosphere.burst(a.x, a.y + 1, a.z, COLD_LIGHT, 80, true); g.audio.play('light'); await g.clock.wait(0.8); }
    this.story.drop(a);
  }

  // --- The last muster -----------------------------------------------------

  async firstRank(): Promise<void> {
    const g = this.game, y = VAULT_Y;
    await g.playScene(async () => {
      let rank: Actor[] = [];
      await g.fade(async () => { g.player.place(1100, y, 73.4, 0); rank = [this.extra('shieldbearer', 1097.8, y, 79, Math.PI), this.extra('firstRank', 1100, y, 80, Math.PI), this.extra('shieldbearer', 1102.2, y, 79, Math.PI)]; g.focusOn(rank[1]); });
      g.save(); await g.dialogue.run('first_rank_meet'); this.rest();
      const ids = ['nameless_shieldbearer', 'first_rank', 'nameless_shieldbearer'];
      await this.story.untilWon(ids, rank, () => firstRankRule(1), () => {}, { x: 1100, z: 75 });
      for (const i of [0, 2]) { rank[i].model.clear(); rank[i].model.guard = false; rank[i].model.play('kneel'); }
      await this.dies('first_rank', rank[1], [rank[0], rank[2]]); g.rewards(ids);
      await g.fade(async () => { this.dismiss('extra'); g.player.place(1100, y, 80, 0); g.camera.yaw = 0; g.camera.pitch = 0.1; g.camera.snap(); });
      await g.dialogue.run('first_rank_done'); g.stats.restore();
    });
    g.save();
  }

  // --- The offer -----------------------------------------------------------

  async offer(): Promise<void> {
    const g = this.game, s = g.state;
    await g.playScene(async () => {
      const thrale = this.story.people.find((p) => p.id === 'thrale')?.actor; if (!thrale) return;
      if (thrale.distanceTo(g.player.x, g.player.z) > 2.8 || Math.abs(g.player.y - thrale.y) > 0.5) g.player.place(thrale.x, thrale.y, thrale.z - 2.3, 0);
      g.focusOn(thrale); await g.dialogue.run('thrale');
    });
    g.save(); if (s.has('m_choice')) await this.run();
  }

  /** From the choice to the end of the chapter. */
  async run(): Promise<void> {
    const g = this.game, s = g.state; if (!s.has('m_choice') || s.has('chapter_two_complete')) return; let next: Onward = 'stay';
    await g.playScene(async () => {
      if (!s.has('m_battle_won')) { if (s.data.flags.m_choice === 'refuse') await this.duel(); else await this.vanguard(); s.set('m_battle_won'); }
      if (s.data.flags.m_choice === 'accept' && !s.has('vanguard_fate')) await g.dialogue.run('vanguard_done');
      await this.march();
      s.set('chapter_two_complete'); g.save(); next = await g.menu.partEnd();
    });
    g.save(); this.story.leaveFor(next);
  }

  private async duel(): Promise<void> {
    const g = this.game, y = WARD.y; let thrale!: Actor;
    await g.fade(async () => {
      this.dismiss('thrale'); this.dismiss('extra'); this.story.clearPatrols();
      this.arrive(YARD.x, y, YARD.z - 2.6, 0); thrale = this.extra('thrale', YARD.x, y, YARD.z + 2.2, Math.PI);
      // Three sides of a square, well back from the fight.
      for (const side of [-1, 1]) for (const dz of [-5, -1.5, 2, 5.5]) this.extra('garrison', YARD.x + side * 8.4, y, YARD.z + dz, -side * Math.PI / 2);
      for (const dx of [-5.5, -2, 5.5]) this.extra('garrison', YARD.x + dx, y, YARD.z + 9.4, Math.PI);
      this.story.people.find((p) => p.id === 'kerrow')?.actor.place(YARD.x + 2.4, y, YARD.z + 8.6, Math.PI); g.focusOn(thrale);
    });
    g.audio.play('bell'); await g.dialogue.run('duel'); this.rest();
    await this.story.untilWon(['thrale'], [thrale], thraleRule, () => {}, { x: YARD.x, z: YARD.z - 1 });
    g.rewards(['thrale']); await this.dies('thrale', thrale); g.stats.restore();
    const kerrow = this.story.people.find((p) => p.id === 'kerrow')?.actor;
    if (kerrow) { kerrow.place(g.player.x + Math.sin(g.player.yaw) * 2.6, y, g.player.z + Math.cos(g.player.yaw) * 2.6, 0); g.focusOn(kerrow); }
    await g.dialogue.run('duel_won');
  }

  private async vanguard(): Promise<void> {
    const g = this.game, s = g.state, ground = (x: number, z: number) => mountainHeight(x, z), ally = { name: s.has('towers_met') ? 'Jem' : 'A soldier of the garrison', power: 10 };
    let front: Actor[] = [], captain!: Actor;
    const at = (look: LookId, x: number, z: number, yaw = 0) => this.extra(look, x, ground(x, z), z, yaw), north = { x: ROAD.x, z: ROAD.z };
    await g.fade(async () => {
      this.dismiss('thrale'); this.dismiss('extra'); this.story.clearPatrols();
      this.arrive(ROAD.x, ground(ROAD.x, 43), 43, Math.PI);
      for (const side of [-1, 1]) { const a = at('garrison', ROAD.x + side * 5.2, 45.4, Math.PI); a.model.drawWeapons(true); }
      for (const [x, z] of [[995.5, 29], [998, 27.5], [1004, 27.5], [1006.5, 29]]) at('kingsman', x, z);
      captain = at('captain', ROAD.x, 38.2); front = s.has('vanguard_first') ? [] : [at('kingsman', 999, 36.4), at('kingsman', 1001, 35.8), at('kingsman', 1003, 36.4)]; g.focusOn(captain);
    });
    if (!s.has('vanguard_first')) {
      g.audio.play('horn'); await g.dialogue.run('vanguard'); captain.place(ROAD.x, ground(ROAD.x, 30.5), 30.5, 0); this.rest();
      const ids = ['kings_guard', 'kings_guard', 'kings_guard']; await this.story.untilWon(ids, front, () => ({}), () => {}, north, ally);
      g.rewards(ids); s.set('vanguard_first');
    }
    let men: Actor[] = [];
    await g.fade(async () => { front.forEach((a) => this.story.drop(a)); g.player.place(ROAD.x, ground(ROAD.x, 43), 43, Math.PI); captain.place(ROAD.x, ground(ROAD.x, 38.4), 38.4, 0); men = [at('kingsman', 999.2, 37.4), at('kingsman', 1002.8, 37.4)]; g.focusOn(captain); });
    await g.dialogue.run('vanguard_captain'); this.rest();
    await this.story.untilWon(['kings_guard', 'kings_captain', 'kings_guard'], [men[0], captain, men[1]], () => captainRule(1), () => {}, north, ally);
    for (const a of this.extras.filter((q) => q !== captain && q.z < 41)) { a.model.clear(); a.model.guard = false; a.model.drawWeapons(false); a.model.play('kneel'); }
    g.rewards(['kings_captain']); await this.dies('kings_captain', captain, men); g.stats.restore();
    let general!: Actor; await g.fade(async () => { general = at('thrale', g.player.x - 1.6, g.player.z + 2.2, Math.PI); g.focusOn(general); });
  }

  // --- The march -----------------------------------------------------------

  private async march(): Promise<void> {
    const g = this.game, refused = g.state.data.flags.m_choice === 'refuse', y = (z: number) => mountainHeight(1001, z);
    const column: Actor[] = []; let walking = true, leader!: Actor;
    /** They come out of the gate, go by and are lost in the snow, and then come out of the gate again. */
    const step = () => { for (const a of column) { a.model.speed = 1.5; let z = a.z - 1.5 / 30; if (z < 22) z += 44; a.place(a.x, y(z), z, Math.PI); } };
    let owed = 0; // Parts of a step, so that they march at the same pace on every screen.
    const walk = async () => { while (walking) { let before = g.clock.now; await g.clock.tween(1, () => { owed += (g.clock.now - before) * 30; before = g.clock.now; for (; owed >= 1; owed--) step(); }); } };
    await g.fade(async () => {
      this.dismiss('extra'); this.dismiss('thrale'); for (const id of MARCHERS) this.dismiss(id);
      for (let i = 0; i < 11; i++) for (const s of [-1, 1]) column.push(this.extra('garrison', 1001 + s * 0.8, y(24 + i * 4), 24 + i * 4 + (s > 0 ? 0.5 : 0), Math.PI));
      this.arrive(1006, mountainHeight(1006, 47), 47, -Math.PI / 2); leader = this.extra(refused ? 'kerrow' : 'thrale', 1003.4, mountainHeight(1003.4, 47.4), 47.4, Math.PI / 2); g.focusOn(leader);
    });
    void walk(); g.audio.play('horn'); await g.dialogue.run('march_lead');
    await g.fade(async () => { this.story.drop(leader); g.camera.frame(new Vector3(1007.6, y(47) + 3, 41), new Vector3(1000.6, y(54) + 1.6, 55)); });
    await g.dialogue.run('march_pell'); await g.dialogue.run('march_towers');
    let ansel!: Actor; await g.fade(async () => { walking = false; for (const a of column.filter((q) => q.z > 44)) { column.splice(column.indexOf(a), 1); this.story.drop(a); } ansel = this.extra('ansel', 1003.2, mountainHeight(1003.2, 47), 47, Math.PI / 2); g.focusOn(ansel); });
    const drum = async () => { while (this.extras.includes(ansel)) { g.audio.play('knock'); await g.clock.wait(1.1); } }; void drum();
    await g.dialogue.run('march_ansel');
    await g.fade(async () => { this.extras = []; g.state.set('chapter_two_complete'); this.story.reset(); this.arrive(1001, mountainHeight(1001, 52), 52, Math.PI); });
  }
}
