import { controls, type Action } from './Controls';

/**
 * Keyboard and mouse. The rest of the game asks "is sprint held?" or "was interact pressed this frame?". Which key that
 * means is decided in Controls.ts.
 *
 * Mouse look uses the browser's Pointer Lock (the cursor disappears and only movement is reported). Some embedded pages
 * forbid it, so holding a mouse button and dragging always works as a fallback.
 */
export class InputManager {
  private readonly held = new Set<string>();
  private readonly pressed = new Set<string>();
  private lookX = 0;
  private lookY = 0;
  private dragging = false;
  private releasing = false;
  private captured = false;
  private clicked = false;
  private pressedAt: { x: number; y: number } | null = null;
  private wheel = 0;
  private turns = 0;
  private wheelRest = 0;
  /** A controller's left stick, from -1 to 1: right, and forwards. Set by Gamepad.ts. */
  stick = { x: 0, y: 0 };
  /** Called when the player leaves pointer lock with Esc. Browsers do not send the Esc key itself in that case. */
  onLockLost: () => void = () => {};
  /** Clicking the game world captures the mouse, but only while this returns true. */
  wantsLock: () => boolean = () => false;

  constructor(private readonly canvas: HTMLCanvasElement) {
    window.addEventListener('keydown', (e) => {
      // Stop the browser scrolling, or moving the focus, with a key that belongs to the game. Menus keep their normal keys.
      if (controls.used(e.code) && !(e.target instanceof Element && e.target.closest('.menu, .panel'))) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.held.add(e.code);
    });
    // Heard before anything on the page can keep it to itself, such as the box for a name: a key that is let go must always be let go.
    window.addEventListener('keyup', (e) => {
      this.held.delete(e.code);
      // On a Mac the browser never reports a key that is let go while Command is down, so it would seem to be held for ever, and
      // the opposite key would then only bring Kael to a stop. Whatever is really still down reports itself again.
      if (/^(Meta|OS)/.test(e.code) || e.key === 'Meta') this.release();
    }, true);
    window.addEventListener('blur', () => this.release());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.release(); });
    canvas.addEventListener('mousedown', (e) => { if (e.button !== 0) return; this.dragging = true;
      // A click counts at once while the mouse is captured. Otherwise wait for the release, to tell a click from a drag.
      if (this.locked) this.clicked = true; else { this.pressedAt = { x: e.clientX, y: e.clientY }; if (this.wantsLock()) this.lock(); }
    });
    window.addEventListener('mouseup', (e) => { const at = this.pressedAt; this.pressedAt = null; if (at && e.button === 0 && !this.locked && Math.hypot(e.clientX - at.x, e.clientY - at.y) < 5) this.clicked = true; });
    // One step for each notch. A trackpad sends many small movements, so those are added up and then ignored for a moment.
    canvas.addEventListener('wheel', (e) => { if (e.timeStamp < this.wheelRest) return; this.wheel += e.deltaY; if (Math.abs(this.wheel) >= 60) { this.turns += Math.sign(this.wheel); this.wheel = 0; this.wheelRest = e.timeStamp + 250; } }, { passive: true });
    // The middle and right buttons can be chosen as controls. They are passed on as if they were keys.
    const asKey = (type: 'keydown' | 'keyup') => (e: MouseEvent) => {
      const code = `Mouse${e.button}`; if (e.button === 0 || !controls.used(code)) return;
      e.preventDefault(); window.dispatchEvent(new KeyboardEvent(type, { code, key: code }));
    };
    window.addEventListener('mousedown', asKey('keydown')); window.addEventListener('mouseup', asKey('keyup'));
    window.addEventListener('contextmenu', (e) => { if (e.target === canvas || controls.used('Mouse2')) e.preventDefault(); });
    window.addEventListener('mouseup', () => { this.dragging = false; });
    window.addEventListener('mousemove', (e) => {
      if (this.locked || this.dragging) { this.lookX += e.movementX; this.lookY += e.movementY; }
    });
    document.addEventListener('pointerlockchange', () => {
      if (this.locked) { this.captured = true; return; }
      // Two reports can arrive together when the mouse is taken and let go again quickly. Only a mouse that we had can be lost.
      const lost = this.captured && !this.releasing; this.captured = this.releasing = false;
      if (lost) this.onLockLost();
    });
  }

  get locked(): boolean { return document.pointerLockElement === this.canvas; }
  lock(): void {
    if (this.locked) return;
    try { Promise.resolve(this.canvas.requestPointerLock?.()).catch(() => { /* refused: dragging still works */ }); } catch { /* same */ }
  }
  unlock(): void { if (this.locked) { this.releasing = true; document.exitPointerLock(); } }

  /** Lets go of every key and button, for when the browser may have missed that the player did. */
  release(): void { this.held.clear(); this.dragging = false; this.stick = { x: 0, y: 0 }; }

  isHeld(action: Action): boolean { return [...this.held].some((c) => controls.matches(action, c)); }
  wasPressed(action: Action): boolean { return [...this.pressed].some((c) => controls.matches(action, c)); }
  addLook(x: number, y: number): void { this.lookX += x; this.lookY += y; }
  takeLook(): { x: number; y: number } {
    const look = { x: this.lookX, y: this.lookY };
    this.lookX = this.lookY = 0;
    return look;
  }
  /** The number key pressed this frame, from 0 to 9, or null. */
  digit(): number | null { for (const c of this.pressed) { const m = /^(?:Digit|Numpad)(\d)$/.exec(c); if (m) return Number(m[1]); } return null; }
  /** Was the game itself clicked? */
  takeClick(): boolean { const c = this.clicked; this.clicked = false; return c; }
  /** Notches turned on the mouse wheel. */
  takeWheel(): number { const t = this.turns; this.turns = 0; return t; }
  /** Call at the end of every frame. */
  endFrame(): void { this.pressed.clear(); this.clicked = false; this.turns = 0; }
}
