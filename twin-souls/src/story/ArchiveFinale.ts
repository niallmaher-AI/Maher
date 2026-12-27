/**
 * The great scenes of Chapter Six: the landing, the stair, the long desk, the Archivist, and what is on the closed shelf.
 * The words are in data/archiveTalk.ts, and the rule of the fight is archivistRule in combat/BossRules.ts.
 */
import { Vector3 } from '@babylonjs/core';
import { playBossDeath } from '../cinema/bossDeaths';
import { archivistRule } from '../combat/BossRules';
import { HESPER_AT, IDLE_ALLY, KEEPER_AT, PELL_AT, PELL_IN } from '../data/archive';
import { ITEMS } from '../data/items';
import type { Game } from '../game/Game';
import type { LookId } from '../player/PersonModel';
import type { Onward } from '../ui/PauseMenu';
import type { Actor } from '../world/Actor';
import { ARCHIVE_Y as Y, AX, DESK, FOOT, GATEHOUSE, RED_FLOOR } from '../world/ArchiveShape';
import { whoLeaves } from './Legacy';
import type { StoryManager } from './StoryManager';

type Place = readonly [number, number, number, number];
interface Wanted { id: string; name: string; look: LookId; talk: string; at: Place }
/** Things that Kael did before he came here, which are in none of her files. */
const UNWRITTEN: { flag: string; is?: string }[] = [{ flag: 'gw_form_done' }, { flag: 'gw_copyists_rest' }, { flag: 'marshal_fate', is: 'spared' }, { flag: 'boy_home' }];

export class ArchiveFinale {
  constructor(private readonly game: Game, private readonly story: StoryManager) {}
  private add(id: string, look: LookId, at: Place, name = '', talk = ''): Actor { const actor = this.story.person(look, ...at); actor.model.drawWeapons(false); this.story.people.push({ id, name, talk, actor }); return actor; }
  private find(id: string): Actor | undefined { return this.story.people.find((p) => p.id === id)?.actor; }
  private dismiss(id: string): void { const a = this.find(id); if (a) this.story.drop(a); }
  private arrive(x: number, y: number, z: number, yaw: number): void {
    const g = this.game; g.player.place(x, y, z, yaw); g.camera.yaw = yaw; g.camera.snap(); if (g.cityLife.withKael) g.cityLife.cat?.place(x + 1, y, z - Math.cos(yaw) * 0.6, yaw);
    const a = this.story.ally; if (a) { a.stand(); a.place(x - 1.5, y, z - Math.cos(yaw) * 0.5, yaw); }
  }

  // --- Who is where --------------------------------------------------------------------

  populate(): void { this.settle(); }
  /** Puts everybody where the flags say that they are. Whoever is there already is left alone. */
  settle(): void {
    // On a journey back, data/visits.ts says who is here.
    if (this.game.state.data.visiting) return;
    const s = this.game.state, f = s.data.flags, done = s.has('chapter_six_complete'), wanted: Wanted[] = [{ id: 'gw_hesper', name: 'Hesper', look: 'hesper', talk: 'gw_hesper', at: HESPER_AT }];
    wanted.push({ id: 'gw_pell', name: 'Quartermaster Pell', look: 'pell', talk: 'gw_pell', at: s.has('gw_in') ? PELL_IN : PELL_AT });
    // Once the red door is open she is behind it, until the fight is over. Then she goes back to her desk, if she can.
    if (s.has('gw_met') && (!s.has('gw_red_open') || f.archivist_fate === 'spared')) wanted.push({ id: 'gw_keeper', name: 'the Archivist', look: 'archivistAfter', talk: 'gw_keeper', at: f.archivist_fate === 'spared' && !done ? [AX + 5.4, Y, 178.6, 2.6] : KEEPER_AT });
    if (s.has('u_opened') && !s.has('with_idony')) wanted.push({ id: 'idony', name: 'Dame Idony', look: 'idonyArmed', talk: 'gw_idony', at: IDLE_ALLY.idony });
    if (s.has('corin_saved') && !s.has('with_corin')) wanted.push({ id: 'corin', name: 'Corin', look: 'corinSaved', talk: 'gw_corin', at: IDLE_ALLY.corin });
    for (const p of [...this.story.people]) if (['gw_hesper', 'gw_pell', 'gw_keeper', 'idony', 'corin'].includes(p.id) && !wanted.some((w) => w.id === p.id)) this.story.drop(p.actor);
    for (const w of wanted) { const old = this.find(w.id); if (!old) this.add(w.id, w.look, w.at, w.name, w.talk); else if (old.distanceTo(w.at[0], w.at[2]) > 0.1 || Math.abs(old.y - w.at[1]) > 1) { old.stand(); old.place(...w.at); } }
  }

  async opening(): Promise<void> {
    const g = this.game;
    await g.playScene(async () => {
      await g.fade(async () => { this.arrive(AX, 0.1, -43, 0); g.camera.frame(new Vector3(AX - 5.4, 3.2, -53), new Vector3(AX + 2, 2.6, -20)); g.director.title('gw_opening'); });
      await g.dialogue.run('gw_opening');
    });
    g.save();
  }

  // --- Down, and up again ------------------------------------------------------------------

  async descend(): Promise<void> {
    const g = this.game, first = !g.state.has('gw_in');
    await g.playScene(async () => {
      if (first) { g.audio.play('page'); await g.dialogue.run('gw_descend'); g.audio.play('stone'); }
      await g.fade(async () => { this.arrive(FOOT.x, Y, FOOT.z + 1.6, 0); this.settle(); });
    });
    if (first) g.hud.think('Lamps with green shades, and a long desk, and a bell. It is dry, and warm, and every single thing in it is straight.'); g.save();
  }
  async ascend(): Promise<void> { const g = this.game; await g.playScene(async () => { await g.fade(async () => { this.arrive(AX, 0, GATEHOUSE.z + 0.6, Math.PI); this.settle(); }); }); g.save(); }

  async ring(): Promise<void> {
    const g = this.game; if (g.state.has('gw_met')) return;
    await g.playScene(async () => {
      g.hud.hush(); g.audio.play('knock'); await g.clock.wait(0.9); let her!: Actor;
      await g.fade(async () => { this.arrive(DESK.x - 0.3, Y, DESK.z - 1.7, 0); her = this.add('gw_keeper', 'archivist', KEEPER_AT, 'the Archivist', 'gw_keeper'); g.focusOn(her); });
      await g.dialogue.run('gw_desk'); await g.fade(async () => { this.dismiss('gw_keeper'); this.settle(); });
    });
    g.save();
  }
  async strip(): Promise<void> { const g = this.game; await g.playScene(async () => { g.audio.play('page'); await g.dialogue.run('gw_strip'); }); g.save(); }

  // --- The Archivist -------------------------------------------------------------------------

  async archivist(): Promise<void> {
    const g = this.game, s = g.state; if (s.has('archivist_fate')) return;
    await g.playScene(async () => {
      let her!: Actor; const place = () => her.place(RED_FLOOR.x, Y, RED_FLOOR.z + 2.2, Math.PI);
      await g.fade(async () => { this.arrive(RED_FLOOR.x, Y, RED_FLOOR.z - 2.4, 0); her = this.add('archivist', 'archivist', [AX, Y, RED_FLOOR.z + 2.2, Math.PI]); g.camera.frame(new Vector3(AX - 2, Y + 1.9, 160.4), new Vector3(AX + 0.5, Y + 1.7, 170)); });
      g.save(); await g.dialogue.run('gw_archivist'); g.stats.restore(); g.energy.fill(); g.hud.notice('The swords are awake. Your health and Spirit Energy are full', 'story');
      const unwritten = UNWRITTEN.filter((u) => (u.is ? s.data.flags[u.flag] === u.is : s.has(u.flag))).length;
      await this.story.untilWon(['archivist'], [her], () => archivistRule(unwritten), place, RED_FLOOR); g.rewards(['archivist']);
      await g.fade(async () => {
        this.dismiss('archivist'); her = this.add('archivist', 'archivistAfter', [AX, Y, 168, Math.PI]); her.model.play('kneel'); this.arrive(AX, Y, 165.8, 0); g.camera.frame(new Vector3(AX + 1.4, Y + 1.75, 164.4), new Vector3(AX - 0.2, Y + 0.95, 168.2));
      });
      await g.dialogue.run('gw_yields'); await playBossDeath(g, `archivist_${s.data.flags.archivist_fate}`, her);
      await g.fade(async () => { this.dismiss('archivist'); this.settle(); this.arrive(AX, Y, 172, 0); g.stats.restore(); });
    });
    g.hud.think('Behind her there is a small door, open. One shelf, and one box.'); g.save();
  }

  // --- The closed shelf -------------------------------------------------------------------------

  /** Nothing is saved until the end, so a scene that is left half way begins again. */
  async truth(): Promise<void> {
    const g = this.game, s = g.state; if (s.has('chapter_six_complete')) return; let next: Onward = 'stay';
    await g.playScene(async () => {
      await g.fade(async () => { g.hud.hush(); this.arrive(AX, Y, 190.3, 0); g.camera.frame(new Vector3(AX - 2.3, Y + 2.1, 188), new Vector3(AX + 0.3, Y + 1, 191.6)); });
      await g.dialogue.run('gw_file'); if (!g.inventory.has('kael_file')) g.consequences.apply([{ give: 'kael_file' }]);
      g.audio.play('page'); await g.dialogueUI.read(ITEMS.kael_file.name, ITEMS.kael_file.body!); await g.dialogue.run('gw_lines');
      g.camera.frame(new Vector3(AX + 2.1, Y + 1.8, 187.8), new Vector3(AX - 0.1, Y + 1.25, 191)); await g.dialogue.run('gw_quarrel');
      await g.dialogue.run('gw_leaves'); await g.clock.wait(0.8); await g.dialogue.run('gw_end');
      this.dismiss('gw_shade'); s.set('chapter_six_complete'); this.settle(); g.stats.restore(); g.save(); next = await g.menu.archiveEnd();
    });
    g.save(); this.story.leaveFor(next);
  }
  whoLeaves(): void { const s = this.game.state; if (!s.has('sword_left')) this.game.consequences.apply([{ set: 'sword_left', to: whoLeaves(s.data) }, { decision: 'sword', text: whoLeaves(s.data) === 'solara' ? 'Solara went away, and Umbra stayed with you.' : 'Umbra went away, and Solara stayed with you.' }]); }
  /** She stands up out of the steel and walks away. What stays in the scabbard is only a sword. */
  gone(): void {
    const g = this.game, who = g.state.data.flags.sword_left as 'solara' | 'umbra', kit = g.inventory.equipment, slot = (['mainHand', 'offHand'] as const).find((q) => kit[q] === who);
    if (g.inventory.has(who)) { g.inventory.remove(who); g.inventory.add('still_sword'); if (slot) kit[slot] = 'still_sword'; }
    const shade = this.add('gw_shade', who === 'solara' ? 'solaraShade' : 'umbraShade', [AX + 1.5, Y, 189.6, Math.PI]); g.audio.play(who === 'solara' ? 'light' : 'shadow');
    g.camera.frame(new Vector3(AX - 1.7, Y + 1.8, 192.6), new Vector3(AX + 0.5, Y + 1.1, 184));
    void g.clock.wait(1.6).then(() => g.clock.tween(9, (k) => { if (this.find('gw_shade') !== shade) return; shade.model.speed = k < 1 ? 1.5 : 0; shade.place(AX + 1.5 * Math.max(0, 1 - k * 3), Y, 189.6 - k * 14, Math.PI); }));
  }
  /** Out in the morning, half way through the last conversation. */
  landing(): void { const g = this.game; void g.fade(async () => { this.dismiss('gw_shade'); g.state.data.sky.hour = 7.2; this.arrive(AX - 0.4, 0.1, -39.4, Math.PI); g.camera.frame(new Vector3(AX - 2.4, 1.9, -36.6), new Vector3(AX + 0.4, 1.2, -42.4)); }); }
}
