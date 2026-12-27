/**
 * How two browsers that run the same story keep in step. There is no 3D and no network in this file.
 *
 * Both tell the same story, so both come to the same questions in the same order. Every question has the next NUMBER, and
 * an answer is sent with its number. Everything that a player sets going is a DEED: it goes to the server first, and is only
 * carried out when it comes back, one after another, on both.
 */
import type { Act, Ask, Kind, Result, Vote, Who } from './Messages';

/** A question that is being asked at this moment. */
export interface Ballot {
  /** Gives or changes this player's answer. */
  vote(value: unknown): void;
  readonly done: Promise<Result>;
  /** What each has answered so far. Undefined for no answer. */
  readonly votes: [unknown, unknown];
  /** Called when an answer has come in. */
  onVote: () => void;
}

export class Agreement {
  epoch = 0;
  private step = 0;
  /** Results that came before this browser had got as far as the question. */
  private readonly early = new Map<number, Result>();
  private readonly heard = new Map<number, unknown>();
  private readonly open = new Map<number, { settle: (r: Result) => void; ballot: Ballot }>();
  /** The number of the last deed that has been finished here. */
  finished = 0;
  /** When each deed was last carried out. */
  private readonly last = new Map<string, number>();
  readonly queue: Act[] = [];
  constructor(private readonly slot: () => Who, private readonly say: (m: Ask) => void) {}

  /** Both begin again. Whatever was open is forgotten. */
  restart(epoch: number): void { this.epoch = epoch; this.step = this.finished = 0; this.early.clear(); this.heard.clear(); this.open.clear(); this.last.clear(); this.queue.length = 0; }

  ask(kind: Kind, label: string): Ballot {
    const step = ++this.step, { epoch } = this, me = this.slot(); let settle: (r: Result) => void = () => {};
    const done = new Promise<Result>((r) => { settle = r; }), votes: [unknown, unknown] = [undefined, undefined], other = me ? 0 : 1; if (this.heard.has(step)) { votes[other] = this.heard.get(step); this.heard.delete(step); }
    const ballot: Ballot = { done, votes, onVote: () => {}, vote: (value) => { if (epoch !== this.epoch || !this.open.has(step)) return; votes[me] = value; this.say({ t: 'vote', epoch, v: { step, kind, label: label.slice(0, 120), value } }); ballot.onVote(); } };
    const early = this.early.get(step); if (early) { this.early.delete(step); settle(early); } else this.open.set(step, { settle, ballot });
    return ballot;
  }
  /** Gives an answer at once, and waits for the result. */
  meet(kind: Kind, label: string, value: unknown): Promise<Result> { const b = this.ask(kind, label); b.vote(value); return b.done; }

  hearVote(v: Vote): void { const o = this.open.get(v.step); if (!o) { if (v.step > this.step) this.heard.set(v.step, v.value); return; } o.ballot.votes[this.slot() ? 0 : 1] = v.value; o.ballot.onVote(); }
  hearResult(r: Result): void { const o = this.open.get(r.step); this.heard.delete(r.step); if (o) { this.open.delete(r.step); o.settle(r); } else if (r.step > this.step) this.early.set(r.step, r); }

  deed(key: string): void { this.say({ t: 'deed', epoch: this.epoch, d: { key, after: this.finished } }); }
  /**
   * Takes the next deed. When both press at the same moment, the same deed is asked for twice. The second was asked for by
   * somebody who had not yet seen the first being done, so it is left out, on both sides alike.
   */
  next(): Act | null {
    for (let a = this.queue.shift(); a; a = this.queue.shift()) { if ((this.last.get(a.key) ?? 0) > a.after) { this.finished = a.n; continue; } this.last.set(a.key, a.n); return a; }
    return null;
  }
}

/** Dice that fall the same way on both sides. */
export function dice(seed: number): () => number {
  let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
