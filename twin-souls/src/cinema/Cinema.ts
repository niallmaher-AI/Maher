/**
 * Plays the short films that show the death of a boss. They are drawn by the game itself, in the place where the fight was,
 * with the same figures. A film has its own camera, black bars, captions, and a key to skip it.
 *
 *   await game.cinema.play({ film: FILMS.guardian, boss });
 *
 * Afterwards the boss's figure is hidden, and its owner should remove it. What the film leaves behind (rubble, a standing
 * sword) stays until another game is loaded.
 */
import { Vector3 } from '@babylonjs/core';
import { controls } from '../game/Controls';
import type { Game } from '../game/Game';
import { el, keycap } from '../ui/dom';
import type { Actor } from '../world/Actor';
import { captionAt, shotAt, smooth, toWorld, type Caption, type FilmRequest, type Spot } from './Film';
import { FilmSet } from './FilmSet';

const LENS = 0.72;

export class Cinema {
  private showing: { request: FilmRequest; set: FilmSet; time: number; next: number; resolve: () => void; ending: boolean } | null = null;
  private readonly who = el('b'); private readonly words = el('span');
  private readonly root: HTMLElement;
  private caption: Caption | null = null;
  private remains: { dispose: () => void }[] = [];
  /** For players who ask their computer for less movement: every shot stands still. */
  private readonly calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  constructor(private readonly game: Game, layer: HTMLElement) {
    this.root = el('div', { class: 'cinema' }, el('div', { class: 'film-bar' }), el('p', { class: 'film-words' }, this.who, this.words), el('div', { class: 'film-bar low' }), el('button', { class: 'film-skip', onclick: () => this.skip() }, keycap('talkSkip'), 'Skip'));
    layer.append(this.root);
    window.addEventListener('keydown', (e) => { if (!e.repeat && game.state.mode !== 'paused' && controls.matches('talkSkip', e.code)) this.skip(); });
  }

  get playing(): boolean { return !!this.showing; }
  /** Slow motion: the share of normal speed at which people move. */
  get speed(): number { return this.showing?.set.speed ?? 1; }
  /** Has this figure already come apart? */
  hides(a: Actor): boolean { return !!this.showing?.set.gone.has(a); }

  play(request: FilmRequest): Promise<void> {
    const { film, boss, others = [], mark } = request, g = this.game; this.stop();
    const ground = (x: number, z: number) => { const y = g.world.collision.groundAt(x, z, boss.y + 0.5, 1.5); return y > -100 ? y : boss.y; };
    if (mark) boss.place(mark.x, ground(mark.x, mark.z), mark.z, mark.yaw);
    others.forEach((a, i) => { const at = film.others?.[i]; if (at) { const p = toWorld([at.right, 0, at.ahead], boss); a.place(p.x, ground(p.x, p.z), p.z, boss.yaw); } });
    const k = toWorld([0, 0, film.kael], boss); g.player.stop(); g.player.place(k.x, ground(k.x, k.z), k.z, boss.yaw + Math.PI); g.kael.drawWeapons(true);
    this.root.classList.add('on'); g.hud.setPrompt(null);
    return new Promise((resolve) => { this.showing = { request, set: new FilmSet(g, boss, others), time: 0, next: 0, resolve, ending: false }; this.update(0); });
  }
  skip(): void { if (this.showing && !this.showing.ending) void this.finish(); }

  /** Goes to black, makes the world as it should be afterwards, and gives control back. */
  private async finish(): Promise<void> {
    const now = this.showing!, g = this.game; now.ending = true; this.say(null); this.root.classList.add('ending');
    await g.fade(async () => {
      if (this.showing !== now) return;
      now.set.speed = 1; now.request.film.end(now.set); now.set.strike(); this.remains.push(...now.set.remains);
      this.showing = null; // From here the film no longer moves the camera, while the picture comes back.
      g.kael.clear(); g.kael.guard = false; g.kael.drawWeapons(false);
      g.camera.view(null); g.camera.yaw = g.player.yaw; g.camera.pitch = 0.16; g.camera.snap(); this.root.className = 'cinema';
    });
    now.resolve();
  }
  /** Drops the film without finishing it, because another game is being loaded. */
  stop(): void {
    const now = this.showing; this.showing = null; this.say(null); this.root.className = 'cinema'; this.game.camera.view(null);
    if (now) { now.set.strike(); this.remains.push(...now.set.remains); }
  }
  /** Removes what earlier films left in the world. */
  clear(): void { this.stop(); this.remains.forEach((r) => r.dispose()); this.remains = []; }

  update(dt: number): void {
    const now = this.showing; if (!now) return;
    const { film, boss } = now.request;
    if (!now.ending) {
      now.time += dt;
      while (now.next < film.cues.length && film.cues[now.next].at <= now.time) film.cues[now.next++].do(now.set);
      this.say(captionAt(film, now.time));
    }
    now.set.update(dt);
    const { shot, k } = shotAt(film, now.time), t = this.calm ? 0.5 : smooth(k), mix = (a: Spot, b: Spot = a) => { const p = toWorld([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], boss); return new Vector3(p.x, p.y, p.z); };
    const eye = mix(shot.eye, shot.toEye), look = mix(shot.look, shot.toLook), c = this.game.world.collision;
    // If a pillar or a rock is in the way, bring the camera in front of it.
    const clear = c.ray(boss.x, boss.y + 1.4, boss.z, eye.x, Math.max(eye.y, boss.y + 0.3), eye.z, true);
    if (clear < 1) { eye.x = boss.x + (eye.x - boss.x) * clear * 0.93; eye.z = boss.z + (eye.z - boss.z) * clear * 0.93; }
    const floor = c.groundAt(eye.x, eye.z, boss.y + 1, 2); if (floor > -100) eye.y = Math.max(eye.y, floor + 0.2);
    this.game.camera.view({ position: eye, target: look, lens: shot.lens ?? LENS });
    if (!now.ending && now.time >= film.seconds) void this.finish();
  }
  private say(c: Caption | null): void {
    if (c === this.caption) return; this.caption = c; this.game.speak(c?.who, c?.text ?? '', this.showing?.request);
    this.root.classList.toggle('speaking', !!c); if (c) { this.who.textContent = c.who ?? ''; this.words.textContent = c.text; }
  }
}
