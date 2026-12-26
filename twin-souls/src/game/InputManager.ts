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
    window.addEventListener('keyup', (e) => this.held.delete(e.code));
    window.addEventListener('blur', () => { this.held.clear(); this.dragging = false; });
    canvas.addEventListener('mousedown', (e) => { if (e.button !== 0) return; this.dragging = true; if (this.wantsLock()) this.lock(); });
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
      if (!this.locked && !this.releasing) this.onLockLost();
      this.releasing = false;
    });
  }

  get locked(): boolean { return document.pointerLockElement === this.canvas; }
  lock(): void {
    if (this.locked) return;
    try { Promise.resolve(this.canvas.requestPointerLock?.()).catch(() => { /* refused: dragging still works */ }); } catch { /* same */ }
  }
  unlock(): void { if (this.locked) { this.releasing = true; document.exitPointerLock(); } }

  isHeld(action: Action): boolean { return [...this.held].some((c) => controls.matches(action, c)); }
  wasPressed(action: Action): boolean { return [...this.pressed].some((c) => controls.matches(action, c)); }
  takeLook(): { x: number; y: number } {
    const look = { x: this.lookX, y: this.lookY };
    this.lookX = this.lookY = 0;
    return look;
  }
  /** Call at the end of every frame. */
  endFrame(): void { this.pressed.clear(); }
}
