/**
 * "Test this Mac": how many pictures a second can this computer draw in the busiest places? The camera stands where four
 * chapters begin and turns once round, always in the same way, so that two computers can be compared fairly.
 *
 * It first uses the best quality. If that is too slow somewhere, it stays in the slowest place and gives up one step of
 * quality after another (see AutoQuality.ts) until the game runs well. Automatic quality then starts from there.
 */
import { Vector3 } from '@babylonjs/core';
import { AutoQuality, LAST_STEP, STEPS } from './AutoQuality';
import { startOf } from './Chapters';
import type { Game } from './Game';
import type { Chapter } from './GameState';

/** Pictures in a second: over a whole turn, and in the slowest twentieth of it. */
export interface Speed { average: number; slowest: number }
export interface SpeedResult {
  when: string; computer: string; screen: string;
  places: ({ name: string } & Speed)[];
  /** The step of automatic quality that ran well, and how fast the slowest place was with it. */
  step: number; then: Speed;
}

/** The places are only numbered in the report, so that it gives nothing away. */
const PLACES: Chapter[] = [1, 3, 5, 7];
/** Seconds: for the first turn, which is not counted because things are still being prepared, then the real turn, and each later try. */
const WARM = 2.5, TURN = 8, TRY = 3.5;
/** What counts as running well. */
export const good = (s: Speed): boolean => s.average >= 55 && s.slowest >= 30;

/** From the time that each picture took, in seconds. */
export function speedOf(times: readonly number[]): Speed {
  if (!times.length) return { average: 0, slowest: 0 };
  const sorted = [...times].sort((a, b) => b - a), worst = sorted.slice(0, Math.max(1, Math.ceil(sorted.length / 20))), rate = (list: readonly number[]) => Math.round(list.length / list.reduce((a, b) => a + b, 0) * 10) / 10;
  return { average: rate(times), slowest: rate(worst) };
}

/** The results as plain text, to copy into a message. It says nothing about the player. */
export function report(r: SpeedResult): string {
  const line = (name: string, s: Speed) => `${name}: ${s.average} on average, ${s.slowest} at the slowest`;
  return ['The Twin Souls: speed test', `Graphics: ${r.computer}`, `Picture: ${r.screen}`, '', 'Pictures in a second, best quality', ...r.places.map((p) => line(p.name, p)), '',
    r.step === 0 ? 'The best quality runs well here.' : `${good(r.then) ? 'Runs well' : 'Fastest found'} at quality step ${r.step + 1} of ${LAST_STEP + 1}.`, ...(r.step ? [line('Slowest place then', r.then)] : [])].join('\n');
}

export class SpeedTest {
  running = false;
  private times: number[] | null = null;
  private stopped = false;
  private next: (() => void) | null = null;
  constructor(private readonly game: Game) {}

  /** Called after every picture. */
  frame(seconds: number): void { if (!this.running) return; if (document.hidden) this.stopped = true; this.times?.push(seconds); const go = this.next; this.next = null; go?.(); }
  stop(): void { this.stopped = true; }

  /** Null if it was stopped, or the page was hidden, which makes browsers slow down. */
  async run(say: (text: string) => void): Promise<SpeedResult | null> {
    if (this.running) return null; const { game } = this, { atmosphere } = game.world, { settings } = game;
    this.running = true; this.stopped = false; const places: SpeedResult['places'] = [], show = (step: number) => atmosphere.setPicture(STEPS[step]);
    try {
      show(0);
      for (const [i, chapter] of PLACES.entries()) {
        say(`Place ${i + 1} of ${PLACES.length}`); await this.go(chapter);
        const speed = await this.turn(TURN); if (this.stopped) return null; places.push({ name: `Place ${i + 1}`, ...speed });
      }
      const slow = places.reduce((a, b) => (b.average < a.average ? b : a)); let step = 0, then: Speed = { average: slow.average, slowest: slow.slowest };
      if (!places.every(good)) {
        await this.go(PLACES[places.indexOf(slow)]);
        while (step < LAST_STEP && !good(then)) { show(++step); say(`Finding the best quality for this computer: step ${step} of ${LAST_STEP}`); await this.turn(1.5); then = await this.turn(TRY); if (this.stopped) return null; }
      }
      const engine = game.engine;
      return { when: new Date().toISOString(), computer: engine.getGlInfo().renderer, screen: `${Math.round(engine.getRenderingCanvas()!.clientWidth)} by ${Math.round(engine.getRenderingCanvas()!.clientHeight)}, ${window.devicePixelRatio} dots to a point`, places, step, then };
    } finally {
      this.running = false; this.times = null; game.camera.view(null);
      if (settings.quality === 'auto') show(new AutoQuality(settings.autoStep).step); else atmosphere.setQuality(settings.quality);
      game.look(1);
    }
  }
  private async go(chapter: Chapter): Promise<void> {
    this.game.look(chapter); this.at = startOf(chapter); this.aim(0);
    await Promise.race([this.game.scene.whenReadyAsync(), new Promise((r) => setTimeout(r, 8000))]); await this.turn(WARM);
  }
  private at = { x: 0, y: 0, z: 0 };
  /** Turns once round in this many seconds. */
  private async turn(seconds: number): Promise<Speed> {
    const times: number[] = this.times = []; let spent = 0, seen = 0;
    while (spent < seconds && !this.stopped) { this.aim(spent / seconds); await new Promise<void>((r) => { this.next = r; }); while (seen < times.length) spent += times[seen++]; }
    this.times = null; return speedOf(times);
  }
  private aim(share: number): void {
    const { x, y, z } = this.at, a = share * Math.PI * 2, eye = new Vector3(x - Math.sin(a) * 4, y + 2.1, z - Math.cos(a) * 4);
    this.game.camera.view({ position: eye, target: new Vector3(x + Math.sin(a) * 6, y + 1.3, z + Math.cos(a) * 6), lens: 0.95 });
  }
}
