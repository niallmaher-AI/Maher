/**
 * The great scenes of Chapter Five: the way in, the three nights, the army of the dead, the King's Marshal, and his orders.
 * The words are in data/campTalk.ts, the rules of the defence in CampDefence.ts, and those of the fights in combat/BossRules.ts.
 */
import { Vector3 } from '@babylonjs/core';
import { playBossDeath } from '../cinema/bossDeaths';
import { marshalRule, waveRule } from '../combat/BossRules';
import { CAMPERS, FOES, FOLK, IDONY_AT, LEADER_AT, postAt } from '../data/camp';
import { ENEMIES } from '../data/enemies';
import { ITEMS } from '../data/items';
import type { Game } from '../game/Game';
import type { LookId } from '../player/PersonModel';
import type { Onward } from '../ui/PauseMenu';
import type { Actor } from '../world/Actor';
import { GAPS, gapOf, KX, STAND_Z, WALL_Z, WELL, type GapId } from '../world/CampShape';
import { HELPER_IDS, playNight, type Night, type Outcome } from './CampDefence';
import type { StoryManager } from './StoryManager';

type Place = readonly [number, number, number, number];
const NIGHT_NAMES = ['', 'The first night', 'The second night', 'The third night'];
/** Where the Marshal is fought: on the north road, clear of the tents. */
const NORTH = { x: KX, z: 48 };

export class CampFinale {
  constructor(private readonly game: Game, private readonly story: StoryManager) {}
  private add(id: string, look: LookId, at: Place, name = '', talk = '', armed = false): Actor { const actor = this.story.person(look, ...at); actor.model.drawWeapons(armed); this.story.people.push({ id, name, talk, actor }); return actor; }
  private find(id: string): Actor[] { return this.story.people.filter((p) => p.id === id).map((p) => p.actor); }
  private dismiss(id: string): void { for (const a of this.find(id)) this.story.drop(a); }
  private arrive(x: number, y: number, z: number, yaw: number): void { const g = this.game; g.player.place(x, y, z, yaw); g.camera.yaw = yaw; g.camera.snap(); }
  private rest(): void { const g = this.game; g.stats.restore(); g.energy.fill(); g.hud.notice('The swords are awake. Your health and Spirit Energy are full', 'story'); }

  // --- Who is where ----------------------------------------------------------------

  populate(): void { for (const [look, x, z, yaw, down] of FOLK) { const a = this.add('folk', look, [x, 0, z, yaw]); if (down) a.model.play('kneel'); } this.settle(); }
  /** Puts everybody where the flags say that they are. Whoever is there already is left alone. */
  settle(): void {
    const g = this.game, s = g.state, f = s.data.flags, wanted: { id: string; name: string; look: LookId; talk: string; at: Place; armed: boolean }[] = [];
    // Everyone who holds a gap stands on their own spot there.
    const post = (id: string): Place | null => { const gap = f[`post_${id}`] as GapId | ''; return gap && g.campLife.night ? postAt(gap, HELPER_IDS.filter((h) => f[`post_${h}`] === gap).indexOf(id as typeof HELPER_IDS[number])) : null; };
    for (const c of CAMPERS) if (g.consequences.allowed(c.if) && !(c.id === 'corin' && s.has('with_corin'))) { const at = post(c.id); wanted.push({ ...c, at: at ?? c.at, armed: !!at }); }
    if (s.has('u_opened') && !s.has('with_idony')) { const at = post('idony'); wanted.push({ id: 'idony', name: 'Dame Idony', look: 'idonyArmed', talk: 'idony_camp', at: at ?? IDONY_AT, armed: !!at }); }
    if (f.camp_dead === 'in' || f.camp_dead === 'out') {
      const inside = f.camp_dead === 'in', thrale = f.m_choice === 'accept'; wanted.push({ id: 'leader', name: thrale ? 'General Thrale' : 'Sergeant Kerrow', look: thrale ? 'thrale' : 'kerrow', talk: 'camp_leader', at: LEADER_AT[inside ? 'in' : 'out'], armed: false });
      const line: Place[] = inside ? GAPS.flatMap((q) => [-1, 1].map((side): Place => [q.x + side * 6.6, 0, -13.2, Math.PI])) : [-9, -6, -3, 6, 9, 12].slice(0, s.has('c_wave3') ? 3 : 6).map((x): Place => [KX + x, 0, -30, Math.PI]);
      line.forEach((at, i) => wanted.push({ id: `rank${i}`, name: '', look: 'garrison', talk: '', at, armed: false }));
    }
    if (f.marshal_fate === 'spared' && s.has('chapter_five_complete')) wanted.push({ id: 'coyle', name: 'Everard Coyle', look: 'marshalAfter', talk: 'camp_marshal', at: [WELL.x - 2.4, 0, WELL.z - 0.8, 1.2], armed: false });
    const known = [...CAMPERS.map((c) => c.id), 'idony', 'leader', 'coyle', 'rank0', 'rank1', 'rank2', 'rank3', 'rank4', 'rank5'];
    for (const p of [...this.story.people]) if (known.includes(p.id) && !wanted.some((w) => w.id === p.id)) this.story.drop(p.actor);
    for (const w of wanted) {
      const old = this.find(w.id)[0]; if (!old) { this.add(w.id, w.look, w.at, w.name, w.talk, w.armed); continue; }
      if (old.distanceTo(w.at[0], w.at[2]) > 0.1) { old.stand(); old.place(...w.at); old.model.drawWeapons(w.armed); }
    }
  }
  /** Corin has been listening from round the corner of the barn. */
  corinComes(): void { this.settle(); const [c] = this.find('corin'), g = this.game; if (!c) return; c.place(WELL.x - 3.4, 0, WELL.z - 1.6, 1); g.audio.play('knock'); g.focusOn(c); void g.clock.wait(1); }

  async opening(): Promise<void> {
    const g = this.game;
    await g.playScene(async () => {
      await g.fade(async () => { this.arrive(KX - 0.8, 0, 54, Math.PI); g.camera.frame(new Vector3(KX + 2.4, 3.1, 60.5), new Vector3(KX - 1.2, 1.2, 40)); g.director.title('camp_opening'); });
      const [maren] = this.find('maren'); if (maren) { maren.place(KX + 0.4, 0, 47.4, 0); void g.clock.wait(3).then(() => g.clock.tween(3, (k) => { maren.model.speed = k < 1 ? 1.3 : 0; maren.place(KX + 0.4, 0, 47.4 + k * 3.6, 0); })); }
      await g.dialogue.run('camp_opening'); await g.fade(async () => { this.settle(); if (maren) maren.stand(); });
    });
    g.save();
  }

  // --- The nights --------------------------------------------------------------------

  /** One night at the wall. Nothing is saved between dusk and morning, so a night that is left half way begins again. */
  async wave(): Promise<void> {
    const g = this.game, s = g.state, n = g.campLife.night, stand = s.data.flags.c_stand as GapId; if (!n || !stand) return;
    const situation = g.campLife.situation, out = playNight(situation, stand), gap = gapOf(stand); g.save();
    await g.playScene(async () => {
      this.story.clearPatrols(); g.audio.play('bell');
      let crowd: Actor[] = [];
      await g.fade(async () => {
        s.data.sky.hour = 21; this.arrive(gap.x, 0, STAND_Z + 1, Math.PI); this.settle(); this.bringAlly();
        crowd = [-3.4, -2.1, -0.9, 0.4, 1.6, 2.9, -1.6, 2.2].map((x, i) => this.add('crowd', n > 1 && i % 3 === 0 ? 'risenLevy' : i % 2 ? 'counted' : 'forsakenVillager', [gap.x + x, 0, -39 - (i % 4) * 1.7, 0]));
        g.camera.frame(new Vector3(gap.x + 2.6, 3.5, STAND_Z + 4.6), new Vector3(gap.x - 0.4, 0.9, WALL_Z - 12));
      });
      for (const a of crowd) a.model.speed = 0.8;
      void g.clock.tween(13, (k) => crowd.forEach((a, i) => { if (this.story.people.some((p) => p.actor === a)) a.place(a.x, 0, -39 - (i % 4) * 1.7 + k * (17.4 - (i % 2)), 0); })).then(() => crowd.forEach((a) => a.stand()));
      await g.dialogue.run(`night_${n}`); this.rest();
      g.audio.play('knock'); g.camera.bump(0.08); await g.clock.wait(0.5); g.audio.play('knock'); g.camera.bump(0.12); await g.clock.wait(0.6);
      for (const [i, fight] of out.fights.entries()) {
        if (i) { const at = gapOf(fight.gap); g.hud.think(`Somebody is shouting. They are through ${fight.gap === 'road' ? 'the road gap' : at.name}.`); await g.clock.wait(1.4); await g.fade(async () => { this.dismiss('crowd'); this.arrive(at.x, 0, STAND_Z + 1, Math.PI); this.bringAlly(); g.camera.snap(); }); }
        await this.fight(FOES[n][fight.foes - 1], fight.gap, fight.tired);
        if (!i && n === 3 && situation.dead === 'in') { await g.dialogue.run('called'); await this.fight(['risen_levy', 'half_woken'], fight.gap, 0.35, 'risenWatch'); }
      }
      g.camera.frame(null);
      await g.fade(async () => {
        this.dismiss('crowd'); g.build.breakDown(out.lost); s.data.sky.hour = 6.4; s.set('camp_hurt', s.num('camp_hurt') + out.broken.length); s.set('c_stand', ''); s.set(`c_wave${n}`);
        this.arrive(gap.x, 0, STAND_Z + 1.4, Math.PI); this.settle(); this.bringAlly(); g.campLife.refill(); g.campLife.count(); g.stats.restore(); g.audio.play('page');
      });
      await g.dialogueUI.read(NIGHT_NAMES[n], this.report(n, out));
      await g.dialogue.run(`morning_${n}`); if (n === 1) g.consequences.record('nights', 'You stood in the road at Ostrey\'s back door, and held it.');
      if (n === 3) { const hurt = s.num('camp_hurt'); g.consequences.record('nights', hurt === 0 ? 'You held the wall for three nights, and no gap was ever broken but the one that you stood in.' : hurt < 3 ? 'You held the wall for three nights. They broke through where you were not, and you went there too.' : 'You held the wall for three nights, mostly by running from one end of it to the other.'); }
      s.data.sky.hour = n === 3 ? 6.8 : 8;
    });
    g.save();
  }
  private bringAlly(): void { const a = this.story.ally, p = this.game.player; if (a) { a.stand(); a.place(p.x - 1.7, p.y, p.z + 0.4, p.yaw); } }
  /** They come in over whatever Kael has built, and he meets them behind it. */
  private async fight(ids: string[], gap: GapId, tired: number, look?: LookId): Promise<void> {
    const g = this.game, { x } = gapOf(gap), spots = ids.map((_, i): Place => [x + (i - (ids.length - 1) / 2) * 1.8, 0, STAND_Z - 3.6, 0]), actors = ids.map((id, i) => this.add('foe', look ?? ENEMIES[id].appearance, spots[i], '', '', true));
    await this.story.untilWon(ids, actors, () => waveRule(tired), () => actors.forEach((a, i) => { a.model.clear(); a.place(...spots[i]); }), { x, z: STAND_Z }); g.rewards(ids);
    await g.clock.wait(0.6); this.dismiss('foe');
  }
  private report(n: Night, out: Outcome): string {
    const lines = out.report.map((r) => { const name = r.gap === 'road' ? 'The road gap' : gapOf(r.gap).name.replace('the', 'The'), stood = out.fights[0].gap === r.gap, gone = r.lost ? ` ${r.lost === 1 ? 'One piece of it is' : `${r.lost} pieces of it are`} broken.` : ''; return `${name}: it held ${r.holds}, and ${r.load} came. ${stood ? 'You stood there.' : r.held ? 'It stood by itself.' : 'They came through, and you had to go there as well.'}${gone}`; });
    const hurt = out.broken.length, end = hurt ? `${hurt === 1 ? 'A dozen' : 'Thirty'} people are hurt. Maren says that all of them will mend.` : 'Nobody is hurt, except for a man who fell over a tent peg.';
    return `${lines.join('\n\n')}\n\n${end}${n < 3 ? '\n\nPeople have carried up more timber and stone, and left it where it was before.' : ''}`;
  }

  // --- The army ----------------------------------------------------------------------------

  async army(): Promise<void> {
    const g = this.game, s = g.state; if (s.has('camp_dead')) return;
    await g.playScene(async () => {
      const thrale = s.data.flags.m_choice === 'accept'; let ranks: Actor[] = [], leader: Actor | null = null;
      await g.fade(async () => {
        this.arrive(KX - 0.8, 0, -21.4, Math.PI); this.bringAlly(); leader = this.add('host', thrale ? 'thrale' : 'kerrow', [KX, 0, -30, 0]);
        ranks = [0, 1, 2, 3].flatMap((row) => [-2.4, -0.8, 0.8, 2.4].map((x) => this.add('host', 'garrison', [KX + x, 0, -35 - row * 1.7, 0])));
        g.camera.frame(new Vector3(KX + 2.8, 2.5, -17.6), new Vector3(KX - 0.4, 1.1, -34)); g.audio.play('deepDrum');
      });
      const who = leader!; void g.clock.tween(4, (k) => { who.model.speed = k < 1 ? 1.2 : 0; who.place(KX, 0, -30 + k * 5.4, 0); });
      await g.dialogue.run('camp_army');
      const inside = s.data.flags.camp_dead === 'in'; ranks.forEach((a) => { a.model.speed = 1.2; });
      await g.clock.tween(3.4, (k) => ranks.forEach((a, i) => a.place(a.x, 0, -35 - Math.floor(i / 4) * 1.7 + (inside ? k * 5 : -k * 4), inside ? 0 : Math.PI)));
      await g.fade(async () => { this.dismiss('host'); this.arrive(KX, 0, STAND_Z - 1.6, Math.PI); this.bringAlly(); this.settle(); g.campLife.count(); });
    });
    g.save();
  }

  // --- The Marshal ----------------------------------------------------------------------------

  private flames: ReturnType<Game['world']['atmosphere']['addFlame']>[] = [];
  /** He sets light to the nearest tent, half way through a conversation. */
  lights(): void {
    const g = this.game, [m] = this.find('marshal'); if (!m) return;
    const from = { x: m.x, z: m.z }; void g.clock.tween(2.2, (k) => { m.model.speed = k < 1 ? 1.6 : 0; m.place(from.x + (KX - 6.6 - from.x) * k, 0, from.z + (52.4 - from.z) * k, -0.9); }).then(() => {
      m.stand(); g.audio.play('light'); const { atmosphere, camp } = g.world; for (const [x, y, z, size] of [[-9, 1.5, 53, 1.3], [-10.2, 0.8, 54.6, 1.1], [-8.2, 0.7, 55, 0.9]]) this.flames.push(atmosphere.addFlame(KX + x, y, z, size, camp!.root));
      g.camera.frame(new Vector3(KX - 2.2, 2, 47.6), new Vector3(KX - 8.4, 1.2, 53.6));
    });
  }
  private douse(): void { for (const f of this.flames) this.game.world.atmosphere.removeFlame(f); this.flames = []; }

  async marshal(): Promise<void> {
    const g = this.game, s = g.state; if (s.has('chapter_five_complete')) return; let next: Onward = 'stay';
    await g.playScene(async () => {
      if (!s.has('marshal_fate')) {
        let men: Actor[] = [], m!: Actor; const place = () => { m.place(NORTH.x - 0.4, 0, NORTH.z + 3.4, Math.PI); men.forEach((a, i) => a.place(KX + [-3, -1, 1, 3][i], 0, 57.4, Math.PI)); };
        await g.fade(async () => {
          this.arrive(NORTH.x, 0, NORTH.z - 1.6, 0); this.bringAlly(); m = this.add('marshal', 'marshal', [KX, 0, 52.6, Math.PI]); men = [0, 1, 2, 3].map(() => this.add('escort', 'marshalsMan', [KX, 0, 57.4, Math.PI])); place(); m.place(KX, 0, 52.6, Math.PI);
          g.camera.frame(new Vector3(KX + 2.2, 1.9, 43.4), new Vector3(KX - 0.3, 1.5, 55));
        });
        g.save(); await g.dialogue.run('marshal'); await g.clock.wait(0.5); this.rest();
        const hands = ['camp_settled', 'c_riders_gone'].filter((f) => s.has(f)).length + (s.data.flags.camp_dead === 'in' ? 1 : 0);
        await this.story.untilWon(['marshal'], [m], () => marshalRule(hands), place, NORTH); g.rewards(['marshal']);
        await g.fade(async () => { this.douse(); m.model.clear(); m.model.guard = false; m.model.drawWeapons(false); m.place(KX, 0, 50, Math.PI); m.model.play('kneel'); this.arrive(KX, 0, 47.9, 0); g.camera.frame(new Vector3(KX + 1.4, 1.75, 46.5), new Vector3(KX - 0.2, 0.95, 50.2)); });
        await g.dialogue.run('marshal_yields');
        await playBossDeath(g, `marshal_${s.data.flags.marshal_fate}`, m, men.slice(1, 3));
        await g.fade(async () => { this.dismiss('marshal'); this.dismiss('escort'); this.arrive(KX, 0, 49, Math.PI); this.bringAlly(); g.camera.frame(new Vector3(KX + 1.5, 1.8, 46.2), new Vector3(KX - 0.3, 1.35, 49.4)); }); g.save();
      }
      if (!g.inventory.has('marshal_orders')) { await g.dialogue.run('marshal_orders'); g.consequences.apply([{ give: 'marshal_orders' }]); }
      g.audio.play('page'); await g.dialogueUI.read(ITEMS.marshal_orders.name, ITEMS.marshal_orders.body!);
      await g.dialogue.run('camp_end'); s.set('chapter_five_complete'); s.data.sky.hour = 8; this.settle(); g.stats.restore(); g.save(); next = await g.menu.campEnd();
    });
    g.save(); this.story.leaveFor(next);
  }
}
