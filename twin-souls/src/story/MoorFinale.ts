/**
 * The great scenes of Chapter Seven: coming up on to the moor, the First Cut, the sister who went away, and the smith. The words are
 * in data/moorTalk.ts, and the rule of the duel is sisterRule in combat/BossRules.ts.
 *
 * `sword_left` says which of them went. When she comes home that flag is cleared and `sword_was` takes its place, everything
 * that ArchiveFinale.gone() did is undone, and the two of them together bring Eclipse.
 */
import { Vector3 } from '@babylonjs/core';
import { playBossDeath } from '../cinema/bossDeaths';
import { sisterRule } from '../combat/BossRules';
import { GRAN_AT, HESPER_ON_MOOR, IDLE_ON_MOOR, REASONS, SMITH_AFTER, SMITH_AT } from '../data/moor';
import type { Game } from '../game/Game';
import type { LookId } from '../player/PersonModel';
import type { Onward } from '../ui/PauseMenu';
import type { Actor } from '../world/Actor';
import { SOLARA_COLOUR, UMBRA_COLOUR } from '../world/Materials';
import { FIRST_CUT, MX, RING } from '../world/MoorShape';
import type { StoryManager } from './StoryManager';

type Place = readonly [number, number, number, number];
interface Wanted { id: string; name: string; look: LookId; talk: string; at: Place }
/** Everybody whom settle() looks after. */
/** What the sisters are called when they stand in front of him, so that the camera finds whichever of them is speaking. */
const SPIRIT = { solara: 'Solara', umbra: 'Umbra' };
const RESIDENT = ['mq_hesper', 'mq_gran', 'mq_smith', 'idony', 'corin'];
/** Where the three stone figures come from, and where they stand to fight. */
const HALF_MADE = [{ id: 'half_hewn', look: 'halfHewn', from: [-9.6, 97.8], to: [-2.6, 89.6] }, { id: 'unfinished', look: 'unfinished', from: [0, 98.6], to: [0, 90.4] }, { id: 'half_hewn', look: 'halfHewn', from: [9.8, 97.8], to: [2.6, 89.6] }] as const;

export class MoorFinale {
  constructor(private readonly game: Game, private readonly story: StoryManager) {}
  private add(id: string, look: LookId, at: Place, name = '', talk = ''): Actor { const actor = this.story.person(look, ...at); actor.model.drawWeapons(false); this.story.people.push({ id, name, talk, actor }); return actor; }
  private find(id: string): Actor | undefined { return this.story.people.find((p) => p.id === id)?.actor; }
  private dismiss(...ids: string[]): void { for (const id of ids) { const a = this.find(id); if (a) this.story.drop(a); } }
  private arrive(x: number, z: number, yaw: number): void {
    const g = this.game; g.player.place(x, 0, z, yaw); g.camera.yaw = yaw; g.camera.snap(); if (g.cityLife.withKael) g.cityLife.cat?.place(x + 1, 0, z - Math.cos(yaw) * 0.6, yaw);
    const a = this.story.ally; if (a) { a.stand(); a.place(x - 1.5, 0, z - Math.cos(yaw) * 0.5, yaw); }
  }
  /** This is a thing between three people. Whoever has come with him sits it out, at the edge of the floor. */
  private standAside(): void { const g = this.game, a = this.story.ally; if (a) { a.stand(); a.place(MX - 7.4, 0, 78.6, 0.8); a.model.play('kneel'); } if (g.cityLife.withKael) g.cityLife.cat?.place(MX - 6.4, 0, 78.2, 0.8); }

  // --- Who is where --------------------------------------------------------------------

  populate(): void { this.settle(); }
  /** Puts everybody where the flags say that they are. Whoever is there already is left alone. */
  settle(): void {
    const s = this.game.state, waiting = s.has('sister_home') && !s.has('chapter_seven_complete');
    const wanted: Wanted[] = [{ id: 'mq_hesper', name: 'Hesper', look: 'hesper', talk: 'mq_hesper', at: HESPER_ON_MOOR }, { id: 'mq_gran', name: 'Gran', look: 'gran', talk: 'mq_gran', at: GRAN_AT }];
    // While he is waiting to be spoken to, that conversation is offered by smithWaits() below, because it ends the chapter.
    wanted.push({ id: 'mq_smith', name: 'the smith', look: 'smith', talk: waiting ? '' : 'mq_smith', at: waiting ? SMITH_AFTER : SMITH_AT });
    if (s.has('u_opened') && !s.has('with_idony')) wanted.push({ id: 'idony', name: 'Dame Idony', look: 'idonyArmed', talk: 'mq_idony', at: IDLE_ON_MOOR.idony });
    if (s.has('corin_saved') && !s.has('with_corin')) wanted.push({ id: 'corin', name: 'Corin', look: 'corinSaved', talk: 'mq_corin', at: IDLE_ON_MOOR.corin });
    for (const p of [...this.story.people]) if (RESIDENT.includes(p.id) && !wanted.some((w) => w.id === p.id && w.talk === p.talk)) this.story.drop(p.actor);
    for (const w of wanted) { const old = this.find(w.id); if (!old) this.add(w.id, w.look, w.at, w.name, w.talk); else if (old.distanceTo(w.at[0], w.at[2]) > 0.1) { old.stand(); old.place(...w.at); } }
  }

  async opening(): Promise<void> {
    const g = this.game;
    await g.playScene(async () => {
      await g.fade(async () => { this.arrive(MX, -48.5, 0); g.camera.frame(new Vector3(MX - 4.6, 3.4, -57), new Vector3(MX + 1.6, 1.9, -26)); g.director.title('mq_opening'); });
      await g.dialogue.run('mq_opening');
    });
    g.save();
  }
  /** Sitting between the two stones, where the one who stayed has something to say about the one who went. */
  async mate(): Promise<void> { const g = this.game; await g.playScene(async () => { g.kael.play('kneel'); await g.clock.wait(0.8); await g.dialogue.run('mq_mate'); g.kael.clear(); }); g.save(); }

  // --- The First Cut -------------------------------------------------------------------------

  /** Nothing is saved until she is home and the quarry is quiet, so a scene that is left half way begins again. */
  async duel(): Promise<void> {
    const g = this.game, s = g.state, who = s.data.flags.sword_left as 'solara' | 'umbra'; if (s.has('sister_home') || !who) return;
    const look = who === 'solara' ? 'lostSolara' : 'lostUmbra', colour = who === 'solara' ? SOLARA_COLOUR : UMBRA_COLOUR, gap = FIRST_CUT.x + (who === 'solara' ? -0.72 : 0.72);
    await g.playScene(async () => {
      g.moorLife.words(); let her!: Actor; const place = () => { her.place(RING.x, 0, RING.z + 2.3, Math.PI); this.standAside(); };
      await g.fade(async () => { g.hud.hush(); this.arrive(RING.x, RING.z - 2.4, 0); this.standAside(); g.camera.frame(new Vector3(MX + 2.2, 1.8, 80.6), new Vector3(MX - 0.4, 1.3, 95)); }); g.save();
      her = this.add('mq_sister', look, [gap, 0, FIRST_CUT.z - 1.2, Math.PI], SPIRIT[who]); g.audio.play(who === 'solara' ? 'light' : 'shadow'); g.world.atmosphere.burst(gap, 1.1, FIRST_CUT.z - 0.8, colour, 60, true);
      const from = FIRST_CUT.z - 1.2, to = RING.z + 2.3; void g.clock.tween(8, (k) => { if (this.find('mq_sister') !== her) return; her.model.speed = k < 1 ? 1.4 : 0; her.place(gap + (RING.x - gap) * k, 0, from + (to - from) * k, Math.PI); });
      await g.dialogue.run('mq_meet'); g.stats.restore(); g.energy.fill(); g.hud.notice('Your health and Spirit Energy are full', 'story');
      const reasons = REASONS.filter((f) => s.has(f)).length; if (reasons) g.hud.notice(`You have ${reasons} ${reasons === 1 ? 'thing' : 'things'} to say to her, besides that you heard her`, 'story');
      await this.story.untilWon([`lost_${who}`], [her], () => sisterRule(who, reasons), place, RING, null); g.rewards([`lost_${who}`]);
      await g.fade(async () => {
        this.dismiss('mq_sister'); her = this.add('mq_sister', who === 'solara' ? 'solaraShade' : 'umbraShade', [RING.x, 0, RING.z + 1.4, Math.PI], SPIRIT[who]); her.model.play('kneel'); this.arrive(RING.x, RING.z - 1, 0); this.standAside(); g.stats.restore(); g.camera.frame(new Vector3(MX + 1.7, 1.65, 82.2), new Vector3(MX - 0.1, 0.85, 86.4));
      });
      await g.dialogue.run('mq_yields'); await playBossDeath(g, `sisters_${who}`, her, [this.find('mq_twin')].filter((a): a is Actor => !!a));
      await g.fade(async () => { this.dismiss('mq_sister', 'mq_twin'); this.comeHome(who); g.world.sync(false); this.arrive(RING.x, RING.z - 1.4, 0); g.stats.restore(); g.energy.fill(); g.camera.frame(new Vector3(MX - 1.3, 1.75, 87.6), new Vector3(MX + 0.2, 1.35, 83)); });
      g.hud.notice('Both swords are yours again, and all of your powers', 'story'); await g.dialogue.run('mq_home');
      await this.halfMade(); await g.dialogue.run('mq_after'); this.settle();
    });
    g.hud.think('Somebody has come out of the house on the west side, with his hat in his hands.'); g.save();
  }
  /** The other of them, out of the sword that Kael has laid down. */
  twin(): void {
    const g = this.game, other = g.state.data.flags.sword_left === 'solara' ? 'umbraShade' : 'solaraShade', a = this.add('mq_twin', other, [RING.x - 1.05, 0, RING.z + 1.2, 2.4], other === 'solaraShade' ? SPIRIT.solara : SPIRIT.umbra);
    g.audio.play(other === 'solaraShade' ? 'light' : 'shadow'); g.world.atmosphere.burst(a.x, 1, a.z, other === 'solaraShade' ? SOLARA_COLOUR : UMBRA_COLOUR, 70, true); g.camera.frame(new Vector3(MX + 1.3, 1.5, 82.9), new Vector3(MX - 0.5, 0.95, 86.3));
  }
  /** Two swords on his back again, all six powers, and one more that neither of them could have managed alone. */
  private comeHome(who: 'solara' | 'umbra'): void {
    const g = this.game, s = g.state, kit = g.inventory.equipment, slot = who === 'umbra' ? 'mainHand' : 'offHand';
    for (const q of ['mainHand', 'offHand'] as const) if (kit[q] === 'still_sword') delete kit[q];
    if (g.inventory.has('still_sword')) g.inventory.remove('still_sword'); if (!g.inventory.has(who)) g.inventory.add(who); kit[slot] = who;
    s.set('sword_was', who); s.set('sword_left', false); if (!g.souls.isUnlocked('eclipse')) s.data.skills.push('eclipse');
  }
  /** The first blow that the two of them strike together. The First King has sent somebody to fetch them in. */
  private async halfMade(): Promise<void> {
    const g = this.game, a = this.story.ally; let three: Actor[] = [];
    await g.fade(async () => { a?.model.clear(); this.arrive(RING.x, RING.z - 2, 0); three = HALF_MADE.map((h, i) => this.add(`mq_stone${i}`, h.look, [MX + h.from[0], 0, h.from[1], Math.PI])); g.camera.frame(new Vector3(MX - 2.6, 2.3, 79.4), new Vector3(MX + 0.6, 1.6, 95)); });
    g.audio.play('stone'); g.camera.bump(0.2);
    await g.clock.tween(3.2, (k) => three.forEach((x, i) => { const h = HALF_MADE[i]; x.model.speed = k < 1 ? 1.6 : 0; x.place(MX + h.from[0] + (h.to[0] - h.from[0]) * k, 0, h.from[1] + (h.to[1] - h.from[1]) * k, Math.PI); }));
    g.hud.notice('Eclipse: both souls in a single blow', 'story');
    const ready = () => { three.forEach((x, i) => x.place(MX + HALF_MADE[i].to[0], 0, HALF_MADE[i].to[1], Math.PI)); g.energy.fill(); };
    const foes = HALF_MADE.map((h) => h.id); await this.story.untilWon([...foes], three, () => ({ status: (c) => (c.round === 1 ? 'Hold them together. Use Eclipse.' : c.advice()) }), ready, RING); g.rewards([...foes]);
    await g.fade(async () => { this.dismiss('mq_stone0', 'mq_stone1', 'mq_stone2'); g.world.moor!.ring.setEnabled(true); this.arrive(RING.x, RING.z - 1, 0); g.stats.restore(); g.camera.frame(new Vector3(MX - 5, 4.8, 78), new Vector3(MX + 0.4, 0.4, 86)); });
  }

  // --- The smith -----------------------------------------------------------------------------------

  /** He has come out. Talking to him ends the chapter. */
  get smithWaits(): { x: number; y: number; z: number; radius: number; prompt: string; use: () => void; quiet: boolean } | null {
    const s = this.game.state; if (this.game.chapter !== 7 || !s.has('sister_home') || s.has('chapter_seven_complete')) return null;
    return { x: SMITH_AFTER[0], y: 0, z: SMITH_AFTER[2], radius: 2.4, prompt: 'Speak to the smith', use: () => { void this.last(); }, quiet: false };
  }
  private async last(): Promise<void> {
    const g = this.game; let next: Onward = 'stay';
    await g.playScene(async () => {
      const smith = this.find('mq_smith'); if (smith) g.focusOn(smith); await g.dialogue.run('mq_last');
      g.state.set('chapter_seven_complete'); await g.fade(async () => { this.settle(); }); g.stats.restore(); g.save(); next = await g.menu.moorEnd();
    });
    g.save(); this.story.leaveFor(next);
  }
}
