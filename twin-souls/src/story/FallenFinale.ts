/**
 * The great scenes of Chapter Nine: the way in, what Dame Idony has to say, the last quiet night, the morning, the old King in the
 * Court, the King, and what comes up through the door afterwards. The words are in data/fallenTalk.ts, and the rules of the fights
 * are in combat/BossRules.ts.
 *
 * `king_fate` says what became of the King: judged, spared or daughter. The fight, the choice and the end of the chapter are one
 * scene, and nothing is saved until all of it is over.
 */
import { Color3, Vector3 } from '@babylonjs/core';
import { playBossDeath } from '../cinema/bossDeaths';
import { fallenKingRule, oldKingRule } from '../combat/BossRules';
import { BOY_AT, DAUGHTER, HOME_AT, IDONY_AT, LAMPLIGHTER_AT, SQUARE_AT } from '../data/fallen';
import { ENEMIES } from '../data/enemies';
import type { Game } from '../game/Game';
import type { LookId } from '../player/PersonModel';
import type { Onward } from '../ui/PauseMenu';
import type { Actor } from '../world/Actor';
import { CX, THRONE } from '../world/CityShape';
import { COURT_FLOOR, GROUND, HALL_FLOOR, HIDING, HOME, POSTS } from '../world/FallenShape';
import { calls, COMPANIES, MOST_CALLS, POSTING_ANSWER, ROUNDS, STREETS, type Company } from './FallenPuzzles';
import type { StoryManager } from './StoryManager';

type Place = readonly [number, number, number, number];
interface Wanted { id: string; name: string; look: LookId; talk: string; at: Place }
interface Offer { x: number; y: number; z: number; radius: number; prompt: string; use: () => void; quiet: boolean }
const PALE = new Color3(0.62, 0.42, 1);
/** The hour of the light: in the afternoon, when everybody goes home, in the night, when the bell begins, and once the streets have held. */
const HOURS = { day: 14.5, evening: 19.8, night: 23.5, dawn: 5.7, morning: 8.2 };
/** Who comes up in the first street that cannot hold by itself, and in the second. */
const RISEN: string[][] = [['long_dead', 'bell_watchman'], ['household_guard', 'long_dead']];
/** Two more of each company, who stand behind whoever speaks for it. */
const RANKS: Record<Company, LookId[]> = { dead: ['rankDunn', 'rankNell'], sixty: ['marshalsMan', 'marshalsMan'], harrowmere: ['townswoman', 'camperMan'], camp: ['camperMan', 'camperOld'], bakers: ['camperWoman'] };

export class FallenFinale {
  constructor(private readonly game: Game, private readonly story: StoryManager) {}
  private add(id: string, look: LookId, at: Place, name = '', talk = ''): Actor { const actor = this.story.person(look, ...at); actor.model.drawWeapons(false); this.story.people.push({ id, name, talk, actor }); return actor; }
  private find(id: string): Actor | undefined { return this.story.people.find((p) => p.id === id)?.actor; }
  private dismiss(...ids: string[]): void { for (const id of ids) { const a = this.find(id); if (a) this.story.drop(a); } }
  /** `right` puts his friend on the other side of him, where the camera is not. */
  private arrive(x: number, z: number, yaw: number, y = 0, right = false): void {
    const g = this.game, side = [Math.cos(yaw), -Math.sin(yaw)], back = [-Math.sin(yaw), -Math.cos(yaw)]; g.player.place(x, y, z, yaw); g.camera.yaw = yaw; g.camera.snap();
    if (g.cityLife.withKael) g.cityLife.cat?.place(x + side[0] * 1.1 + back[0] * 0.5, y, z + side[1] * 1.1 + back[1] * 0.5, yaw); const a = this.story.ally, w = right ? 1.7 : -1.5; if (a) { a.stand(); a.place(x + side[0] * w + back[0] * 0.6, y, z + side[1] * w + back[1] * 0.6, yaw); }
  }
  private frame(from: [number, number, number], to: [number, number, number]): void { this.game.camera.frame(new Vector3(...from), new Vector3(...to)); }
  private full(): void { const g = this.game; g.stats.restore(); g.energy.fill(); g.hud.notice('Your health and Spirit Energy are full', 'story'); }

  // --- Who is where ----------------------------------------------------------------------------

  private get thrale(): boolean { const f = this.game.state.data.flags; return f.m_choice === 'accept' && !f.thrale_freed; }
  /** Whoever speaks for each company. */
  private head(c: Company): { name: string; look: LookId } {
    const spared = this.game.state.data.flags.marshal_fate === 'spared';
    return { dead: this.thrale ? { name: 'General Thrale', look: 'thrale' as LookId } : { name: 'Sergeant Kerrow', look: 'kerrow' as LookId }, sixty: spared ? { name: 'Everard Coyle', look: 'marshalAfter' as LookId } : { name: 'the corporal', look: 'marshalsMan' as LookId }, harrowmere: { name: 'Wren', look: 'wren' as LookId }, camp: { name: 'Brannoc', look: 'brannoc' as LookId }, bakers: { name: 'the baker', look: 'baker' as LookId } }[c];
  }
  populate(): void {
    const s = this.game.state, { sky } = s.data; if (!s.has('fk_arrived')) sky.hour = HOURS.day;
    this.settle();
  }
  /** Puts everybody where the flags say that they are. Whoever is there already is left alone. */
  settle(): void {
    const s = this.game.state, f = s.data.flags, wanted: Wanted[] = [], over = s.has('chapter_nine_complete'), home = s.has('fk_evening') && !s.has('fk_slept'), posted = s.has('fk_posted'), held = s.has('fk_held');
    const corin = s.has('corin_saved') && !s.has('with_corin'), idony = !s.has('with_idony');
    if (over) {
      wanted.push({ id: 'fk_bakers', name: 'the baker', look: 'baker', talk: 'fk_after_baker', at: SQUARE_AT.bakers }, { id: 'fk_harrowmere', name: 'Wren', look: 'wren', talk: 'fk_after_wren', at: SQUARE_AT.harrowmere }, { id: 'fk_camp', name: 'Brannoc', look: 'brannoc', talk: 'fk_after_brannoc', at: [CX - 2.4, 0, 61, 0] }, { id: 'fk_hesper', name: 'Hesper', look: 'hesper', talk: 'fk_after_hesper', at: [CX - 4.8, 0, 24.6, 2] });
      if (f.king_fate !== 'judged') wanted.push({ id: 'fk_hal', name: 'Hal', look: 'halAfter', talk: 'fk_after_king', at: [CX + 4.6, 0, 16.4, -1] });
      if (corin) wanted.push({ id: 'corin', name: 'Corin', look: 'corinSaved', talk: 'fk_after_corin', at: [CX + 7.4, 0, 28.4, -2.6] }); if (idony) wanted.push({ id: 'idony', name: 'Dame Idony', look: 'idonyArmed', talk: 'fk_idony', at: [CX + 1.6, 0, 62.4, 0] });
    } else if (s.has('fk_arrived')) {
      for (const c of COMPANIES) {
        const at: Place = posted ? POSTS[STREETS[POSTING_ANSWER.indexOf(c)]] : SQUARE_AT[c], back = [-Math.sin(at[3]), -Math.cos(at[3])], side = [Math.cos(at[3]), -Math.sin(at[3])];
        wanted.push({ id: `fk_${c}`, ...this.head(c), talk: `fk_${c}`, at }); RANKS[c].forEach((look, i) => { const w = (i ? -1 : 1) * 1.25; wanted.push({ id: `fk_${c}_${i}`, name: '', look, talk: '', at: [at[0] + back[0] * 1.3 + side[0] * w, 0, at[2] + back[1] * 1.3 + side[1] * w, at[3] + (i ? 0.3 : -0.3)] }); });
      }
      if (f.archivist_fate === 'spared') wanted.push({ id: 'fk_archivist', name: 'Constance Vellacott', look: 'archivistAfter', talk: 'fk_archivist', at: [CX - 11.4, 0, 25.4, 1.4] });
      if (s.has('boy_home')) wanted.push({ id: 'fk_boy', name: 'the boy', look: 'boy', talk: 'fk_boy', at: BOY_AT }); if (!s.has('fk_slept')) wanted.push({ id: 'fk_lamplighter', name: 'the lamplighter', look: 'camperOld', talk: 'fk_lamplighter', at: LAMPLIGHTER_AT });
      // `idony` and `corin` have the same names as the allies, so that they set off from where they stand.
      if (idony) wanted.push({ id: 'idony', name: 'Dame Idony', look: 'idonyArmed', talk: posted && !s.has('fk_cleared') ? '' : 'fk_idony', at: home ? HOME_AT.idony : held ? [CX - 3, 0, 38.6, 0.4] : IDONY_AT });
      if (corin) wanted.push({ id: 'corin', name: 'Corin', look: 'corinSaved', talk: 'fk_corin', at: home ? HOME_AT.corin : [CX + 7.4, 0, 28.4, 0.6] });
      if (home) wanted.push({ id: 'fk_maren', name: 'Maren', look: 'maren', talk: 'fk_maren', at: HOME_AT.maren }, { id: 'fk_hesper', name: 'Hesper', look: 'hesper', talk: 'fk_hesper', at: HOME_AT.hesper }, { id: 'fk_tam', name: 'Tam', look: 'tam', talk: 'fk_tam', at: HOME_AT.tam });
    }
    const mine = (id: string) => id === 'idony' || id === 'corin' || id.startsWith('fk_');
    for (const p of [...this.story.people]) if (mine(p.id) && !wanted.some((w) => w.id === p.id && w.talk === p.talk && w.name === p.name)) this.story.drop(p.actor);
    for (const w of wanted) { const old = this.find(w.id); if (!old) this.add(w.id, w.look, w.at, w.name, w.talk); else if (old.distanceTo(w.at[0], w.at[2]) > 0.1) { old.stand(); old.place(...w.at); } }
    if (home) this.find('fk_tam')?.model.play('kneel'); this.game.cityLife.hideKing(3, held);
  }

  // --- The first day ------------------------------------------------------------------------------------

  async opening(): Promise<void> {
    const g = this.game;
    await g.playScene(async () => {
      await g.fade(async () => { g.state.data.sky.hour = HOURS.day; this.arrive(CX, -87.6, 0); const { name, look } = this.head('dead'); this.add('fk_leader', look, [CX + 0.7, 0, -84.4, Math.PI], name); this.add('fk_guard0', 'rankDunn', [CX - 1.7, 0, -82.6, 2.8]); this.add('fk_guard1', 'rankNell', [CX + 2.4, 0, -82.4, 3.4]); this.frame([CX - 2.2, 2, -90.6], [CX + 0.3, 1.35, -84.6]); g.director.title('fk_open'); });
      await g.dialogue.run('fk_open'); await g.fade(async () => { this.settle(); });
    });
    g.save();
  }
  /** Once everybody has a street, she waits at the fountain. */
  get idonyWaits(): Offer | null {
    const s = this.game.state; return this.game.chapter === 9 && s.has('fk_posted') && !s.has('fk_cleared') ? { x: IDONY_AT[0], y: 0, z: IDONY_AT[2], radius: 3, prompt: 'Hear what Dame Idony has to say', use: () => { void this.idonySays(); }, quiet: false } : null;
  }
  private async idonySays(): Promise<void> {
    const g = this.game, s = g.state, crowd: [LookId, number, number][] = [['townswoman', -3.4, 26.4], ['camperMan', -2.2, 27.4], ['rankDunn', 0.6, 27.8], ['camperOld', 2, 27.2], ['marshalsMan', 3.3, 26.2], ['camperChild', -0.8, 26.2]];
    await g.playScene(async () => {
      await g.fade(async () => {
        this.arrive(CX + 0.9, 25.4, Math.PI); this.add('fk_crowd_b', 'baker', [CX - 4.2, 0, 24.6, 2.4]); this.add('fk_crowd_w', 'wren', [CX + 4.3, 0, 24.4, -2.4]);
        crowd.forEach(([look, x, z], i) => { this.add(`fk_crowd${i}`, look, [CX + x, 0, z, Math.atan2(-x, 22 - z)]); }); const idony = this.story.ally && s.has('with_idony') ? this.story.ally : this.find('idony'); idony?.stand(); idony?.place(CX, 0.62, 22.1, 0);
        this.frame([CX - 2.4, 1.9, 28.9], [CX + 0.1, 1.7, 22.1]);
      });
      await g.dialogue.run('fk_idony_says'); await g.fade(async () => { s.data.sky.hour = HOURS.evening; this.settle(); this.arrive(CX + 0.6, 25, Math.PI); });
    });
    g.save();
  }

  // --- The last quiet night ----------------------------------------------------------------------------------

  /** If Kael never mended the house, somebody else has. It is finished either way. */
  async evening(): Promise<void> {
    const g = this.game, s = g.state;
    await g.playScene(async () => {
      await g.fade(async () => {
        if (!s.has('home_done')) s.set('fk_home_gift'); for (const f of ['home_done', 'home_roof', 'home_door', 'home_hearth', 'lodging_seen']) if (!s.has(f)) s.set(f); s.data.sky.hour = Math.max(s.data.sky.hour, HOURS.evening); s.set('fk_evening'); g.world.sync(true); g.build.keepDry(); this.story.refresh(); this.settle();
        this.arrive(HOME.x + 1.4, HOME.z + 2.7, Math.PI, 0.06); this.frame([HOME.x + 3.4, 2.1, HOME.z + 3], [HOME.x - 1.4, 0.8, HOME.z - 0.6]);
      });
      await g.dialogue.run('fk_home');
    });
    g.save();
  }
  async rest(): Promise<void> {
    const g = this.game, s = g.state;
    await g.playScene(async () => {
      await g.fade(async () => { s.data.sky.hour = HOURS.night; this.dismiss('fk_hesper', 'fk_maren'); this.arrive(HOME.x - 0.6, HOME.z - 0.4, -1.7, 0.06); g.kael.play('kneel'); this.frame([HOME.x + 2.4, 1.5, HOME.z + 1.2], [HOME.x - 1.6, 0.7, HOME.z - 0.8]); });
      await g.dialogue.run('fk_night'); await g.fade(async () => { this.frame([HOME.x + 1, 2.4, HOME.z + 0.4], [HOME.x - 0.8, 0.4, HOME.z - 0.6]); });
      await g.dialogue.run('fk_voice'); await g.fade(async () => { s.data.sky.hour = HOURS.dawn; g.kael.clear(); this.settle(); this.arrive(HOME.x + 1.4, HOME.z + 1.6, 0, 0.06); });
      g.audio.play('bell'); await g.dialogue.run('fk_wake'); g.stats.restore(); this.settle();
    });
    g.save();
  }

  // --- First light -----------------------------------------------------------------------------------------------

  /** Streets that can hold by themselves do. Kael goes to those that cannot, two at the most, and learns the same from a morning when nobody needs him. */
  async dawn(): Promise<void> {
    const g = this.game, s = g.state, wanted = calls(s.data.flags); if (s.has('fk_held')) return;
    await g.playScene(async () => {
      await g.fade(async () => { this.arrive(CX - 14, -48, Math.PI / 2); this.frame([CX - 19, 3.4, -49.6], [CX - 4, 0.8, -47.4]); }); g.audio.play('horn'); await g.dialogue.run('fk_dawn');
      for (const [i, company] of wanted.entries()) await this.answer(company, RISEN[i]);
      if (!wanted.length) { await g.fade(async () => { this.arrive(CX, -20, Math.PI); this.frame([CX - 2.6, 2.2, -14.6], [CX + 0.2, 1.1, -24]); }); await g.dialogue.run('fk_alone'); }
      const unpaid = RISEN.slice(wanted.length, MOST_CALLS).flat().reduce((n, id) => n + ENEMIES[id].xp, 0); if (unpaid) g.consequences.apply([{ xp: unpaid }]);
      await g.fade(async () => { s.data.sky.hour = HOURS.morning; this.settle(); this.arrive(CX, -56, Math.PI); this.find('fk_dead')?.place(CX - 1, 0, -59.2, 0.3); this.frame([CX + 2.6, 2, -52], [CX - 0.4, 1.2, -60]); });
      await g.dialogue.run('fk_hold'); await g.fade(async () => { this.story.clearPatrols(); this.settle(); this.story.refresh(); g.stats.restore(); this.arrive(CX, 9.6, 0); });
    });
    g.save();
  }
  private async answer(company: Company, ids: string[]): Promise<void> {
    const g = this.game, { x, z, yaw } = GROUND[STREETS[POSTING_ANSWER.indexOf(company)]], ahead = [Math.sin(yaw), Math.cos(yaw)], side = [Math.cos(yaw), -Math.sin(yaw)], spot = (f: number, r: number) => [x + ahead[0] * f + side[0] * r, z + ahead[1] * f + side[1] * r] as const; let foes: Actor[] = [];
    const place = () => foes.forEach((a, i) => { const [fx, fz] = spot(2.4, i ? 1.3 : -1.3); a.place(fx, 0, fz, yaw + Math.PI); }), friend = this.find(`fk_${company}`), stand = spot(-3.2, 2.4);
    await g.fade(async () => { foes = ids.map((id, i) => this.add(`fk_risen${i}`, ENEMIES[id].appearance, [0, 0, 0, 0])); const [kx, kz] = spot(-2.2, 0); this.arrive(kx, kz, yaw); place(); friend?.place(stand[0], 0, stand[1], yaw); const [cx, cz] = spot(-6, -1.6), [lx, lz] = spot(1.4, 0.3); this.frame([cx, 2, cz], [lx, 1.1, lz]); });
    await g.dialogue.run(`fk_call_${company}`); this.full(); await this.story.untilWon([...ids], foes, () => ({}), place, { x, z }); g.rewards([...ids]);
    await g.fade(async () => { this.dismiss(...foes.map((_, i) => `fk_risen${i}`)); g.stats.restore(); }); await g.dialogue.run('fk_call_done');
  }

  // --- The Court of Kings ---------------------------------------------------------------------------------------------

  async father(): Promise<void> {
    const g = this.game, s = g.state; if (s.has('fk_father_down')) return; const { x, z } = COURT_FLOOR, ids = ['old_king', 'household_guard', 'household_guard']; let foes: Actor[] = [];
    const place = () => { foes[0].place(x, 0, z + 3.2, Math.PI); foes[1].place(x - 2.1, 0, z + 4, Math.PI); foes[2].place(x + 2.1, 0, z + 4, Math.PI); };
    await g.playScene(async () => {
      await g.fade(async () => { foes = ids.map((id, i) => this.add(`fk_foe${i}`, ENEMIES[id].appearance, [0, 0, 0, 0])); this.arrive(x, z - 2, 0); place(); this.frame([x + 2.2, 1.7, z - 5], [x - 0.2, 1.7, z + 3]); }); g.audio.play('stone');
      await g.dialogue.run('fk_father'); this.full(); await this.story.untilWon([...ids], foes, oldKingRule, place, COURT_FLOOR); g.rewards([...ids]);
      await g.fade(async () => { place(); for (const a of foes) { a.model.clear(); a.model.guard = false; a.model.play('kneel'); } this.arrive(x, z, 0); this.frame([x + 1.9, 1.7, z - 1.4], [x - 0.2, 1.1, z + 3.4]); });
      await g.dialogue.run('fk_father_yields'); for (const a of foes) g.world.atmosphere.burst(a.x, 1, a.z, PALE, 60, true); g.audio.play('crumble');
      await g.fade(async () => { this.dismiss(...foes.map((_, i) => `fk_foe${i}`)); g.stats.restore(); this.arrive(x, z, 0); }); await g.dialogue.run('fk_seek_1'); s.set('fk_seek_on'); this.settle();
    });
    g.save();
  }
  /** She is where Kael has just looked. The first two times she goes and hides again while he has his eyes shut, so nobody runs after anybody. */
  async found(round: number): Promise<void> {
    const g = this.game, at = HIDING[ROUNDS[round]], x = at.x + (at.x < CX ? 0.2 : -0.2);
    await g.playScene(async () => {
      let child!: Actor; const inward = at.x < CX ? 1 : -1, kx = at.x + inward * 2.2, kz = at.z + 0.5;
      await g.fade(async () => { child = this.add('fk_ismay', 'ismay', [x + inward * 0.5, 0, at.z + 0.2, inward > 0 ? 1.5 : -1.5], DAUGHTER); if (round === 0) child.model.play('kneel'); this.arrive(kx, kz, inward > 0 ? -Math.PI / 2 : Math.PI / 2); this.story.ally?.place(kx + inward * 3.4, 0, kz + 2.6, inward > 0 ? -Math.PI / 2 : Math.PI / 2); g.kael.play('kneel'); this.frame([kx + inward * 1.2, 1.7, kz - 2], [x + inward * 0.6, 0.75, at.z + 0.2]); });
      await g.dialogue.run(round < 2 ? `fk_seek_${round + 2}` : 'fk_seek_found'); await g.fade(async () => { this.story.drop(child); g.kael.clear(); }); if (round === 2) { g.audio.play('stone'); g.hud.think('A key as long as her arm. The palace doors are open.'); }
    });
  }

  // --- The King ------------------------------------------------------------------------------------------------------------

  async king(): Promise<void> {
    const g = this.game, s = g.state, { x, z } = HALL_FLOOR, seat = { x: CX, z: THRONE.z - 4.6 }; if (s.has('chapter_nine_complete')) return; let him!: Actor, child!: Actor, next: Onward = 'stay';
    const place = () => { him.place(x, 0, z + 2.6, Math.PI); };
    await g.playScene(async () => {
      this.story.clearPatrols();
      await g.fade(async () => { him = this.add('fk_king', 'kingAlive', [seat.x, 0, seat.z, Math.PI]); him.model.play('kneel'); child = this.add('fk_ismay', 'ismay', [CX + 3.9, 0.4, THRONE.z - 0.6, Math.PI - 0.4]); this.arrive(x + 0.6, seat.z - 3.4, 0, 0, true); this.frame([CX - 2.2, 1.7, seat.z - 6], [CX + 0.2, 1.1, seat.z]); });
      await g.dialogue.run('fk_king'); g.audio.play('stone'); g.world.fallen?.glow.show(true); this.story.drop(him); await g.fade(async () => { him = this.add('fk_king', 'fallenKing', [x, 0, z + 2.6, Math.PI]); this.arrive(x, z - 2, 0); place(); });
      const truths = this.truths(); this.full(); g.hud.notice(`You have ${truths.length} ${truths.length === 1 ? 'thing' : 'things'} to tell him`, 'story');
      await this.story.untilWon(['fallen_king'], [him], () => fallenKingRule(truths), place, HALL_FLOOR); g.rewards(['fallen_king']);
      await g.fade(async () => {
        // The crown has come off, so it is the man again.
        this.story.drop(him); him = this.add('fk_king', 'halAfter', [x, 0, z + 2.6, Math.PI]); him.model.play('kneel'); child.place(x + 1.1, 0, z + 2.9, -2.4); g.stats.restore(); this.arrive(x, z - 0.4, 0); this.witnesses(); this.frame([x + 1.9, 1.7, z - 2.4], [x + 0.2, 0.95, z + 2.6]);
      });
      await g.dialogue.run('fk_king_yields'); const fate = String(s.data.flags.king_fate), idony = s.has('with_idony') ? this.story.ally : this.find('fk_idony_in'); if (fate === 'judged') child.place(x - 2.6, 0, z + 6.4, 0);
      await playBossDeath(g, `fallen_king_${fate}`, him, [fate === 'judged' && idony ? idony : child]);
      await g.fade(async () => { this.dismiss('fk_king', 'fk_ismay'); if (fate !== 'judged') { const hal = this.add('fk_king', 'halAfter', [x - 1.3, 0, z + 4.4, 0.3]); hal.model.play('kneel'); } this.arrive(x, z - 0.6, 0, 0, true); this.witnesses(); this.frame([x - 2.4, 1.8, z - 3.6], [x + 0.5, 1.3, z + 6]); });
      await g.dialogue.run('fk_after'); await this.rises(); s.set('chapter_nine_complete'); g.stats.restore();
      await g.fade(async () => { g.world.fallen?.glow.show(false); this.dismiss('fk_king', 'fk_first'); this.settle(); g.world.sync(true); this.arrive(CX, 11.4, 0); }); g.save(); next = await g.menu.fallenEnd();
    });
    if (next !== 'stay') this.story.leaveFor(next);
  }
  /** What Kael can say to him that he will have to hear. The flags are in the order in which they are said. */
  private truths(): string[] { const s = this.game.state, f = s.data.flags; return ['lamp', 'nursery', ...(s.has('fk_collar_given') ? ['collar'] : []), ...(f.king_words === 'truth' || f.king_words === 'hand' ? [f.king_words] : []), ...(s.has('rd_vouch_annis') ? ['annis'] : []), ...(f.guard_fate === 'relieved' ? ['guard'] : [])]; }
  /** They have come in behind Kael, to see how it ends: the living on one side, and the dead on the other. */
  private witnesses(): void {
    const s = this.game.state, { x, z } = HALL_FLOOR, dead = this.head('dead'), all: [string, LookId, number, number][] = [['fk_w_dead', dead.look, -3.6, -3.4], ['fk_w_dunn', 'rankDunn', -4.9, -2.4], ['fk_w_nell', 'rankNell', -5.2, -4.2], ['fk_w_baker', 'baker', 3.7, -3.2], ['fk_w_wren', 'wren', 4.9, -2.2], ['fk_w_brannoc', 'brannoc', 5.2, -4.2]];
    if (!s.has('with_idony')) all.push(['fk_idony_in', 'idonyArmed', 2.6, -1.6]); for (const [id, look, dx, dz] of all) if (!this.find(id)) this.add(id, look, [x + dx, 0, z + dz, Math.atan2(-dx, 6 - dz)]);
  }
  /** What was under the door. The dead go down to him, because he calls them. */
  private async rises(): Promise<void> {
    const g = this.game, { x, z } = HALL_FLOOR; g.audio.play('whisper'); g.world.fallen?.glow.show(true); let first!: Actor;
    await g.fade(async () => { first = this.add('fk_first', 'firstKing', [CX, -7.4, 104.6, Math.PI]); this.arrive(x, z + 1, 0, 0, true); this.frame([x - 3.2, 1.3, z - 1.6], [CX + 0.4, 4.2, 104.6]); }); const up = g.clock.tween(11, (k) => { first.place(CX, -7.4 + 7.4 * k * k * (3 - 2 * k), 104.6, Math.PI); g.camera.bump(0.012); });
    // Nobody can read so fast that they miss him.
    await g.clock.wait(4); await g.dialogue.run('fk_rises'); await up;
    await g.fade(async () => { this.dismiss('fk_first', 'fk_w_dead', 'fk_w_dunn', 'fk_w_nell'); }); await g.dialogue.run('fk_gone');
  }
}
