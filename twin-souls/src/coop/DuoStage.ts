/**
 * Plays a fight for two in the 3D world, on both computers at once. The server's rules hand out one event at a time. Each
 * computer plays it and says "done", and only then comes the next, so both players see the same thing at nearly the same
 * moment. A timed press is judged on the computer where it was made. Only the result travels, so a slow network can make a
 * fight wait but can never spoil anybody's timing.
 */
import { Matrix, Vector3 } from '@babylonjs/core';
import { TIMING, TIMING_TICKS, type Grade } from '../data/balance';
import { gradePress, timingWindow, type TimingResult } from '../combat/Timing';
import { createCharacter } from '../player/PersonModel';
import { giveSpear } from '../player/Extras';
import type { CharacterModel } from '../player/CharacterModel';
import { Actor } from '../world/Actor';
import { SOLARA_COLOUR, UMBRA_COLOUR } from '../world/Materials';
import type { CoopGame } from './CoopGame';
import { BEACON, STAND, WALL_Z } from './HillShape';
import type { FightEvent, FightView, Target, Who } from './rules/DuoFight';

const STEP = 0.2;
interface Mover { x: number; y: number; z: number; yaw: number; place(x: number, y: number, z: number, yaw?: number): void }
interface Person { body: Mover; model: CharacterModel }

export class DuoStage {
  foes: Actor[] = [];
  /** Rises whenever a fight begins or ends, so that anything left over from an earlier one can tell that it is too late. */
  private turn = 0;
  constructor(private readonly g: CoopGame) {}
  get running(): boolean { return this.g.state.mode === 'combat'; }
  private person(w: Who): Person { return this.g.person(w); }

  async begin(view: FightView, words: string, again = false): Promise<void> {
    const { g } = this, now = ++this.turn; if (again) g.clock.clear(); g.state.mode = 'combat'; g.build.close(); g.player.stop(); g.input.unlock(); if (!again) g.audio.play('encounter'); if (words) g.hud.story(words);
    this.clearFoes();
    const n = view.foes.length; this.foes = view.foes.map((f, i) => {
      const model = createCharacter(g.scene, g.world.materials, f.look); if (f.look === 'spearman') giveSpear(model, g.scene, g.world.materials); const x = STAND.x + (i - (n - 1) / 2) * 1.95; const a = new Actor(model, x * 1 + (i % 2 ? 0.6 : -0.4), 0, WALL_Z + 5 + i * 0.7, Math.PI); g.world.atmosphere.castShadow(model.root.getChildMeshes()); model.drawWeapons(true); model.setVisible(true); return a;
    });
    const c = STAND.camera, l = STAND.look; g.camera.frame(new Vector3(c.x, c.y, c.z), new Vector3(l.x, l.y, l.z));
    if (again) { // Somebody has come back in the middle of it: everyone is in place already.
      this.foes.forEach((a, i) => { a.place(STAND.x + (i - (n - 1) / 2) * 1.95, 0, STAND.foesZ, Math.PI); a.model.guard = true; if (view.foes[i].health <= 0) a.model.play('fall'); });
      for (const w of [0, 1] as Who[]) { const p = this.person(w), to = STAND.players[w]; p.body.place(to.x, 0, to.z, 0); p.model.clear(); p.model.speed = 0; p.model.drawWeapons(true); p.model.guard = true; if (view.health[w] <= 0) p.model.play('kneel'); }
      g.duoUI.end(); g.duoUI.begin(view, g.names, g.slot); return;
    }
    for (const w of [0, 1] as Who[]) { const p = this.person(w), to = STAND.players[w]; p.model.clear(); p.model.speed = 0; p.model.drawWeapons(true); p.model.guard = true; void this.bring(p.body, to, 0, 0.8); }
    // Over the wall, or through a gap in it, and down to the fire.
    await Promise.all(this.foes.map(async (a, i) => {
      a.model.speed = 2.2; await g.clock.tween(1.3, (k) => a.place(a.x, 0, WALL_Z + 5 + i * 0.7 + (WALL_Z + 1.2 - WALL_Z - 5 - i * 0.7) * k)); a.model.speed = 0; a.model.play('jump'); if (i === 0) g.audio.play('stone');
      await g.clock.tween(0.7, (k) => a.place(a.x, Math.sin(k * Math.PI) * 2.5, WALL_Z + 1.2 - 2.6 * k)); a.model.clear(); a.model.speed = 2.4; const x0 = a.x, x1 = STAND.x + (i - (n - 1) / 2) * 1.95; await g.clock.tween(1.5, (k) => a.place(x0 + (x1 - x0) * k, 0, WALL_Z - 1.4 + (STAND.foesZ - WALL_Z + 1.4) * k)); a.model.speed = 0; a.model.guard = true;
    }));
    if (now !== this.turn) return; g.duoUI.begin(view, g.names, g.slot);
  }
  /** Everybody puts up their swords. Safe to call at any time, also in the middle of a blow. */
  end(): void {
    if (!this.running) return; this.turn++; const { g } = this; g.duoUI.end(); g.clock.clear(); this.clearFoes(); g.camera.frame(null);
    for (const w of [0, 1] as Who[]) { const p = this.person(w), at = STAND.players[w]; p.model.clear(); p.model.guard = false; p.model.speed = 0; p.body.place(at.x, 0, at.z); }
    g.state.mode = 'explore';
  }
  private clearFoes(): void { for (const f of this.foes) { this.g.world.atmosphere.removeCasters(f.model.root.getChildMeshes()); f.model.dispose(); } this.foes = []; }

  private bring(who: Mover, to: { x: number; z: number }, yaw: number, seconds: number): Promise<void> { const s = { x: who.x, y: who.y, z: who.z, yaw: who.yaw }, turn = Math.atan2(Math.sin(yaw - s.yaw), Math.cos(yaw - s.yaw)); return this.g.clock.tween(seconds, (k) => who.place(s.x + (to.x - s.x) * k, s.y * (1 - k), s.z + (to.z - s.z) * k, s.yaw + turn * k)); }
  private screen(x: number, y: number, z: number): { x: number; y: number } { const cam = this.g.camera.camera, v = Vector3.Project(new Vector3(x, y, z), Matrix.IdentityReadOnly, cam.getTransformationMatrix(), cam.viewport.toGlobal(1, 1)); return { x: Math.max(0.05, Math.min(0.95, v.x)), y: Math.max(0.12, Math.min(0.66, v.y)) }; }
  private float(a: { x: number; y: number; z: number }, height: number, text: string, kind: string): void { const s = this.screen(a.x, a.y + height, a.z); this.g.duoUI.float(s.x + (Math.random() - 0.5) * 0.03, s.y, text, kind); }

  /** Plays one event. Returns how well THIS player timed it, if it was theirs to time. `n` is its number in the fight. */
  async play(e: FightEvent, n: number): Promise<Grade | undefined> {
    const { g } = this, { clock, audio, duoUI: ui, slot: me } = g, air = g.world.atmosphere;
    switch (e.t) {
      case 'say': ui.say(e.text); await clock.wait(0.7); return;
      case 'help': {
        const { body: p, model } = this.person(e.who); model.clear(); const say = { guard: 'Stands before the fire', feed: 'Feeds the fire', raise: 'Helps a friend up', mend: 'Mending Light', shield: 'Hearth Shield', step: 'Draws them off' }[e.what]; this.float(p, 2, say, e.what === 'step' ? 'shadow small' : 'light small');
        if (e.what === 'mend' || e.what === 'shield') { model.play('cast'); audio.play('light'); air.burst(p.x, p.y + 1, p.z, SOLARA_COLOUR, 50, true); const at = e.at !== undefined ? this.person(e.at).body : p; air.burst(at.x, at.y + 1, at.z, SOLARA_COLOUR, 40, true); }
        else if (e.what === 'step') { model.play('dash'); audio.play('shadow'); air.burst(p.x, p.y + 1, p.z, UMBRA_COLOUR, 45); } else if (e.what === 'guard') model.play('defend'); else { model.play('reach'); audio.play('step'); }
        await clock.wait(0.6); return;
      }
      case 'strike': return this.blow(e.who, e.foe, e.kind === 'shade', me === e.who);
      case 'twin': {
        audio.play('light'); audio.play('shadow'); for (const w of [0, 1] as Who[]) { const p = this.person(w).body; air.burst(p.x, 1.2, p.z, g.rec.sides[w] === 'flame' ? SOLARA_COLOUR : UMBRA_COLOUR, 80, true); } await clock.wait(0.5);
        // Both run in together, each with a ring of their own on their own screen.
        const [mine] = await Promise.all([this.blow(me, e.foe, true, true), this.blow(me ? 0 : 1, e.foe, true, false)]); g.camera.bump(0.3); this.foes.forEach((f) => { air.burst(f.x, 1.2, f.z, SOLARA_COLOUR, 50); air.burst(f.x, 1, f.z, UMBRA_COLOUR, 50); }); return mine;
      }
      case 'foeHurt': { const a = this.foes[e.foe]; ui.setFoe(e.foe, e.health); audio.play('hit'); if (e.health > 0) a.model.play('hurt'); this.float(a, a.model.height * 0.85, String(e.amount), e.kind); if (e.weak) this.float(a, a.model.height * 1.05, 'Weakness', `small ${e.kind}`); await clock.wait(0.35); return; }
      case 'broken': { const a = this.foes[e.foe]; ui.broken(e.foe); this.float(a, a.model.height * 1.15, 'Broken', 'perfect timing'); audio.play('shatter'); a.model.clear(); a.model.play('hurt'); g.camera.bump(0.12); await clock.wait(0.5); return; }
      case 'open': { const a = this.foes[e.foe]; this.float(a, a.model.height * 1.15, e.used ? 'Through the opening' : `Open to ${e.to === me ? 'you' : g.names[e.to]}`, 'perfect timing'); if (e.used) g.camera.bump(0.1); else { a.model.clear(); a.model.play('stagger'); } await clock.wait(0.4); return; }
      case 'foeDown': this.foes[e.foe].model.play('fall'); await clock.wait(0.6); return;
      case 'blow': return this.foeBlow(e.foe, e.at, e.heavy, n);
      case 'hurt': {
        const { body: p, model } = this.person(e.who); ui.setHealth(e.who, e.health); this.float(p, 1.7, `${e.amount}`, 'hurt'); if (e.covered) this.float(p, 2.05, e.who === me ? `${g.names[me ? 0 : 1]} covers you` : 'Covered', 'light small'); const held = e.grade !== 'ordinary' || e.soft; audio.play(!held ? 'hurt' : e.grade === 'perfect' ? 'parry' : 'block');
        if (e.health > 0) { model.clear(); model.play(held ? 'defend' : 'hurt'); } if (e.who === me) { g.camera.bump(held ? 0.05 : 0.14); if (!held) g.hud.flash('red'); } await clock.wait(0.4); if (e.health > 0) model.clear(); return;
      }
      case 'heal': { ui.setHealth(e.who, e.health); audio.play('heal'); this.float(this.person(e.who).body, 1.8, `+${e.amount}`, 'heal'); await clock.wait(0.4); return; }
      case 'down': this.person(e.who).model.clear(); this.person(e.who).model.play('kneel'); audio.play('hurt'); await clock.wait(0.8); return;
      case 'up': this.person(e.who).model.clear(); ui.setHealth(e.who, e.health); audio.play('heal'); await clock.wait(0.5); return;
      case 'fire': {
        ui.setFire(e.fuel); g.hill.burn(e.fuel / 100); if (Math.abs(e.change) > 5) { this.float({ x: BEACON.x, y: 0, z: BEACON.z }, 2.4, `${e.change > 0 ? '+' : ''}${e.change}`, e.change > 0 ? 'heal' : 'hurt'); if (e.change < 0) { audio.play('hurt'); air.dust(BEACON.x, 1.6, BEACON.z, 0.6, 8); } else air.burst(BEACON.x, 2.4, BEACON.z, SOLARA_COLOUR, 40, true); await clock.wait(0.45); } return;
      }
      case 'energy': ui.setEnergy(e.who, e.energy); return;
      case 'timber': return;
      case 'embers': ui.setFire(0); g.hill.burn(0.05); audio.play('shadow'); this.float({ x: BEACON.x, y: 0, z: BEACON.z }, 2.6, 'Only embers', 'hurt'); await clock.wait(0.8); return;
      case 'end': if (e.outcome === 'lost') { for (const w of [0, 1] as Who[]) { const m = this.person(w).model; m.clear(); m.play('kneel'); } } else audio.play('level'); await clock.wait(1.3); return;
    }
  }

  /** One player's blow. `mine` shows the ring; the other screen sees the same movement at the same pace. */
  private async blow(who: Who, foe: number, heavy: boolean, mine: boolean): Promise<Grade | undefined> {
    const { g } = this, { body: p, model } = this.person(who), t = this.foes[foe], contact = heavy ? 0.62 : 0.32, sun = g.rec.sides[who] === 'flame'; model.clear();
    const strike = () => this.lunge(p, t, () => { model.play(heavy ? 'heavy' : 'attack'); g.audio.play('swing'); }, contact);
    const r = await this.timed(mine ? 'strike' : null, () => this.screen(t.x, t.model.height * 0.6, t.z), TIMING.lead, STEP + contact, strike);
    if (r) this.show(t, t.model.height * 1.02, r); if (heavy) g.world.atmosphere.burst(t.x, 1.2, t.z, sun ? SOLARA_COLOUR : UMBRA_COLOUR, 60); return r?.grade;
  }
  private async foeBlow(foe: number, at: Target, heavy: boolean, n: number): Promise<Grade | undefined> {
    const { g } = this, a = this.foes[foe], down = g.fallen(g.slot), target = at === 'fire' ? { x: BEACON.x, z: BEACON.z + 0.9 } : this.person(at).body, contact = heavy ? 0.65 : 0.34; a.model.clear();
    // The rhythm varies, but by the same amount on both screens: it comes from the number of the event.
    const lead = (heavy ? TIMING.heavyLead : TIMING.lead) + (n * 0.618 % 1) * TIMING.vary, strike = () => this.lunge(a, target, () => { a.model.play(heavy ? 'heavy' : 'attack'); g.audio.play('swing'); }, contact);
    const model = at === 'fire' ? null : this.person(at).model; const r = await this.timed(down ? null : 'guard', () => this.screen(target.x, at === 'fire' ? 2 : 1.1, target.z), lead, STEP + contact, strike, () => { if (at === g.slot) { model?.clear(); model?.play('defend'); } else if (this.running) { const m = this.person(g.slot).model; m.clear(); m.play('defend'); void g.clock.wait(0.7).then(() => { if (this.running && !g.fallen(g.slot)) m.clear(); }); } }, at === g.slot ? 'block' : at === 'fire' ? 'shield the fire' : 'cover');
    if (r) this.show({ x: target.x, z: target.z, y: 0 }, 2.2, r); return r?.grade;
  }
  private show(at: { x: number; y: number; z: number }, height: number, r: TimingResult): void { if (!r.note) return; this.float(at, height, r.note, r.grade === 'ordinary' ? 'miss small' : `${r.grade} timing`); if (r.grade !== 'ordinary') this.g.audio.play(r.grade === 'perfect' ? 'perfect' : 'good'); }

  /** The closing ring, as in CombatStage.ts. With `kind` null it only keeps the same time, for the player who is watching. */
  private async timed(kind: 'strike' | 'guard' | null, where: () => { x: number; y: number }, lead: number, blowSeconds: number, blow: () => Promise<void>, onPress: () => void = () => {}, word?: string): Promise<TimingResult | null> {
    const { clock, duoUI: ui, settings, audio } = this.g;
    if (!kind) { await clock.wait(Math.max(0, lead - blowSeconds - 0.03)); await blow(); return null; }
    if (settings.timingHelp === 'auto') { await clock.wait(0.2); if (kind === 'guard') onPress(); await blow(); return { grade: 'good', note: 'Good' }; }
    const lands = clock.now + lead, allowed = timingWindow(settings.difficulty, settings.timingHelp), place = where(), ticks = TIMING_TICKS.filter((t) => t < lead); let offset: number | null = null, finish = () => {};
    const pressed = new Promise<void>((r) => { finish = r; }); ui.onPress = () => { offset = clock.now - lands; onPress(); finish(); };
    const drawn = clock.tween(lead + allowed.good, () => { if (offset !== null) return; const left = lands - clock.now; ui.ring.show(place.x, place.y, left, allowed, kind, false, word); if (left <= ticks[0]) { ticks.shift(); audio.play('tick'); } });
    await clock.wait(Math.max(0, lead - blowSeconds - 0.03)); await blow(); await Promise.race([pressed, drawn]); ui.onPress = null; ui.ring.hide(); return gradePress(offset, settings.difficulty, settings.timingHelp);
  }
  /** Step in, strike, step back. */
  private async lunge(who: Mover, at: { x: number; z: number }, strike: () => void, contact: number): Promise<void> {
    const { clock } = this.g, x0 = who.x, z0 = who.z, d = Math.hypot(at.x - x0, at.z - z0), reach = Math.max(0, (d - 1.35) / d), dx = (at.x - x0) * reach, dz = (at.z - z0) * reach, yaw0 = who.yaw, yaw = Math.atan2(dx, dz);
    await clock.tween(STEP, (k) => who.place(x0 + dx * k, 0, z0 + dz * k, yaw)); strike(); await clock.wait(contact);
    void clock.wait(0.3).then(() => clock.tween(0.28, (k) => who.place(x0 + dx * (1 - k), 0, z0 + dz * (1 - k), k < 1 ? yaw : yaw0)));
  }
}
