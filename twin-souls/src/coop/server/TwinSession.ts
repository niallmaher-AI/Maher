/**
 * The session of the ten chapters for two, without any network in it, so that it can be tested by itself.
 *
 * It decides nothing about the story. It numbers the deeds of the two players, so that both browsers carry them out in the
 * same order; it collects their answers; it hands out the numbers that dice are thrown with; and it keeps the saved games.
 */
import type { Chapter } from '../../game/GameState';
import type { Ask, Kept, Result, Room2, Tell, TwinSave, Vote, Who } from '../twin/Messages';

export interface Book { current: Chapter | null; saves: Partial<Record<Chapter, TwinSave>> }
export interface Outside { tell(who: Who, m: Tell): void; keep(book: Book): void; now(): number; random(): number }

/** Milliseconds after which a plain line goes on although one of the two has not pressed anything. */
export const PATIENCE = 25000;
/** How often the two may disagree before the coin is thrown. */
export const QUARRELS = 3;

interface Open { label: string; kind: Vote['kind']; values: [unknown, unknown]; has: [boolean, boolean]; first: Who; since: number; quarrels: number }
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export class TwinSession {
  readonly room: Room2 = { seats: [{ here: false, ready: false, paused: false, back: false }, { here: false, ready: false, paused: false, back: false }], plan: { kind: 'new' }, difficulty: 'normal', kept: [], current: null, epoch: 0 };
  private readonly open = new Map<number, Open>();
  private settled = -1;
  private acts = 0;
  /** Both have been in the game together since it was last loaded. */
  private playing = false;
  constructor(private readonly out: Outside, private readonly book: Book) { if (book.current) this.room.plan = { kind: 'continue' }; this.list(); }

  private list(): void {
    const { book, room } = this; room.current = book.current;
    room.kept = (Object.values(book.saves) as TwinSave[]).map((s): Kept => ({ chapter: s.chapter, level: s.stats.level, minutes: Math.max(1, Math.round(s.playSeconds / 60)), at: s.savedAt })).sort((a, b) => a.chapter - b.chapter);
  }
  private both(m: Tell): void { this.out.tell(0, m); this.out.tell(1, m); }
  private show(): void { this.both({ t: 'room', room: this.room }); }

  join(who: Who, known: boolean): void {
    const s = this.room.seats[who]; s.here = true; s.paused = s.back = false; if (!known) s.ready = false;
    this.show(); this.begin();
  }
  leave(who: Who): void { const s = this.room.seats[who]; s.here = false; s.back = false; this.playing = false; this.show(); }

  /** Both are here and ready: the game starts, or starts again, for both at the same moment. */
  private begin(why?: string): void {
    const { room, book } = this; if (this.playing || !room.seats.every((s) => s.here && s.ready)) return;
    this.playing = true; room.epoch += 1; this.open.clear(); this.settled = -1; this.acts = 0;
    for (const s of room.seats) s.paused = s.back = false;
    const data = room.plan.kind === 'continue' && book.current ? book.saves[book.current] ?? null : null, plan = room.plan;
    this.show(); this.both({ t: 'load', epoch: room.epoch, plan, saves: book.saves, data, ...(why ? { why } : {}) });
  }
  private again(why: string): void { this.playing = false; if (this.book.current) this.room.plan = { kind: 'continue' }; this.begin(why); }

  hear(who: Who, m: Ask): void {
    const { room, out } = this, me = room.seats[who], other: Who = who ? 0 : 1;
    if ('epoch' in m && (m.epoch !== room.epoch || !this.playing)) { if (m.t !== 'save' || m.epoch !== room.epoch) return; /* Whoever stays behind may still save. */ }
    switch (m.t) {
      case 'plan': if (this.playing || (m.plan.kind === 'continue' && !this.book.current)) return; room.plan = m.plan; for (const s of room.seats) s.ready = false; this.show(); return;
      case 'difficulty': room.difficulty = m.difficulty; this.show(); return;
      case 'ready': if (me.ready === m.on) return; me.ready = m.on; if (!m.on) this.playing = false; this.show(); this.begin(); return;
      case 'pause': if (me.paused === m.on) return; me.paused = m.on; if (!m.on) me.back = false; this.show(); return;
      case 'back': me.back = m.on; if (room.seats.every((s) => s.back)) this.again('Back at the last saved game'); else this.show(); return;
      case 'pose': out.tell(other, { t: 'pose', p: m.p }); return;
      case 'peer': out.tell(other, { t: 'peer', epoch: room.epoch, m: m.m }); return;
      case 'deed': { const { key, after } = m.d; this.both({ t: 'act', epoch: room.epoch, a: { key, after, who, n: ++this.acts } }); return; }
      case 'vote': this.vote(who, m.v); return;
      case 'save': this.keep(who, m.data); return;
      case 'fault': console.log(`  The two stories came apart (${m.why}). Both go back to the last saved game.`); this.again('The two games had come apart. Both of you are back at the last safe place'); return;
      case 'swap': return; // Seats belong to the network: see TwinRoom.ts.
    }
  }

  private vote(who: Who, v: Vote): void {
    if (v.step <= this.settled) return; // An answer that came too late.
    let o = this.open.get(v.step); if (!o) this.open.set(v.step, o = { label: v.label, kind: v.kind, values: [null, null], has: [false, false], first: who, since: this.out.now(), quarrels: 0 });
    if (o.label !== v.label || o.kind !== v.kind) { this.hear(who, { t: 'fault', epoch: this.room.epoch, why: `step ${v.step}: "${o.label}" and "${v.label}"` }); return; }
    if (o.kind === 'both' && o.has[who]) return; // Given is given.
    const other: Who = who ? 0 : 1; o.values[who] = v.value; o.has[who] = true; this.out.tell(other, { t: 'vote', epoch: this.room.epoch, v });
    if (o.kind === 'any') this.settle(v.step, o, [v.value, v.value]);
    else if (!o.has[other]) return;
    else if (o.kind === 'both') this.settle(v.step, o, o.values);
    else if (o.kind === 'next') this.settle(v.step, o, same(o.values[0], o.values[1]) ? o.values : ['next', 'next']);
    else if (same(o.values[0], o.values[1])) this.settle(v.step, o, o.values);
    else if (++o.quarrels >= QUARRELS) { const win = o.values[this.out.random() < 0.5 ? 0 : 1]; this.settle(v.step, o, [win, win], true); }
  }
  private settle(step: number, o: Open, values: [unknown, unknown], coin = false): void {
    this.settled = Math.max(this.settled, step); this.open.delete(step);
    const r: Result = { step, values: [values[0], values[1]], first: o.first, seed: Math.floor(this.out.random() * 2 ** 31), ...(coin ? { coin } : {}) };
    this.both({ t: 'done', epoch: this.room.epoch, r });
  }
  /** Called several times a second. */
  tick(): void {
    if (!this.playing || this.room.seats.some((s) => s.paused)) { for (const o of this.open.values()) o.since = this.out.now(); return; }
    for (const [step, o] of this.open) if (o.kind === 'next' && this.out.now() - o.since > PATIENCE) this.settle(step, o, ['next', 'next']);
  }

  /** Kael's browser saves for both. If he has gone, the other may. */
  private keep(who: Who, data: TwinSave): void {
    if (who === 1 && this.room.seats[0].here) return; if (!data || typeof data !== 'object' || !(data.chapter >= 1 && data.chapter <= 10) || !data.stats || !data.player) return;
    this.book.saves[data.chapter] = data; this.book.current = data.chapter; this.room.plan = { kind: 'continue' }; const before = JSON.stringify(this.room.kept.map((k) => k.chapter)); this.list(); this.out.keep(this.book);
    if (before !== JSON.stringify(this.room.kept.map((k) => k.chapter))) this.show();
  }
  /** The two exchange heroes. Not while they are playing. */
  exchange(): boolean { if (this.playing) return false; this.room.seats.reverse(); for (const s of this.room.seats) s.ready = false; this.show(); return true; }
}
