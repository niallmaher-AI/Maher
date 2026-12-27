/**
 * The line to the server for the ten chapters. This is the only file in this folder that knows about the network.
 * Whatever goes wrong is mended in one way: join again, and say which tab this is.
 */
import { Client, type Room } from '@colyseus/sdk';
import { CLOSED } from '../Messages';
import { TWIN, type Ask, type Room2, type Seat, type Tell, type Welcome, type Who } from './Messages';

/** `none`: there is no host at this address. `elsewhere`: the same place was opened in another tab. */
export type Status = 'joining' | 'on' | 'lost' | 'full' | 'elsewhere' | 'none';
const PLACE = 'twin-souls.together.place';
/** Names this tab, so that a refresh returns to the same hero. It says nothing about the person. */
function place(): { token: string; slot: number } {
  try { const p = JSON.parse(sessionStorage.getItem(PLACE) ?? 'null') as { token: string; slot: number } | null; if (p?.token) return p; } catch { /* a new one */ }
  return { token: Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join(''), slot: -1 };
}
const EMPTY: Seat = { here: false, ready: false, paused: false, back: false };

export class Wire {
  status: Status = 'joining';
  welcome: Welcome | null = null;
  room: Room2 = { seats: [{ ...EMPTY }, { ...EMPTY }], plan: { kind: 'new' }, difficulty: 'normal', kept: [], current: null, epoch: 0 };
  /** The line, the seats or the plan have changed. */
  onChange: () => void = () => {};
  onTell: (m: Tell) => void = () => {};
  private line: Room | null = null;
  private readonly me = place();
  private silence = 0;
  private tries = 0;
  private again: ReturnType<typeof setTimeout> | null = null;

  get slot(): Who { return this.welcome?.slot ?? 0; }
  get mine(): Seat { return this.room.seats[this.slot]; }
  get friend(): Seat { return this.room.seats[this.slot ? 0 : 1]; }
  /** Both are here and ready, and nobody has paused. */
  get playing(): boolean { return this.status === 'on' && this.room.seats.every((s) => s.here && s.ready && !s.paused); }

  constructor() {
    // The server speaks every second, so six seconds of silence mean that the line has gone.
    setInterval(() => { if (this.status === 'on' && ++this.silence > 6) this.drop(); }, 1000);
    window.addEventListener('online', () => { if (this.status === 'lost') this.join(); });
  }
  async start(): Promise<void> {
    try { const r = await fetch('coop-host', { cache: 'no-store' }); if (r.ok && (await r.json() as { together?: string }).together === TWIN) { this.join(); return; } } catch { /* nobody there */ }
    this.set('none');
  }
  join(): void {
    if (this.again) clearTimeout(this.again); this.again = null; if (this.status !== 'lost') this.set('joining');
    new Client(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`).join(TWIN, { token: this.me.token, slot: this.me.slot }).then((r) => this.attach(r as unknown as Room), () => this.retry());
  }
  private attach(line: Room): void {
    line.reconnection.enabled = false; this.line = line; this.silence = 0; const mine = () => this.line === line;
    line.onMessage('welcome', (w: Welcome) => { if (!mine()) return; this.silence = this.tries = 0; this.welcome = w; this.me.slot = w.slot; try { sessionStorage.setItem(PLACE, JSON.stringify(this.me)); } catch { /* a refresh will then be a new tab */ } this.status = 'on'; this.onChange(); });
    line.onMessage('tell', (m: Tell) => { if (!mine()) return; this.silence = 0; if (m.t === 'room') { this.room = m.room; this.onChange(); } else if (m.t !== 'beat') this.onTell(m); });
    line.onLeave((code) => { if (!mine()) return; this.line = null; if (code === CLOSED.elsewhere) this.set('elsewhere'); else if (code === CLOSED.full) { this.set('full'); this.again = setTimeout(() => this.join(), 4000); } else this.retry(); });
    line.onError(() => {});
  }
  private set(status: Status): void { if (this.status === status) return; this.status = status; this.onChange(); }
  private drop(): void { const { line } = this; this.line = null; try { void line?.leave(false); } catch { /* it has gone already */ } this.retry(); }
  private retry(): void { this.set('lost'); if (this.again) clearTimeout(this.again); this.again = setTimeout(() => this.join(), Math.min(4000, 300 * 2 ** this.tries++)); }
  say(m: Ask): void { try { this.line?.send('ask', m); } catch { /* it will be noticed by the silence */ } }
  /** For the tests: the line breaks. */
  cut(): void { this.drop(); }
}
