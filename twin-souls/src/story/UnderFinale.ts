/**
 * The great scenes of Chapter Four: who comes down the stair, the King's guard, the King at the door, and what stirs above.
 * The words are in data/underTalk.ts and the rule of the fight is guardRule in combat/BossRules.ts.
 */
import { Color3, Vector3 } from '@babylonjs/core';
import { playBossDeath } from '../cinema/bossDeaths';
import { guardRule } from '../combat/BossRules';
import { BOY, NAN, STAIR_FOOT } from '../data/under';
import type { Game } from '../game/Game';
import type { LookId } from '../player/PersonModel';
import type { Onward } from '../ui/PauseMenu';
import type { Actor } from '../world/Actor';
import { HALLS_Y as H, STREET_Y as Y, THE_DOOR, UX } from '../world/UnderShape';
import type { StoryManager } from './StoryManager';

const PALE = new Color3(0.62, 0.42, 1);
/** The middle of the guard hall, well away from both of its doors. */
const FLOOR = { x: UX, z: 142 };
/** In the order in which they fight. */
const GUARD = ['guard_crewe', 'guard_stane', 'guard_holt'], CAPTAIN = 1;
/** The fresh graves at Harrowmere. */
const GRAVES = { x: 24.2, z: 53.8 };

export class UnderFinale {
  constructor(private readonly game: Game, private readonly story: StoryManager) {}
  private add(id: string, look: LookId, at: readonly [number, number, number, number], name = '', talk = ''): Actor { const actor = this.story.person(look, ...at); this.story.people.push({ id, name, talk, actor }); return actor; }
  private find(id: string): Actor[] { return this.story.people.filter((p) => p.id === id).map((p) => p.actor); }
  private dismiss(id: string): void { for (const a of this.find(id)) this.story.drop(a); }
  private arrive(x: number, y: number, z: number, yaw: number): void { const g = this.game; g.player.place(x, y, z, yaw); g.camera.yaw = yaw; g.camera.snap(); }
  private rest(): void { const g = this.game; g.stats.restore(); g.energy.fill(); g.hud.notice('The swords are awake. Your health and Spirit Energy are full', 'story'); }

  /** Called whenever the chapter is set up. */
  populate(): void {
    const s = this.game.state; this.add('nan', 'nan', NAN, 'Nan', 'nan'); this.settle();
    if (s.has('boy_below') && !s.has('boy_home')) this.add('boy', 'boy', BOY, 'the boy', 'boy');
    if (!s.has('u_guard')) [[1.1, 144.6, 2.1], [0, 146, Math.PI], [-1.1, 144.6, -2.1]].forEach(([x, z, yaw]) => { this.add('guard', 'royalGuard', [UX + x, H, z, yaw]); });
    if (!s.has('chapter_four_complete')) this.kneel(this.add('u_king', 'kingAlive', [UX, H, THE_DOOR.z - 1.25, 0]));
  }
  private kneel(a: Actor): void { a.model.drawWeapons(false); a.model.play('kneel'); }
  /** Idony keeps the foot of the stair whenever she is not with Kael, and the boy goes home. Called again after a choice. */
  settle(): void {
    const s = this.game.state, waiting = s.has('u_opened') && !s.has('with_idony'), here = this.find('idony').length > 0;
    if (waiting && !here) this.add('idony', 'idonyArmed', STAIR_FOOT, 'Dame Idony', 'idony_under').model.drawWeapons(false); else if (!waiting && here) this.dismiss('idony');
    if (s.has('boy_home')) this.dismiss('boy');
  }

  // --- The foot of the stair -----------------------------------------------------

  async opening(): Promise<void> {
    const g = this.game;
    await g.playScene(async () => {
      await g.fade(async () => { this.arrive(UX, Y, 7, 0); if (g.cityLife.withKael) g.cityLife.cat!.place(UX + 1.1, Y, 8, 0.3); g.camera.frame(new Vector3(UX - 1.7, Y + 2.5, 3.4), new Vector3(UX + 0.8, Y + 1.8, 22)); g.director.title('under_opening'); });
      await g.dialogue.run('under_opening');
    });
    g.save();
  }
  /** Half way through that conversation. */
  idonyComes(): void {
    const g = this.game, a = this.add('idony', 'idonyArmed', [UX + 0.4, Y, 2.6, 0], 'Dame Idony', 'idony_under'); a.model.drawWeapons(false);
    void g.clock.tween(1.5, (k) => { a.model.speed = k < 1 ? 1.4 : 0; a.place(UX + 0.4, Y, 2.6 + k * 2.1, 0); }).then(() => { a.stand(); g.focusOn(a); });
  }

  // --- The King's guard ------------------------------------------------------------

  async guard(): Promise<void> {
    const g = this.game, s = g.state;
    await g.playScene(async () => {
      const trio = this.find('guard'); if (trio.length < 3) return;
      const line = () => trio.forEach((a, i) => a.place(UX + (1 - i) * 1.7, H, 145.4, Math.PI));
      await g.fade(async () => { this.arrive(FLOOR.x, H, FLOOR.z - 0.6, 0); line(); g.camera.frame(new Vector3(UX - 1.5, H + 2, 139.2), new Vector3(UX + 0.4, H + 1.25, 146)); });
      g.save(); await g.dialogue.run('kings_guard'); this.rest();
      await this.story.untilWon(GUARD, trio, () => guardRule(s.data.flags.u_choice === 'told'), line, FLOOR); g.rewards(GUARD);
      const captain = trio[CAPTAIN], others = trio.filter((a) => a !== captain);
      await g.fade(async () => {
        captain.place(UX, H, 146, Math.PI); others.forEach((a, i) => a.place(UX + (i ? -1.5 : 1.5), H, 146.7, Math.PI)); this.arrive(UX, H, 143.7, 0);
        for (const a of trio) { a.model.clear(); a.model.guard = false; a.model.play('kneel'); }
        g.camera.frame(new Vector3(UX + 1.3, H + 1.75, 142.2), new Vector3(UX - 0.2, H + 0.95, 146.2));
      });
      await g.dialogue.run('guard_yield');
      await playBossDeath(g, `guard_${s.data.flags.guard_fate}`, captain, others);
      this.dismiss('guard'); s.set('u_guard'); g.stats.restore(); await g.dialogue.run('guard_after');
    });
    g.save();
  }

  // --- The door -----------------------------------------------------------------------

  /** The King, the hand's width, and the graves. It can be watched again if the game is left half way, because nothing is saved until the end. */
  async king(): Promise<void> {
    const g = this.game, s = g.state; if (s.has('chapter_four_complete')) return; let next: Onward = 'stay';
    await g.playScene(async () => {
      const [king] = this.find('u_king'); if (!king) return; s.set('door_ajar', false);
      await g.fade(async () => { g.hud.hush(); this.arrive(UX - 0.7, H, 187.4, 0); this.beside(); g.camera.frame(new Vector3(UX + 4.6, H + 1.2, 178), new Vector3(UX, H + 5, 194)); });
      await g.clock.wait(2.4); g.camera.frame(new Vector3(UX + 1.5, H + 1.9, 189.3), new Vector3(UX - 0.1, H + 1.05, 193.6));
      await g.dialogue.run('the_king'); await g.clock.wait(1); await g.dialogue.run('door_call');
      this.dismiss('u_king'); g.audio.play('deepDrum'); g.camera.bump(0.12); g.camera.frame(new Vector3(UX - 3.4, H + 1.7, 184.2), new Vector3(UX + 0.6, H + 1.9, 192));
      await g.dialogue.run('graves_stir'); await this.back();
      await g.dialogue.run('under_end'); s.set('u_king'); s.set('chapter_four_complete'); g.save(); next = await g.menu.underEnd();
    });
    g.save(); this.story.leaveFor(next);
  }
  private beside(): void { const a = this.story.ally; if (a) { a.stand(); a.place(UX - 2.2, H, 186.8, 0.25); } }
  /** The door moves by itself. */
  doorOpens(): void { const g = this.game; g.state.set('door_ajar'); g.audio.play('stone'); g.camera.frame(new Vector3(UX + 2.4, H + 1.3, 186), new Vector3(UX, H + 2.6, 194.4)); void (async () => { for (const loud of [0.18, 0.12, 0.08]) { g.camera.bump(loud); await g.clock.wait(0.8); } g.audio.play('whisper'); })(); }
  kingLeaves(): void { const g = this.game; void g.fade(async () => { this.dismiss('u_king'); g.audio.play('step'); }); }

  /** Harrowmere, for a moment. Kael is not there: he waits behind the camera, because the light and the snow follow him. */
  private above = false;
  gravesAbove(): void {
    const g = this.game, world = g.world; this.above = true;
    void g.fade(async () => {
      world.enter(1); world.sync(true); g.player.place(GRAVES.x - 9, 0, GRAVES.z - 9, 0.8); g.camera.frame(new Vector3(GRAVES.x - 3.4, 1.35, GRAVES.z - 4.2), new Vector3(GRAVES.x + 0.4, 0.15, GRAVES.z + 0.4));
      await g.clock.wait(0.3); g.camera.bump(0.06);
      void (async () => { for (let i = 0; i < 6 && this.above; i++) { world.atmosphere.dust(GRAVES.x + (i % 3 - 1) * 1.7, 0, GRAVES.z + (i > 2 ? 1.6 : -0.6), 0.5, 14); world.atmosphere.burst(GRAVES.x + (i % 3 - 1) * 1.7, 0.2, GRAVES.z + (i > 2 ? 1.6 : -0.6), PALE, 12, true); await g.clock.wait(0.7); } })();
    });
  }
  private async back(): Promise<void> {
    const g = this.game; if (!this.above) return; this.above = false;
    await g.fade(async () => { g.world.enter(4); g.world.sync(true); this.arrive(UX - 0.7, H, 187.4, 0); this.beside(); g.camera.frame(new Vector3(UX + 2.2, H + 1.8, 191), new Vector3(UX - 1.2, H + 1.4, 187)); });
  }
}
