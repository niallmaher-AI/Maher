/**
 * One shared game, as the server sees it. It decides everything that happened: the browsers only ask.
 *
 * It knows nothing about networks. HillRoom.ts brings messages in and carries the answers out, so all of this can be tested
 * in a moment without a browser or a connection.
 *
 * Nobody is ever thrown out of the story by a lost connection. While one player is away, the place, the record and a fight
 * in progress all stay exactly as they were. When they come back, they are told where things stand.
 */
import type { Grade } from '../../data/balance';
import { BEACON, BEAM, HEAPS, HILL, HORN, KEEPER, RUNES, STONES } from '../HillShape';
import type { Ask, Pose, Saved, Tell } from '../Messages';
import { DuoFight, type Choice, type FightEvent, type Who } from '../rules/DuoFight';
import { assault, FIRE } from '../rules/Night';
import { again, answer, HOLD, newRecord, readRecord, survived, takeSide, type Rec, type Request } from '../rules/Record';
import { refuses } from './Ground';

/** What the session needs from the world outside it. */
export interface Outside {
  tell(who: Who, m: Tell): void;
  /** Something that both screens show has changed. */
  changed(): void;
  /** `milestone` also keeps the save before this one. */
  save(saved: Saved, milestone: boolean): void;
  /** Milliseconds. */
  now(): number;
  random(): number;
}
export interface Seat { here: boolean; ready: boolean; paused: boolean; pose: Pose | null; /** Rises with every pose. */ step: number; /** The number of the last request carried out. */ asked: number }
const empty = (): Seat => ({ here: false, ready: false, paused: false, pose: null, step: 0, asked: 0 });

interface Fight {
  run: DuoFight; words: string;
  /** Null while the two are choosing. */
  playing: { turn: ReturnType<DuoFight['play']>; n: number; e: FightEvent; done: [boolean, boolean]; grades: [Grade | undefined, Grade | undefined]; since: number } | null;
  choices: [Choice | null, Choice | null]; n: number;
}
/** How far from something a player may stand and still use it, in metres. A little more than the browser allows, for a slow line. */
const REACH = 5, BUILD_REACH = 10;
/** After this long an event counts as shown, so that a tab in the background cannot hold up the fight for ever. */
const PATIENCE = 20_000;
const both: Who[] = [0, 1], other = (w: Who): Who => (w === 0 ? 1 : 0);

export class Session {
  rec: Rec;
  savedAt: number;
  readonly seats: [Seat, Seat] = [empty(), empty()];
  private fight: Fight | null = null;
  private heldSince = 0;
  private burnt = 0;
  private lastTick: number;

  constructor(private readonly out: Outside, saved: Saved | null) {
    this.rec = saved?.rec ?? newRecord(1 + Math.floor(out.random() * 1e6)); this.savedAt = saved?.at ?? 0; this.lastTick = out.now();
  }

  /** Both have chosen their heroes, and are here. */
  private get begun(): boolean { return this.seats.every((s) => s.here && s.ready); }
  /** The game goes on. Otherwise it stands still for both, and nothing is lost. */
  get playing(): boolean { return this.begun && !this.seats.some((s) => s.paused); }
  get fighting(): boolean { return this.fight !== null; }

  // --- Coming and going ----------------------------------------------------------

  /** `known`: the same browser tab as before, which keeps its hero and carries on. */
  join(who: Who, known: boolean): void {
    if (!known) this.seats[who] = empty();
    this.seats[who].here = true; this.seats[who].paused = false; this.out.changed(); this.resume(who);
  }
  leave(who: Who): void { this.seats[who].here = this.seats[who].paused = false; if (this.rec.hands) this.rec = { ...this.rec, hands: null }; this.out.changed(); }

  /** Tells somebody who has come back what is going on, and lets a waiting fight go on. */
  private resume(who: Who): void {
    const f = this.fight; if (!f || !this.seats[who].ready) return;
    this.out.tell(who, { t: 'fight', view: f.run.view, words: '', again: true });
    if (f.playing) { f.playing.done[who] = false; f.playing.since = this.out.now(); this.out.tell(who, { t: 'play', n: f.playing.n, e: f.playing.e }); }
    else this.out.tell(who, { t: 'choose', view: f.run.view, friend: f.choices[other(who)] });
  }

  // --- What the browsers say -----------------------------------------------------

  hear(who: Who, m: Ask, host = false): void {
    const seat = this.seats[who];
    switch (m?.t) {
      case 'side': if ((m.side === 'flame' || m.side === 'shade') && !seat.ready && !this.seats[other(who)].ready) this.put(takeSide(this.rec, who, m.side)); return;
      case 'ready': if (!seat.ready) { seat.ready = true; this.out.changed(); this.resume(who); } return;
      case 'pause': if (seat.ready && seat.paused !== !!m.on) { seat.paused = !!m.on; const p = this.fight?.playing; if (p) p.since = this.out.now(); this.heldSince = this.out.now(); this.out.changed(); this.goOn(); } return;
      case 'create': if (host && !this.begun) { this.fight = null; this.seats.forEach((s) => { s.ready = false; }); this.put({ ...newRecord(1 + Math.floor(this.out.random() * 1e6)), sides: this.rec.sides }, true); } return;
      case 'offer': this.offered(m.saved); return;
      case 'pose': if (goodPose(m.p)) { const { x, y, z, yaw, speed } = m.p; seat.pose = { x, y, z, yaw, speed, climbing: !!m.p.climbing, sneaking: !!m.p.sneaking }; seat.step++; this.out.changed(); } return;
      case 'act': if (['jump', 'dash', 'reach', 'attack'].includes(m.a)) this.out.tell(other(who), { t: 'act', who, a: m.a }); return;
      case 'point': if ([m.x, m.y, m.z].every(Number.isFinite)) for (const w of both) this.out.tell(w, { t: 'point', who, x: m.x, y: m.y, z: m.z }); return;
      case 'ask': this.ask(who, m.id, m.r); return;
      case 'choice': this.choose(who, m.round, m.c); return;
      case 'done': this.done(who, m.n, m.grade); return;
    }
  }

  /** Lets go of everything that is unsaved in favour of a newer copy from a browser. Only when the server has nothing of its own. */
  private offered(saved: Saved): void {
    const rec = readRecord(saved?.rec); if (this.savedAt || !rec || this.seats.some((s) => s.ready)) return;
    this.put({ ...rec, sides: this.rec.sides, energy: this.rec.sides[0] === rec.sides[0] ? rec.energy : [rec.energy[1], rec.energy[0]] }, true);
  }

  private ask(who: Who, id: number, r: Request): void {
    const seat = this.seats[who]; if (!Number.isFinite(id) || id <= seat.asked || !r || typeof r !== 'object') return;
    seat.asked = id; if (!this.playing && r.t !== 'me') return;
    const far = this.tooFar(seat.pose, r); if (far) { this.out.tell(who, { t: 'tell', text: 'Too far away' }); return; }
    const before = this.rec, a = answer(before, who, r, (piece, remove) => refuses(before, this.seats.map((s) => s.pose), piece, remove), this.out.random); if (!a) return;
    if (a.tell) this.out.tell(who, { t: 'tell', text: a.tell }); if (!a.ok) return;
    if (a.rec.hands && a.rec.hands !== before.hands) this.heldSince = this.out.now();
    this.put(a.rec, !!a.done || a.rec.phase !== before.phase || a.rec.decided !== before.decided); if (a.all) for (const w of both) this.out.tell(w, { t: 'tell', text: a.all });
    if (a.done === 'horn') this.begin();
  }
  /** The browser offers only what is in reach. This makes sure of it, in case a message is late or the page has been tampered with. */
  private tooFar(p: Pose | null, r: Request): boolean {
    const from = (at: { x: number; z: number } | undefined, reach = REACH) => !at || !p || Math.hypot(at.x - p.x, at.z - p.z) > reach;
    switch (r.t) {
      case 'gather': return from(HEAPS.find((h) => h.id === r.id));
      case 'turn': return from(STONES[r.stone]);
      case 'feed': return from(BEACON);
      case 'talk': return from(KEEPER);
      case 'place': case 'remove': return !Array.isArray(r.piece) || from({ x: r.piece[1], z: r.piece[2] }, BUILD_REACH);
      case 'together': return r.what !== 'again' && (r.what === 'bridge' ? RUNES.every((x) => from(x)) : from({ beam: BEAM, light: BEACON, horn: HORN }[r.what]));
      default: return false;
    }
  }

  private put(rec: Rec, milestone = false): void { this.rec = rec; this.keep(milestone); this.out.changed(); }
  private keep(milestone: boolean): void { this.savedAt = this.out.now(); this.out.save({ at: this.savedAt, rec: this.rec }, milestone); }

  // --- The fight -----------------------------------------------------------------

  private begin(): void {
    const { rec } = this, a = assault(rec.built, rec.wave + 1, rec.decided.wounded === 'road');
    const run = new DuoFight({ wave: rec.wave + 1, foes: a.foes, foeHealth: a.health, sides: rec.sides, difficulty: rec.difficulty, energy: rec.energy, fuel: rec.fuel, timber: rec.bag.timber, minded: rec.decided.wounded === 'stay' }, this.out.random);
    this.fight = { run, words: a.words, playing: null, choices: [null, null], n: 0 };
    for (const w of both) { this.out.tell(w, { t: 'fight', view: run.view, words: a.words, again: false }); this.out.tell(w, { t: 'choose', view: run.view, friend: null }); }
  }
  private choose(who: Who, round: number, c: Choice): void {
    const f = this.fight; if (!f || f.playing || round !== f.run.round || !c || typeof c.action !== 'string' || !Number.isInteger(c.foe)) return;
    f.choices[who] = { action: c.action, foe: c.foe }; this.out.tell(other(who), { t: 'chose', round, c: f.choices[who]! }); this.goOn();
  }
  private done(who: Who, n: number, grade?: Grade): void {
    const p = this.fight?.playing; if (!p || p.n !== n || p.done[who]) return;
    p.done[who] = true; p.grades[who] = grade === 'perfect' || grade === 'good' || grade === 'ordinary' ? grade : undefined; this.goOn();
  }
  /** Moves the fight on as far as it can go. It stands still while somebody is away. */
  private goOn(): void {
    const f = this.fight; if (!f || !this.playing) return;
    if (!f.playing) {
      const fallen = both.map((w) => f.run.health[w] <= 0); if (!both.every((w) => f.choices[w] || fallen[w])) return;
      const nothing: Choice = { action: 'strike', foe: 0 }; this.step(f, f.run.play([f.choices[0] ?? nothing, f.choices[1] ?? nothing]), undefined);
    } else if (f.playing.done.every(Boolean)) this.step(f, f.playing.turn, f.playing.grades);
  }
  private step(f: Fight, turn: ReturnType<DuoFight['play']>, grades: [Grade | undefined, Grade | undefined] | undefined): void {
    const s = grades ? turn.next(grades) : turn.next();
    if (!s.done) { f.playing = { turn, n: ++f.n, e: s.value, done: [false, false], grades: [undefined, undefined], since: this.out.now() }; for (const w of both) this.out.tell(w, { t: 'play', n: f.n, e: s.value }); return; }
    f.playing = null; f.choices = [null, null];
    if (f.run.outcome === 'ongoing') { for (const w of both) this.out.tell(w, { t: 'choose', view: f.run.view, friend: null }); return; }
    const { outcome } = f.run; this.fight = null;
    if (outcome === 'won') { const { rec, broken } = survived(this.rec, { energy: f.run.energy, fuel: f.run.fuel, timber: f.run.timber }); this.put(rec, true); this.end(outcome, rec.phase === 'dawn' ? '' : broken.length ? 'They have broken part of the wall. Look at the gaps before you sound the horn again.' : 'The wall has held.'); }
    else { this.put(again(this.rec, true), true); this.end(outcome, 'You wake beside the fire. Somebody has built it up again. The same dead are still out there.'); }
  }
  private end(outcome: 'won' | 'lost' | 'ongoing', words: string): void { for (const w of both) { this.out.tell(w, { t: 'fightEnd', outcome }); if (words) this.out.tell(w, { t: 'tell', text: words }); } }

  // --- Time ------------------------------------------------------------------------

  /** Called a few times a second. */
  tick(): void {
    const now = this.out.now(), dt = Math.min(2, (now - this.lastTick) / 1000); this.lastTick = now; if (!this.playing) return;
    if (this.rec.hands && now - this.heldSince > HOLD * 1000) { this.rec = { ...this.rec, hands: null }; this.out.changed(); }
    const p = this.fight?.playing; if (p && now - p.since > PATIENCE) { p.done = [true, true]; this.goOn(); }
    // Between waves the fire burns down slowly, but never below its embers. Nobody has to hurry.
    if (this.rec.phase === 'prepare' && this.rec.fuel > FIRE.embers) { this.burnt += dt / (FIRE.secondsPerPoint * (this.rec.decided.wounded === 'stay' ? 2 : 1)); if (this.burnt >= 1) { this.burnt--; this.rec = { ...this.rec, fuel: Math.max(FIRE.embers, this.rec.fuel - 1) }; this.out.changed(); } }
  }
}
const goodPose = (p: Pose | undefined): p is Pose => !!p && [p.x, p.y, p.z, p.yaw, p.speed].every(Number.isFinite) && p.x > HILL.minX - 2 && p.x < HILL.maxX + 2 && p.z > HILL.minZ - 2 && p.z < HILL.maxZ + 2 && Math.abs(p.y) < 60;
