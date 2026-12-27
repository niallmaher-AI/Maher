/**
 * Game controllers. The browser does not send events for a controller's buttons, so this asks it what is held, once a frame.
 *
 * Each button then does what a key would do: "A" while exploring sends the player's own jump key, for instance. The rest of
 * the game therefore needs no second set of rules. Only the sticks and moving about in menus are new.
 *
 * Buttons are numbered in the same order on every controller that the browser calls "standard".
 */
import type { Game } from './Game';
import { controls, padFamily, type Action } from './Controls';
import { PAGES } from '../data/buildables';

const A = 0, B = 1, X = 2, Y = 3, LB = 4, RB = 5, LT = 6, RT = 7, VIEW = 8, START = 9, L3 = 10, R3 = 11, UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15;
/** A stick at rest is never exactly at zero. Anything smaller than this is ignored. */
const DEAD = 0.18;
/** How far a stick fully pushed turns the camera, in the pixels a second that a mouse would have moved. */
const LOOK = { x: 950, y: 650 };
/** Holding a direction in a menu moves again after the first time, then every second time, in seconds. */
const FIRST = 0.4, AGAIN = 0.13;
/** After a new page or a new turn, a button must wait this long, so that the last press does not also answer it. */
const SETTLE = 0.25;

type Place = 'menu' | 'paper' | 'talk' | 'panel' | 'fight' | 'world';
export type Way = 'up' | 'down' | 'left' | 'right';
interface Spot { x: number; y: number }

/** Removes the slack in the middle of a stick, and leaves its full range beyond that. */
export function stick(x: number, y: number): Spot {
  const size = Math.hypot(x, y); if (size < DEAD) return { x: 0, y: 0 };
  const k = Math.min(1, (size - DEAD) / (1 - DEAD)) / size; return { x: x * k, y: y * k };
}
/** The nearest thing in a direction on the screen: straight ahead counts for more than off to one side. -1 if there is none. */
export function nextSpot(spots: Spot[], from: number, way: Way): number {
  const here = spots[from], [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[way]; let best = -1, least = Infinity;
  spots.forEach((s, i) => {
    const ahead = (s.x - here.x) * dx + (s.y - here.y) * dy, aside = Math.abs((s.x - here.x) * dy) + Math.abs((s.y - here.y) * dx);
    if (i === from || ahead < 4) return;
    const score = ahead + aside * 2.5; if (score < least) { least = score; best = i; }
  });
  return best;
}

export class Gamepad {
  private readonly down = new Map<number, string | null>();
  private wait = 0;
  private held: Way | null = null;
  /** The page or list the player is choosing from, and which entry was chosen last. */
  private scope: Element | null = null;
  private index = 0;
  private settle = 0;

  constructor(private readonly game: Game) {
    // Any real use of the keyboard or mouse puts the keyboard's labels back. Key presses made here are not "trusted".
    for (const type of ['keydown', 'mousedown', 'wheel'] as const) window.addEventListener(type, (e) => { if (e.isTrusted) this.inUse(false); }, { passive: true });
    window.addEventListener('mousemove', (e) => { if (e.isTrusted && Math.abs(e.movementX) + Math.abs(e.movementY) > 4) this.inUse(false); });
    window.addEventListener('gamepaddisconnected', () => { if (controls.pad && this.game.state.mode === 'explore') this.game.pause(); this.inUse(false); });
  }

  private inUse(on: boolean, id = ''): void {
    const family = on ? padFamily(id) : null; if (controls.pad === family) return;
    controls.usePad(family); document.documentElement.classList.toggle('pad', on);
    if (!on) { this.release(); this.game.input.stick = { x: 0, y: 0 }; }
  }
  private release(): void { for (const code of this.down.values()) if (code) this.key('keyup', code); this.down.clear(); this.held = null; }

  /** Call at the start of every frame, in every mode. */
  update(dt: number): void {
    // A few browsers forbid controllers on some pages, and then this throws.
    let pads: (globalThis.Gamepad | null)[] = []; try { pads = [...(navigator.getGamepads?.() ?? [])]; } catch { return; }
    const ready = pads.filter((p): p is globalThis.Gamepad => !!p?.connected && p.mapping === 'standard');
    const busy = (p: globalThis.Gamepad) => p.buttons.some((b) => b.pressed) || p.axes.slice(0, 4).some((a) => Math.abs(a) > 0.4);
    const pad = ready.find(busy) ?? ready[0]; if (!pad) { if (controls.pad) this.inUse(false); return; }
    if (busy(pad)) this.inUse(true, pad.id);
    if (!controls.pad) return;

    const place = this.place(), left = stick(pad.axes[0] ?? 0, pad.axes[1] ?? 0), right = stick(pad.axes[2] ?? 0, pad.axes[3] ?? 0);
    this.follow(place, dt);
    // Turning is gentle near the middle of the stick and quick at its edge.
    const curve = (v: number) => v * Math.abs(v);
    this.game.input.stick = place === 'world' ? { x: left.x, y: -left.y } : { x: 0, y: 0 };
    if (place === 'world') this.game.input.addLook(curve(right.x) * LOOK.x * dt, curve(right.y) * LOOK.y * dt);
    else if (right.y) this.scroll(right.y * 900 * dt);

    pad.buttons.forEach((b, i) => {
      const on = b.pressed || b.value > 0.5;
      if (on && !this.down.has(i)) { this.down.set(i, null); this.down.set(i, this.press(i, place)); }
      else if (!on && this.down.has(i)) { const code = this.down.get(i); this.down.delete(i); if (code) this.key('keyup', code); }
    });
    if (place !== 'world') this.steer(pad, left, dt); else this.held = null;
  }

  /** What the player is looking at, the topmost first. */
  private place(): Place {
    const on = (s: string) => !!document.querySelector(s);
    return on('.menu.on') ? 'menu' : on('.paper-wrap.on') ? 'paper' : on('.dialogue.on') ? 'talk' : on('.panel.on') ? 'panel' : this.game.state.mode === 'combat' ? 'fight' : 'world';
  }
  private get list(): Element | null { return document.querySelector('.menu.on .menu-box') ?? document.querySelector('.paper-wrap.on .paper') ?? document.querySelector('.dialogue.on .choices') ?? document.querySelector('.panel.on') ?? document.querySelector('.combat.on .actions:not(.waiting)'); }
  private get entries(): HTMLElement[] { return [...(this.list?.querySelectorAll<HTMLElement>('button, select, input, textarea') ?? [])].filter((e) => !(e as HTMLButtonElement).disabled && e.offsetParent !== null); }

  // --- Buttons ---------------------------------------------------------------------

  private key(type: 'keydown' | 'keyup', code: string): void { const digit = /^Digit(\d)$/.exec(code); window.dispatchEvent(new KeyboardEvent(type, { code, key: digit?.[1] ?? code })); }
  /** Presses the key that the player has chosen for an action. Returned, so that letting go of the button lets go of the key. */
  private act(action: Action): string { const code = controls.code(action); this.key('keydown', code); return code; }
  private tap(code: string): null { this.key('keydown', code); this.key('keyup', code); return null; }

  private press(button: number, place: Place): string | null {
    const g = this.game;
    if (button === START) return this.tap('Escape');
    if (g.cinema.playing || g.director.opens) return button === Y ? this.act('talkSkip') : null;
    if (place === 'world') return g.build.active ? this.pressBuilding(button) : this.pressWorld(button);
    if (place === 'fight') {
      if (g.combatUI.onPress) return button === A ? this.act('jump') : null; // A blow is about to land.
      if (button === LB || button === RB || button === Y) return this.act('target');
    }
    if (place === 'talk' || place === 'paper') {
      if (button === B && place === 'talk') return this.act('talkBack');
      if (button === Y && place === 'talk') return this.act('talkSkip');
      if ((button === A || button === X) && this.entries.length === 1) return this.act('interact');
    }
    if (button === A || (button === X && place === 'talk')) this.choose(place);
    else if (button === B) this.leave(place);
    else if (button === VIEW && place === 'panel') return this.act('map');
    return null;
  }
  private pressWorld(button: number): string | null {
    const action = ({ [A]: 'jump', [B]: 'dash', [X]: 'interact', [Y]: 'listen', [R3]: 'sneak', [L3]: 'sprintToggle', [VIEW]: 'map', [UP]: 'inventory', [DOWN]: 'build' } as Record<number, Action>)[button];
    return action ? this.act(action) : null;
  }
  private pressBuilding(button: number): string | null {
    const { build } = this.game, { pieces } = PAGES[build.page];
    if (button === LB || button === RB) { // The pieces of this page in a circle. Taking down is on 0, after the last one.
      const now = build.tool === 'remove' ? pieces.length : pieces.indexOf(build.tool), n = (now + (button === RB ? 1 : -1) + pieces.length + 1) % (pieces.length + 1);
      return this.tap(`Digit${n === pieces.length ? 0 : n + 1}`);
    }
    if (button === Y) return this.tap('Digit0');
    const action = ({ [A]: 'jump', [B]: 'build', [X]: 'interact', [L3]: 'sprintToggle', [LT]: 'buildPage', [RT]: 'buildTurn', [DOWN]: 'build' } as Record<number, Action>)[button];
    return action ? this.act(action) : null;
  }

  // --- Moving about in menus ---------------------------------------------------------

  /** Keeps something chosen, so that the player always sees where they are. */
  private follow(place: Place, dt: number): void {
    const list = this.list; this.settle -= dt;
    if (list !== this.scope) { this.scope = list; this.index = 0; this.settle = SETTLE; }
    if (!list) return;
    const entries = this.entries, at = entries.indexOf(document.activeElement as HTMLElement);
    if (at >= 0) { this.index = at; return; }
    // With several answers in a conversation, nothing is chosen until the player moves, so that no answer is given by accident.
    if (entries.length && !(place === 'talk' && entries.length > 1)) this.focus(entries, Math.min(this.index, entries.length - 1));
  }
  private focus(entries: HTMLElement[], i: number): void { this.index = i; entries[i].focus({ preventScroll: true }); entries[i].scrollIntoView({ block: 'nearest' }); }

  private choose(place: Place): void {
    if (this.settle > 0) return;
    const entries = this.entries, chosen = entries[entries.indexOf(document.activeElement as HTMLElement)];
    if (!chosen) { if (entries.length) this.focus(entries, 0); return; }
    if (chosen instanceof HTMLSelectElement) this.change(chosen, 1, true); else chosen.click();
    if (place === 'menu') this.scope = null; // The click may have opened another page.
  }
  private leave(place: Place): void {
    if (place === 'panel') { this.tap('Escape'); return; }
    if (place === 'paper') { this.act('interact'); return; }
    if (place === 'menu') this.entries.find((e) => ['Back', 'Resume', 'Keep my game', 'Keep it', 'Carry on'].includes(e.textContent ?? ''))?.click();
  }

  private steer(pad: globalThis.Gamepad, left: Spot, dt: number): void {
    const on = (i: number) => !!pad.buttons[i]?.pressed, far = Math.max(Math.abs(left.x), Math.abs(left.y)) > 0.5, level = Math.abs(left.x) > Math.abs(left.y);
    const way: Way | null = on(UP) || (far && !level && left.y < 0) ? 'up' : on(DOWN) || (far && !level && left.y > 0) ? 'down' : on(LEFT) || (far && level && left.x < 0) ? 'left' : on(RIGHT) || (far && level && left.x > 0) ? 'right' : null;
    this.wait -= dt;
    if (!way || (way === this.held && this.wait > 0)) { this.held = way; return; }
    this.wait = way === this.held ? AGAIN : FIRST; this.held = way; this.move(way);
  }
  private move(way: Way): void {
    const entries = this.entries, at = entries.indexOf(document.activeElement as HTMLElement), e = entries[at]; if (!entries.length) return;
    if (!e) { this.focus(entries, way === 'up' ? entries.length - 1 : 0); return; }
    const across = way === 'left' || way === 'right';
    if (across && (e instanceof HTMLSelectElement || (e instanceof HTMLInputElement && e.type === 'range'))) { this.change(e, way === 'right' ? 1 : -1); return; }
    const spots = entries.map((x) => { const r = (x.closest('label') ?? x).getBoundingClientRect(); return { x: across ? r.left + r.width / 2 : r.left, y: r.top + r.height / 2 }; });
    let next = nextSpot(spots, at, way);
    // From the end of a list, go round to its other end.
    if (next < 0 && !across) next = spots.reduce((best, s, i) => ((way === 'down' ? s.y < spots[best].y : s.y > spots[best].y) ? i : best), at);
    if (next >= 0) this.focus(entries, next);
  }
  private change(e: HTMLSelectElement | HTMLInputElement, by: number, round = false): void {
    if (e instanceof HTMLSelectElement) { const n = e.options.length; e.selectedIndex = round ? (e.selectedIndex + by) % n : Math.max(0, Math.min(n - 1, e.selectedIndex + by)); e.dispatchEvent(new Event('change')); }
    else { e.value = String(Number(e.value) + by * (Number(e.max) - Number(e.min)) / 20); e.dispatchEvent(new Event('input')); }
  }
  /** The right stick scrolls a page that is too long for the screen. */
  private scroll(by: number): void {
    for (const e of document.querySelectorAll('.menu.on .menu-box, .paper-wrap.on .paper, .panel.on .sheet, .panel.on .sheet *')) if (e.scrollHeight > e.clientHeight + 4 && getComputedStyle(e).overflowY !== 'visible') { e.scrollTop += by; return; }
  }
}
