/** Joins a TwinSession to the network: who sits where, what comes in, and what goes out. */
import { Room, type Client } from '@colyseus/core';
import { CLOSED } from '../Messages';
import type { Ask, Tell, Welcome, Who } from '../twin/Messages';
import { BookFile } from './BookFile';
import { TwinSession } from './TwinSession';

interface Place { token: string | null; client: Client | null; host: boolean }
interface Hello { token?: unknown; slot?: unknown }

export class TwinRoom extends Room {
  /** Filled in by main.ts. */
  static file: BookFile;
  static addresses: () => string[] = () => [];
  static isHost: (client: Client) => boolean = () => false;

  maxClients = 8; // More than two, so that a third browser can be told politely that both places are taken.
  autoDispose = false;
  maxMessagesPerSecond = 200;
  private readonly places: [Place, Place] = [{ token: null, client: null, host: false }, { token: null, client: null, host: false }];
  private session!: TwinSession;

  /** One message that goes wrong must not end the evening. It is written down in Terminal, and the game goes on. */
  onUncaughtException(e: Error, where: string): void { console.error(`  Something went wrong here (${where}), and the game goes on: ${e.stack ?? e.message}`); }
  onCreate(): void {
    this.session = new TwinSession({ tell: (who, m: Tell) => this.places[who].client?.send('tell', m), keep: (book) => TwinRoom.file.write(book), now: Date.now, random: Math.random }, TwinRoom.file.read());
    this.onMessage('ask', (client, m: Ask) => {
      const who = this.places.findIndex((p) => p.client === client); if (who < 0 || !m || typeof m !== 'object') return;
      if (m.t === 'swap') { if (this.session.exchange()) { this.places.reverse(); this.places.forEach((p, i) => p.client?.send('welcome', this.welcome(i as Who))); } return; }
      this.session.hear(who as Who, m);
    });
    this.clock.setInterval(() => this.session.tick(), 250);
    this.clock.setInterval(() => { for (const p of this.places) p.client?.send('tell', { t: 'beat' } satisfies Tell); }, 1000);
  }
  private welcome(who: Who): Welcome { return { slot: who, host: this.places[who].host, addresses: TwinRoom.addresses() }; }

  onJoin(client: Client, hello: Hello = {}): void {
    const token = typeof hello.token === 'string' ? hello.token.slice(0, 64) : '', wish = hello.slot === 0 || hello.slot === 1 ? hello.slot : -1 as const, { places } = this;
    // The same tab gets its own place back. Then the place it had before the server was restarted, one that nobody has had, or one that stands empty.
    let who = token ? places.findIndex((p) => p.token === token) : -1; const known = who >= 0;
    if (who < 0 && wish !== -1 && !places[wish].token) who = wish; if (who < 0) who = places.findIndex((p) => !p.token); if (who < 0) who = places.findIndex((p) => !p.client);
    if (who < 0) { this.clock.setTimeout(() => client.leave(CLOSED.full), 100); return; }
    const old = places[who].client; places[who] = { token, client, host: TwinRoom.isHost(client) }; if (old) { this.session.leave(who as Who); old.leave(CLOSED.elsewhere); }
    client.send('welcome', this.welcome(who as Who)); this.session.join(who as Who, known); console.log(`  Ten chapters: player ${who + 1} is here.`);
  }
  onLeave(client: Client): void {
    const who = this.places.findIndex((p) => p.client === client); if (who < 0) return;
    this.places[who].client = null; this.session.leave(who as Who); console.log(`  Ten chapters: player ${who + 1} has gone. Their place is kept.`);
  }
}
