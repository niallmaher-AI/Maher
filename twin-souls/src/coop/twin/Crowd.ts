/**
 * Everybody who walks about by themselves: the patrols, the companions, the people of the village, the dog. Kael's browser
 * moves them, and tells the other where they are, about ten times a second. Only those who have moved are mentioned.
 */
import type { Actor } from '../../world/Actor';
import type { Animal } from '../../world/Animals';
import { Friend } from '../Friend';
import type { TwinGame } from './TwinGame';

type Row = [id: string, x: number, y: number, z: number, yaw: number, speed: number, resting?: 1];
/** `watch` is what each patrol knows: whether they have noticed somebody, how sure they are, and how long they stay calm. */
export interface CrowdNews { k: 'crowd'; who: Row[]; watch: [id: string, alert: 0 | 1, suspicion: number, calm: number][] }

const round = (n: number) => Math.round(n * 100) / 100;
export class Crowd {
  private readonly shown = new Map<string, Friend>();
  private readonly told = new Map<string, string>();
  private readonly idle = new Set<string>();
  private next = 0; private whole = 0;
  constructor(private readonly game: TwinGame) {}
  reset(): void { this.shown.clear(); this.told.clear(); this.idle.clear(); this.next = this.whole = 0; }

  private *people(): Generator<[string, Actor]> {
    const { story } = this.game; for (const q of story.patrols) for (const [i, a] of q.actors.entries()) yield [`q${q.def.id}:${i}`, a];
    if (story.corin) yield ['corin', story.corin]; if (story.ally) yield ['ally', story.ally]; for (const p of story.people) yield [`p${p.id}`, p.actor];
  }
  private beasts(): [string, Animal][] { return this.game.life.roaming.map((a, i) => [`a${i}`, a]); }

  /** On Kael's side. */
  news(): CrowdNews | null {
    const now = performance.now(); if (now < this.next) return null; this.next = now + 95; if (now > this.whole) { this.whole = now + 4000; this.told.clear(); }
    const who: Row[] = [], tell = (r: Row) => { const s = r.join(); if (this.told.get(r[0]) !== s) { this.told.set(r[0], s); who.push(r); } };
    for (const [id, a] of this.people()) tell([id, round(a.x), round(a.y), round(a.z), round(a.yaw), round(a.model.speed)]);
    for (const [id, a] of this.beasts()) tell([id, round(a.x), round(a.y), round(a.z), round(a.yaw), round(a.speed), ...(a.resting ? [1 as const] : [])] as Row);
    const watch = this.game.story.patrols.map((q): CrowdNews['watch'][number] => [q.def.id, q.alert ? 1 : 0, round(q.suspicion), round(q.calm)]);
    return who.length || watch.some((w) => w[1] || w[2]) ? { k: 'crowd', who, watch } : null;
  }

  /** On the other side. */
  hear(m: CrowdNews): void {
    const now = performance.now() / 1000;
    for (const [id, x, y, z, yaw, speed, resting] of m.who) { let f = this.shown.get(id); if (!f) this.shown.set(id, f = new Friend(null as unknown as Actor)); f.hear({ x, y, z, yaw, speed }, now); if (resting) this.idle.add(id); else this.idle.delete(id); }
    for (const [id, alert, suspicion, calm] of m.watch) { const q = this.game.story.patrols.find((p) => p.def.id === id); if (q) { q.alert = !!alert; q.suspicion = suspicion; q.calm = calm; } }
  }
  update(now: number): void {
    for (const [id, a] of this.people()) { const p = this.shown.get(id)?.at(now); if (p) { a.place(p.x, p.y, p.z, p.yaw); a.model.speed = p.speed; } }
    for (const [id, a] of this.beasts()) { const p = this.shown.get(id)?.at(now); if (p) { a.place(p.x, p.y, p.z, p.yaw); a.speed = p.speed; a.resting = this.idle.has(id); } }
  }
}
