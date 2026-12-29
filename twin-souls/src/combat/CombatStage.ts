/**
 * Plays a fight in the 3D world. CombatManager decides what happens; this file moves the characters, places the camera,
 * and shows each event in turn. It is the only place where the rules, the models and the combat screen meet.
 */
import { Color3, Matrix, Vector3 } from '@babylonjs/core';
import type { Game } from '../game/Game';
import type { Actor } from '../world/Actor';
import type { Ally } from '../data/allies';
import { CombatManager } from './CombatManager';
import { TIMING, TIMING_TICKS, type Grade } from '../data/balance';
import type { CombatEvent, Outcome } from './CombatTurn';
import { Effects, HOLD, type SwordKind } from './Effects';
import type { EncounterRule } from './EncounterRules';
import { chooseGround, LENS, type Point } from './Staging';
import { gradePress, timingWindow, type TimingResult } from './Timing';

/** Seconds taken to step up to someone before striking. */
export const STEP = 0.2;
/** Seconds from the start of a movement until the blow lands. The timing ring is built on these, so changing one changes how fights feel to play. */
export const CONTACT = { kael: 0.32, kaelHeavy: 0.62, foe: 0.34, foeHeavy: 0.65 };

export interface FightOptions { enemies: string[]; actors: Actor[]; rule?: EncounterRule; /** Null for a fight that he has to fight alone. */ ally?: Ally | null;
  /** 'leap': they spring from where they are hiding, once Kael has had a moment to step in. Otherwise they walk up. */
  entrance?: 'leap';
  /** The spot where Kael should make his stand, if he can. */
  ideal?: Point }
interface Mover extends Point { y: number; yaw: number; place(x: number, y: number, z: number, yaw?: number): void }

export class CombatStage {
  /** The fight in progress. Automated tests read this. */
  current: CombatManager | null = null;
  protected forward = { x: 0, z: 1 };
  /** Where an enemy stood before a move of several blows, so that it can step back afterwards. */
  protected from: Point | null = null;
  protected wards = { sun: true, moon: true };
  /** What can be seen of a blow, besides the figures themselves. */
  readonly effects: Effects;
  /** Who struck last. Sparks from a block fly back that way. */
  protected striker: Point = { x: 0, z: 0 };
  /** What the blow in progress is made of, and whether it is a heavy one. */
  protected heavy = false;
  /** How far to the side a friend stands, in metres. */
  protected shoulder = 1.7;
  /** The side on which the camera stands: 1 for the right. An enemy on the other side has to go further out, or Kael's back hides it. */
  protected camera: 1 | -1 = 1;
  /** Where each enemy stands when it is not up to anything. */
  protected places: Point[] = [];
  /** The last enemy to strike is on its way back until this is done. */
  protected stepsBack: Promise<void> = Promise.resolve();
  constructor(protected readonly game: Game) { this.effects = new Effects(game.scene, game.world.atmosphere); }

  async run(o: FightOptions): Promise<Outcome> {
    const g = this.game, ui = g.combatUI, combat = new CombatManager(o.enemies, g.combatPlayer, o.rule, Math.random, o.ally ?? undefined, () => g.settings.difficulty);
    this.current = combat; this.wards = { sun: true, moon: true };
    g.state.mode = 'combat'; g.player.stop(); g.hud.setPrompt(null);
    g.audio.play('encounter');
    await this.takePositions(o.actors, o);
    ui.begin(combat); if (o.enemies.includes('guardian')) ui.setWards(this.wards);
    await this.teach();
    while (combat.outcome === 'ongoing') {
      const { action, target } = await ui.choose();
      // Play each event as it happens. The answer to a timed blow goes back to the rules, which then decide the damage.
      const turn = combat.turn(action, target);
      for (let step = turn.next(); !step.done;) step = turn.next(await this.play(step.value, o.actors, combat));
    }
    await g.clock.wait(0.7);
    const friend = g.story.companion; if (friend) { friend.model.clear(); friend.model.guard = false; friend.model.drawWeapons(false); }
    ui.end(); g.kael.clear(); g.kael.guard = false; g.kael.drawWeapons(false); g.camera.frame(null); this.effects.end();
    this.current = null;
    return combat.outcome;
  }

  /** Moves everyone to open ground (see Staging.ts), sets the camera, and brings the enemies in. */
  protected async takePositions(actors: Actor[], { entrance, ideal, ally }: FightOptions): Promise<void> {
    const g = this.game, p = g.player, y = p.y, big = Math.max(...actors.map((a) => a.model.height)) > 2.6;
    const middle = (list: Point[]) => list.reduce((m, s) => ({ x: m.x + s.x / list.length, z: m.z + s.z / list.length }), { x: 0, z: 0 });
    const ground = chooseGround(g.world.collision, p, entrance === 'leap' ? middle(actors) : actors[0], actors.length, big, ideal), { kael, foes, angle, forward: f, camera } = ground, m = middle(foes);
    this.forward = f; this.camera = camera.side; this.places = foes.map((s) => ({ ...s })); this.stepsBack = Promise.resolve();
    g.camera.frame(new Vector3(camera.x, camera.y, camera.z), new Vector3(kael.x * 0.4 + m.x * 0.6, y + (big ? 1.45 : 0.86), kael.z * 0.4 + m.z * 0.6), LENS);
    // The light of the fight hangs over the camera's shoulder, so that faces and armour stand out from what is behind them.
    this.effects.begin({ x: camera.x * 0.62 + m.x * 0.38, y: y + (big ? 4.2 : 3), z: camera.z * 0.62 + m.z * 0.38 }, big ? 9 : 6);

    const turn = (from: number, to: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from));
    /** Takes someone smoothly from where they are to a spot. `hop` is the height of the leap on the way. */
    const bring = (who: Mover, to: Point, facing: number, seconds: number, hop = 0) => {
      const s = { x: who.x, y: who.y, z: who.z, yaw: who.yaw }, yaw = turn(s.yaw, facing);
      return g.clock.tween(seconds, (k) => who.place(s.x + (to.x - s.x) * k, s.y + (y - s.y) * k + Math.sin(k * Math.PI) * hop, s.z + (to.z - s.z) * k, s.yaw + (yaw - s.yaw) * k));
    };
    g.kael.drawWeapons(true); g.kael.guard = true;
    const moves = [bring(p, kael, angle, 0.8)];
    // A friend stands at the shoulder that the camera is not looking over.
    const friend = ally === null ? null : g.story.companion; // Whoever is not in the fight stays where the scene has put them.
    if (friend && !actors.includes(friend)) {
      const right = -camera.side * this.shoulder, to = g.world.collision.push(kael.x + f.z * right - f.x * 0.5, kael.z - f.x * right - f.z * 0.5, y, 0.4); friend.stand(); friend.model.drawWeapons(true); friend.model.guard = true; moves.push(bring(friend, to, angle, 0.8));
    }
    actors.forEach((a, i) => {
      const ready = () => { a.model.clear(); a.model.drawWeapons(true); a.model.guard = true; };
      if (entrance !== 'leap') { ready(); moves.push(bring(a, foes[i], angle + Math.PI, 0.8)); return; }
      // Kael gets his step into the room first. Then they come, one just after the other.
      moves.push((async () => {
        await g.clock.wait(0.7 + i * 0.3); ready(); a.model.play('jump'); g.audio.play('swing');
        await bring(a, foes[i], angle + Math.PI, 0.55, 1.3);
        a.model.clear(); a.place(foes[i].x, y, foes[i].z); g.audio.play('step'); g.camera.bump(0.1);
      })());
    });
    await Promise.all(moves);
    if (entrance === 'leap') await g.clock.wait(0.35);
  }

  /** Kael turns to face somebody, or, with nobody named, the way he stood when the fight began. */
  protected turnTo(at?: Point): void { const p = this.game.player; p.place(p.x, p.y, p.z, at ? Math.atan2(at.x - p.x, at.z - p.z) : Math.atan2(this.forward.x, this.forward.z)); }

  /** Where an enemy goes for what it is about to do. It stays in its place if a wall is in the way. */
  protected spotFor(i: number, combat: CombatManager): Point {
    const home = this.places[i], { tactic } = combat.enemies[i], p = this.game.player, f = this.forward, c = this.game.world.collision;
    if (!tactic || tactic.spoiled) return home;
    const side = (home.x - p.x) * f.z - (home.z - p.z) * f.x < 0 ? -1 : 1, from = (ahead: number, across: number): Point => ({ x: p.x + f.x * ahead + f.z * across, z: p.z + f.z * ahead - f.x * across });
    const partner = tactic.partner === undefined ? null : this.places[tactic.partner];
    const wish = tactic.kind === 'flank' ? (side === this.camera ? from(1.25, side * 2.2) : from(1.4, side * 2.7)) : tactic.kind === 'withdraw' ? { x: home.x + f.x * 1.1, z: home.z + f.z * 1.1 }
      : tactic.kind === 'guard' ? { x: home.x + (partner!.x - home.x) * 0.35 - f.x * 0.55, z: home.z + (partner!.z - home.z) * 0.35 - f.z * 0.55 } : { x: home.x + (partner!.x - home.x) * 0.2 - f.x * 0.45, z: home.z + (partner!.z - home.z) * 0.2 - f.z * 0.45 };
    const clear = !c.push(wish.x, wish.z, p.y, 0.45).hit && Math.abs(c.groundAt(wish.x, wish.z, p.y, 0.6) - p.y) < 0.5 && c.ray(home.x, p.y + 1, home.z, wish.x, p.y + 1, wish.z) === 1;
    return clear ? wish : home;
  }
  /** Everybody goes where the next round needs them. This is how a tactic is seen before it is read. */
  protected async regroup(actors: Actor[], combat: CombatManager): Promise<void> {
    const { clock, player: p } = this.game; await this.stepsBack;
    await Promise.all(actors.map(async (a, i) => {
      if (!combat.alive(i) || !this.places[i]) return; const to = this.spotFor(i, combat), from = { x: a.x, z: a.z }, far = Math.hypot(to.x - from.x, to.z - from.z), kind = combat.enemies[i].tactic?.spoiled ? undefined : combat.enemies[i].tactic?.kind;
      if (far > 0.05) await clock.tween(Math.min(0.7, 0.25 + far * 0.18), (k) => { const x = from.x + (to.x - from.x) * k, z = from.z + (to.z - from.z) * k; a.place(x, a.y, z, Math.atan2(p.x - x, p.z - z)); });
      if (kind === 'guard') a.model.play('defend');
    }));
  }

  protected screen(x: number, y: number, z: number): { x: number; y: number } {
    const cam = this.game.camera.camera, v = Vector3.Project(new Vector3(x, y, z), Matrix.IdentityReadOnly, cam.getTransformationMatrix(), cam.viewport.toGlobal(1, 1));
    return { x: Math.max(0.05, Math.min(0.95, v.x)), y: Math.max(0.12, Math.min(0.66, v.y)) };
  }
  protected float(a: { x: number; y: number; z: number }, height: number, text: string, kind: string): void { const s = this.screen(a.x, a.y + height, a.z); this.game.combatUI.float(s.x + (Math.random() - 0.5) * 0.04, s.y, text, kind); }

  protected async play(e: CombatEvent, actors: Actor[], combat: CombatManager): Promise<Grade | undefined> {
    const g = this.game, { clock, combatUI: ui, audio, kael, player: p } = g, atmosphere = g.world.atmosphere, fx = this.effects;
    switch (e.t) {
      case 'text': ui.say(e.text); await clock.wait(0.12); break;
      case 'player': {
        kael.clear();
        if (e.anim === 'defend') { kael.play('defend'); await clock.wait(0.3); break; }
        if (e.anim === 'item') { kael.play('drink'); await clock.wait(0.8); break; }
        if (e.anim === 'speak') { kael.play('speak'); await clock.wait(0.6); break; }
        if (e.anim === 'dash') { kael.play('dash'); audio.play('umbra'); fx.umbra(p, 0.2); await clock.wait(0.5); break; }
        if (e.anim === 'solara') { audio.play('solara'); kael.play('cast'); fx.solara(p); await clock.wait(0.75); if (e.target !== undefined) fx.sunbeam(actors[e.target], actors[e.target].model.height); this.heavy = true; break; }
        const t = actors[e.target ?? 0]; this.turnTo(t); if (e.anim === 'umbra') { audio.play('umbra'); fx.umbra(p); await clock.wait(0.25); }
        // Both swords: the day goes out, and then all of it comes back at once.
        if (e.anim === 'eclipse') { audio.play('eclipse'); audio.hush(0.7 + TIMING.lead); kael.play('cast'); fx.eclipse(p, t, t.model.height, this.forward); await clock.wait(0.7); }
        const heavy = this.heavy = e.anim === 'umbra' || e.anim === 'eclipse', contact = heavy ? CONTACT.kaelHeavy : CONTACT.kael, kind: SwordKind = e.anim === 'umbra' || e.anim === 'eclipse' ? e.anim : 'steel';
        const blow = () => this.lunge({ x: p.x, z: p.z, move: (x, z) => p.place(x, p.y, z) }, t, () => { kael.play(heavy ? 'heavy' : 'attack'); audio.play(heavy ? 'cleave' : 'swing'); fx.swing(kael.root, kind); }, contact, { hold: kind === 'eclipse' ? HOLD.eclipse : heavy ? HOLD.heavy : HOLD.light });
        const grade = e.timed ? await this.timed('strike', () => this.screen(t.x, t.y + t.model.height * 0.6, t.z), TIMING.lead, STEP + contact, blow) : (await blow(), undefined);
        if (grade) this.show(t, t.model.height * 1.02, grade);
        if (e.anim === 'umbra') { audio.play('umbraLands'); g.camera.lean(0.05); }
        if (e.anim === 'eclipse') { audio.play('eclipseLands'); g.camera.bump(0.35); g.camera.lean(0.09); const others = actors.filter((a, i) => a !== t && combat.alive(i)); fx.eclipseEnds([t, ...others].map((a) => ({ at: a, height: a.model.height }))); await clock.wait(0.15); }
        return grade?.grade;
      }
      case 'ally': {
        const a = g.story.companion; if (!a || actors.includes(a)) { await clock.wait(0.2); break; }
        a.model.clear();
        if (e.anim === 'strike') { const t = actors[e.target!]; a.face(t.x, t.z, 1); await this.lunge({ x: a.x, z: a.z, move: (x, z) => a.place(x, a.y, z) }, t, () => { a.model.play('attack'); audio.play('swing'); fx.swing(a.model.root, 'steel'); }, CONTACT.kael, { hold: HOLD.light }); this.heavy = false; break; }
        a.model.play(e.anim === 'tend' ? 'reach' : 'defend'); audio.play(e.anim === 'tend' ? 'heal' : 'block'); this.float(a, a.model.height, e.anim === 'tend' ? 'Binds your wounds' : 'Covers you', 'light small'); await clock.wait(0.55); break;
      }
      case 'enemy': {
        const a = actors[e.enemy]; a.model.clear();
        this.striker = a; const contact = e.heavy ? CONTACT.foeHeavy : CONTACT.foe, stab = !e.heavy && combat.enemies[e.enemy].def.thrusts, again = e.blow > 1;
        if (!again) { this.from = { x: a.x, z: a.z }; this.turnTo(a); }
        const blow = () => this.lunge({ x: a.x, z: a.z, move: (x, z) => a.place(x, a.y, z) }, p, () => { a.model.play(e.heavy ? 'heavy' : stab ? 'reach' : 'attack'); audio.play(e.heavy ? 'cleave' : 'swing'); fx.swing(a.model.root, 'steel'); }, contact, { back: this.from!, stay: e.blow < e.of, hold: e.heavy ? HOLD.heavy : HOLD.light });
        if (!e.timed) { await blow(); break; }
        const grade = await this.timed('guard', () => this.screen(p.x, p.y + 1.1, p.z), again ? TIMING.quickLead : (e.heavy ? TIMING.heavyLead : TIMING.lead) + Math.random() * (TIMING.vary + (combat.enemies[e.enemy].intent.uneven ?? 0)), STEP + contact, blow, () => { kael.clear(); kael.play('defend'); });
        this.show(p, 2.3, grade); return grade.grade;
      }
      case 'enemyHurt': {
        const a = actors[e.enemy]; ui.setFoe(e.enemy, e.health); audio.play(e.amount > 0 ? 'hit' : 'block'); if (e.health > 0 && e.amount > 0) a.model.play('hurt');
        if (e.amount > 0) fx.hit(a, a.model.height * 0.66, p, e.kind, this.heavy); else fx.block(a, a.model.height * 0.66, p, false);
        this.float(a, a.model.height * 0.85, e.amount > 0 ? String(e.amount) : 'No effect', e.amount > 0 ? e.kind : 'small'); if (e.covered) this.float(a, a.model.height * 1.02, 'Covered', 'small'); if (e.weak) this.float(a, a.model.height * 1.02, 'Weakness', `small ${e.kind}`);
        await clock.wait(0.42); break;
      }
      case 'playerHurt':
        ui.setHealth(e.health);
        if (e.result === 'evaded') { kael.play('dash'); this.float(p, 1.8, 'Evaded', 'shadow small'); }
        else { this.float(p, 1.7, `${e.amount}`, 'hurt'); audio.play(e.result === 'hit' ? 'hurt' : e.grade === 'perfect' ? 'parry' : 'block'); g.camera.bump(e.result === 'hit' ? 0.12 : 0.05); if (e.result === 'hit') { kael.clear(); kael.play('hurt'); g.hud.hurt(); fx.hit(p, 1.2, this.striker, 'steel'); } else { if (e.result === 'blocked') fx.block(p, 1.25, this.striker, e.grade === 'perfect'); this.float(p, 2.05, e.result === 'blocked' ? 'Blocked' : 'Shielded', 'light small'); if (e.result === 'shielded') fx.shield(p, 1.2, this.forward); } }
        await clock.wait(0.45); break;
      case 'playerHeal': ui.setHealth(e.health); audio.play('heal'); this.float(p, 1.8, `+${e.amount}`, 'heal'); await clock.wait(0.5); break;
      case 'energy': ui.setEnergy(e.energy); break;
      case 'meter': ui.setMeter(e.value); await clock.wait(0.25); break;
      case 'ward': this.wards[e.ward] = e.up; ui.setWards(this.wards); if (!e.up) { audio.play('shatter'); fx.hit(actors[0], 1.8, p, e.ward === 'sun' ? 'light' : 'shadow', true); g.camera.bump(0.15); } await clock.wait(0.35); break;
      case 'interrupted': {
        const a = actors[e.enemy], broken = e.how === 'broken'; ui.interrupted(e.enemy, e.how); this.float(a, a.model.height * 1.15, broken ? 'Broken' : 'Weakened', 'perfect timing');
        audio.play(broken ? 'shatter' : 'parry'); if (broken) { a.model.clear(); a.model.play('hurt'); g.camera.bump(0.1); } await clock.wait(0.45); break;
      }
      // The tactic has failed. The enemy goes back to its place, so nobody has to read that it has.
      case 'spoiled': {
        const a = actors[e.enemy]; ui.spoiled(e.enemy, e.what); this.float(a, a.model.height * 1.15, { flank: 'Turned back', guard: 'Guard broken', withdraw: 'No rest', together: 'Out of step' }[e.what], 'perfect timing');
        audio.play('parry'); a.model.clear(); if (e.what !== 'together') { a.model.play('hurt'); await this.regroup(actors, combat); } else await clock.wait(0.3); break;
      }
      case 'enemyHeals': { const a = actors[e.enemy]; ui.setFoe(e.enemy, e.health); audio.play('heal'); a.model.play('reach'); this.float(a, a.model.height, `+${e.amount}`, 'heal'); await clock.wait(0.6); break; }
      case 'enemyRises': { const a = actors[e.enemy]; audio.play('whisper'); atmosphere.burst(a.x, a.y + 0.4, a.z, new Color3(0.3, 0.55, 1), 60, true); a.model.clear(); a.model.guard = true; ui.setFoe(e.enemy, e.health); this.float(a, a.model.height, 'Rises', 'small'); await clock.wait(0.7); break; }
      case 'enemyDown': actors[e.enemy].model.play('fall'); await clock.wait(0.8); break;
      case 'intents': kael.clear(); actors.forEach((a, i) => { if (combat.alive(i)) a.model.clear(); }); ui.intents(); this.turnTo(); await this.regroup(actors, combat); break;
      case 'end': g.combatUI.ring.hide(); if (e.outcome === 'defeat') { kael.clear(); kael.play('fall'); await clock.wait(1.2); } break;
    }
  }

  protected show(at: { x: number; y: number; z: number }, height: number, r: TimingResult): void {
    if (!r.note) return;
    this.float(at, height, r.note, r.grade === 'ordinary' ? 'miss small' : `${r.grade} timing`);
    if (r.grade !== 'ordinary') this.game.audio.play(r.grade === 'perfect' ? 'perfect' : 'good');
  }

  /**
   * Shows the closing ring, starts the blow so that it lands exactly when the ring meets its target, and returns how well the
   * player pressed the key. Only the first press counts, so pressing over and over does not work.
   */
  protected async timed(kind: 'strike' | 'guard', where: () => { x: number; y: number }, lead: number, blowSeconds: number, blow: () => Promise<void>, onPress: () => void = () => {}): Promise<TimingResult> {
    const { clock, combatUI: ui, settings, audio } = this.game;
    if (settings.timingHelp === 'auto') { // Nothing to press, so there is no ring to wait for. Give the player a moment to see who is moving.
      await clock.wait(0.2); if (kind === 'guard') onPress(); await blow(); return { grade: 'good', note: 'Good' };
    }
    const lands = clock.now + lead, allowed = timingWindow(settings.difficulty, settings.timingHelp), late = allowed.good, place = where();
    const ticks = settings.timingSound ? TIMING_TICKS.filter((t) => t < lead) : [];
    let offset: number | null = null, finish = () => {};
    const pressed = new Promise<void>((r) => { finish = r; });
    ui.onPress = () => { offset = clock.now - lands; onPress(); finish(); };
    const drawn = clock.tween(lead + late, () => {
      if (offset !== null) return;
      const left = lands - clock.now; ui.ring.show(place.x, place.y, left, allowed, kind, false);
      if (left <= ticks[0]) { ticks.shift(); audio.play('tick'); }
    });
    await clock.wait(Math.max(0, lead - blowSeconds - 0.03)); // Each wait ends on the next frame, so start a little early.
    await blow();
    // The blow has landed. A press may still come slightly late, so wait for it, but no longer than the rules allow.
    await Promise.race([pressed, drawn]);
    ui.onPress = null; ui.ring.hide();
    return gradePress(offset, settings.difficulty, settings.timingHelp);
  }

  /** Before the very first fight: what the ring means, and three goes at it that cannot hurt. */
  protected async teach(): Promise<void> {
    const g = this.game, { state, clock, combatUI: ui, player: p } = g;
    if (state.has('timing_taught') || g.settings.timingHelp === 'auto') return;
    state.set('timing_taught');
    await g.dialogueUI.read('Timing your blows', 'Just before a blow lands, a white ring closes on a circle. Press {jump}, or click, as the two meet.\n\nA soft tick counts you in: tick, tick, now. On your own attacks, good timing does more damage. On an enemy\'s attack, it blocks part of the blow, even if you did not choose Defend. Both fill your Spirit Energy much faster.\n\nOnly the first press counts, so wait for it. Settings can allow more time, or do the timing for you.\n\nTry it three times now. Nothing can hurt you yet.');
    for (let i = 1; i <= 3; i++) {
      ui.say(`Practice ${i} of 3`);
      const r = await this.timed('strike', () => this.screen(p.x + this.forward.x * 2, p.y + 1.2, p.z + this.forward.z * 2), TIMING.lead + 0.25, STEP + CONTACT.kael, async () => { await clock.wait(STEP); g.kael.play('attack'); g.audio.play('swing'); this.effects.swing(g.kael.root, 'steel'); await clock.wait(CONTACT.kael); });
      if (r.note) this.show(p, 2.2, r); else this.float(p, 2.2, 'No press', 'miss small');
      await clock.wait(0.7);
    }
    g.kael.clear(); ui.say('Now for the real thing.');
  }

  /** Step in, strike, step back. With `stay`, wait there for the next blow; `back` is where to return to in the end. */
  protected async lunge(who: { x: number; z: number; move: (x: number, z: number) => void }, at: { x: number; z: number }, strike: () => void, contact: number, { back = { x: who.x, z: who.z }, stay = false, hold = 0 }: { back?: Point; stay?: boolean; /** Seconds for which everybody stands still as it lands. The clock goes on, so nothing comes later for it. */ hold?: number } = {}): Promise<void> {
    const { clock } = this.game, d = Math.hypot(at.x - who.x, at.z - who.z), reach = Math.max(0, (d - 1.35) / d), x0 = who.x, z0 = who.z, dx = (at.x - x0) * reach, dz = (at.z - z0) * reach;
    await clock.tween(STEP, (k) => who.move(x0 + dx * k, z0 + dz * k));
    strike(); await clock.wait(contact); this.effects.land(hold);
    const x1 = x0 + dx, z1 = z0 + dz;
    if (!stay) this.stepsBack = clock.wait(0.35).then(() => clock.tween(0.3, (k) => who.move(x1 + (back.x - x1) * k, z1 + (back.z - z1) * k)));
  }
}
