/**
 * What Kael can do below the door in Chapter Ten: give four people their names, live through somebody else's last evening, read the
 * cards on the sixteen lamps, and ask the swords for a hint. The rules of the puzzles are in LastPuzzles.ts, and the great scenes are
 * in LastFinale.ts.
 */
import { LAST_HINTS } from '../data/last';
import { controls } from '../game/Controls';
import type { Game } from '../game/Game';
import { BEDTIME_AT, LAMPS_AT, LOWER_Y, NAMELESS, NX } from '../world/LastShape';
import { allCalled, doNext, howMany, LAMPS_NEEDED, LAST_EVENING, nextName, readCalled, readEvening, type Bedtime, type Called, type Name } from './LastPuzzles';
import { hopes } from './Legacy';
import type { Restart } from './StartAgain';

type Puzzle = keyof typeof LAST_HINTS;
interface Offer { x: number; y: number; z: number; radius: number; prompt: string; use: () => void; quiet: boolean }

const NUMBERS = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'All sixteen'];
const WHO = ['the old man with the spade', 'the small round woman', 'the thin man on the floor', 'the tall woman'];
const CALL: Record<Name, string> = { osric: 'Osric', elfled: 'Elfled', godwin: 'Godwin', bertha: 'Bertha' };
/** What each thing is like when it is done at the right time, and what Solara says is next. */
const DID: Record<Bedtime, string> = {
  candle: 'It goes out, and leaves a smell of evenings. On the landing somebody says, "Well, that is a mercy."',
  book: 'It is too dark to read. Solara begins it, by heart. She does all of the voices.',
  basin: 'The water is cold, and it goes brown with ink at once. "BOTH hands," says Umbra, to nobody.',
  milk: 'It is still warm. It has been warm for a very long time.',
  boots: 'Two pairs, and all four of them have been mended.',
};
const NEXT: Record<Bedtime, string> = { candle: 'Put out the candle first.', book: 'Now the book. I will do the voices.', basin: 'Now wash your hands.', milk: 'Now the milk, before anything else.', boots: 'And now the boots.' };

export class LastLife {
  private told: Partial<Record<Puzzle, number>> = {};
  /** Something here is still going on after it was asked for. */
  busy = false;
  constructor(private readonly game: Game) {}
  private get here(): boolean { return this.game.chapter === 10; }
  private get called(): Called { return readCalled(this.game.state.data.flags); }
  private get evening(): Bedtime[] { return readEvening(this.game.state.data.flags.ln_evening); }
  /** How many of the sixteen lamps are burning. */
  get lamps(): number { return hopes(this.game.state.data).filter((h) => h.met).length; }

  reset(): void { this.told = {}; this.busy = false; if (this.game.state.data.chapter === 10) this.count(); }
  /** After anything that might light a lamp. */
  count(): void {
    const s = this.game.state, f = s.data.flags, late = hopes(s.data).filter((h) => ['idony', 'nan', 'pell'].includes(h.id) && !h.met).length;
    controls.words.leader = f.m_choice === 'accept' && !f.thrale_freed ? 'General Thrale' : 'Sergeant Kerrow'; controls.words.lamps = NUMBERS[this.lamps];
    s.set('ln_hopeful', this.lamps >= LAMPS_NEEDED);
    if (s.has('ln_arrived') && late && !s.has('ln_late_known')) s.set('ln_late_known'); if (!late && s.has('ln_late_known') && !s.has('ln_late_done')) s.set('ln_late_done');
    this.game.world.sync(false);
  }

  // --- Things to use --------------------------------------------------------------------------------

  offers(): Offer[] {
    if (!this.here || this.game.player.z < 104 || this.game.player.z > 142) return []; const list = hopes(this.game.state.data);
    return LAMPS_AT.map(({ x, z }, i): Offer => ({ x, y: LOWER_Y, z, radius: 1.8, prompt: list[i].met ? 'Read the card on the lamp' : 'Read the card on the dark lamp', quiet: false,
      use: () => { const { met, about, missed } = list[i]; void this.game.playScene(() => this.game.dialogueUI.read(met ? 'A lamp, burning' : 'A lamp that was never lit', met ? `${about}.` : missed)); } }));
  }
  /** Somebody has just been given a name. */
  naming(): void {
    const g = this.game, now = this.called; g.audio.play('whisper'); g.saveSoon(); if (!allCalled(now) || this.busy) return;
    const right = howMany(now); if (right < 4) { g.hud.think(right ? `All four of them have something to answer to. ${NUMBERS[right]} of them ${right === 1 ? 'looks' : 'look'} as if it fitted.` : 'All four of them have something to answer to, and not one of them is answering.'); g.again.turned('names'); return; }
    this.busy = true; void g.clock.wait(0.6).then(async () => { await g.playScene(async () => { g.audio.play('perfect'); await g.dialogue.run('ln_names_right'); }); this.busy = false; await this.gate(); g.save(); });
  }
  /** The next thing that two children did, on the evening when they went to shut the door. */
  bedtime(what: Bedtime): void {
    const g = this.game, s = g.state, was = this.evening, now = doNext(was, what); if (this.busy) return; s.set('ln_evening', now.join()); g.saveSoon();
    if (now.length <= was.length) { g.audio.play('block'); g.hud.think(was.length ? 'The candle is burning again. That was not how it went. They must have begun it differently, or gone on with something else.' : 'Nothing happens. That was not what they did first.'); g.again.turned('bed'); g.world.sync(false); return; }
    g.audio.play(what === 'candle' ? 'shadow' : what === 'book' ? 'page' : what === 'basin' ? 'pickup' : 'light'); g.hud.think(DID[what]); g.world.sync(false); if (now.length < LAST_EVENING.length) return;
    this.busy = true; void g.clock.wait(1.6).then(async () => { await g.playScene(async () => { g.audio.play('perfect'); await g.dialogue.run('ln_bed_right'); }); this.busy = false; await this.gate(); g.save(); });
  }
  /** The gate has two bolts, and each of the puzzles draws one. */
  private async gate(): Promise<void> {
    const g = this.game, s = g.state; if (s.has('ln_way_open') || !s.has('ln_names_done') || !s.has('ln_bed_done')) return;
    s.set('ln_way_open'); g.audio.play('stone'); await g.playScene(() => g.dialogue.run('ln_gate'));
  }

  /** What there is to hear once the story is over. */
  silence(): string | null {
    const f = this.game.state.data.flags; if (!f.ln_home) return null;
    return f.last_end === 'hold' ? 'Wren: "I haven\'t got any swords, have I? I\'ve got a lantern. It doesn\'t say much."' : f.last_end === 'crown' ? 'They do not hum. They have not said anything since I put it on. They must be tired.' : 'Nothing. They are two very well-made swords. I tell them that it is a fine morning, all the same.';
  }

  // --- Beginning again, and hints ----------------------------------------------------------------------

  private get puzzle(): Puzzle | null {
    if (!this.here || this.busy) return null; const { player: p, state: s } = this.game; if (p.y < -16) return null;
    if (p.x < NX - 16.5 && !s.has('ln_names_done')) return 'names'; return p.x > NX + 16.5 && p.z < 46 && !s.has('ln_bed_done') ? 'bed' : null;
  }
  get restart(): Restart {
    const g = this.game, id = this.puzzle;
    if (id === 'names' && this.called.some(Boolean)) return () => { for (let i = 0; i < 4; i++) g.state.set(`ln_called_${i}`, ''); g.hud.think('Never mind. Those were only guesses.'); };
    if (id === 'bed' && this.evening.length) return () => { g.state.set('ln_evening', ''); g.world.sync(false); g.hud.think('It is evening again, and the candle is lit.'); };
    return null;
  }
  /** As everywhere: a small hint, a plainer one, and then the next step. A cat saves him the first, and walks to the last. */
  hint(): string | null {
    const id = this.puzzle; if (!id) return null; const g = this.game, cat = g.cityLife.withKael, step = g.again.isLost(id) ? 2 : this.told[id] ?? (cat ? 1 : 0); this.told[id] = Math.min(2, step + 1);
    const next = this.nextStep(id); if (cat && step > 0) g.cityLife.showTheWay(next.x, next.z);
    return step === 0 ? LAST_HINTS[id].small : step === 1 ? LAST_HINTS[id].plain : next.text;
  }
  private nextStep(id: Puzzle): { x: number; z: number; text: string } {
    if (id === 'bed') { const what = LAST_EVENING[this.evening.length]; return { ...BEDTIME_AT[what], text: `Solara: "${NEXT[what]}"` }; }
    const { who, name } = nextName(this.called) ?? { who: 0, name: 'godwin' as Name }; return { x: NAMELESS[who].x, z: NAMELESS[who].z, text: `Umbra: "I think that ${WHO[who]} is ${CALL[name]}."` };
  }
}
