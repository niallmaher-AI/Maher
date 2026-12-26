/**
 * Plays a fight in the 3D world. CombatManager decides what happens; this file moves the characters, places the camera,
 * and shows each event in turn. It is the only place where the rules, the models and the combat screen meet.
 */
import { Matrix, Vector3 } from '@babylonjs/core';
import type { Game } from '../game/Game';
import type { Actor } from '../world/Actor';
import { SOLARA_COLOUR, UMBRA_COLOUR } from '../world/Materials';
import { CombatManager } from './CombatManager';
import type { CombatEvent, Outcome } from './CombatTurn';
import type { EncounterRule } from './EncounterRules';

export interface FightOptions { enemies: string[]; actors: Actor[]; rule?: EncounterRule; ally?: { name: string; power: number } }

export class CombatStage {
  /** The fight in progress. Automated tests read this. */
  current: CombatManager | null = null;
  private home: { x: number; z: number }[] = [];
  private forward = { x: 0, z: 1 };
  private wards = { sun: true, moon: true };
  constructor(private readonly game: Game) {}

  async run(o: FightOptions): Promise<Outcome> {
    const g = this.game, ui = g.combatUI, combat = new CombatManager(o.enemies, g.combatPlayer, o.rule, Math.random, o.ally);
    this.current = combat; this.wards = { sun: true, moon: true };
    g.state.mode = 'combat'; g.player.stop(); g.hud.setPrompt(null);
    g.audio.play('encounter');
    await this.takePositions(o.actors);
    ui.begin(combat); if (o.enemies.includes('guardian')) ui.setWards(this.wards);
    while (combat.outcome === 'ongoing') {
      const { action, target } = await ui.choose();
      for (const e of combat.act(action, target)) await this.play(e, o.actors, combat);
    }
    await g.clock.wait(0.7);
    ui.end(); g.kael.clear(); g.kael.guard = false; g.kael.drawWeapons(false); g.camera.frame(null);
    this.current = null;
    return combat.outcome;
  }

  /** Finds room for everyone, so that a fight started in a doorway does not leave someone inside a wall. */
  private async takePositions(actors: Actor[]): Promise<void> {
    const g = this.game, p = g.player, c = g.world.collision, big = Math.max(...actors.map((a) => a.model.height)) > 2.6;
    const gap = big ? 4.3 : 3.2, base = Math.atan2(actors[0].x - p.x, actors[0].z - p.z);
    const spots = (angle: number, distance: number) => actors.map((_a, i) => { const side = (i - (actors.length - 1) / 2) * 1.8; return { x: p.x + Math.sin(angle) * distance + Math.cos(angle) * side, z: p.z + Math.cos(angle) * distance - Math.sin(angle) * side }; });
    const clear = (list: { x: number; z: number }[]) => list.every((s) => !c.push(s.x, s.z, p.y, 0.45).hit && Math.abs(c.groundAt(s.x, s.z, p.y, 0.6) - p.y) < 0.5 && c.ray(p.x, p.y + 1, p.z, s.x, p.y + 1, s.z) === 1);
    let angle = base; this.home = spots(base, gap);
    search: for (const distance of [gap, gap * 0.8]) for (let i = 0; i < 24; i++) { const a = base + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.262, s = spots(a, distance); if (clear(s)) { angle = a; this.home = s; break search; } }
    this.forward = { x: Math.sin(angle), z: Math.cos(angle) };

    // Camera: behind Kael's shoulder, on whichever side has more room.
    const f = this.forward, middle = this.home.reduce((m, s) => ({ x: m.x + s.x / actors.length, z: m.z + s.z / actors.length }), { x: 0, z: 0 });
    const from = new Vector3(p.x, p.y + 1.5, p.z);
    const option = (side: number) => { const w = big ? 3.0 : 2.3, b = big ? 3.6 : 2.7, to = new Vector3(p.x - f.x * b + f.z * side * w, p.y + (big ? 2.3 : 2.05), p.z - f.z * b - f.x * side * w); const k = c.ray(from.x, from.y, from.z, to.x, to.y, to.z, true); return { k, at: Vector3.Lerp(from, to, Math.max(0.25, k * 0.9)) }; };
    const right = option(1), left = option(-1), best = right.k >= left.k ? right : left;
    g.camera.frame(best.at, new Vector3((p.x * 0.8 + middle.x * 1.2) / 2, p.y + (big ? 1.45 : 0.72), (p.z * 0.8 + middle.z * 1.2) / 2));

    g.kael.drawWeapons(true); g.kael.guard = true;
    actors.forEach((a) => { a.model.clear(); a.model.drawWeapons(true); a.model.guard = true; });
    const start = actors.map((a) => ({ x: a.x, z: a.z, yaw: a.yaw })), yaw0 = p.yaw, turn = (from: number, to: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from));
    await g.clock.tween(0.8, (k) => {
      p.place(p.x, p.y, p.z, yaw0 + (turn(yaw0, angle) - yaw0) * k);
      actors.forEach((a, i) => { const s = start[i], back = turn(s.yaw, angle + Math.PI); a.place(s.x + (this.home[i].x - s.x) * k, p.y, s.z + (this.home[i].z - s.z) * k, s.yaw + (back - s.yaw) * k); });
    });
  }

  private screen(x: number, y: number, z: number): { x: number; y: number } {
    const cam = this.game.camera.camera, v = Vector3.Project(new Vector3(x, y, z), Matrix.IdentityReadOnly, cam.getTransformationMatrix(), cam.viewport.toGlobal(1, 1));
    return { x: Math.max(0.05, Math.min(0.95, v.x)), y: Math.max(0.12, Math.min(0.66, v.y)) };
  }
  private float(a: { x: number; y: number; z: number }, height: number, text: string, kind: string): void { const s = this.screen(a.x, a.y + height, a.z); this.game.combatUI.float(s.x + (Math.random() - 0.5) * 0.04, s.y, text, kind); }

  private async play(e: CombatEvent, actors: Actor[], combat: CombatManager): Promise<void> {
    const g = this.game, { clock, combatUI: ui, audio, kael, player: p } = g, atmosphere = g.world.atmosphere;
    switch (e.t) {
      case 'text': ui.say(e.text); await clock.wait(0.12); break;
      case 'player': {
        kael.clear();
        if (e.anim === 'defend') { kael.play('defend'); await clock.wait(0.3); break; }
        if (e.anim === 'item') { kael.play('drink'); await clock.wait(0.8); break; }
        if (e.anim === 'speak') { kael.play('speak'); await clock.wait(0.6); break; }
        if (e.anim === 'dash') { kael.play('dash'); audio.play('shadow'); atmosphere.burst(p.x, p.y + 1, p.z, UMBRA_COLOUR, 40); await clock.wait(0.5); break; }
        if (e.anim === 'solara') { audio.play('light'); g.hud.hurt('gold'); kael.play('cast'); atmosphere.burst(p.x, p.y + 1, p.z, SOLARA_COLOUR, 50, true); await clock.wait(0.75); if (e.target !== undefined) atmosphere.burst(actors[e.target].x, actors[e.target].y + 1.2, actors[e.target].z, SOLARA_COLOUR, 45); break; }
        const t = actors[e.target ?? 0]; if (e.anim === 'umbra') { audio.play('shadow'); g.hud.hurt('violet'); atmosphere.burst(p.x, p.y + 1, p.z, UMBRA_COLOUR, 35); await clock.wait(0.25); }
        await this.lunge({ x: p.x, z: p.z, move: (x, z) => p.place(x, p.y, z) }, t, () => { kael.play(e.anim === 'umbra' ? 'heavy' : 'attack'); audio.play('swing'); }, e.anim === 'umbra' ? 0.62 : 0.32);
        if (e.anim === 'umbra') atmosphere.burst(t.x, t.y + 1.2, t.z, UMBRA_COLOUR, 60);
        break;
      }
      case 'enemy': {
        const a = actors[e.enemy]; a.model.clear();
        await this.lunge({ x: a.x, z: a.z, move: (x, z) => a.place(x, a.y, z) }, p, () => { a.model.play(e.heavy ? 'heavy' : 'attack'); audio.play('swing'); }, e.heavy ? 0.65 : 0.34);
        break;
      }
      case 'enemyHurt': {
        const a = actors[e.enemy]; ui.setFoe(e.enemy, e.health); audio.play(e.amount > 0 ? 'hit' : 'block'); if (e.health > 0 && e.amount > 0) a.model.play('hurt');
        this.float(a, a.model.height * 0.85, e.amount > 0 ? String(e.amount) : 'No effect', e.amount > 0 ? e.kind : 'small'); if (e.weak) this.float(a, a.model.height * 1.02, 'Weakness', `small ${e.kind}`);
        await clock.wait(0.42); break;
      }
      case 'playerHurt':
        ui.setHealth(e.health);
        if (e.result === 'evaded') { kael.play('dash'); this.float(p, 1.8, 'Evaded', 'shadow small'); }
        else { this.float(p, 1.7, `${e.amount}`, 'hurt'); audio.play(e.result === 'hit' ? 'hurt' : 'block'); g.camera.bump(e.result === 'hit' ? 0.12 : 0.05); if (e.result === 'hit') { kael.clear(); kael.play('hurt'); g.hud.hurt(); } else { this.float(p, 2.05, e.result === 'blocked' ? 'Blocked' : 'Shielded', 'light small'); if (e.result === 'shielded') atmosphere.burst(p.x + this.forward.x * 0.6, p.y + 1.2, p.z + this.forward.z * 0.6, SOLARA_COLOUR, 40); } }
        await clock.wait(0.45); break;
      case 'playerHeal': ui.setHealth(e.health); audio.play('heal'); this.float(p, 1.8, `+${e.amount}`, 'heal'); await clock.wait(0.5); break;
      case 'energy': ui.setEnergy(e.energy); break;
      case 'meter': ui.setMeter(e.value); await clock.wait(0.25); break;
      case 'ward': this.wards[e.ward] = e.up; ui.setWards(this.wards); if (!e.up) { audio.play('shatter'); atmosphere.burst(actors[0].x, actors[0].y + 1.8, actors[0].z, e.ward === 'sun' ? SOLARA_COLOUR : UMBRA_COLOUR, 90); g.camera.bump(0.15); } await clock.wait(0.35); break;
      case 'enemyDown': actors[e.enemy].model.play('fall'); await clock.wait(0.8); break;
      case 'intents': kael.clear(); actors.forEach((a, i) => { if (combat.alive(i)) a.model.clear(); }); ui.intents(); break;
      case 'end': if (e.outcome === 'defeat') { kael.clear(); kael.play('fall'); await clock.wait(1.2); } break;
    }
  }

  /** Step in, strike, step back. */
  private async lunge(who: { x: number; z: number; move: (x: number, z: number) => void }, at: { x: number; z: number }, strike: () => void, contact: number): Promise<void> {
    const { clock } = this.game, d = Math.hypot(at.x - who.x, at.z - who.z), reach = Math.max(0, (d - 1.35) / d), x0 = who.x, z0 = who.z, dx = (at.x - x0) * reach, dz = (at.z - z0) * reach;
    await clock.tween(0.2, (k) => who.move(x0 + dx * k, z0 + dz * k));
    strike(); await clock.wait(contact);
    void clock.wait(0.35).then(() => clock.tween(0.3, (k) => who.move(x0 + dx * (1 - k), z0 + dz * (1 - k))));
  }
}
