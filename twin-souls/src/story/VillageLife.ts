/**
 * The life of the village: animals, people going about their day, remarks as Kael passes, and things heard far off.
 * None of it is needed to finish the story. What happens where is in data/life.ts; this file makes it happen.
 */
import { AMBIENT, ANIMALS, BARKS, ROUTINES, type Ambient } from '../data/life';
import { INTERACTIONS, type InteractionDef } from '../data/interactions';
import type { Game } from '../game/Game';
import { Animal, type AnimalKind } from '../world/Animals';

interface Bird { animal: Animal; home: [number, number]; away: number; angle: number }
interface Walker { next: number; wait: number; stuck: number }

export class VillageLife {
  dog!: Animal;
  ewe!: Animal;
  private hens: { animal: Animal; home: [number, number]; to: [number, number]; wait: number }[] = [];
  private crows: Bird[] = [];
  private deer: Bird[] = [];
  private walkers = new Map<string, Walker>();
  private barkWait = 4;
  private ambientWait = 25;
  /** When each timed event was first possible, by id. */
  private since = new Map<string, number>();
  private dogStuck = 0;
  /** Where Kael has just been, a point every metre. */
  private trail: [number, number][] = [];
  private growlWait = 0;
  private sniffed = '';

  constructor(private readonly game: Game) {}

  private add(kind: AnimalKind, x: number, z: number, y = this.game.world.collision.terrain(x, z)): Animal {
    const a = new Animal(this.game.scene, this.game.world.materials, kind, x, y, z);
    if (kind !== 'crow') this.game.world.atmosphere.castShadow(a.meshes);
    return a;
  }
  private get all(): Animal[] { return [this.dog, this.ewe, ...this.hens.map((h) => h.animal), ...this.crows.map((c) => c.animal), ...this.deer.map((d) => d.animal)].filter(Boolean); }

  /** The animals that go somewhere of their own accord. With two players, one computer moves them and the other is told. */
  get roaming(): Animal[] { return this.away || !this.dog ? [] : [this.dog, this.ewe]; }

  /** Everything in this file belongs to Harrowmere, and stays there in later chapters. */
  private get away(): boolean { return this.game.chapter !== 1; }

  /** Puts every animal where the story flags say it should be. Called for a new game and after loading. */
  reset(): void {
    if (this.away) return;
    const { state: s, player: p } = this.game;
    if (!this.dog) {
      this.dog = this.add('dog', ...ANIMALS.dog, 0.06); this.ewe = this.add('ewe', ...ANIMALS.ewe.caught);
      this.hens = ANIMALS.hens.map((h) => ({ animal: this.add('hen', ...h), home: h, to: h, wait: 1 }));
      this.crows = ANIMALS.crows.flatMap(([x, z], n) => [0, 1, 2].map((i) => { const a = n + i * 2.1, home: [number, number] = [x + Math.sin(a) * 0.9, z + Math.cos(a) * 0.9]; return { animal: this.add('crow', ...home), home, away: 0, angle: 0 }; }));
      this.deer = ANIMALS.deer.map((h) => ({ animal: this.add('deer', ...h), home: h, away: 0, angle: 0 }));
    }
    for (const b of [...this.crows, ...this.deer]) this.land(b);
    this.walkers.clear(); this.since.clear(); this.barkWait = 4; this.ambientWait = 25; this.sniffed = ''; this.dogStuck = 0; this.trail = [];
    if (s.has('dog_friend') && p.y > -3) this.bringDog(); else { this.dog.place(...at(ANIMALS.dog, 0.06), 0.6); this.dog.resting = true; this.dog.speed = 0; }
    this.placeEwe();
  }
  private placeEwe(): void { const spot = this.game.state.has('ewe_freed') ? ANIMALS.ewe.home : ANIMALS.ewe.caught; this.ewe.place(...at(spot, this.game.world.collision.terrain(...spot))); this.ewe.speed = 0; }
  private land(b: Bird): void { b.away = 0; b.animal.flying = false; b.animal.speed = 0; b.animal.place(b.home[0], this.game.world.collision.terrain(...b.home), b.home[1]); }

  /** Things to do with an animal. `quiet` ones are offered only when nothing else is in reach. They are offered alongside everything else Kael can use. */
  offers(): { x: number; y: number; z: number; radius: number; prompt: string; use: () => void; quiet: boolean }[] {
    const g = this.game, d = this.dog, friend = g.state.has('dog_friend'); if (!d || this.away) return [];
    return [{ x: d.x, y: d.y, z: d.z, radius: friend ? 1.3 : 2.2, prompt: friend ? 'Scratch Bramble\'s ears' : 'Hold out some food', use: () => (friend ? this.pet() : this.befriend()), quiet: friend }];
  }
  private pet(): void { const g = this.game; g.kael.play('reach'); g.audio.play('bark'); this.dog.turn(Math.atan2(g.player.x - this.dog.x, g.player.z - this.dog.z), 1); }
  private befriend(): void {
    const g = this.game;
    if (!g.inventory.has('ration')) { g.audio.play('growl'); g.hud.think('A dog, all ribs and teeth. She might listen to food. I have none.'); return; }
    g.kael.play('reach'); g.audio.play('bark');
    g.consequences.apply([{ take: 'ration' }, { set: 'dog_friend' }, { give: 'smith_key' }, { xp: 15 }, { decision: 'dog', text: 'You fed the smith\'s dog, and she has decided that you are hers.' }]);
    g.hud.think('Bramble, says the collar. And there is a key on it. She has a good nose. If something is hidden, she may find it.');
    g.save();
  }
  /** Bramble catches up, just behind Kael. */
  private bringDog(): void {
    const { player: p, world } = this.game, c = world.collision;
    for (const turn of [Math.PI, 2.4, -2.4, 1.6, -1.6]) for (const far of [2.6, 1.6]) {
      const x = p.x + Math.sin(p.yaw + turn) * far, z = p.z + Math.cos(p.yaw + turn) * far, y = c.groundAt(x, z, p.y, 0.6);
      if (!c.push(x, z, y, 0.3).hit && Math.abs(y - p.y) < 0.8) { this.dog.place(x, y, z, p.yaw); this.dogStuck = 0; return; }
    }
  }
  /** Before a fight, so that nobody is standing where the swords go. */
  clearTheWay(): void { if (!this.away && this.game.state.has('dog_friend') && this.dog.distanceTo(this.game.player.x, this.game.player.z) < 9) { this.bringDog(); this.dog.speed = 0; } }

  // --- Every frame -----------------------------------------------------------

  animate(dt: number): void {
    const p = this.game.player;
    for (const a of this.all) { const near = !this.away && Math.abs(a.y - p.y) < 14 && p.y > -3 && a.distanceTo(p.x, p.z) < 65; a.setVisible(near); if (near) a.update(dt); }
  }

  /** Only while exploring. */
  update(dt: number): void {
    if (this.away) return;
    const p = this.game.player; if (p.y < -3) { this.since.forEach((t, k) => this.since.set(k, t + dt)); return; }
    this.moveHens(dt); this.scatter(dt); if (this.game.leads) { this.moveDog(dt); this.moveEwe(dt); this.moveWalkers(dt); } this.speak(dt); this.listen(dt);
  }

  private moveDog(dt: number): void {
    const g = this.game, d = this.dog, p = g.player; if (!g.state.has('dog_friend')) return;
    this.growlWait -= dt;
    if (this.growlWait <= 0) {
      const near = g.story.patrols.find((q) => !q.alert && q.def.level === 'surface' && q.actors[0].distanceTo(p.x, p.z) < 24);
      if (near) { this.growlWait = 45; g.audio.play('growl'); g.hud.think(near.def.members[0] === 'kingsman' ? 'Bramble has stopped dead. Soldiers, close by.' : 'Bramble\'s hackles are up. The dead are close.'); }
    }
    const away = d.distanceTo(p.x, p.z), scent = this.scent();
    if (scent) {
      const left = d.walk(scent.at[0], scent.at[2], runSpeed(d.distanceTo(scent.at[0], scent.at[2])), dt, g.world.collision);
      this.dogStuck += dt;
      if (left < (scent.radius ?? 2) * 0.8 || this.dogStuck > 4) { d.speed = 0; d.resting = true; d.turn(Math.atan2(scent.at[0] - d.x, scent.at[2] - d.z), dt); if (this.sniffed !== scent.id) { this.sniffed = scent.id; g.audio.play('bark'); g.hud.think('Bramble has found something.'); } }
      return;
    }
    // She follows the way Kael came, so she goes round corners instead of into walls. If she still falls behind, she catches up out of sight.
    const last = this.trail[this.trail.length - 1];
    if (!last || Math.hypot(last[0] - p.x, last[1] - p.z) > 1) { this.trail.push([p.x, p.z]); if (this.trail.length > 30) this.trail.shift(); }
    this.dogStuck = away > 6 ? this.dogStuck + dt : 0;
    if (away > 22 || this.dogStuck > 4) { this.bringDog(); this.trail = []; return; }
    if (away > 2.6 || (away > 1.9 && d.speed > 0)) {
      const sees = (x: number, z: number) => g.world.collision.ray(d.x, d.y + 0.5, d.z, x, d.y + 0.5, z) === 1;
      const to = sees(p.x, p.z) ? [p.x, p.z] : [...this.trail].reverse().find(([x, z]) => sees(x, z)) ?? [p.x, p.z];
      d.walk(to[0], to[1], runSpeed(away), dt, g.world.collision);
    } else d.speed = 0;
  }
  /** The nearest secret that Kael has not found yet, if Bramble can smell it. */
  private scent(): InteractionDef | null {
    const g = this.game, p = g.player; let best: InteractionDef | null = null, near = 13;
    for (const i of INTERACTIONS) if (i.secret && Math.abs(i.at[1] - p.y) < 2) { const d = Math.hypot(i.at[0] - p.x, i.at[2] - p.z); if (d < near && g.story.available(i)) { near = d; best = i; } }
    if (!best && this.sniffed) this.sniffed = '';
    if (best && best.id !== this.lastScent) { this.dogStuck = 0; } this.lastScent = best?.id ?? '';
    return best;
  }
  private lastScent = '';

  private moveHens(dt: number): void {
    const { player: p, world, audio } = this.game;
    for (const h of this.hens) {
      const a = h.animal, d = a.distanceTo(p.x, p.z); if (d > 50) continue;
      if (d < 1.8) { h.to = [a.x + (a.x - p.x) / d * 2.4, a.z + (a.z - p.z) / d * 2.4]; if (h.wait > 0) audio.play('cluck'); h.wait = 0; }
      if ((h.wait -= dt) > 0) { a.speed = 0; continue; }
      if (a.walk(...h.to, d < 4 ? 2.6 : 0.7, dt, world.collision) < 0.15 || h.wait < -4) { h.wait = 1 + Math.random() * 4; const r = Math.random() * 6.28; h.to = [h.home[0] + Math.sin(r) * 1.6, h.home[1] + Math.cos(r) * 1.6]; if (Math.random() < 0.2 && d < 14) audio.play('cluck'); }
    }
  }

  /** Crows take off and deer bolt. Both come back once Kael has gone. */
  private scatter(dt: number): void {
    const { player: p, world, audio } = this.game; let flapped = false;
    const quiet = this.game.state.has('chapter_complete');
    for (const [list, reach, back] of [[this.crows, p.speed > 5 ? 9 : 5.5, 40], [this.deer, p.speed > 5 ? 30 : 20, 60]] as const) for (const b of list) {
      const a = b.animal, d = a.distanceTo(p.x, p.z), bird = a.kind === 'crow';
      if (!b.away) { if (d < reach) { b.away = 0.01; b.angle = Math.atan2(a.x - p.x, a.z - p.z) + (Math.random() - 0.5) * 0.9; if (bird) flapped = true; } continue; }
      b.away += dt;
      if (b.away < 7) {
        if (bird) { a.flying = true; a.place(a.x + Math.sin(b.angle) * dt * 7.5, a.y + dt * (2.2 + b.away * 0.8), a.z + Math.cos(b.angle) * dt * 7.5, b.angle); }
        else a.walk(a.x + Math.sin(b.angle) * 5, a.z + Math.cos(b.angle) * 5, 8.5, dt, world.collision);
      } else if (Math.hypot(b.home[0] - p.x, b.home[1] - p.z) > back && b.away > 45 && !(bird && quiet)) this.land(b);
      else a.place(b.home[0], -60, b.home[1]); // Out of sight until it is safe to return.
    }
    if (flapped) { audio.play('wings'); if (Math.random() < 0.6) audio.play('crow'); }
  }

  private moveEwe(dt: number): void {
    const { player: p, state, world, audio } = this.game, home = ANIMALS.ewe.home, e = this.ewe, d = e.distanceTo(p.x, p.z);
    if (!state.has('ewe_freed')) { if (d < 24 && Math.random() < dt / 5) audio.play('bleat'); return; }
    // She trots off towards home, and is simply there by the time anyone arrives.
    if (e.distanceTo(...home) > 3) { if (d > 28) this.placeEwe(); else e.walk(...home, 3.2, dt, world.collision); } else { e.speed = 0; if (d < 9 && Math.random() < dt / 14) audio.play('bleat'); }
  }

  private moveWalkers(dt: number): void {
    const g = this.game, p = g.player;
    for (const { id, actor } of g.story.people) {
      const spots = ROUTINES[id]?.find((r) => g.consequences.allowed(r.if))?.spots; if (!spots?.length) continue;
      const w = this.walkers.get(id) ?? { next: 1, wait: 3, stuck: 0 }; this.walkers.set(id, w);
      const away = actor.distanceTo(p.x, p.z);
      if (away < 7 || away > 60 || (w.wait -= dt) > 0) { actor.stand(); continue; }
      w.stuck += dt;
      if (actor.walk(...spots[w.next % spots.length], id === 'tam' ? 2.6 : 0.9, dt, g.world.collision) < 0.2 || w.stuck > 9) { w.next++; w.stuck = 0; w.wait = 2 + Math.random() * (id === 'tam' ? 3 : 9); actor.stand(); }
    }
  }

  private speak(dt: number): void {
    const g = this.game; if ((this.barkWait -= dt) > 0) return;
    for (const { id, name, actor } of g.story.people) {
      if (Math.abs(actor.y - g.player.y) > 2 || actor.distanceTo(g.player.x, g.player.z) > 7.5) continue;
      const line = BARKS.find((b, i) => b.who === id && !g.state.has(`bark_${id}_${i}`) && g.consequences.allowed(b.if)); if (!line) continue;
      g.state.set(`bark_${id}_${BARKS.indexOf(line)}`); g.hud.think(`${name}: ${line.text}`); this.barkWait = 30; return;
    }
    this.barkWait = 0.5;
  }

  private listen(dt: number): void {
    const g = this.game, possible = (a: Ambient) => !(a.once && g.state.has(`heard_${a.id}`)) && g.consequences.allowed(a.if);
    const happen = (a: Ambient) => { if (a.once) g.state.set(`heard_${a.id}`); g.audio.play(a.sound); if (a.thought) g.hud.think(a.thought); };
    for (const a of AMBIENT) if (a.after && possible(a)) {
      const first = this.since.get(a.id); if (first === undefined) this.since.set(a.id, g.clock.now);
      else if (g.clock.now - first > a.after) { happen(a); if (a.id === 'bell') this.crows.forEach((c) => { if (!c.away) { c.away = 0.01; c.angle = Math.random() * 6.28; } }); return; }
    }
    if ((this.ambientWait -= dt) > 0) return;
    this.ambientWait = 22 + Math.random() * 30;
    const list = AMBIENT.filter((a) => !a.after && possible(a)); if (list.length) happen(list.find((a) => a.once) ?? list[Math.floor(Math.random() * list.length)]);
  }
}

const at = ([x, z]: [number, number], y: number): [number, number, number] => [x, y, z];
/** The further behind, the faster she runs. */
const runSpeed = (distance: number): number => (distance > 7 ? 8.2 : distance > 3.6 ? 5 : 2.6);
