/**
 * The great scenes of Chapter Three: the cat in the cistern, the wardens of the tower, the bell, the King's Herald, and what
 * is under the throne. The words are in data/cityTalk.ts and the rules of the fights in combat/BossRules.ts.
 */
import { Color3, Vector3 } from '@babylonjs/core';
import { playBossDeath } from '../cinema/bossDeaths';
import { heraldRule, wardensRule } from '../combat/BossRules';
import { BELFRY, IDONY } from '../data/city';
import type { Game } from '../game/Game';
import type { LookId } from '../player/PersonModel';
import type { Actor } from '../world/Actor';
import { CISTERN, CX, TOWER } from '../world/CityShape';
import type { Onward } from '../ui/PauseMenu';
import type { StoryManager } from './StoryManager';

const DEEP = new Color3(0.55, 0.35, 1);
/** Where the two fights are fought, well away from any door. */
const RING_FLOOR = { x: CX - 27.4, z: 20 }, HALL_FLOOR = { x: CX, z: 88 };

export class CityFinale {
  constructor(private readonly game: Game, private readonly story: StoryManager) {}

  /** Called whenever the chapter is set up. */
  populate(): void {
    const s = this.game.state, add = (id: string, look: LookId, at: readonly [number, number, number, number], name = '', talk = '') => { const actor = this.story.person(look, ...at); this.story.people.push({ id, name, talk, actor }); return actor; };
    add('idony', 'idony', IDONY, 'Dame Idony', 'idony');
    if (!s.has('ch3_wardens')) for (const side of [-1, 1]) add('warden', 'warden', [TOWER.minX + 4.6, 0, 18.6 + side * 1.6, -Math.PI / 2]);
    if (!s.has('ch3_herald')) add('herald', 'herald', [CX, 0, 94.5, Math.PI]);
    // Once the army has come, its first ranks keep the south gate.
    if (s.has('chapter_three_complete')) { for (const side of [-1, 1]) for (let i = 0; i < 3; i++) add('army', 'garrison', [CX + side * 2.6, 0, -88 + i * 2.2, -side * Math.PI / 2]); add('army', s.data.flags.m_choice === 'accept' ? 'thrale' : 'kerrow', [CX + 1, 0, -84, 0]); }
  }
  private find(id: string): Actor[] { return this.story.people.filter((p) => p.id === id).map((p) => p.actor); }
  private dismiss(id: string): void { for (const a of this.find(id)) this.story.drop(a); }
  private arrive(x: number, y: number, z: number, yaw: number): void { const g = this.game; g.player.place(x, y, z, yaw); g.camera.yaw = yaw; g.camera.snap(); }
  private rest(): void { const g = this.game; g.stats.restore(); g.energy.fill(); g.hud.notice('The swords are awake. Your health and Spirit Energy are full', 'story'); }

  // --- The cat ------------------------------------------------------------------

  /** `last` is the final chance, with one foot on the barge. */
  async cat(last: boolean): Promise<void> {
    const g = this.game, s = g.state; if (s.has('cat_fate')) return;
    await g.playScene(async () => {
      if (last) s.set('cat_pressed');
      await g.fade(async () => { g.hud.hush(); this.arrive(CX + 26.6, 0, CISTERN.minZ - 1.9, 0.35); g.camera.frame(new Vector3(CX + 27.3, 1.75, CISTERN.minZ - 0.45), new Vector3(CX + 28.6, -1.2, -19.7)); }); g.audio.play('mew');
      await g.dialogue.run('cat_meet');
      if (s.data.flags.cat_fate === 'saved') {
        g.audio.play('stone'); g.audio.play('crumble');
        await g.fade(async () => { this.arrive(CX + 21.6, 0, -21.6, 0.9); g.cityLife.landCat(); const c = g.cityLife.cat!; c.turn(-0.4, 1); c.resting = true; c.wash(6); g.camera.frame(new Vector3(c.x + 0.8, 0.66, c.z + 1.3), new Vector3(c.x - 0.12, 0.06, c.z)); });
        g.cityLife.purr(); await g.dialogue.run('cat_keep');
        if (s.has('cat_with')) await g.cityLife.nameCat(); else await g.fade(async () => { g.cityLife.reset(); });
      } else if (s.data.flags.cat_fate === 'lost') { await g.fade(async () => { this.arrive(last ? CX + 6.8 : CX + 27, 0, last ? -16 : CISTERN.minZ - 2, last ? 0 : Math.PI); }); }
    });
    g.save();
  }

  // --- The tower ------------------------------------------------------------------

  async wardens(): Promise<void> {
    const g = this.game, s = g.state;
    await g.playScene(async () => {
      const pair = this.find('warden'); if (pair.length < 2) return;
      await g.fade(async () => { this.arrive(RING_FLOOR.x + 2.2, 0, RING_FLOOR.z, -Math.PI / 2); pair.forEach((a, i) => a.place(RING_FLOOR.x - 2.8, 0, RING_FLOOR.z + (i ? 1.5 : -1.5), Math.PI / 2)); g.focusOn(pair[0]); });
      g.save(); await g.dialogue.run('wardens'); this.rest();
      const ids = ['bell_warden', 'bell_warden']; await this.story.untilWon(ids, pair, wardensRule, () => {}, RING_FLOOR); g.rewards(ids);
      for (const a of pair) { a.model.clear(); a.model.guard = false; a.model.play('kneel'); } g.audio.play('bell'); await g.clock.wait(1.3);
      for (const a of pair) g.world.atmosphere.burst(a.x, a.y + 1, a.z, DEEP, 70, true); await g.clock.wait(0.6); this.dismiss('warden');
      s.set('ch3_wardens'); await g.dialogue.run('wardens_done'); g.stats.restore();
    });
    g.save();
  }
  private async climb(x: number, y: number, z: number, yaw: number): Promise<void> { const g = this.game; await g.playScene(async () => { g.audio.play('step'); await g.fade(async () => { this.arrive(x, y, z, yaw); }); }); g.save(); }
  climbUp(): void { void this.climb(BELFRY.x, BELFRY.y, BELFRY.z, 2.4); }
  climbDown(): void { void this.climb(TOWER.minX + 6, 0, 25.4, 2.2); }

  async bellChoice(): Promise<void> {
    const g = this.game, s = g.state;
    await g.playScene(async () => {
      await g.fade(async () => { this.arrive(CX - 28.6, TOWER.belfry, 21.9, Math.PI); g.camera.frame(new Vector3(CX - 26, TOWER.belfry + 2.1, 25.4), new Vector3(CX - 29.4, TOWER.belfry + 1.9, 18)); });
      await g.dialogue.run('bell_choice'); if (!s.has('ch3_bell')) return;
      if (s.data.flags.ch3_bell === 'rung') g.hud.notice('The great bell of Ostrey has been rung', 'story');
    });
    g.save();
  }
  /** The great bell swings, three times and more softly each time. */
  bellRings(): void {
    const g = this.game, bell = g.world.city!.greatBell; g.kael.play('heavy');
    void g.clock.tween(11, (k) => { bell.rotation.x = Math.sin(k * 11 * 1.55) * 0.42 * (1 - k); }).then(() => { bell.rotation.x = 0; });
    void (async () => { for (const loud of [0.3, 0.2, 0.12]) { g.audio.play('greatBell'); g.camera.bump(loud * 0.5); await g.clock.wait(3.2); } })();
  }

  // --- The palace -------------------------------------------------------------------

  async herald(): Promise<void> {
    const g = this.game, s = g.state;
    await g.playScene(async () => {
      const [quill] = this.find('herald'); if (!quill) return;
      await g.fade(async () => { this.arrive(HALL_FLOOR.x, 0, HALL_FLOOR.z - 2.6, 0); quill.place(HALL_FLOOR.x, 0, HALL_FLOOR.z + 2.4, Math.PI); quill.model.drawWeapons(false); g.focusOn(quill); });
      g.save(); await g.dialogue.run('herald'); quill.model.drawWeapons(true); this.rest();
      await this.story.untilWon(['herald'], [quill], heraldRule, () => {}, HALL_FLOOR); g.rewards(['herald']);
      quill.model.clear(); quill.model.guard = false; if (!await playBossDeath(g, 'herald', quill)) quill.model.play('kneel');
      this.story.drop(quill); s.set('ch3_herald'); g.stats.restore(); await g.dialogue.run('herald_done');
    });
    g.save();
  }

  /** The slab, the army at the gate, and the voice under the throne. */
  async end(): Promise<void> {
    const g = this.game, s = g.state; if (s.has('chapter_three_complete')) return; let next: Onward = 'stay';
    await g.playScene(async () => {
      g.audio.play('page'); await g.dialogue.run('city_slab'); g.save();
      await this.march(); await g.fade(async () => {
        this.dismiss('column'); g.world.city!.root.setEnabled(true); this.arrive(CX - 3.6, 0, 105.5, Math.PI / 2);
        if (g.cityLife.withKael) { const c = g.cityLife.cat!; c.place(CX - 1.9, g.world.collision.groundAt(CX - 1.9, 103.55, 1, 0.6), 103.55, -0.55); c.resting = false; c.scared = true; }
        g.camera.frame(new Vector3(CX - 5.3, 2.5, 103.2), new Vector3(CX + 0.6, -0.9, 105.7));
      });
      let beating = true; void (async () => { while (beating) { g.audio.play('deepDrum'); await g.clock.wait(1.5); } })();
      await g.dialogue.run('city_call'); beating = false; if (g.cityLife.cat) g.cityLife.cat.scared = false;
      await g.fade(async () => { s.set('chapter_three_complete'); this.story.reset(); this.arrive(CX, 0, 80, Math.PI); });
      g.save(); next = await g.menu.cityEnd();
    });
    g.save(); this.story.leaveFor(next);
  }
  /** The army of the dead comes in at the south gate. */
  private async march(): Promise<void> {
    const g = this.game, accepted = g.state.data.flags.m_choice === 'accept', column: Actor[] = []; let walking = true, leader!: Actor;
    const stand = (look: LookId, x: number, z: number, yaw: number) => { const actor = this.story.person(look, x, 0, z, yaw); this.story.people.push({ id: 'column', name: '', talk: '', actor }); return actor; };
    await g.fade(async () => {
      this.story.clearPatrols(); this.arrive(CX - 3.9, 0, -73, Math.PI);
      for (let i = 0; i < 9; i++) for (const side of [-1, 1]) column.push(stand('garrison', CX + side * 0.85, -90.5 + i * 1.75 + (side > 0 ? 0.4 : 0), 0));
      leader = stand(accepted ? 'thrale' : 'kerrow', CX, -72.6, 0); g.camera.frame(new Vector3(CX + 1.9, 1.75, -68.9), new Vector3(CX - 0.5, 1.45, -75));
    });
    let before = g.clock.now;
    void g.clock.tween(600, () => { if (!walking) return; const step = 1.1 * (g.clock.now - before); before = g.clock.now; leader.model.speed = 0; for (const a of column) { a.model.speed = 1.1; let z = a.z + step; if (z > -74.6) z = -90.4; a.place(a.x, 0, z, 0); } });
    g.audio.play('horn'); await g.dialogue.run('city_army'); walking = false;
  }
}
