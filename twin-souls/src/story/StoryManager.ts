/**
 * The director. It owns the people in the world, notices when Kael reaches something important, and runs the scenes that
 * data alone cannot describe: the Lost Villager, Corin's walk to the tunnels, and the three stages of the trial.
 */
import { CHAPTERS } from '../data/chapters';
import { ENEMIES, PATROLS, type PatrolDef } from '../data/enemies';
import type { InteractionDef, TriggerDef } from '../data/interactions';
import { ITEMS } from '../data/items';
import { KERROW_FIRE, RESIDENTS } from '../data/cairnhold';
import { KERROW, MOUNTAIN_PATROLS } from '../data/mountain';
import { AT_REST, PARLEY } from '../data/parley';
import { SNEAK } from '../data/balance';
import { CORIN_ROUTE } from '../data/village';
import { playBossDeath } from '../cinema/bossDeaths';
import type { Game } from '../game/Game';
import { guardianRule, lostVillagerRule, vigilRule, wrathRule, type EncounterRule } from '../combat/EncounterRules';
import { giveSpear } from '../player/Extras';
import { createCharacter, type LookId } from '../player/PersonModel';
import type { PlayerController } from '../player/PlayerController';
import type { Outcome } from '../combat/CombatTurn';
import { Actor } from '../world/Actor';
import type { Onward } from '../ui/PauseMenu';
import { allyWith, type Ally } from '../data/allies';
import { chapterAfter } from '../game/Chapters';
import { STIRRED, VISITS } from '../data/visits';
import { ArchiveFinale } from './ArchiveFinale';
import { MoorFinale } from './MoorFinale';
import { FallenFinale } from './FallenFinale';
import { LastFinale } from './LastFinale';
import { QuietFinale } from './QuietFinale';
import type { WaxMove } from './ArchivePuzzles';
import { CampFinale } from './CampFinale';
import { CityFinale } from './CityFinale';
import { UnderFinale } from './UnderFinale';
import { Finale, MARCHERS } from './Finale';
import { WARD } from '../world/CairnholdShape';
import { HALL_Y, TUNNEL_Y } from '../world/Underground';
import { SOLARA_COLOUR, UMBRA_COLOUR } from '../world/Materials';
import { notice, slip, suspect, type Slip } from './Watch';

export interface Patrol { def: PatrolDef; actors: Actor[]; next: number; alert: boolean; /** Seconds during which they will not notice Kael. */ calm: number; /** An ambush that Kael is already standing in: it waits until he has left. */ wary?: boolean; /** From 0 to 1: how sure they are that somebody is there. */ suspicion: number; slip: Slip | null }
/** Something that can be used. The key names it, so that two computers can speak of the same thing. */
export interface Offer { key: string; prompt: string; use: () => void; quiet?: boolean }
interface Place extends Offer { x: number; y: number; z: number; radius: number; last?: number; /** Offered only if nothing else is in reach. */ idle?: boolean }
const OBELISK_SECONDS = 22;
/** What there is to do in Harrowmere once the story is over. */
const HOME_AT_LAST = CHAPTERS[10].interactions.filter((i) => i.id.startsWith('ln_h_'));
/** What still works in a place that Kael has come back to, besides plain finds and things to read. */
const ON_VISITS = /^(set_out_ostrey|home_|climb_|cistern_|sleepers|belfry_view|crown|gate_chalk|second_inscription|gw_enter_again|gw_leave)/;
/** Who carries a spear, and who carries a long pole with a hook at the end: for books, for boats, or with a net on it. */
const POLES: LookId[] = ['spearman', 'unrelieved', 'gatekeeper'], HOOKS: LookId[] = ['archivist', 'edda', 'nameTaker'];
/** People who are busy, and do not turn to look at Kael. */
const BUSY = ['brannoc', 'trial', 'guardian', 'body', 'guard', 'u_king', 'crowd', 'foe', 'host', 'marshal', 'escort', 'archivist', 'gw_shade', 'mq_sister', 'mq_twin', 'mq_stone0', 'mq_stone1', 'mq_stone2', 'rd_porter', 'rd_hesper', 'rd_smith', 'rd_living', 'rd_night0', 'rd_night1', 'rd_night2', 'rd_ansel', 'rd_dunn', 'rd_ferris', 'rd_hobb', 'rd_nell', 'fk_king', 'fk_first', 'fk_ismay', 'fk_tam', 'ln_emeric', 'ln_first', 'ln_who_0', 'ln_who_2', 'ln_perrin', 'rank0', 'rank1', 'rank2', 'rank3', 'rank4', 'rank5'];
/** Where Tam stays once he is safe: x, y, z and the way he faces. */
const TAM_SAFE = [43.2, 0, 14.6, Math.PI] as const;

export class StoryManager {
  /** People who can be talked to. */
  readonly people: { id: string; actor: Actor; talk: string; name: string }[] = [];
  corin: Actor | null = null;
  /** Whoever fights beside Kael in the later chapters. See data/allies.ts. */
  ally: Actor | null = null;
  private allyId = '';
  private corinStep = 0;
  patrols: Patrol[] = [];
  protected obeliskTimer = 0;
  private corinTalked = false;
  private readonly finale: Finale;
  private readonly city: CityFinale;
  private readonly under: UnderFinale;
  private readonly camp: CampFinale;
  private readonly archive: ArchiveFinale;
  private readonly moor: MoorFinale;
  private readonly quiet: QuietFinale;
  private readonly fallen: FallenFinale;
  private readonly last: LastFinale;
  constructor(protected readonly game: Game) { this.finale = new Finale(game, this); this.city = new CityFinale(game, this); this.under = new UnderFinale(game, this); this.camp = new CampFinale(game, this); this.archive = new ArchiveFinale(game, this); this.moor = new MoorFinale(game, this); this.quiet = new QuietFinale(game, this); this.fallen = new FallenFinale(game, this); this.last = new LastFinale(game, this); }

  // --- Setting the scene from the story flags ------------------------------

  person(look: LookId, x: number, y: number, z: number, yaw: number): Actor {
    const g = this.game, body = createCharacter(g.scene, g.world.materials, look), model = POLES.includes(look) || HOOKS.includes(look) ? giveSpear(body, g.scene, g.world.materials, HOOKS.includes(look)) : body;
    g.world.atmosphere.castShadow(model.root.getChildMeshes());
    return new Actor(model, x, y, z, yaw);
  }
  /** Takes someone out of the world for good. */
  drop(a: Actor): void { const i = this.people.findIndex((p) => p.actor === a); if (i >= 0) { this.people.splice(i, 1); this.remove(a); } }
  /** Before a great scene, so that nobody wanders into it. */
  clearPatrols(): void { this.patrols.forEach((p) => p.actors.forEach((a) => this.remove(a))); this.patrols = []; }
  /** The same, but only for those who are near one place. */
  clearNear(x: number, z: number, radius: number): void { for (const p of [...this.patrols]) if (p.actors[0].distanceTo(x, z) < radius) { p.actors.forEach((a) => this.remove(a)); this.patrols.splice(this.patrols.indexOf(p), 1); } }
  private remove(a: Actor): void { this.game.world.atmosphere.removeCasters(a.model.root.getChildMeshes()); a.model.dispose(); }

  /** What can be used and set off in this chapter. */
  get interactions(): InteractionDef[] {
    if (this.home) return HOME_AT_LAST;
    const { visiting } = this.game.state.data, visit = visiting && VISITS[visiting], all = CHAPTERS[this.game.chapter].interactions; if (!visit) return all;
    if (this.visited?.place !== visiting) this.visited = { place: visiting!, list: [{ id: 'travel_on', at: visit.road, radius: 2.6, prompt: 'Travel on', repeat: true, do: [{ run: 'travel' }] }, ...all.filter((i) => ON_VISITS.test(i.id) || (!i.talk && !i.do?.some((e) => 'run' in e)))] };
    return this.visited.list;
  }
  /** The story has ended, and this is Harrowmere on the morning after it. */
  private get home(): boolean { return this.game.state.data.visiting === 1 && this.game.state.has('ln_home'); }
  private visited: { place: number; list: InteractionDef[] } | null = null;
  /** What happened here has happened. Nothing in a place that Kael comes back to starts by itself. */
  protected get triggers() { return this.game.state.data.visiting ? [] : CHAPTERS[this.game.chapter].triggers; }

  /** Called for a new game and after loading. Everyone is placed where the flags say they should be. */
  reset(): void {
    this.people.forEach((p) => this.remove(p.actor)); this.patrols.forEach((p) => p.actors.forEach((a) => this.remove(a))); if (this.corin) this.remove(this.corin); if (this.ally) this.remove(this.ally);
    this.people.length = 0; this.patrols = []; this.corin = null; this.ally = null; this.obeliskTimer = 0; this.corinTalked = false;
    this.gatherAlly();
    const { visiting } = this.game.state.data, visit = visiting && VISITS[visiting];
    if (this.home) { this.last.atHome(); return; }
    if (visit) {
      if (visiting === 9) this.game.cityLife.hideKing(3, this.game.state.has('fk_held')); // He got down off his plinth in Chapter Nine.
      for (const v of visit.people) if (this.game.consequences.allowed(v.if)) { const actor = this.person(v.look, ...v.at); actor.model.drawWeapons(false); this.people.push({ id: `v_${v.id}`, name: v.name, talk: v.talk, actor }); }
      if (this.game.state.has(STIRRED)) this.placePatrols(visit.patrols); return;
    }
    if (this.game.chapter === 10) { this.last.populate(); this.placePatrols(CHAPTERS[10].patrols); return; }
    if (this.game.chapter === 9) { this.fallen.populate(); this.placePatrols(CHAPTERS[9].patrols); return; }
    if (this.game.chapter === 8) { this.quiet.populate(); this.placePatrols(CHAPTERS[8].patrols); return; }
    if (this.game.chapter === 7) { this.moor.populate(); this.placePatrols(CHAPTERS[7].patrols); return; }
    if (this.game.chapter === 6) { this.archive.populate(); this.placePatrols(CHAPTERS[6].patrols); return; }
    if (this.game.chapter === 5) { this.camp.populate(); this.placePatrols(CHAPTERS[5].patrols); return; }
    if (this.game.chapter === 4) { this.under.populate(); this.placePatrols(CHAPTERS[4].patrols); return; }
    if (this.game.chapter === 3) { this.city.populate(); this.placePatrols(CHAPTERS[3].patrols); return; }
    if (this.game.chapter === 2) {
      const gone = this.game.state.has('chapter_two_complete') ? MARCHERS : [];
      if (!gone.includes('kerrow')) this.people.push({ id: 'kerrow', name: 'Sergeant Kerrow', talk: 'kerrow', actor: this.person('kerrow', ...KERROW) });
      for (const r of RESIDENTS) if (!gone.includes(r.id)) this.people.push({ id: r.id, name: r.name, talk: r.id, actor: this.person(r.look, ...r.at) });
      this.settle(); this.finale.populate(); this.placePatrols(MOUNTAIN_PATROLS); return;
    }
    const s = this.game.state, done = s.has('chapter_complete');
    this.people.push({ id: 'maren', name: 'Maren', talk: 'maren', actor: this.person('maren', 42.3, 0.06, 19.2, Math.PI) });
    const brannoc = this.person('brannoc', 11.1, 0.06, -42.7, -Math.PI / 2); if (!s.has('brannoc_helped')) brannoc.model.play('kneel');
    this.people.push({ id: 'brannoc', name: 'Brannoc', talk: 'brannoc', actor: brannoc });
    type Spot = readonly [number, number, number, number];
    const tamAt: Spot = done ? [-3.4, 0, 5.4, 2.4] : s.has('tam_safe') ? TAM_SAFE : [-47.2, 0.06, -3.2, 2.2];
    const hesperAt: Spot = done ? [-1.8, 0, 6.2, 3.0] : [-56, 0.02, 45.6, 2.4];
    this.people.push({ id: 'tam', name: 'Tam', talk: 'tam', actor: this.person('tam', ...tamAt) });
    this.people.push({ id: 'hesper', name: 'Hesper', talk: 'hesper', actor: this.person('hesper', ...hesperAt) });
    if (s.has('wren_freed')) this.addWren(done && s.has('corin_saved'));
    if (!s.has('corin_resolved')) { this.corin = this.person('corin', 0, 0, 28.5, Math.PI); this.corin.model.play('kneel'); this.corin.model.drawWeapons(false); }
    else if (s.has('corin_saved') && !s.has('corin_left')) this.addCompanion();
    else if (done && s.has('corin_saved')) this.people.push({ id: 'corin', name: 'Corin', talk: 'corin_after', actor: this.person('corinSaved', 1.6, 0, 4.0, 2.6) });
    this.placePatrols(PATROLS);
  }
  /** On the mountain: puts the people who have somewhere else to be in the right place. */
  private settle(): void {
    const s = this.game.state, move = (id: string, at: readonly [number, number, number, number]) => { const a = this.people.find((p) => p.id === id)?.actor; if (a && a.distanceTo(at[0], at[2]) > 0.1) a.place(...at); };
    if (s.has('m_watch_found')) move('kerrow', KERROW_FIRE);
    for (const r of RESIDENTS) if (r.later && s.has(r.later.flag)) move(r.id, r.later.at);
  }
  private placePatrols(list: PatrolDef[]): void {
    const s = this.game.state;
    // Fights won before experience was counted this way.
    for (const def of list) if (s.has(`beat_${def.id}`)) s.set(`paid_${def.id}`);
    for (const def of list) if (!s.has(`beat_${def.id}`) && !s.has(`talked_${def.id}`) && !(def.skipIf && s.has(def.skipIf))) {
      this.patrols.push({ def, next: 1, alert: false, calm: 0, suspicion: 0, slip: null, actors: def.members.map((m, i) => this.person(ENEMIES[m].appearance, def.route[0][0] + i * 1.1, def.y, def.route[0][1] + i * 0.7, 0)) });
      if (def.ambush) this.hide(this.patrols[this.patrols.length - 1]);
    }
  }
  /** Adds or removes people after a choice, without disturbing anyone else. */
  refresh(): void {
    const s = this.game.state;
    for (const p of [...this.patrols]) if (p.def.skipIf && s.has(p.def.skipIf)) { if (this.game.chapter === 1) this.earn(p.def, 'You were spared a fight'); /* Brannoc called them off. On the mountain they only move on. */ p.actors.forEach((a) => this.remove(a)); this.patrols.splice(this.patrols.indexOf(p), 1); }
    this.gatherAlly(); if (this.game.state.data.visiting) return;
    if (this.game.chapter === 4) this.under.settle(); if (this.game.chapter === 5) this.camp.settle(); if (this.game.chapter === 6) this.archive.settle(); if (this.game.chapter === 7) this.moor.settle(); if (this.game.chapter === 8) this.quiet.settle(); if (this.game.chapter === 9) this.fallen.settle(); if (this.game.chapter === 10) this.last.settle();
    if (this.game.chapter > 2) return;
    if (this.game.chapter === 2) { if (this.game.player.z < 100 || Math.abs(this.game.player.y - KERROW_FIRE[1]) > 3) this.settle(); return; } // Not while Kael could see her arrive
    if (s.has('wren_freed') && !this.people.some((p) => p.id === 'wren')) this.addWren(false);
    // Tam slips away while Kael is not looking, and is at the healer's house from then on.
    if (s.has('tam_safe') && !s.has('chapter_complete')) this.people.find((p) => p.id === 'tam')?.actor.place(...TAM_SAFE);
  }
  /** Brings in whoever has agreed to come along, or lets them go. */
  private gatherAlly(): void {
    const who = this.game.state.data.chapter > 3 ? allyWith(this.game.state.data.flags, this.game.chapter) : undefined;
    if (!who) { if (this.ally) this.remove(this.ally); this.ally = null; return; }
    if (this.ally && this.allyId === who.id) return;
    if (this.ally) this.remove(this.ally); this.allyId = who.id;
    // If they are standing here already, they set off from where they stand.
    const p = this.game.player, i = this.people.findIndex((x) => x.id === who.id), from = this.people[i]?.actor ?? { x: p.x - Math.sin(p.yaw) * 1.5 + Math.cos(p.yaw) * 0.8, y: p.y, z: p.z - Math.cos(p.yaw) * 1.5 - Math.sin(p.yaw) * 0.8, yaw: p.yaw };
    this.ally = this.person(who.look, from.x, from.y, from.z, from.yaw); this.ally.model.drawWeapons(false);
    if (i >= 0) this.drop(this.people[i].actor);
  }
  private addWren(inSquare: boolean): void { this.people.push({ id: 'wren', name: 'Wren', talk: 'wren', actor: inSquare ? this.person('wren', 2.9, 0, 3.0, -2.2) : this.person('wren', -41, 0.06, -19.4, 0) }); }
  private addCompanion(): void {
    const p = this.game.player, open = this.game.state.has('hatch_open');
    this.corin = this.person('corinSaved', p.x - Math.sin(p.yaw) * 1.3, p.y, p.z - Math.cos(p.yaw) * 1.3, p.yaw);
    this.corinStep = 0; if (!open) while (this.corinStep < CORIN_ROUTE.length - 1 && p.x < CORIN_ROUTE[this.corinStep][0]) this.corinStep++;
  }

  // --- Every frame ---------------------------------------------------------

  /** Everyone who is somewhere in the world, so that nothing is built on top of them. */
  actors(): Actor[] { return [...this.people.map((p) => p.actor), ...this.patrols.flatMap((p) => p.actors), ...(this.corin ? [this.corin] : []), ...(this.ally ? [this.ally] : [])]; }

  /** Models keep breathing in every mode. */
  animate(dt: number): void {
    const p = this.game.player, show = (a: Actor) => { const near = Math.abs(a.y - p.y) < 6 && a.distanceTo(p.x, p.z) < 70; a.model.setVisible(near && !this.game.cinema.hides(a)); if (near) a.model.update(dt); };
    this.people.forEach((x) => show(x.actor)); this.patrols.forEach((x) => x.actors.forEach(show)); if (this.corin) show(this.corin); if (this.ally) show(this.ally);
  }

  /** Only while exploring. */
  update(dt: number): void {
    this.people.forEach(({ actor, id }) => { if (!BUSY.includes(id) && actor.distanceTo(this.game.player.x, this.game.player.z) < 4 && Math.abs(actor.y - this.game.player.y) < 2) actor.face(this.game.player.x, this.game.player.z, dt); });
    this.moveCompanion(dt); if (this.ally) this.follow(this.ally, dt);
    this.movePatrols(dt);
    this.runTimer(dt);
    if (this.game.state.mode === 'explore') this.checkTriggers();
  }

  protected checkTriggers(): void {
    const g = this.game, p = g.player;
    for (const t of this.triggers) {
      if (Math.abs(p.y - t.at[1]) > 2.5 || Math.hypot(p.x - t.at[0], p.z - t.at[2]) > t.radius || !this.waiting(t)) continue;
      this.setOff(t);
      if (g.state.mode !== 'explore') return;
    }
  }
  /** Has this not happened yet, and may it happen now? */
  protected waiting(t: TriggerDef): boolean { return !this.game.state.has(`seen_${t.id}`) && this.game.consequences.allowed(t.if); }
  protected setOff(t: TriggerDef): void {
    const g = this.game;
    // Triggers that start a scene mark themselves done through the scene's own flag, so that a retry is possible.
    if (!t.do?.some((e) => 'run' in e)) g.state.set(`seen_${t.id}`);
    if (t.thought) g.hud.think(t.thought);
    g.consequences.apply(t.do);
  }

  /** Whoever stands beside Kael in a fight: his ally, or Corin once he walks with him. */
  get companion(): Actor | null { return this.ally ?? (this.game.state.has('corin_saved') ? this.corin : null); }
  protected moveCompanion(dt: number): void {
    const c = this.corin, g = this.game, p = g.player, s = g.state;
    if (!c || !s.has('corin_saved')) return;
    if (!s.has('hatch_open')) {
      // Leading: walk to the next point, but wait if Kael falls behind.
      const [x, z] = CORIN_ROUTE[this.corinStep], last = this.corinStep === CORIN_ROUTE.length - 1;
      if (c.distanceTo(p.x, p.z) > 11) { c.stand(); c.face(p.x, p.z, dt); return; }
      if (c.walk(x, z, c.distanceTo(p.x, p.z) < 3 ? 3.6 : 3, dt, g.world.collision) < 0.5) { if (!last) this.corinStep++; else { c.stand(); c.face(p.x, p.z, dt); if (!this.corinTalked && c.distanceTo(p.x, p.z) < 4) { this.corinTalked = true; this.run('corin_hatch'); } } }
      return;
    }
    this.follow(c, dt);
  }
  protected follow(c: Actor, dt: number): void {
    const g = this.game, p = g.player, d = c.distanceTo(p.x, p.z);
    if (d > 12 || Math.abs(c.y - p.y) > 4.5) { if (p.grounded) this.beside(c, p); return; }
    // The camera looks over Kael's shoulder, so nobody who walks with him stops straight behind him.
    const x = p.x + Math.cos(p.yaw) * 1.6, z = p.z - Math.sin(p.yaw) * 1.6, behind = d > 0.3 && ((c.x - p.x) * Math.sin(p.yaw) + (c.z - p.z) * Math.cos(p.yaw)) / d < -0.55;
    if (d > 2.6 || behind) c.walk(x, z, d > 5 ? 6.4 : 3.2, dt, g.world.collision); else c.stand();
  }
  /** Puts somebody at Kael's side, or behind him where there is a wall in the way. */
  protected beside(c: Actor, p: { x: number; y: number; z: number; yaw: number }): void {
    const x = p.x + Math.cos(p.yaw) * 1.5, z = p.z - Math.sin(p.yaw) * 1.5, free = !this.game.world.collision.push(x, z, p.y, 0.4).hit;
    c.place(free ? x : p.x - Math.sin(p.yaw) * 1.6, p.y, free ? z : p.z - Math.cos(p.yaw) * 1.6);
  }

  /** Whom these are after: Kael, or with two players whoever they notice first. */
  protected prey(_patrol: Patrol): PlayerController { return this.game.player; }
  /** They have caught up with somebody. */
  protected meet(patrol: Patrol): void { void this.fightPatrol(patrol); }
  protected movePatrols(dt: number): void {
    const g = this.game;
    for (const patrol of this.patrols) {
      const lead = patrol.actors[0], p = this.prey(patrol); patrol.calm -= dt;
      if (patrol.def.ambush) { if (this.springs(patrol, p)) { g.hud.think(patrol.def.bark); this.meet(patrol); return; } continue; }
      const far = Math.abs(p.y - patrol.def.y) > 3, d = lead.distanceTo(p.x, p.z);
      if (far || d > 80) { patrol.alert = false; patrol.suspicion = 0; patrol.slip = null; continue; }
      // Told once, the first time there is somebody to avoid.
      if (!patrol.alert && d < 20 && d > SNEAK.walking + 2 && !g.state.has('taught_sneak')) { g.state.set('taught_sneak'); g.hud.think('Somebody ahead, and they have not seen me. I could go round them quietly ({sneak}). Or find something to say.'); }
      const sees = patrol.calm <= 0 && this.notices(patrol, p, d, dt);
      if (patrol.alert) patrol.slip = null; else { const go = slip(patrol.slip, d, Math.atan2(p.x - lead.x, p.z - lead.z), p.sneaking); patrol.slip = go.slip; if (go.past) { this.earn(patrol.def, 'You slipped past them'); g.saveSoon(); } }
      if (sees && !patrol.alert) { patrol.alert = true; g.hud.think(patrol.def.bark); }
      if (!sees && d > 14) patrol.alert = false;
      patrol.actors.forEach((a, i) => {
        if (patrol.alert) a.walk(p.x + (i ? 1.2 : 0), p.z, patrol.def.members[0] === 'kingsman' ? 3.9 : 2.9, dt, g.world.collision);
        else if (patrol.suspicion > SNEAK.halt) a.stand(); // They stop and listen.
        else { const [x, z] = patrol.def.route[patrol.next]; const left = a.walk(x + i * 1.1, z + i * 0.7, patrol.def.speed, dt, g.world.collision); if (i === 0 && left < 0.6) patrol.next = (patrol.next + 1) % patrol.def.route.length; }
      });
      if (patrol.alert && d < 2.8) { this.meet(patrol); return; }
    }
  }

  /** Kael is low while he sneaks, so a wall that would not hide him standing up can hide him now. */
  private notices(patrol: Patrol, p: PlayerController, distance: number, dt: number): boolean {
    const g = this.game, reach = patrol.alert ? SNEAK.chase : SNEAK.walking; let rate = 0;
    if (distance < reach + 2) for (const a of patrol.actors) {
      const clear = g.world.collision.ray(a.x, a.y + 1.4, a.z, p.x, p.y + (p.sneaking ? 0.8 : 1.4), p.z) === 1;
      rate = Math.max(rate, notice({ distance: a.distanceTo(p.x, p.z), bearing: Math.atan2(p.x - a.x, p.z - a.z), facing: a.yaw, clear, sneaking: p.sneaking, alert: patrol.alert }));
    }
    patrol.suspicion = suspect(patrol.suspicion, rate, dt);
    return patrol.suspicion >= 1;
  }
  /** What the sign on screen shows: has anybody close by noticed Kael? */
  get watch(): { near: boolean; suspicion: number; seen: boolean } {
    const p = this.game.player, near = this.patrols.filter((q) => !q.def.ambush && Math.abs(p.y - q.def.y) < 3 && q.actors[0].distanceTo(p.x, p.z) < SNEAK.lost);
    return { near: near.length > 0, suspicion: Math.max(0, ...near.map((q) => (q.calm > 0 ? 0 : q.suspicion))), seen: near.some((q) => q.alert) };
  }
  /** Experience for dealing with a patrol, however it was done. Each patrol gives it once, so passing one and then fighting it does not pay twice. */
  private earn(def: PatrolDef, how: string): void {
    const g = this.game; if (g.state.has(`paid_${def.id}`)) return;
    g.state.set(`paid_${def.id}`); g.hud.notice(how); g.consequences.apply([{ xp: def.members.reduce((n, e) => n + ENEMIES[e].xp, 0) }]);
  }
  /** Words first, if this patrol will listen. Returns true when there is nothing left to fight about. */
  private async parley(patrol: Patrol): Promise<boolean> {
    const g = this.game, { def, actors } = patrol, id = `parley_${def.id}`; if (!PARLEY[id]) return false;
    g.hud.hush(); actors.forEach((a) => a.stand()); g.focusOn(actors[0]); actors.slice(1).forEach((a) => a.face(g.player.x, g.player.z, 1));
    await g.dialogue.run(id);
    if (!g.state.has(`talked_${def.id}`)) return false;
    this.patrols.splice(this.patrols.indexOf(patrol), 1);
    if (AT_REST[def.id] && g.state.has(AT_REST[def.id])) { actors.forEach((a) => { a.model.play('fall'); this.fadeAway(a); }); await g.clock.wait(1.2); }
    else await g.fade(async () => { actors.forEach((a) => this.remove(a)); });
    this.earn(def, 'Settled without a fight'); g.save();
    return true;
  }

  /** Puts an ambush back in its hiding places. It is wary until Kael has been seen outside, so it never springs on someone already in the room. */
  private hide(patrol: Patrol): void {
    const { hide, area } = patrol.def.ambush!, x = (area.minX + area.maxX) / 2, z = (area.minZ + area.maxZ) / 2; patrol.wary = true;
    patrol.actors.forEach((a, i) => { const [hx, hz] = hide[i % hide.length]; a.place(hx, patrol.def.y, hz, Math.atan2(x - hx, z - hz)); a.model.guard = false; a.model.play('kneel'); });
  }
  private springs(patrol: Patrol, p: PlayerController): boolean {
    const { minX, maxX, minZ, maxZ } = patrol.def.ambush!.area;
    const inside = Math.abs(p.y - patrol.def.y) < 1 && p.x > minX && p.x < maxX && p.z > minZ && p.z < maxZ;
    if (!inside) patrol.wary = false;
    return inside && !patrol.wary && p.grounded;
  }

  protected async fightPatrol(patrol: Patrol): Promise<void> {
    const g = this.game, { def } = patrol;
    await g.playScene(async () => {
      if (await this.parley(patrol)) return;
      const { x, y, z, yaw } = g.player, { health, energy } = g.state.data.stats, potions = g.inventory.count('potion'), places = patrol.actors.map((a) => [a.x, a.y, a.z, a.yaw] as const);
      const { ambush } = def, ground = ambush && { entrance: 'leap' as const, ideal: { x: (ambush.area.minX + ambush.area.maxX) / 2, z: (ambush.area.minZ + ambush.area.maxZ) / 2 } };
      while (await g.fight({ enemies: def.members, actors: patrol.actors, ...ground }) === 'defeat') {
        const next = await g.menu.defeat(false), used = potions - g.inventory.count('potion'); if (used > 0) g.inventory.add('potion', used);
        // Everything as it was, but never so hurt that the fight cannot be won.
        g.state.data.stats.health = Math.min(health, g.stats.maxHealth); g.state.data.stats.energy = energy; g.revive(0.6); g.player.place(x, y, z, yaw);
        patrol.actors.forEach((a, i) => { a.model.clear(); a.model.guard = false; a.place(...places[i]); });
        if (next === 'again') continue;
        patrol.alert = false; patrol.suspicion = 0; patrol.calm = 9; patrol.next = 1;
        patrol.actors.forEach((a, i) => a.place(def.route[0][0] + i, def.y, def.route[0][1])); if (ambush) this.hide(patrol);
        return;
      }
      const paid = g.state.has(`paid_${def.id}`); g.state.set(`paid_${def.id}`); g.rewards(def.members, !paid); for (const [item, n] of def.loot ?? []) g.consequences.apply([{ give: item, count: n }]);
      g.state.set(`beat_${def.id}`); if (def.beaten) g.state.set(def.beaten);
      patrol.actors.forEach((a) => this.fadeAway(a)); this.patrols.splice(this.patrols.indexOf(patrol), 1);
      g.save();
    });
  }
  /** Leaves a body where it fell for a while, then removes it. */
  private fadeAway(a: Actor): void { this.people.push({ id: 'body', name: '', talk: '', actor: a }); void this.game.clock.wait(14).then(() => { const i = this.people.findIndex((x) => x.actor === a); if (i >= 0) { this.people.splice(i, 1); this.remove(a); } }); }

  // --- Things Kael can use --------------------------------------------------

  /** Everything that can be used in this chapter at this moment, wherever Kael is. */
  protected offers(): Place[] {
    const g = this.game, list: Place[] = [], offer = (key: string, x: number, y: number, z: number, radius: number, prompt: string, use: () => void, quiet = false, last = 0) => { list.push({ key, x, y, z, radius, prompt, use, quiet, last }); };
    for (const i of this.interactions) if (this.available(i)) offer(`i:${i.id}`, ...i.at, i.radius ?? 2, i.prompt, () => { void this.use(i); });
    for (const q of this.people) if (q.talk) offer(`p:${q.id}`, q.actor.x, q.actor.y, q.actor.z, 2.2, `Talk to ${q.name}`, () => { void g.playScene(async () => { g.focusOn(q.actor); await g.dialogue.run(q.talk); if (q.id === 'brannoc' && g.state.has('brannoc_helped')) q.actor.model.clear(); }); });
    for (const q of this.patrols) if (PARLEY[`parley_${q.def.id}`] && !q.alert && q.calm <= 0) offer(`q:${q.def.id}`, q.actors[0].x, q.actors[0].y, q.actors[0].z, 4.5, 'Speak to them', () => { void this.fightPatrol(q); });
    if (this.corin && g.state.has('corin_saved')) offer('p:corin', this.corin.x, this.corin.y, this.corin.z, 1.5, 'Talk to Corin', () => { void g.playScene(async () => { g.focusOn(this.corin!); await g.dialogue.run('corin_walk'); }); });
    const who = this.ally && allyWith(g.state.data.flags, g.chapter); if (who) offer('p:ally', this.ally!.x, this.ally!.y, this.ally!.z, 1.4, `Talk to ${who.name}`, () => { void g.playScene(async () => { g.focusOn(this.ally!); await g.dialogue.run(who.talks?.[g.chapter] ?? who.talk); }).then(() => g.save()); }, true, 4);
    const lives = [...g.life.offers(), ...g.cityLife.offers(), ...g.underLife.offers(), ...g.campLife.offers(), ...g.archiveLife.offers(), ...g.moorLife.offers(), ...g.quietLife.offers(), ...g.fallenLife.offers(), ...g.lastLife.offers(), ...[this.moor.smithWaits, this.quiet.kerrowWaits, this.fallen.idonyWaits].filter((o) => o !== null)], seen = new Map<string, number>();
    // The same words can be offered in several places, always listed in the same order.
    for (const o of lives) { const n = seen.get(o.prompt) ?? 0; seen.set(o.prompt, n + 1); list.push({ ...o, key: `o:${o.prompt}:${n}`, idle: o.quiet }); }
    return list;
  }
  /** The best thing within reach, preferring what is closest and in front. */
  nearest(): Offer | null {
    const p = this.game.player; let best: (Offer & { score: number }) | null = null;
    for (const o of this.offers()) {
      const { x, y, z } = o, d = Math.hypot(x - p.x, z - p.z); if (o.idle && best || d > o.radius || Math.abs(y - p.y) > 2) continue;
      const ahead = ((x - p.x) * Math.sin(p.yaw) + (z - p.z) * Math.cos(p.yaw)) / Math.max(0.3, d), score = d - ahead * 0.6 + (o.last ?? 0);
      if (!best || score < best.score) best = { score, key: o.key, prompt: o.prompt, use: o.use, quiet: !!o.quiet };
    }
    return best;
  }
  available(i: InteractionDef): boolean { if (this.game.chapter === 10 && i.id.startsWith('ln_h_')) return false; if (this.game.state.data.visiting && !this.interactions.includes(i)) return false; return !(this.game.state.has(`used_${i.id}`) && !i.repeat) && this.game.consequences.allowed(i.if); }

  async use(i: InteractionDef): Promise<void> {
    const g = this.game;
    if (!g.consequences.allowed(i.needs)) { g.hud.think(i.refuse ?? 'Not yet.'); return; }
    g.kael.play('reach');
    if (i.talk) { await g.playScene(() => g.dialogue.run(i.talk!)); return; }
    if (!i.repeat) g.state.set(`used_${i.id}`);
    if (i.read) { g.audio.play('page'); await g.playScene(async () => { const body = i.read!.body; await g.dialogueUI.read(i.read!.title, body.startsWith('@') ? ITEMS[body.slice(1)].body! : body); }); }
    if (i.do?.some((e) => 'give' in e || 'gold' in e)) g.audio.play('pickup');
    if (i.thought) g.hud.think(i.thought);
    g.consequences.apply(i.do);
    if (!i.repeat) g.save();
  }

  // --- Named actions used by the data files ----------------------------------

  run(action: string): void {
    const g = this.game, [kind, id] = action.split(/_(?=[^_]*$)/);
    if (kind === 'rune') return this.touchRune(id);
    if (kind === 'mirror') { g.audio.play('stone'); if (g.world.turnMirror(Number(id))) void this.lightSolved(); else g.again.turned('mirrors'); return; }
    if (kind === 'obelisk') return this.breakObelisk(Number(id));
    if (kind === 'sluice') return g.cityLife.turnWheel(Number(id));
    if (kind === 'pull') return g.cityLife.pullRope(Number(id));
    if (kind === 'tap') return g.underLife.turnTap(Number(id));
    if (action.startsWith('gw_pour_')) return g.archiveLife.pour(action.slice(8) as WaxMove);
    if (kind === 'king' && Number(id) >= 0) return g.cityLife.turnKing(Number(id));
    const actions: Record<string, () => void> = {
      meet_corin: () => { void this.meetCorin(); },
      corin_hatch: () => { this.corinTalked = true; void g.playScene(() => g.dialogue.run('corin_hatch')); },
      corin_vents: () => { void g.playScene(() => g.dialogue.run('corin_vents')); },
      corin_farewell: () => { void this.corinFarewell(); },
      door_hurt: () => { g.stats.damage(Math.min(10, g.stats.health - 1)); g.hud.hurt(); g.audio.play('hurt'); g.camera.bump(0.2); },
      obelisks_mend: () => { this.obeliskTimer = 0; [0, 1, 2].forEach((i) => g.world.setObelisk(i, false)); g.hud.setTimer(null); g.audio.play('shadow'); g.hud.think('The stones have mended themselves. Faster.'); },
      fight_light: () => { void this.trialOfLight(); },
      shadow_intro: () => { if (!g.state.has('shadow_told')) { g.state.set('shadow_told'); g.souls.lend(['umbra_dash']); void g.playScene(() => g.dialogue.run('trial_shadow_intro')); } else g.souls.lend(['umbra_dash']); },
      fight_shadow: () => { void this.trialOfShadow(); },
      fight_unity: () => { void this.trialOfUnity(); },
      return_to_surface: () => { void this.ending(); },
      kerrow_challenge: () => { void this.kerrowChallenge(); },
      set_out: () => { void this.onward(() => g.menu.setOut()); },
      towers_meet: () => { void this.towersMeet(); },
      roll_call: () => { void this.rollCall(); },
      go_down: () => this.finale.goDown(), go_up: () => this.finale.goUp(), enter_hall: () => this.finale.enterHall(), leave_hall: () => this.finale.leaveHall(),
      west_watch: () => { void this.finale.westWatch(); },
      first_rank: () => { void this.finale.firstRank(); },
      offer: () => { void this.finale.offer(); },
      finale: () => { void this.finale.run(); },
      cat_choice: () => { void this.city.cat(false); }, cat_last: () => { void this.city.cat(true); }, cat_purr: () => g.cityLife.purr(), cat_rename: () => g.cityLife.renameSoon(), grating: () => g.cityLife.grating(),
      home_mended: () => { g.audio.play('stone'); g.build.keepDry(); }, home_rest: () => { void this.restAtHome(); },
      wardens: () => { void this.city.wardens(); }, climb_up: () => this.city.climbUp(), climb_down: () => this.city.climbDown(), bell_choice: () => { void this.city.bellChoice(); }, bell_rings: () => this.city.bellRings(),
      herald: () => { void this.city.herald(); }, city_end: () => { void this.city.end(); },
      travel: () => { void this.travel(); },
      under_opening: () => { void this.under.opening(); }, idony_comes: () => this.under.idonyComes(), children_room: () => { void g.playScene(() => g.dialogue.run('children_room')).then(() => g.save()); }, letter: () => { void g.underLife.letter(); },
      gate_opens: () => { g.audio.play('stone'); g.audio.play('light'); void g.playScene(() => g.dialogue.run('gate_opens')).then(() => g.save()); },
      kings_guard: () => { void this.under.guard(); }, the_king: () => { void this.under.king(); }, door_opens: () => this.under.doorOpens(), king_leaves: () => this.under.kingLeaves(), graves_above: () => this.under.gravesAbove(),
      camp_opening: () => { void this.camp.opening(); }, posts: () => { this.refresh(); g.campLife.count(); g.saveSoon(); }, wave: () => { void this.camp.wave(); }, corin_comes: () => this.camp.corinComes(),
      camp_army: () => { void this.camp.army(); }, camp_marshal: () => { void this.camp.marshal(); }, marshal_lights: () => this.camp.lights(),
      gw_opening: () => { void this.archive.opening(); }, gw_wax: () => g.archiveLife.work(), gw_seal: () => g.archiveLife.seal(), gw_light: () => g.archiveLife.light(), gw_descend: () => { void this.archive.descend(); }, gw_ascend: () => { void this.archive.ascend(); },
      gw_ring: () => { void this.archive.ring(); }, gw_strip: () => { void this.archive.strip(); }, gw_archivist: () => { void this.archive.archivist(); }, gw_truth: () => { void this.archive.truth(); },
      gw_who_leaves: () => this.archive.whoLeaves(), gw_gone: () => this.archive.gone(), gw_landing: () => this.archive.landing(),
      mq_opening: () => { void this.moor.opening(); }, mq_mate: () => { void this.moor.mate(); }, mq_bell: () => g.moorLife.bell(), mq_duel: () => { void this.moor.duel(); }, mq_twin: () => this.moor.twin(),
      rd_opening: () => { void this.quiet.opening(); }, rd_gate: () => { void this.quiet.gate(); }, rd_awake: () => { void this.quiet.awake(); },
      fk_opening: () => { void this.fallen.opening(); }, fk_slate: () => { void g.fallenLife.slate(); }, fk_evening: () => { void this.fallen.evening(); }, fk_rest: () => { void this.fallen.rest(); }, fk_dawn: () => { void this.fallen.dawn(); },
      fk_father: () => { void this.fallen.father(); }, fk_king: () => { void this.fallen.king(); }, fk_drawing: () => { void g.playScene(() => g.dialogue.run('fk_drawing')); },
      ln_opening: () => { void this.last.opening(); }, ln_turn: () => this.last.turn(), ln_late: () => this.last.late(), ln_called: () => g.lastLife.naming(), ln_bolt: () => { g.audio.play('stone'); },
      ln_bed_candle: () => g.lastLife.bedtime('candle'), ln_bed_book: () => g.lastLife.bedtime('book'), ln_bed_basin: () => g.lastLife.bedtime('basin'), ln_bed_milk: () => g.lastLife.bedtime('milk'), ln_bed_boots: () => g.lastLife.bedtime('boots'),
      ln_knight: () => { void this.last.knight(); }, ln_mug: () => { void this.last.mug(); }, ln_lamps: () => { void this.last.lamps(); }, ln_king: () => { void this.last.king(); }, ln_come: () => this.last.come(), ln_close: () => { void this.last.close(); }, ln_last_page: () => { void this.last.lastPage(); },
      mountain_arrival: () => { void this.mountainArrival(); },
    };
    if (!actions[action]) throw new Error(`Unknown story action "${action}"`);
    actions[action]();
  }

  // --- The Lost Villager ----------------------------------------------------

  private async meetCorin(): Promise<void> {
    const g = this.game, s = g.state, c = this.corin; if (!c) return;
    await g.playScene(async () => {
      // If Kael came to the chapel by another street, Corin has followed him.
      if (c.distanceTo(g.player.x, g.player.z) > 9) c.place(g.player.x + 0.6, 0, g.player.z - 4.2);
      g.save();
      g.focusOn(c); await g.dialogue.run('corin_meet'); c.model.clear();
      const trust = s.num('corin_trust');
      const outcome = await this.untilWon(['corin'], [c], () => lostVillagerRule({ startingGrip: 100 - trust, hasKeepsake: g.inventory.has('wooden_horse') }));
      g.rewards(['corin']);
      s.set(outcome === 'saved' ? 'corin_saved' : 'corin_lost');
      if (outcome === 'saved') {
        c.model.play('kneel'); await g.clock.wait(1); g.focusOn(c); await g.dialogue.run('corin_saved');
        const { x, y, z, yaw } = c; this.remove(c); this.corin = this.person('corinSaved', x, y, z, yaw); this.corinStep = 0;
      } else { g.focusOn(c); await g.dialogue.run('corin_lost'); this.corin = null; this.fadeAway(c); }
      s.set('corin_resolved'); g.save();
    });
  }
  private async corinFarewell(): Promise<void> {
    const g = this.game;
    await g.playScene(async () => { const c = this.corin; if (c) g.focusOn(c); await g.dialogue.run('corin_farewell'); if (c) { await g.fade(async () => { this.remove(c); this.corin = null; }); } g.save(); });
  }

  /** Story fights must be won to go on, so defeat offers another attempt with potions and health restored. An `ally` of null means that Kael fights alone, whoever has come with him. */
  async untilWon(enemies: string[], actors: Actor[], rule: () => EncounterRule, prepare: () => void = () => {}, ideal?: { x: number; z: number }, ally?: Ally | null): Promise<Outcome> {
    const g = this.game, potions = g.inventory.count('potion'), at = { x: g.player.x, y: g.player.y, z: g.player.z, yaw: g.player.yaw };
    for (;;) {
      prepare();
      const outcome = await g.fight({ enemies, actors, rule: rule(), ideal, ally });
      if (outcome !== 'defeat') return outcome;
      await g.menu.defeat(true);
      const missing = potions - g.inventory.count('potion'); if (missing > 0) g.inventory.add('potion', missing);
      g.revive(1); g.player.place(at.x, at.y, at.z, at.yaw); actors.forEach((a) => a.model.clear());
    }
  }

  // --- The chapel altar -----------------------------------------------------

  private touchRune(rune: string): void {
    const g = this.game, s = g.state;
    if (!s.has('swords_stirred')) { g.hud.think('Cold. The swords hum louder, but the stone does not answer.'); return; }
    const order = ['sun', 'moon', 'blades'], touched = String(s.data.flags.altar_order ?? '').split(',').filter(Boolean);
    if (touched.includes(rune)) return;
    if (rune === order[touched.length]) {
      touched.push(rune); s.set('altar_order', touched.join(',')); g.audio.play(rune === 'moon' ? 'shadow' : 'light');
      const [x, z] = { sun: [-3.4, 53.2], moon: [3.4, 48.2], blades: [3.4, 53.2] }[rune]!; g.world.atmosphere.burst(x, 1.4, z, rune === 'moon' ? UMBRA_COLOUR : SOLARA_COLOUR, 45, true);
      if (touched.length === 3) {
        // Move Kael off the slab before it sinks.
        if (Math.abs(g.player.x) < 1.6 && g.player.z > 46 && g.player.z < 57) g.player.place(2.2, 0.06, 50);
        s.set('altar_open'); g.audio.play('stone'); g.camera.bump(0.25); g.hud.think('The altar is moving. There are stairs beneath it.'); g.save();
      }
    } else { s.set('altar_order', ''); g.audio.play('block'); g.hud.think(rune === 'crown' ? 'The light goes out of every stone at once. Not the crown. Never the crown.' : 'The stones go dark. That was not the order.'); }
  }

  // --- The Trial of Two Souls -----------------------------------------------

  private async trialFight(look: LookId, x: number, z: number, enemy: string, intro: string, rule: () => EncounterRule, lend: string[], ideal?: { x: number; z: number }): Promise<void> {
    const g = this.game, a = this.person(look, x, HALL_Y, z, Math.atan2(g.player.x - x, g.player.z - z));
    this.people.push({ id: 'trial', name: '', talk: '', actor: a });
    g.focusOn(a); await g.dialogue.run(intro);
    await this.untilWon([enemy], [a], rule, () => { g.souls.lend(lend); g.stats.restore(); g.energy.fill(); }, ideal);
    g.souls.endLoan(); g.stats.restore(); g.rewards([enemy]);
    this.people.splice(this.people.findIndex((q) => q.actor === a), 1);
    if (enemy === 'guardian') await this.guardianDies(a); else { g.world.atmosphere.burst(a.x, a.y + 1.2, a.z, enemy === 'echo_light' ? SOLARA_COLOUR : UMBRA_COLOUR, 90); this.remove(a); }
  }

  /** It gives its warning first, in a conversation, because the film that follows can be skipped. */
  private async guardianDies(a: Actor): Promise<void> {
    const g = this.game; this.people.push({ id: 'guardian', name: '', talk: '', actor: a });
    a.model.clear(); a.model.guard = false; a.model.play('kneel'); await g.clock.wait(1); g.focusOn(a); await g.dialogue.run('trial_unity_yields');
    await playBossDeath(g, 'guardian', a);
    this.people.splice(this.people.findIndex((p) => p.actor === a), 1); this.remove(a);
  }

  private async lightSolved(): Promise<void> {
    const g = this.game; g.state.set('light_solved'); g.audio.play('light'); g.hud.hurt('gold');
    await this.trialOfLight();
  }
  private async trialOfLight(): Promise<void> {
    const g = this.game;
    await g.playScene(async () => {
      await g.clock.wait(1);
      await g.fade(async () => g.player.place(20, HALL_Y, 68.4, 0));
      await this.trialFight('shadeOfLight', 20, 72.4, 'echo_light', 'trial_light', vigilRule, ['solara_heal', 'solara_shield']);
      g.state.set('trial_light'); await g.dialogue.run('trial_light_done'); g.save();
    });
  }

  private breakObelisk(i: number): void {
    const g = this.game, w = g.world; if (w.broken[i]) return;
    g.kael.play('heavy'); g.audio.play('shatter'); g.camera.bump(0.12); w.setObelisk(i, true);
    if (w.broken.every(Boolean)) { this.obeliskTimer = 0; g.hud.setTimer(null); g.state.set('shadow_solved'); void this.trialOfShadow(); }
    else if (this.obeliskTimer <= 0) this.obeliskTimer = OBELISK_SECONDS;
  }
  protected runTimer(dt: number): void {
    const g = this.game;
    if (this.obeliskTimer > 0) {
      this.obeliskTimer -= dt; g.hud.setTimer(Math.max(0, this.obeliskTimer));
      if (this.obeliskTimer <= 0) this.run('obelisks_mend');
    }
    // Falling into the chasm costs a little health and returns Kael to the edge.
    const p = g.player, pit = g.world.under.pit;
    if (p.y < HALL_Y - 5 && p.x > pit.minX - 1 && p.x < pit.maxX + 1) { g.stats.damage(Math.min(8, g.stats.health - 1)); g.hud.hurt('violet'); g.audio.play('hurt'); p.place(20, HALL_Y, 18, Math.PI); g.camera.snap(); }
  }
  private async trialOfShadow(): Promise<void> {
    const g = this.game;
    await g.playScene(async () => {
      await g.clock.wait(1);
      await g.fade(async () => { g.player.place(17.6, HALL_Y, 20.4, Math.PI / 2); });
      await this.trialFight('shadeOfWrath', 22, 20.4, 'shade_wrath', 'trial_shadow', wrathRule, ['umbra_strike', 'umbra_dash']);
      g.state.set('trial_shadow'); await g.dialogue.run('trial_shadow_done'); g.save();
    });
  }
  private async trialOfUnity(): Promise<void> {
    const g = this.game;
    await g.playScene(async () => {
      g.save();
      await this.trialFight('guardian', 53.5, 42, 'guardian', 'trial_unity', guardianRule, ['solara_heal', 'solara_shield', 'umbra_strike', 'umbra_dash'], { x: 47.5, z: 42 }); // Well inside the ring of pillars, not in the doorway
      // The plain swords were Solara and Umbra all along.
      g.inventory.remove('steel_sword', 2); for (const id of ['umbra', 'solara']) { g.inventory.add(id); g.inventory.equip(id); }
      g.souls.unlockBasics(); g.state.set('trial_unity'); g.audio.play('level');
      await g.dialogue.run('trial_unity_done');
      g.hud.notice('Unlocked: Mending Light and Dawn Shield', 'level'); g.hud.notice('Unlocked: Shadow Strike and Umbral Dash ({dash})', 'level'); g.save();
    });
  }
  private async ending(): Promise<void> {
    const g = this.game, first = !g.state.has('chapter_complete'); let next: Onward = 'stay';
    await g.playScene(async () => {
      g.audio.play('light');
      await g.fade(async () => { g.player.place(0, 0, -4.5, 0); g.camera.yaw = 0; g.camera.snap(); if (first) { g.state.set('chapter_complete'); this.reset(); } });
      if (first) { await g.dialogue.run('ending'); g.save(); next = await g.menu.ending(); }
      g.save();
    });
    this.leaveFor(next);
  }
  /** In the Court of Kings, when Kael has looked in the right place. */
  foundHer(round: number): Promise<void> { return this.fallen.found(round); }
  /** From the road, for those who stayed to explore. */
  private async onward(ask: () => Promise<Onward>): Promise<void> {
    const g = this.game; let next: Onward = 'stay';
    await g.playScene(async () => { next = await ask(); g.save(); });
    this.leaveFor(next);
  }
  /** Each chapter runs straight on into the next, with the Kael who finished it. */
  leaveFor(next: Onward): void { const to = chapterAfter(this.game.state.data.chapter); if (!to) return; if (next === 'begin') this.game.startChapter(to, true); else if (next === 'return') this.game.continueGame(to); }

  /** Asks where to, and goes there. */
  private async travel(): Promise<void> {
    const g = this.game; let to: Awaited<ReturnType<typeof g.menu.travel>> = null;
    await g.playScene(async () => { to = await g.menu.travel(); }); if (to) await g.travel(to);
  }

  // --- Chapter Three ---------------------------------------------------------

  /** A night in Kael's own bed: everything is restored, and six hours go by outside. */
  private async restAtHome(): Promise<void> {
    const g = this.game;
    await g.playScene(async () => { await g.fade(async () => { g.passHours(6); g.stats.restore(); g.energy.fill(); g.audio.play('heal'); await g.clock.wait(0.6); }); });
    g.hud.think('I slept, and nothing called me. It might be the walls.'); g.save();
  }

  // --- Chapter Two -----------------------------------------------------------

  /** She speaks first. Afterwards she can be talked to like anyone else. */
  private async kerrowChallenge(): Promise<void> {
    const g = this.game, kerrow = this.people.find((p) => p.id === 'kerrow')!.actor;
    await g.playScene(async () => {
      // She calls from across the snow, so bring Kael up to the desk before they talk.
      if (kerrow.distanceTo(g.player.x, g.player.z) > 2.6) await g.fade(async () => { const yaw = kerrow.yaw; g.player.place(kerrow.x + Math.sin(yaw) * 2.2, kerrow.y, kerrow.z + Math.cos(yaw) * 2.2, yaw + Math.PI); g.focusOn(kerrow); });
      else g.focusOn(kerrow);
      await g.dialogue.run('kerrow');
    });
    g.save();
  }
  private async mountainArrival(): Promise<void> {
    const g = this.game;
    await g.playScene(async () => { g.audio.play('bell'); await g.dialogue.run('mountain_arrival'); });
    g.save();
  }
  /** Two watchmen find each other, on the bridge that Kael has built. */
  private async towersMeet(): Promise<void> {
    const g = this.game, find = (id: string) => this.people.find((p) => p.id === id)!.actor;
    await g.playScene(async () => {
      const jem = find('jem'), piers = find('piers');
      await g.fade(async () => { g.player.place(990.4, jem.y, 130.4, 1.1); piers.place(1004.8, jem.y, 131, -1.57); g.focusOn(piers); });
      await g.dialogue.run('towers_meet');
      await g.fade(async () => { this.settle(); jem.place(jem.x, jem.y, jem.z, 1.5); g.focusOn(jem); });
    });
    g.save();
  }
  /** The nightly roll, and what answers it from below. */
  private async rollCall(): Promise<void> {
    const g = this.game, kerrow = this.people.find((p) => p.id === 'kerrow')!.actor;
    await g.playScene(async () => {
      await g.fade(async () => { g.player.place(1000.4, WARD.y, 112.4, 2.2); g.focusOn(kerrow); }); g.audio.play('bell');
      await g.dialogue.run('roll_call'); g.audio.play('stone'); g.camera.bump(0.2); g.hud.think('Stone, moving on stone. Behind the granary. Something down there has opened a door.');
    });
    g.save();
  }

  /** Used by the pitch vents: burned badly enough, Kael is dragged back to the start of the passage. */
  collapse(): void { const g = this.game; g.revive(0.4); g.player.place(-29, TUNNEL_Y, 24.4, 0); g.hud.think('Too slow. I crawled back out. Watch the flame, then move.'); }
}
