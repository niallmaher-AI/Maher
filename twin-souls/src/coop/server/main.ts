/**
 * The program that runs on the host Mac:  npm start
 *
 * It hands out the finished game, for one player and for two, and runs the shared session. Nothing leaves the house: there
 * are no accounts and no other server, and it works without the internet.
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { hostname, networkInterfaces } from 'node:os';
import { join, resolve } from 'node:path';
import { matchMaker, Server } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import express from 'express';
import { PORT as USUAL, SESSION } from '../Messages';
import { HillRoom, ipOf } from './HillRoom';
import { SaveFile } from './SaveFile';
import { BookFile } from './BookFile';
import { TwinRoom } from './TwinRoom';
import { TWIN } from '../twin/Messages';

const PORT = Number(process.env.PORT) || USUAL, DIST = resolve('dist');
if (!existsSync(join(DIST, 'coop.html'))) { console.error('The game has not been built yet. Start it with: npm start'); process.exit(1); }

/** This computer's addresses on the home network, the plain numbers first because they always work. */
const numbers = () => Object.values(networkInterfaces()).flat().filter((a) => a!.family === 'IPv4' && !a!.internal && !a!.address.startsWith('169.254.')).map((a) => a!.address);
const local = `${hostname().replace(/\.(local|home|lan)$/i, '')}.local`.toLowerCase();
const addresses = () => [...numbers(), ...(process.platform === 'darwin' ? [local] : [])].map((h) => `http://${h}:${PORT}`);
const own = (ip: string) => { const plain = ip.replace(/^::ffff:/, ''); return plain === '::1' || plain.startsWith('127.') || numbers().includes(plain); };

/** Only pages that came from this server may join, so that no website open in a browser can reach into the game. */
function allowed(host: string | null | undefined, origin: string | null | undefined): boolean {
  const name = (host ?? '').replace(/:\d+$/, '').toLowerCase(); if (!['localhost', '127.0.0.1', '[::1]', local, ...numbers()].includes(name)) return false;
  if (!origin) return true; try { return new URL(origin).host.toLowerCase() === host!.toLowerCase(); } catch { return false; }
}

HillRoom.file = new SaveFile(); HillRoom.addresses = addresses; HillRoom.isHost = own;
TwinRoom.file = new BookFile(); TwinRoom.addresses = addresses; TwinRoom.isHost = (client) => own(ipOf(client));
const http = createServer(), game = new Server({
  greet: false, gracefullyShutdown: false,
  transport: new WebSocketTransport({ server: http, maxPayload: 1024 * 1024, pingInterval: 3000, pingMaxRetries: 3,
    beforeUpgrade: (_client: unknown, context: { headers: Headers }) => (allowed(context.headers.get('host'), context.headers.get('origin')) ? undefined : new Response('Not from here', { status: 403 })) } as ConstructorParameters<typeof WebSocketTransport>[0]),
  express: (app) => {
    app.disable('x-powered-by');
    app.use((req, res, next) => { if (allowed(req.headers.host, req.headers.origin)) { res.setHeader('x-content-type-options', 'nosniff'); next(); } else res.status(403).end(); });
    // The page for two players asks this first, to find out whether there is a host at all.
    app.get('/coop-host', (_req, res) => { res.setHeader('cache-control', 'no-store'); res.json({ game: SESSION, together: TWIN }); });
    app.use(express.static(DIST, { dotfiles: 'ignore', setHeaders: (res, path) => { res.setHeader('cache-control', /[\\/]assets[\\/]/.test(path) ? 'max-age=3600' : 'no-cache'); } }));
  },
});
game.define(SESSION, HillRoom); game.define(TWIN, TwinRoom);

http.on('error', (e: NodeJS.ErrnoException) => {
  console.error(e.code === 'EADDRINUSE' ? `\n  Something is already running at http://localhost:${PORT}. It is probably the game, in another Terminal window.\n  Close that window, then try again.\n` : e.message); process.exit(1);
});
await game.listen(PORT, '0.0.0.0'); await matchMaker.createRoom(SESSION, {}); await matchMaker.createRoom(TWIN, {});
// Whatever still gets past the rooms is written down, and does not stop the program: two people are in the middle of a game.
for (const kind of ['uncaughtException', 'unhandledRejection'] as const) process.on(kind, (e: unknown) => { console.error(`  Something went wrong, and the game goes on: ${e instanceof Error ? e.stack : String(e)}`); });

// A Mac that falls asleep would end the game for both, so it is kept awake for as long as this program runs.
if (process.platform === 'darwin') spawn('caffeinate', ['-dims', '-w', String(process.pid)], { stdio: 'ignore' }).on('error', () => {});
const stop = () => { HillRoom.file.flush(); TwinRoom.file.flush(); process.exit(0); }; process.on('SIGINT', stop); process.on('SIGTERM', stop); process.on('SIGHUP', stop);

const [first, ...rest] = addresses();
console.log(`
  THE TWIN SOULS

  On this Mac, open in Chrome:        http://localhost:${PORT}
  On the other Mac, open in Chrome:   ${first ?? '(no home network found: is Wi-Fi on?)'}${rest.map((a) => `\n                                 or   ${a}`).join('')}

  Leave this window open while you play. To stop, click here and press Control and C.
  The shared games are kept in:        ${HillRoom.file.folder}
`);
