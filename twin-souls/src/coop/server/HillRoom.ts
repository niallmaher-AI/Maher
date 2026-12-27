/** Joins a Session to the network through Colyseus: who sits where, what comes in, and what goes out. */
import { Room, type Client } from '@colyseus/core';
import { CLOSED, type Ask, type Tell, type Welcome } from '../Messages';
import type { Who } from '../rules/DuoFight';
import { HillState, SeatState } from '../State';
import { SaveFile } from './SaveFile';
import { Session } from './Session';

interface Place { token: string | null; client: Client | null; host: boolean }
/** What a browser says when it joins. The token is a random word that names the tab, and says nothing about the person. */
interface Hello { token?: unknown; /** The place that this tab had before the server was last started. */ slot?: unknown }

export class HillRoom extends Room<{ state: HillState }> {
  /** Filled in by main.ts. */
  static file: SaveFile;
  static addresses: () => string[] = () => [];
  static isHost: (ip: string) => boolean = () => false;

  // More than two, so that a third browser can be told politely that both places are taken.
  maxClients = 8;
  autoDispose = false;
  patchRate = 50;
  maxMessagesPerSecond = 120;
  private readonly places: [Place, Place] = [{ token: null, client: null, host: false }, { token: null, client: null, host: false }];
  private session!: Session;
  private dirty = true;

  /** One message that goes wrong must not end the evening. It is written down in Terminal, and the game goes on. */
  onUncaughtException(e: Error, where: string): void { console.error(`  Something went wrong here (${where}), and the game goes on: ${e.stack ?? e.message}`); }
  onCreate(): void {
    const state = new HillState(); state.first = new SeatState(); state.second = new SeatState(); this.state = state;
    this.session = new Session({
      // The record goes first, so that a message never speaks of something that the browser has not heard about.
      tell: (who, m) => { const c = this.places[who].client; if (!c) return; if (this.dirty) { this.copy(); this.broadcastPatch(); } c.send('tell', m); },
      changed: () => { this.dirty = true; }, save: (s, milestone) => HillRoom.file.write(s, milestone), now: Date.now, random: Math.random,
    }, HillRoom.file.read());
    this.onMessage('ask', (client, m: Ask) => { for (const who of [0, 1] as Who[]) if (this.places[who].client === client) this.session.hear(who, m, this.places[who].host); });
    this.clock.setInterval(() => { this.session.tick(); if (this.dirty) this.copy(); }, 50);
    this.clock.setInterval(() => { const beat: Tell = { t: 'beat' }; for (const p of this.places) p.client?.send('tell', beat); }, 1000);
    this.copy();
  }

  onJoin(client: Client, hello: Hello = {}): void {
    const token = typeof hello.token === 'string' ? hello.token.slice(0, 64) : '', wish = hello.slot === 0 || hello.slot === 1 ? hello.slot : -1 as const, { places } = this;
    // The same tab gets its own place back. Then the place it had before the server was restarted, one that nobody has had, or one that stands empty.
    let who = token ? places.findIndex((p) => p.token === token) : -1; const known = who >= 0;
    if (who < 0 && wish !== -1 && !places[wish].token) who = wish; if (who < 0) who = places.findIndex((p) => !p.token); if (who < 0) who = places.findIndex((p) => !p.client);
    if (who < 0) { this.clock.setTimeout(() => client.leave(CLOSED.full), 100); return; } // Not at once: the browser must have finished joining to hear the reason.
    const old = places[who].client, host = HillRoom.isHost(ipOf(client)); places[who] = { token, client, host }; old?.leave(CLOSED.elsewhere);
    const welcome: Welcome = { slot: who as Who, host, addresses: HillRoom.addresses(), savedAt: this.session.savedAt }; client.send('welcome', welcome);
    this.session.join(who as Who, known); console.log(`  Player ${who + 1} is here.`);
  }
  onLeave(client: Client): void {
    const who = this.places.findIndex((p) => p.client === client); if (who < 0) return;
    this.places[who].client = null; this.session.leave(who as Who); console.log(`  Player ${who + 1} has gone. Their place is kept.`);
  }

  /** Copies the session into the shared state. Colyseus works out for itself what is different. */
  private copy(): void {
    this.dirty = false; const { state, session: s } = this, rec = JSON.stringify(s.rec); if (state.rec !== rec) state.rec = rec; state.savedAt = s.savedAt;
    [state.first, state.second].forEach((to, i) => { const from = s.seats[i]; to.here = from.here; to.ready = from.ready; to.paused = from.paused; to.step = from.step; if (from.pose) { const p = from.pose; to.x = p.x; to.y = p.y; to.z = p.z; to.yaw = p.yaw; to.speed = p.speed; to.climbing = !!p.climbing; to.sneaking = !!p.sneaking; } });
  }
}
/** Where a browser is calling from. HillRoom only needs to know whether it is this same computer. */
export function ipOf(client: Client): string { const { ref } = client as unknown as { ref?: { _socket?: { remoteAddress?: string } } }; return ref?._socket?.remoteAddress ?? ''; }
