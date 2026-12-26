/**
 * The closing ring that shows when a blow will land. The pale band is the "good" moment and the bright line inside it is the
 * "perfect" one. Both are drawn from the real time limits, so a harder difficulty visibly has a thinner band.
 */
import { DIFFICULTY, type Difficulty } from '../data/balance';
import { controls } from '../game/Controls';
import { el } from './dom';

const SIZE = 440, TARGET = 54;
/** How fast the ring closes, in pixels a second. */
const SPEED = 108;

export class TimingRing {
  readonly root = el('div', { class: 'ring' });
  private readonly canvas = el('canvas');
  private readonly label = el('span', { class: 'ring-key' });
  /** Seconds until the blow lands, or null when no ring is shown. Automated tests read this. */
  remaining: number | null = null;
  constructor() { this.canvas.width = this.canvas.height = SIZE * 2; this.canvas.setAttribute('aria-hidden', 'true'); this.root.append(this.canvas, this.label); }

  /** Draws the ring at a point on the screen (0 to 1 in each direction). */
  show(x: number, y: number, remaining: number, difficulty: Difficulty, kind: 'strike' | 'guard', pressed: boolean): void {
    if (this.remaining === null) this.label.textContent = `${controls.label('jump')}: ${kind === 'strike' ? 'strike' : 'block'}`;
    this.remaining = remaining;
    this.root.className = `ring on ${kind}`; this.root.style.left = `${x * 100}%`; this.root.style.top = `${y * 100}%`;
    const c = this.canvas.getContext('2d')!, d = DIFFICULTY[difficulty], m = SIZE / 2, colour = kind === 'strike' ? '226, 181, 102' : '140, 190, 235';
    c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, SIZE, SIZE);
    const circle = (r: number, width: number, style: string) => { c.beginPath(); c.arc(m, m, Math.max(1, r), 0, Math.PI * 2); c.lineWidth = width; c.strokeStyle = style; c.stroke(); };
    circle(TARGET, d.good * SPEED * 2 + 4, 'rgba(0, 0, 0, .45)');
    circle(TARGET, d.good * SPEED * 2, `rgba(${colour}, .38)`);
    circle(TARGET, Math.max(3, d.perfect * SPEED * 2), `rgba(${colour}, .95)`);
    if (!pressed) { circle(TARGET + remaining * SPEED, 6, 'rgba(0, 0, 0, .5)'); circle(TARGET + remaining * SPEED, 3, '#fff'); }
  }
  hide(): void { this.remaining = null; this.root.className = 'ring'; }
}
