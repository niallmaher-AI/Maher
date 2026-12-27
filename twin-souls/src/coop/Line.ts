/**
 * The line to the server on the host Mac, through Colyseus. This is the only file in the browser that knows about the network.
 *
 * Whatever goes wrong (a refresh, Wi-Fi that drops, a laptop that was closed, a host that was restarted) is mended in one and
 * the same way: join again and say which tab this is. The server gives the old place back and tells the browser how things stand.
 */
import { Client, type Room } from '@colyseus/sdk';
import { CLOSED, SESSION, type Ask, type Pose, type Saved, type Tell, type Welcome } from './Messages';
import type { Who } from './rules/DuoFight';
import { readRecord, type Rec, type Request } from './rules/Record';
import type { HillState, SeatState } from './State';

export interface Seat { here: boolean; ready: boolean; paused: boolean }
/** `none`: there is no host at this address. `elsewhere`: the same place was opened in another tab. */
export type Status = 'joining' | 'on' | 'lost' | 'full' | 'elsewhere' | 'none';

const PLACE = 'twin-souls.coop.place', COPY = 'twin-souls.coop.copy';
/** Names this tab, so that a refresh returns to the same hero. It says nothing about the person. */
function place(): { token: string; slot: number } {
  try { const p = JSON.parse(sessionStorage.getItem(PLACE) ?? 'null') as { token: string; slot: number } | null; if (p?.token) return p; } catch { /* a new one */ }
  return { token: Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join(''), slot: -1 };
}
/** This browser's own copy of the campaign, in case something happens to the host's file. */
export function copyHere(): Saved | null { try { const s = JSON.parse(localStorage.getItem(COPY) ?? 'null') as Saved | null, rec = readRecord(s?.rec); return s && rec ? { at: Number(s.at) || 1, rec } : null; } catch { return null; } }

export class Line {
  status: Status = 'joining';
  welcome: Welcome | null = null;
  rec: Rec | null = null;
  seats: [Seat, Seat] = [{ here: false, ready: false, paused: false }, { here: false, ready: false, paused: false }];
  onStatus: () => void = () => {};
  /** The record or the seats have changed. */
  onState: () => void = () => {};
  onPose: (p: Pose) => void = () => {};
  onTell: (m: Tell) => void = () => {};
  private room: Room | null = null;
  private readonly me = place();
  private text = '';
  private step = -1;
  /** Where the server last saw this player, for somebody who has refreshed the page. */
  last: Pose | null = null;
  private silence = 0;
  private asked = Date.now();
  private tries = 0;
  private again: ReturnType<typeof setTimeout> | null = null;

  get slot(): Who { return this.welcome?.slot ?? 0; }
  get friend(): Seat { return this.seats[this.slot === 0 ? 1 : 0]; }
  get mine(): Seat { return this.seats[this.slot]; }
  /** Both are here and ready and nobody has paused, so the game goes on. */
  get playing(): boolean { return this.status === 'on' && this.seats.every((s) => s.here && s.ready && !s.paused); }

  constructor() {
    // A line can go dead without closing. The server speaks every second, so six seconds of silence means that it has gone.
    // Seconds are counted here one at a time, so that a computer which was merely busy for a while does not jump to conclusions.
    setInterval(() => { if (this.status === 'on' && ++this.silence > 6) this.drop(this.room); }, 1000);
    window.addEventListener('online', () => { if (this.status === 'lost') this.join(); });
  }

  /** Is there a host here at all? A copy of the game that is opened in some other way has none. */
  async look(): Promise<boolean> { try { const r = await fetch('coop-host', { cache: 'no-store' }); return r.ok && (await r.json() as { game?: string }).game === SESSION; } catch { return false; } }

  async start(): Promise<void> { if (await this.look()) this.join(); else this.set('none'); }
  join(): void {
    if (this.again) clearTimeout(this.again); this.again = null; if (this.status !== 'lost') this.set('joining');
    const client = new Client(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`);
    client.join<HillState>(SESSION, { token: this.me.token, slot: this.me.slot }).then((room) => this.attach(room as unknown as Room), () => this.retry());
  }
  private attach(room: Room): void {
    room.reconnection.enabled = false; // Joining again does the same, and also works after the host has been restarted.
    this.room = room; this.silence = 0; this.step = -1; const mine = () => this.room === room;
    room.onMessage('welcome', (w: Welcome) => {
      if (!mine()) return; this.silence = 0; this.welcome = w; this.tries = 0; this.me.slot = w.slot; try { sessionStorage.setItem(PLACE, JSON.stringify(this.me)); } catch { /* a refresh will then be a new tab */ }
      const own = copyHere(); if (!w.savedAt && own) this.say({ t: 'offer', saved: own }); this.status = 'on'; const s = room.state as unknown as HillState | undefined; if (s?.rec) this.read(s); this.onStatus();
    });
    room.onMessage('tell', (m: Tell) => { if (!mine()) return; this.silence = 0; if (m.t !== 'beat') this.onTell(m); });
    room.onStateChange((s) => { if (mine()) { this.silence = 0; this.read(s as unknown as HillState); } });
    room.onLeave((code) => { if (!mine()) return; this.room = null; if (code === CLOSED.elsewhere) this.set('elsewhere'); else if (code === CLOSED.full) { this.set('full'); this.again = setTimeout(() => this.join(), 4000); } else this.retry(); });
    room.onError(() => {});
  }
  private read(s: HillState): void {
    if (!this.welcome) return; // Read again as soon as it is known which of the two this is.
    const seat = (x: SeatState): Seat => ({ here: !!x.here, ready: !!x.ready, paused: !!x.paused }), seats: [Seat, Seat] = [seat(s.first), seat(s.second)], changed = JSON.stringify(seats) !== JSON.stringify(this.seats); this.seats = seats;
    if (s.rec !== this.text && s.rec) { this.text = s.rec; this.rec = JSON.parse(s.rec) as Rec; this.onState(); if (s.savedAt) try { localStorage.setItem(COPY, JSON.stringify({ at: s.savedAt, rec: this.rec })); } catch { /* the host has it */ } } else if (changed) this.onState();
    const own = this.slot === 0 ? s.first : s.second; if (own.step && !this.last) this.last = { x: own.x, y: own.y, z: own.z, yaw: own.yaw, speed: 0 };
    const f = this.slot === 0 ? s.second : s.first; if (f.step && f.step !== this.step) { this.step = f.step; this.onPose({ x: f.x, y: f.y, z: f.z, yaw: f.yaw, speed: f.speed, climbing: f.climbing, sneaking: f.sneaking }); }
  }
  private set(status: Status): void { if (this.status === status) return; this.status = status; this.onStatus(); }
  private drop(room: Room | null): void { this.room = null; try { void room?.leave(false); } catch { /* it has gone already */ } this.retry(); }
  private retry(): void { this.set('lost'); if (this.again) clearTimeout(this.again); this.again = setTimeout(() => this.join(), Math.min(4000, 300 * 2 ** this.tries++)); }

  say(m: Ask): void { if (this.room) try { this.room.send('ask', m); } catch { /* it will be noticed by the silence */ } }
  /** Asks the server for something. Every request has a number of its own. */
  ask(r: Request): void { this.asked = Math.max(this.asked + 1, Date.now()); this.say({ t: 'ask', id: this.asked, r }); }
}
