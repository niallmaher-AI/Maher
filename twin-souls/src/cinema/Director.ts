/**
 * Films the great moments of the story while the player reads them. What is filmed, and with what light and music, is in
 * data/scenes.ts; where a camera can stand is worked out in Shots.ts; this file puts the two together, once a frame.
 *
 * DialogueManager tells it when a conversation begins, when a line appears, and when it is over. It only ever moves the camera
 * and the light. It never changes a flag, moves a person or answers for the player, so a scene that is skipped leaves the
 * world exactly as a scene that is watched. For deaths of bosses, which are timed films without reading, see Cinema.ts.
 */
import { Color3, Vector3 } from '@babylonjs/core';
import { ARRIVALS, SCENES, type Direction, type LineShot, type Opening } from '../data/scenes';
import { CHAPTERS } from '../data/chapters';
import { controls } from '../game/Controls';
import type { Game } from '../game/Game';
import type { Chapter } from '../game/GameState';
import type { CharacterModel } from '../player/CharacterModel';
import { el, keycap } from '../ui/dom';
import type { Actor } from '../world/Actor';
import type { LightSource } from '../world/Atmosphere';
import { FACE_LIGHT } from '../world/Mood';
import { smooth } from './Film';
import { behind, between, both, creep, face, settle, type Move, type Point, type Sight, type Subject, type View } from './Shots';

type Who = Actor | 'kael';
interface Take {
  /** What it shows, so that two lines with the same picture are one long picture. */
  of: string; view: View; move: Move; seconds: number;
  /** Somebody who is followed if they move, and where they were at the start. */
  who: Who | null; from: Point | null; lit: boolean;
  /** For a journey between two places. */
  to?: { eye: Point; look: Point };
}
interface Running { id: string; plan: Direction; take: Take | null; story: object | null; visits: Map<string, number>; side: number; following: Point }

const point = ([x, y, z]: readonly [number, number, number]): Point => ({ x, y, z });
const vector = (p: Point): Vector3 => new Vector3(p.x, p.y, p.z);

export class Director {
  private now: Running | null = null;
  private opening: { plan: Opening; time: number; free: boolean; at: Point; done: () => void; over: Promise<void> } | null = null;
  private lamp: LightSource | null = null;
  private readonly root = el('div', { class: 'directed' });
  private readonly word = el('small'); private readonly name = el('b');
  /** For players who ask their computer for less movement: pictures change, but the camera stands still. */
  private readonly calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  constructor(private readonly game: Game, layer: HTMLElement) {
    this.root.append(el('div', { class: 'film-bar' }), el('p', { class: 'chapter-name' }, this.word, this.name), el('div', { class: 'film-bar low' }), el('button', { class: 'film-skip', onclick: () => this.endOpening() }, keycap('talkSkip'), 'Skip'));
    layer.prepend(this.root); // Behind the conversation, which must always be readable.
    window.addEventListener('keydown', (e) => {
      const o = this.opening; if (!o || e.repeat || game.state.mode === 'paused') return;
      if (o.free || controls.matches('talkSkip', e.code) || controls.matches('interact', e.code) || ['Space', 'Enter'].includes(e.code)) this.endOpening();
    });
    window.addEventListener('mousedown', () => { if (this.opening?.free) this.endOpening(); });
  }

  /** Is the camera in the director's hands? */
  get filming(): boolean { return !!this.now?.take || !!this.opening; }
  /** Is a conversation waiting for the first picture of its chapter? */
  get opens(): boolean { return !!this.opening && !this.opening.free; }
  /** Whoever the scene's own list says is speaking, for those whose names the game does not know. */
  speaker(who: string | undefined): Actor | null { const now = this.now; if (!who || !now) return null; const id = now.plan.cast?.[who]; return id ? this.person(id) : this.game.story.people.find((p) => p.name === who)?.actor ?? null; }
  /** `guard#1` is the second of those whom the story calls `guard`. */
  private person(id: string): Actor | null { const [name, n = '0'] = id.split('#'); return this.game.story.people.filter((p) => p.id === name)[Number(n)]?.actor ?? null; }

  // --- The first picture of a chapter ----------------------------------------------------------

  /** Shows the first picture of a chapter that begins with the player free to walk. Any key, and it is gone. */
  arrive(chapter: Chapter): void { const plan = ARRIVALS[chapter]; if (plan) this.safely(() => this.open(plan, true)); }
  /** The first picture of a chapter that begins with a conversation. Call it while the screen is dark; the conversation waits for it. */
  title(id: string): void { const plan = SCENES[id]?.title; if (plan) this.safely(() => this.open(plan, false)); }
  private open(plan: Opening, free: boolean): void {
    this.endOpening(); const p = this.game.player; let done!: () => void; const over = new Promise<void>((r) => { done = r; });
    this.opening = { plan, time: 0, free, at: { x: p.x, y: p.y, z: p.z }, done, over };
    const { word, title } = CHAPTERS[plan.chapter]; this.word.textContent = `Chapter ${word}`; this.name.textContent = title; this.root.className = `directed on opening${free ? ' free' : ''}`; this.showOpening();
  }
  private showOpening(): void {
    const { plan, time } = this.opening!, k = this.calm ? 1 : smooth(Math.min(1, time / plan.seconds)), eye = between(point(plan.eye), point(plan.to), k), look = between(point(plan.look), point(plan.toLook), k);
    this.game.camera.view({ position: vector(eye), target: vector(look), lens: plan.lens ?? 0.8 });
  }
  private endOpening(glide = false): void {
    const o = this.opening; if (!o) return; this.opening = null; this.root.className = this.now ? 'directed on' : 'directed';
    if (glide) this.game.camera.rest(vector(point(o.plan.to)), vector(point(o.plan.toLook)), o.plan.lens ?? 0.8); this.game.camera.view(null); o.done();
  }

  // --- A conversation ------------------------------------------------------------------------------

  /** Called before the first line. It waits for the first picture of the chapter, if that is still on the screen. */
  async begin(id: string): Promise<void> {
    const plan = SCENES[id]; if (!plan) return; const { game: g } = this;
    this.safely(() => {
      this.now = { id, plan, take: null, story: g.camera.framed, visits: new Map(), side: 1, following: { x: 0, y: 0, z: 0 } };
      g.world.atmosphere.mood = plan.mood ?? null; g.audio.moment(plan.music ?? null);
      const other = this.other(); if (other) this.now.side = this.sideOf(other);
    });
    if (this.opening) await this.opening.over; if (this.now?.id === id) this.root.className = 'directed on';
  }
  /** Called as each line appears, after whatever it makes happen. */
  line(node: string, who: string | undefined): void { this.safely(() => this.film(node, who)); }
  private film(node: string, who: string | undefined): void {
    const now = this.now; if (!now) return; const actor = this.speaker(who) ?? this.game.voice(who), wanted = now.plan.lines?.[node];
    now.story = this.game.camera.framed;
    if (wanted) this.show(wanted, actor); else if (actor) this.showFace(actor); else if (!who || who === 'Inscription') this.showSet(); else this.showFace('kael');
  }
  end(): void { this.safely(() => this.finish()); }
  private finish(): void {
    const now = this.now; if (!now) return; this.now = null; const { camera, world, audio } = this.game;
    if (now.take) { const v = this.current(now, now.take); camera.rest(vector(v.eye), vector(v.look), v.lens); camera.view(null); }
    if (this.lamp) { world.atmosphere.removeLight(this.lamp); this.lamp = null; }
    world.atmosphere.mood = null; audio.moment(null); this.root.className = 'directed';
  }
  /** Drops everything, because another game is being loaded. */
  clear(): void { if (this.opening) this.opening.done = () => {}; this.endOpening(); this.end(); } // A conversation that waits for the first picture belongs to the old game, and must not begin in the new one.
  /** A picture is never worth more than the game. If filming fails, the scene goes on without it, and the camera returns to Kael. */
  private safely(work: () => void): void {
    try { work(); } catch (problem) {
      console.error('A scene could not be filmed, so the game goes on without the pictures.', problem);
      const { camera, world, audio } = this.game, o = this.opening; this.now = this.opening = null; if (this.lamp) { world.atmosphere.removeLight(this.lamp); this.lamp = null; }
      camera.view(null); world.atmosphere.mood = null; audio.moment(null); this.root.className = 'directed'; o?.done();
    }
  }

  update(dt: number): void { this.safely(() => this.advance(dt)); }
  private advance(dt: number): void {
    const g = this.game, o = this.opening;
    if (o) {
      o.time += dt; const p = g.player, stick = g.input.stick;
      if (o.free && (g.state.mode !== 'explore' || Math.hypot(p.x - o.at.x, p.z - o.at.z) > 0.6 || Math.hypot(stick.x, stick.y) > 0.1)) this.endOpening(); else if (o.time >= o.plan.seconds) this.endOpening(!this.calm && o.free); else this.showOpening();
      return;
    }
    const now = this.now; if (!now?.take) return;
    // Whatever the story sets up in the middle of a line is meant to be seen at once.
    if (g.camera.framed !== now.story) { now.story = g.camera.framed; if (now.story) { now.take.of = ''; this.showSet(true); } }
    const take = now.take; take.seconds += dt;
    if (take.who && take.from) {
      const at = this.subject(take.who), by = { x: at.x - take.from.x, y: at.eyes - take.from.y, z: at.z - take.from.z }, f = now.following;
      if (Math.hypot(by.x - f.x, by.z - f.z) > 1.6) { take.of = ''; this.showFace(take.who); } else { const k = Math.min(1, dt * 4); f.x += (by.x - f.x) * k; f.y += (by.y - f.y) * k; f.z += (by.z - f.z) * k; }
    }
    const v = this.current(now, now.take); g.camera.view({ position: vector(v.eye), target: vector(v.look), lens: v.lens }); this.light(now.take, v);
  }

  // --- Pictures ------------------------------------------------------------------------------------

  private readonly sight: Sight = (a, b) => this.game.world.collision.ray(a.x, a.y, a.z, b.x, b.y, b.z, true);
  private subject(who: Who): Subject {
    const { player, kael } = this.game, a = who === 'kael' ? player : who, model: CharacterModel = who === 'kael' ? kael : who.model, head = model.head;
    return { x: head.x, y: a.y, z: head.z, yaw: a.yaw, height: model.height, eyes: head.y };
  }
  /** Whoever Kael is with. */
  private other(): Actor | null { const { plan } = this.now!, id = plan.with ?? (plan.cast && Object.values(plan.cast)[0]); return this.game.facing ?? (id ? this.person(id) : null); }
  /** The side of the line between Kael and somebody that the story's own picture was taken from. */
  private sideOf(a: Actor): number { const p = this.game.player, f = this.game.camera.framed; if (!f) return 1; const fx = a.x - p.x, fz = a.z - p.z; return (f.position.x - p.x) * fz - (f.position.z - p.z) * fx >= 0 ? 1 : -1; }
  private others(...not: Who[]): Point[] { const { story, player } = this.game, all = story.people.filter((q) => !not.includes(q.actor) && q.actor.distanceTo(player.x, player.z) < 14).map((q) => q.actor as Point); if (story.ally && !not.includes(story.ally)) all.push(story.ally); all.push(...this.game.company.filter((c) => !not.includes(c))); if (!not.includes('kael')) all.push(player); return all; }

  private take(of: string, make: () => Omit<Take, 'of' | 'seconds'>): void { const now = this.now!; if (now.take?.of === of) return; now.take = { of, seconds: 0, ...make() }; now.following = { x: 0, y: 0, z: 0 }; }
  private show(shot: LineShot, speaker: Who | null): void {
    if (typeof shot !== 'string') { const { eye, look, to, toLook, lens = 0.8 } = shot; this.take(JSON.stringify(shot), () => ({ view: { eye: point(eye), look: point(look), lens }, move: 'in', who: null, from: null, lit: false, to: to && { eye: point(to), look: point(toLook ?? look) } })); return; }
    if (shot === 'set') this.showSet(true); else if (shot === 'both') this.showSet(); else if (shot === 'kael') this.showFace('kael'); else { const who = shot === 'speaker' ? speaker : this.other(); if (who) this.showFace(who); else this.showSet(); }
  }
  private showFace(who: Who): void {
    const now = this.now!, key = who === 'kael' ? 'kael' : `face ${who.model.root.uniqueId}`; if (now.take?.of === key) return;
    const visit = now.visits.get(key) ?? 0, other = who === 'kael' ? this.other() : 'kael', s = this.subject(who); now.visits.set(key, visit + 1);
    // The two of them look at each other, so the same side of the line is the other hand of each.
    this.take(key, () => ({ view: face(s, other ? this.subject(other) : null, who === 'kael' ? now.side : -now.side, visit, this.sight, this.others(who)), move: 'in', who, from: { x: s.x, y: s.eyes, z: s.z }, lit: true }));
  }
  /** The picture that the story has set up. If that is only the one over Kael's shoulder, the two of them from the side say more. */
  private showSet(exactly = false): void {
    const now = this.now!, { camera, facing } = this.game, f = camera.framed, move = now.plan.move ?? 'in';
    const pair = !exactly && facing ? both(this.subject('kael'), this.subject(facing), now.side, this.sight, this.others('kael', facing)) : null;
    if (pair) { this.take('both', () => ({ view: pair, move, who: null, from: null, lit: false })); return; }
    if (f) { this.take('set', () => ({ view: { eye: f.position, look: f.target, lens: f.lens }, move, who: null, from: null, lit: false })); return; }
    this.take('behind', () => ({ view: behind(this.subject('kael'), now.side, this.sight), move, who: null, from: null, lit: false }));
  }
  private current(now: Running, take: Take): View {
    const { view, to, seconds } = take, f = now.following;
    if (to) { const k = this.calm ? 0 : smooth(Math.min(1, seconds / 14)); return { eye: between(view.eye, to.eye, k), look: between(view.look, to.look, k), lens: view.lens }; }
    const v = creep(view, this.calm ? 'still' : take.move, settle(seconds, take.who ? 14 : 18), this.sight);
    return take.who ? { eye: { x: v.eye.x + f.x, y: v.eye.y + f.y, z: v.eye.z + f.z }, look: { x: v.look.x + f.x, y: v.look.y + f.y, z: v.look.z + f.z }, lens: v.lens } : v;
  }
  /** A soft lamp beside the camera, for faces in the dark. By day it is hardly there. */
  private light(take: Take, v: View): void {
    const { atmosphere } = this.game.world, who = take.who; if (!who || !take.lit) { if (this.lamp) this.lamp.enabled = false; return; }
    this.lamp ??= atmosphere.addLight(0, 0, 0, new Color3(), 0, 6, false); const l = this.lamp, dx = v.look.x - v.eye.x, dz = v.look.z - v.eye.z, d = Math.hypot(dx, dz) || 1;
    l.enabled = true; l.x = v.eye.x + dz / d * 0.9; l.y = v.eye.y + 0.7; l.z = v.eye.z - dx / d * 0.9; l.range = 4 + d; l.intensity = 2.8 * d * (1 - Math.min(1, atmosphere.sunshine * 1.4)); l.colour.set(...FACE_LIGHT[this.now?.plan.mood ?? 'candle']);
  }
}
