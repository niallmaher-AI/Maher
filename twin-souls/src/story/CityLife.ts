/**
 * What moves in Ostrey, apart from the fights: the cat, the water in the locks, the statues of the kings, the ropes in the
 * tower, and the hints that the swords give beside a puzzle. The rules of the puzzles are in CityPuzzles.ts, and the great
 * scenes are in CityFinale.ts.
 */
import { CITY_HINTS, CAT_HOME } from '../data/city';
import { controls } from '../game/Controls';
import type { Game } from '../game/Game';
import type { InteractionDef } from '../data/interactions';
import { Actor } from '../world/Actor';
import { Cat } from '../world/Cat';
import { HEARTH, ROPES, WHEELS } from '../world/City';
import { BARGE, CANAL, CISTERN, COURT, CX, deckAt, LANE, LODGING, STATUES, TOWER, waterAt, within } from '../world/CityShape';
import type { Restart } from './StartAgain';
import { bargeFloat, bargeFree, FACING, KINGS, KINGS_ANSWER, KINGS_START, kingsSolved, locksSolved, LOCKS_START, nextWheel, PLATES, pull, readKings, readMarks, readRung, RINGING, turnKing, turnWheel } from './CityPuzzles';

const WHEEL_NAMES = ['the sun wheel', 'the leaf wheel', 'the pump'], PLINTH_TOP = 1.31;
/** Offered beside the box in which the player types a name. */
const NAMES = ['Bishop', 'Smudge', 'Pepper'];
export const LONGEST_NAME = 20;
/** Takes out anything that could not be shown in a sentence. */
export const tidyName = (typed: string): string => typed.replace(/[{}<>\s]+/g, ' ').trim().slice(0, LONGEST_NAME).trim();

type Puzzle = keyof typeof CITY_HINTS;

interface Spot { x: number; z: number; yaw: number }
/** Seconds until the cat is under Kael's hand, and until he has finished. */
const COME = 0.7, STROKED = 3.9;

export class CityLife {
  cat: Cat | null = null;
  private kings: Actor[] = [];
  private hearth: ReturnType<Game['world']['atmosphere']['addFlame']> | null = null;
  /** The height of the water in each pound, and of the barge, as they are drawn. */
  private levels = [0, 0, 0];
  private bargeAt = deckAt(1);
  private well = 0;
  private trail: [number, number][] = [];
  private catStuck = 0;
  private sniffed = '';
  /** Where the cat is showing Kael to go, and for how much longer. */
  private guide: { x: number; z: number; left: number } | null = null;
  private told: Partial<Record<Puzzle, number>> = {};
  private bank: 'south' | 'north' = 'south';
  private mewIn = 4;
  private lookIn = 0;
  private renaming = false;
  /** Being stroked: where the cat and Kael were, and where she walks to, so as to be under his hand. */
  private petting: { time: number; stood: { x: number; z: number }; from: Spot; to: Spot } | null = null;
  /** Running from a fight: which way, and for how much longer she can still be seen. */
  private slipping: { x: number; z: number; left: number } | null = null;
  constructor(private readonly game: Game) {}
  /** Is Kael in Ostrey? The locks, the ropes and the statues are only there. */
  private get here(): boolean { return this.game.chapter === 3 || this.game.chapter === 9; }
  /** The puzzles, and the first time across the water, belong to Chapter Three. */
  private get first(): boolean { return this.game.chapter === 3; }
  /** The cat goes wherever Kael goes from Chapter Three on, also back to earlier places. */
  private get follows(): boolean { return this.game.state.data.chapter >= 3 && this.game.state.has('cat_with'); }
  private get marks() { return readMarks(this.game.state.data.flags.locks); }
  get catName(): string { return String(this.game.state.data.flags.cat_name ?? 'The cat'); }
  /** Is the cat walking with Kael? */
  get withKael(): boolean { return this.follows; }

  // --- Setting the scene ------------------------------------------------------

  reset(): void {
    controls.words.cat = this.catName; if (!this.here && !this.follows) { this.cat?.setVisible(false); return; }
    const g = this.game, s = g.state;
    if (!this.cat) { this.cat = new Cat(g.scene, ...CAT_HOME); g.world.atmosphere.castShadow(this.cat.meshes.filter((m) => m.name !== 'catWhisker')); }
    this.trail = []; this.catStuck = 0; this.sniffed = ''; this.guide = null; this.told = {}; this.mewIn = 3; this.renaming = false; this.petting = this.slipping = null; this.cat.scared = false;
    if (!this.here) { this.bringCat(); return; }
    this.setStatues(); if (g.chapter === 3) this.hideKing(3, false);
    this.bank = g.player.z > (CANAL.south + CANAL.north) / 2 ? 'north' : 'south';
    this.levels = this.marks.map(waterAt); this.bargeAt = this.bargeGoal; this.well = this.wellGoal; this.setWater();
    readKings(s.data.flags.kings).forEach((k, i) => this.kings[i].place(STATUES[i].x, PLINTH_TOP, STATUES[i].z, k * Math.PI / 2));
    this.placeCat();
  }
  /** The statues, and the fire in Kael's own hearth. They are made again if the city was taken down while Kael was somewhere else. */
  private setStatues(): void {
    const g = this.game, city = g.world.city; if (!city || (this.kings.length && !this.kings[0].model.root.isDisposed())) return;
    if (this.hearth) g.world.atmosphere.removeFlame(this.hearth);
    this.kings = STATUES.map((at) => { const a = g.story.person('king', at.x, PLINTH_TOP, at.z, 0); a.model.root.parent = city.root; return a; });
    this.hearth = g.world.atmosphere.addFlame(HEARTH[0], HEARTH[1], HEARTH[2], 0.55, city.root);
  }
  /** In Chapter Nine the last of the four gets down. */
  hideKing(i: number, gone: boolean): void { this.setStatues(); this.kings[i]?.model.root.setEnabled(!gone); }
  private placeCat(): void {
    const c = this.cat!, s = this.game.state; c.speed = 0;
    if (!s.has('cat_fate')) { c.place(CX + 28.4, -1.47, -19.66, 3.5); c.resting = true; }
    else if (s.has('cat_with')) this.bringCat();
    else { c.place(...CAT_HOME, 0.9); c.resting = true; }
    c.asleep = s.data.flags.cat_fate === 'saved' && !s.has('cat_with');
  }
  /** Out of the cistern and on to the quay, beside Kael. */
  landCat(): void { const p = this.game.player; this.cat!.place(p.x + 0.9, 0, p.z + 0.5, 2.6); this.cat!.resting = false; }

  // --- The cat ----------------------------------------------------------------

  /** Asks the player what the cat is called. */
  async nameCat(): Promise<void> {
    const g = this.game, had = g.state.data.flags.cat_name;
    const name = await g.dialogueUI.ask('What will you call the cat?', had ? String(had) : '', NAMES, tidyName, LONGEST_NAME);
    g.state.set('cat_name', name); controls.words.cat = name;
    await g.dialogue.run('cat_named'); g.save();
  }
  /** From a conversation: asked for once that conversation is over. */
  renameSoon(): void { this.renaming = true; }
  purr(): void { this.game.audio.play('purr'); }

  offers(): { x: number; y: number; z: number; radius: number; prompt: string; use: () => void; quiet: boolean }[] {
    const g = this.game, s = g.state, c = this.cat; if (!(this.here || this.follows) || !c || s.data.flags.cat_fate !== 'saved' || this.petting) return [];
    const talk = (id: string) => () => { void g.playScene(async () => { await g.dialogue.run(id); if (this.renaming || (s.has('cat_with') && !s.has('cat_name'))) { this.renaming = false; await this.nameCat(); } }).then(() => { if (!s.has('cat_with')) this.placeCat(); g.save(); }); }, at = { x: c.x, y: c.y, z: c.z };
    if (!s.has('cat_with')) return [{ ...at, radius: 1.8, prompt: s.has('cat_name') ? `Greet ${this.catName}` : 'Greet the cat', use: talk('cat_home'), quiet: false }];
    const home = this.here && within({ minX: LODGING.x - 4.5, maxX: LODGING.x + 4.5, minZ: LODGING.z - 4.2, maxZ: LODGING.z + 4.2 }, g.player.x, g.player.z);
    return [{ ...at, radius: 1.3, prompt: home ? `Settle ${this.catName}` : `Stroke ${this.catName}`, use: home ? talk('cat_wait') : () => this.stroke(), quiet: true }];
  }
  /** The cat comes and stands sideways in front of Kael, and he goes down on one knee. Walking away ends it. */
  private stroke(): void {
    if (this.petting) return;
    const g = this.game, p = g.player, c = this.cat!, yaw = Math.atan2(c.x - p.x, c.z - p.z), x = p.x + Math.sin(yaw) * 0.6, z = p.z + Math.cos(yaw) * 0.6, there = g.world.collision, clear = !there.push(x, z, p.y, 0.2).hit && Math.abs(there.groundAt(x, z, p.y, 0.6) - p.y) < 0.15;
    // Whichever side is the smaller turn for her.
    const side = Math.sin(c.yaw - yaw) >= 0 ? 1 : -1, from = { x: c.x, z: c.z, yaw: c.yaw };
    this.petting = { time: 0, stood: { x: p.x, z: p.z }, from, to: { ...(clear ? { x, z } : from), yaw: yaw + side * Math.PI / 2 } }; p.place(p.x, p.y, p.z, yaw); c.resting = false; c.stroke(0); this.purr(); this.catStuck = 0; g.kael.play('reach');
  }
  private strokeCat(dt: number): void {
    const g = this.game, p = g.player, c = this.cat!, now = this.petting!, before = now.time; now.time += dt; c.speed = 0; this.catStuck = 0;
    if (Math.hypot(p.x - now.stood.x, p.z - now.stood.z) > 0.08 || now.time > STROKED) { if (now.time <= STROKED) g.kael.clear(); c.stroke(0); this.petting = null; return; }
    if (before < COME) { const k = Math.min(1, now.time / COME), { from, to } = now; c.place(from.x + (to.x - from.x) * k, c.y, from.z + (to.z - from.z) * k); c.turn(to.yaw, dt * 1.3); } else c.turn(now.to.yaw, dt);
    if (before < 0.35 && now.time >= 0.35) g.kael.play('stroke');
    if (before < COME && now.time >= COME) c.stroke(STROKED - COME);
  }

  /** The cat catches up, just behind Kael. */
  private bringCat(farthest = 1.8): void {
    const { player: p, world } = this.game, c = world.collision;
    for (const far of [6, 4, 1.8, 1.1]) for (const turn of [Math.PI, 2.4, -2.4, 1.6, -1.6, 0]) {
      if (far > farthest) continue;
      const x = p.x + Math.sin(p.yaw + turn) * far, z = p.z + Math.cos(p.yaw + turn) * far, y = c.groundAt(x, z, p.y, 0.6);
      if (!c.push(x, z, y, 0.2).hit && Math.abs(y - p.y) < 0.7 && (far < 2 || c.ray(x, y + 0.35, z, p.x, p.y + 0.35, p.z) === 1)) { this.cat!.place(x, y, z, p.yaw); this.catStuck = 0; this.trail = []; return; }
    }
  }
  /** Before the first blow. The cat runs from the danger, is out of sight until the fight is over, and nothing can hurt it. */
  clearTheWay(danger?: { x: number; z: number }): void {
    if (!this.withKael) return;
    const c = this.cat!, p = this.game.player, ray = this.game.world.collision, from = danger ?? p; this.petting = null; c.stroke(0); c.speed = 0; this.catStuck = 99;
    // The longest clear way out, preferring those that lead away.
    let best = 0, way = 0; const away = Math.atan2(c.x - from.x, c.z - from.z);
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, room = ray.ray(c.x, c.y + 0.35, c.z, c.x + Math.sin(a) * 12, c.y + 0.35, c.z + Math.cos(a) * 12) * (1.3 + Math.cos(a - away)); if (room > best) { best = room; way = a; } }
    this.slipping = c.distanceTo(p.x, p.z) < 14 ? { x: c.x + Math.sin(way) * 12, z: c.z + Math.cos(way) * 12, left: 1.5 } : null; c.scared = true;
  }
  private slipAway(dt: number): void { const s = this.slipping!, c = this.cat!; if ((s.left -= dt) < 0 || c.walk(s.x, s.z, 7.6, dt, this.game.world.collision) < 0.5) { this.slipping = null; c.speed = 0; } }

  private moveCat(dt: number): void {
    const g = this.game, c = this.cat, p = g.player, collision = g.world.collision; if (!c || !g.state.has('cat_with')) return;
    if (this.catStuck > 90) { c.scared = false; this.slipping = null; this.bringCat(6); return; } // Back from wherever it hid.
    if (this.petting) { this.strokeCat(dt); return; }
    const away = c.distanceTo(p.x, p.z), find = this.scent();
    let to: { x: number; z: number } | null = null;
    if (this.guide && (this.guide.left -= dt) > 0) to = this.guide; else { this.guide = null; if (find) to = { x: find.at[0], z: find.at[2] }; }
    if (to && Math.hypot(to.x - p.x, to.z - p.z) < 24 && Math.abs(c.y - p.y) < 2) {
      const left = c.distanceTo(to.x, to.z); this.catStuck += dt;
      if (left > 0.9 && this.catStuck < 6) { c.walk(to.x, to.z, left > 5 ? 6 : 3.4, dt, collision); return; }
      c.speed = 0; c.resting = true; c.turn(Math.atan2(to.x - c.x, to.z - c.z), dt);
      if (find && !this.guide && this.sniffed !== find.id) { this.sniffed = find.id; g.audio.play('mew'); g.hud.think(`${this.catName} has found something, and is pretending not to have.`); }
      return;
    }
    const last = this.trail[this.trail.length - 1];
    if (!last || Math.hypot(last[0] - p.x, last[1] - p.z) > 0.8) { this.trail.push([p.x, p.z]); if (this.trail.length > 30) this.trail.shift(); }
    this.catStuck = away > 5 ? this.catStuck + dt : 0;
    if (away > 18 || this.catStuck > 3.5 || Math.abs(c.y - p.y) > 2.5) { if (p.grounded) this.bringCat(); return; }
    if (away > 2.1 || (away > 1.5 && c.speed > 0)) {
      const sees = (x: number, z: number) => collision.ray(c.x, c.y + 0.35, c.z, x, c.y + 0.35, z) === 1;
      const goal = sees(p.x, p.z) ? [p.x, p.z] : [...this.trail].reverse().find(([x, z]) => sees(x, z)) ?? [p.x, p.z];
      c.walk(goal[0], goal[1], away > 6 ? 8.4 : away > 3.4 ? 5.2 : p.speed > 0.5 ? 2.6 : 1.3, dt, collision);
    } else c.speed = 0;
  }
  /** The nearest hidden thing that Kael has not found, or the way behind the almshouse. */
  private scent(): InteractionDef | null {
    const g = this.game, p = g.player; let best: InteractionDef | null = null, near = 13;
    for (const i of g.story.interactions) if (i.secret && Math.abs(i.at[1] - p.y) < 2) { const d = Math.hypot(i.at[0] - p.x, i.at[2] - p.z); if (d < near && g.story.available(i)) { near = d; best = i; } }
    if (best?.id !== this.scented) { this.scented = best?.id; this.catStuck = 0; }
    return best;
  }
  private scented: string | undefined;

  /** The grating behind the almshouse, from the quay. The cat fits between the bars. Without it, the way round is through the square. */
  grating(): void {
    const g = this.game; if (!this.withKael) { g.hud.think('Barred, and the catch is on the inside. A person could not get through that. A smaller sort of person might.'); return; }
    void g.playScene(async () => {
      const c = this.cat!, x = LANE.minX + 2; g.hud.hush(); c.place(x, 0, LANE.minZ - 1); await g.clock.tween(1.1, (k) => { c.resting = false; c.place(x, 0, LANE.minZ - 1 + k * 2.4, 0); });
      await g.clock.wait(0.5); g.audio.play('knock'); await g.clock.wait(0.7); g.state.set('ch3_grating'); g.audio.play('stone'); await g.clock.wait(1.2);
      g.consequences.apply([{ xp: 20 }]); g.hud.think(`${this.catName} sat on the catch. I am choosing to believe that it was on purpose.`);
    }).then(() => g.save());
  }

  // --- The locks --------------------------------------------------------------

  private get bargeGoal(): number { return deckAt(bargeFloat(this.marks)); }
  private get wellGoal(): number { const fate = this.game.state.data.flags.cat_fate; return fate === 'saved' ? CISTERN.bed + 0.1 : fate === 'lost' ? -0.12 : this.game.state.has('cat_pressed') ? -1.8 : -2.3; }
  turnWheel(wheel: number): void {
    const g = this.game, before = this.marks, after = turnWheel(before, wheel); g.kael.play('reach');
    if (!after) { g.audio.play('knock'); g.hud.think(wheel === 2 ? (before[2] === 0 ? 'The pump sucks air. The lower pound is dry.' : 'The pump turns, and stops. The upper pound is full, and has nowhere to put it.') : `Nothing comes through. ${wheel === 0 ? 'The upper pound is dry' : before[1] === 0 ? 'The middle pound is dry' : 'The lower pound is full'}.`); return; }
    g.state.set('locks', after.join()); g.audio.play('stone');
    if (!bargeFree(before) && bargeFree(after)) g.audio.play('knock');
    if (locksSolved(after)) { g.state.set('ch3_level'); g.audio.play('light'); g.hud.think('The chain has come off its ring, and the deck is level with the stones. I can walk across.'); g.save(); return; }
    const said = `Upper ${after[0]}, middle ${after[1]}, lower ${after[2]}.`;
    g.hud.think(bargeFree(after) ? (bargeFree(before) ? `${said} She is free, but not level.` : `${said} The lower pound is dry, and the barge has come free of her chain.`) : after[1] >= 2 ? `${said} The barge is pulling at her chain. It is holding her down.` : said);
    g.again.turned('locks'); g.saveSoon();
  }
  private setWater(): void {
    const city = this.game.world.city!; city.pounds.forEach((m, i) => { m.position.y = this.levels[i]; }); city.barge.node.position.y = this.bargeAt; city.barge.deck.y0 = city.barge.deck.y1 = this.bargeAt;
    city.cistern.water.position.y = this.well; city.cistern.box.setEnabled(!this.game.state.has('cat_fate'));
  }

  // --- The ropes and the kings --------------------------------------------------

  pullRope(rope: number): void {
    const g = this.game, node = g.world.city!.ropes[rope], r = pull(readRung(g.state.data.flags.rung), rope); g.kael.play('reach');
    void g.clock.tween(1.1, (k) => { node.position.y = -Math.sin(k * Math.PI) * 0.55; }); g.audio.play(r.right ? 'bell' : 'knock'); g.state.set('rung', r.rung.join());
    if (r.done) { g.state.set('ch3_ropes'); g.audio.play('stone'); g.hud.think('Four bells, one after another, over an empty city. And behind me the little door has opened.'); g.save(); }
    else if (!r.right) g.hud.think(`The ${PLATES[rope]} bell gives a flat, cracked sound, and the others stop dead. That was not the order.`);
    else g.hud.think(`The ${PLATES[rope]} bell. ${['', 'Clean. That is one.', 'And another. Two.', 'Three.'][r.rung.length]}`);
  }
  turnKing(i: number): void {
    const g = this.game, kings = turnKing(readKings(g.state.data.flags.kings), i); g.state.set('kings', kings.join()); g.kael.play('reach'); g.audio.play('stone');
    if (kingsSolved(kings)) { g.state.set('ch3_kings'); g.camera.bump(0.2); g.audio.play('horn'); g.hud.think('Something very heavy has let go, behind the wall. The palace is open.'); g.save(); }
    else { g.hud.think(`${KINGS[i]} looks ${FACING[kings[i]]}.`); g.again.turned('kings'); g.saveSoon(); }
  }

  // --- Hints ------------------------------------------------------------------

  /** Which puzzle Kael is standing beside, if it is not solved. */
  private get puzzle(): Puzzle | null {
    const { player: p, state: s } = this.game; if (!this.first || s.data.visiting || p.y > 6) return null;
    if (s.has('ch3_canal') && !s.has('ch3_level') && p.z > -27 && p.z < CANAL.south + 1 && Math.abs(p.x - CX - 4) < 19) return 'locks';
    if (s.has('ch3_wardens') && !s.has('ch3_ropes') && within(TOWER, p.x, p.z)) return 'ropes';
    if (s.has('ch3_bell') && !s.has('ch3_kings') && within(COURT, p.x, p.z)) return 'kings';
    return null;
  }
  /** Puts the water or the statues back as they were. See StartAgain.ts. The ropes do it by themselves after a wrong one. */
  get restart(): Restart {
    const s = this.game.state, id = this.puzzle;
    if (id === 'locks' && this.marks.join() !== LOCKS_START.join()) return () => s.set('locks', LOCKS_START.join());
    if (id === 'kings' && readKings(s.data.flags.kings).join() !== KINGS_START.join()) return () => s.set('kings', KINGS_START.join());
    return null;
  }
  /** Called when Kael listens to the swords. A small hint, then a plainer one, then the next thing to do. The cat saves him the first, and walks to the last. */
  hint(): string | null {
    const id = this.puzzle; if (!id) return null;
    const step = this.game.again.isLost(id) ? 2 : this.told[id] ?? (this.withKael ? 1 : 0), next = this.nextStep(id); this.told[id] = Math.min(2, step + 1);
    if (this.withKael && step >= 1) { this.guide = { x: next.x, z: next.z, left: 14 }; this.catStuck = 0; }
    return step === 0 ? CITY_HINTS[id].small : step === 1 ? CITY_HINTS[id].plain : next.text;
  }
  /** For the puzzles of later chapters: the cat goes there and sits down. */
  showTheWay(x: number, z: number): void { this.guide = { x, z, left: 14 }; this.catStuck = 0; }
  private nextStep(id: Puzzle): { x: number; z: number; text: string } {
    const f = this.game.state.data.flags;
    if (id === 'locks') { const w = Math.max(0, nextWheel(this.marks)); return { x: WHEELS[w][0] + 0.9, z: WHEELS[w][1] - 1, text: `Umbra: "Turn ${WHEEL_NAMES[w]} once. Then ask me again, if you must."` }; }
    if (id === 'ropes') { const r = RINGING[readRung(f.rung).length]; return { x: ROPES[r][0] + 0.8, z: ROPES[r][1], text: `Umbra: "The ${PLATES[r]}. That one, there."` }; }
    const now = readKings(f.kings), i = Math.max(0, now.findIndex((k, n) => k !== KINGS_ANSWER[n])); return { x: STATUES[i].x + (STATUES[i].x < CX ? 1.6 : -1.6), z: STATUES[i].z - 1.6, text: `Umbra: "Turn ${KINGS[i]} until the statue looks ${FACING[KINGS_ANSWER[i]]}."` };
  }

  // --- Every frame --------------------------------------------------------------

  /** Only while exploring. */
  update(dt: number): void {
    if (this.here || this.follows) this.moveCat(dt); if (!this.here) return;
    const g = this.game, p = g.player, s = g.state;
    if (this.first && !s.has('cat_fate') && this.cat!.distanceTo(p.x, p.z) < 26 && (this.mewIn -= dt) < 0) { this.mewIn = 5 + Math.random() * 5; g.audio.play('mew'); }
    if (p.grounded && p.y > -0.4) { if (p.z < CANAL.south) this.bank = 'south'; else if (p.z > CANAL.north) { this.bank = 'north'; if (this.first && !s.has('ch3_crossed')) { s.set('ch3_crossed'); g.hud.think('Across. And there is a light in one of the windows on the square.'); g.save(); } } }
    this.outOfTheWater();
    if ((this.lookIn -= dt) < 0) { this.lookIn = 1; if (s.has('home_roof') && s.has('home_door') && s.has('home_hearth') && !s.has('home_done')) void g.playScene(() => g.dialogue.run('home_done')).then(() => g.save()); }
  }
  /** Falling in costs a little health and nothing else. On to the low barge it costs nothing. */
  private outOfTheWater(): void {
    const g = this.game, p = g.player, canal = p.z > CANAL.south && p.z < CANAL.north, wet = p.y < -2.4;
    if (within(CISTERN, p.x, p.z) && p.y < -1.2) { p.place(CX + 27, 0, CISTERN.minZ - 2.2, 0); g.camera.snap(); return; }
    if (!canal || !(wet || (p.grounded && p.y < -0.5))) return;
    if (wet) { g.stats.damage(Math.min(6, g.stats.health - 1)); g.hud.hurt(); g.audio.play('hurt'); }
    p.place(Math.max(CX - 44, Math.min(CX + 44, p.x < BARGE.minX ? p.x : p.x + 2)), 0, this.bank === 'south' ? CANAL.south - 1.6 : CANAL.north + 1.6, this.bank === 'south' ? 0 : Math.PI); g.camera.snap();
    g.hud.think(wet ? 'Cold, and deeper than it looks. There are steps in the wall, luckily for me.' : 'Too low. I would never get up the other side. The barge has to be level with the quay.');
  }

  /** In every mode. */
  animate(dt: number): void {
    if (!this.cat || !(this.here || this.follows)) return;
    if (this.here) this.moveThings(dt);
    const g = this.game, s = g.state, p = g.player, fate = s.data.flags.cat_fate;
    const fighting = s.mode === 'combat' || this.catStuck > 90, seen = fate !== 'lost' && !(fighting && s.has('cat_with') && !this.slipping) && !g.cinema.playing && this.cat.distanceTo(p.x, p.z) < 60 && Math.abs(this.cat.y - p.y) < 8;
    if (this.slipping && !g.cinema.playing) this.slipAway(dt);
    this.cat.watching = s.mode === 'dialogue' || p.speed < 0.5 ? { x: p.x, y: p.y + 1.6, z: p.z } : null;
    this.cat.setVisible(seen); if (seen) { this.cat.update(dt); const eye = g.scene.activeCamera!.globalPosition; this.cat.groom(Math.hypot(eye.x - this.cat.x, eye.y - this.cat.y, eye.z - this.cat.z)); }
  }
  /** The water, the barge, the statues and the fire in Kael's own hearth. */
  private moveThings(dt: number): void {
    const s = this.game.state, ease = 1 - Math.exp(-dt * 0.9);
    this.levels = this.marks.map((m, i) => this.levels[i] + (waterAt(m) - this.levels[i]) * ease); this.bargeAt += (this.bargeGoal - this.bargeAt) * ease; if (Math.abs(this.bargeGoal - this.bargeAt) < 0.03) this.bargeAt = this.bargeGoal;
    this.well += (this.wellGoal - this.well) * ease; this.setWater();
    readKings(s.data.flags.kings).forEach((k, i) => { const a = this.kings[i], turn = Math.atan2(Math.sin(k * Math.PI / 2 - a.yaw), Math.cos(k * Math.PI / 2 - a.yaw)); if (Math.abs(turn) > 0.002) a.place(a.x, a.y, a.z, a.yaw + turn * (1 - Math.exp(-dt * 2.2))); });
    const lit = s.has('home_hearth'); if (this.hearth) { this.hearth.mesh.isVisible = lit; if (this.hearth.light) this.hearth.light.enabled = lit; }
  }
}
export { KINGS_START, LOCKS_START };
