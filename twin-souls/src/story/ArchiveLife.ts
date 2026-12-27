/**
 * What Kael can work on Greywater: the two ladles, the five letters, the three wheels, the old light, and the hints. The
 * rules of the puzzles are in ArchivePuzzles.ts, and the great scenes are in ArchiveFinale.ts.
 */
import { ARCHIVE_HINTS } from '../data/archive';
import { controls } from '../game/Controls';
import type { Game } from '../game/Game';
import { ARCHIVE_Y, AX, CLIPS, LIGHT, WAXHOUSE, WHEELS } from '../world/ArchiveShape';
import { SOLARA_COLOUR } from '../world/Materials';
import { CATALOGUE, catalogueRight, LETTERS, LETTERS_START, lettersRight, pourWax, readLetters, readWax, readWheels, swapLetters, turnWheel, WAX_START, waxReady, waxSteps, WHEELS_START, writeWax, type WaxMove } from './ArchivePuzzles';
import type { Restart } from './StartAgain';

type Puzzle = keyof typeof ARCHIVE_HINTS;
interface Offer { x: number; y: number; z: number; radius: number; prompt: string; use: () => void; quiet: boolean }

const NUMBERS = ['nothing', 'one measure', 'two measures', 'three measures', 'four measures', 'five measures'];
const PLACES = ['first', 'second', 'third', 'fourth', 'last'];
const STEPS: Record<WaxMove, string> = {
  fill_big: 'Fill the large ladle from the vat.', fill_small: 'Fill the small ladle from the vat.', empty_big: 'Tip the large ladle back into the vat.', empty_small: 'Tip the small ladle back into the vat.',
  big_to_small: 'Pour the large ladle into the small one.', small_to_big: 'Pour the small ladle into the large one.',
};

export class ArchiveLife {
  /** The clip whose letter Kael has in his hand. It hangs there again if he walks off. */
  private carried: number | null = null;
  private told: Partial<Record<Puzzle, number>> = {};
  constructor(private readonly game: Game) {}
  private get here(): boolean { return this.game.chapter === 6; }
  private get wax() { return readWax(this.game.state.data.flags.gw_wax_at); }
  private get letters() { return readLetters(this.game.state.data.flags.gw_letters_at); }
  private get wheels() { return readWheels(this.game.state.data.flags.gw_wheels_at); }

  reset(): void { this.carried = null; this.told = {}; if (this.here) this.measure(); }

  // --- The wax --------------------------------------------------------------------------

  /** Fills in what the conversation at the vat says about the ladles. */
  private measure(): void { const { big, small } = this.wax; controls.words.ladles = `Now there ${big === 0 || big === 1 ? 'is' : 'are'} ${NUMBERS[big]} in the large one, and ${NUMBERS[small]} in the small one.`; }
  work(): void { const g = this.game; this.measure(); void g.playScene(() => g.dialogue.run('gw_ladles')).then(() => g.saveSoon()); }
  pour(move: WaxMove): void {
    const g = this.game, after = pourWax(this.wax, move); g.state.set('gw_wax_at', writeWax(after)); g.state.set('gw_four', waxReady(after)); this.measure(); g.audio.play('step');
    if (!waxReady(after)) g.again.turned('wax');
  }
  seal(): void { const g = this.game; g.state.set('gw_sealed'); g.audio.play('block'); g.save(); }

  // --- The light ------------------------------------------------------------------------

  /** The men on the shingle were only ever waiting for this. */
  light(): void {
    const g = this.game; g.state.set('gw_light_lit'); g.audio.play('light'); g.world.atmosphere.burst(LIGHT.x, 10.2, LIGHT.z, SOLARA_COLOUR, 60, true); g.consequences.apply([{ xp: 60 }]);
    g.hud.think('Two short, one long. Out on the west shore somebody shouts, "There! What did I tell you?" And then there is only the sea.'); g.save();
  }

  // --- The letters, and the wheels --------------------------------------------------------

  private get sorting(): boolean { const s = this.game.state; return s.has('gw_met') && !s.has('gw_orders_done'); }
  private get turning(): boolean { const s = this.game.state; return s.has('gw_strip') && !s.has('gw_red_open'); }

  offers(): Offer[] {
    if (!this.here) return []; const out: Offer[] = [], y = ARCHIVE_Y, held = this.carried;
    if (this.sorting) CLIPS.forEach((c, i) => {
      const on = this.letters[i], spot = { x: c.x, y, z: c.z - 0.5, radius: 1.8, quiet: false };
      out.push(held === null ? { ...spot, prompt: `Take down ${LETTERS[on].name}`, use: () => this.take(i) } : { ...spot, prompt: held === i ? 'Hang it up here again' : `Hang it here, in place of ${LETTERS[on].name}`, use: () => this.hang(i) });
    });
    if (this.turning) WHEELS.forEach((w, i) => { const { asks, words } = CATALOGUE[i]; out.push({ x: w.x, y, z: w.z - 0.5, radius: 1.8, prompt: `Turn the wheel: ${asks}? It says ${words[this.wheels[i]]}`, use: () => this.turn(i), quiet: false }); });
    return out;
  }
  private take(clip: number): void { const g = this.game; g.kael.play('reach'); g.audio.play('page'); this.carried = clip; g.hud.think(LETTERS[this.letters[clip]].look); }
  private hang(clip: number): void {
    const g = this.game, from = this.carried; if (from === null) return; g.kael.play('reach'); g.audio.play('page'); this.carried = null;
    const now = swapLetters(this.letters, from, clip); g.state.set('gw_letters_at', now.join()); g.world.sync(false);
    if (lettersRight(now)) { g.audio.play('light'); void g.playScene(() => g.dialogue.run('gw_letters_done')).then(() => g.save()); return; }
    if (from !== clip) g.again.turned('letters'); g.saveSoon();
  }
  private turn(wheel: number): void {
    const g = this.game, now = turnWheel(this.wheels, wheel); g.kael.play('reach'); g.audio.play('stone'); g.state.set('gw_wheels_at', now.join());
    if (catalogueRight(now)) { g.state.set('gw_red_open'); g.camera.bump(0.12); void g.playScene(() => g.dialogue.run('gw_catalogue')).then(() => g.save()); return; }
    g.again.turned('wheels'); g.saveSoon();
  }

  // --- Beginning again, and hints -------------------------------------------------------------

  /** Which puzzle Kael is standing beside. */
  private get puzzle(): Puzzle | null {
    if (!this.here) return null; const { player: p, state: s } = this.game, near = (x: number, z: number, r: number) => Math.hypot(p.x - x, p.z - z) < r;
    if (p.y > -5) return s.has('gw_pell_met') && !s.has('gw_sealed') && near(WAXHOUSE.x, WAXHOUSE.z, 7) ? 'wax' : null;
    if (this.sorting && p.x > AX + 18 && p.z < 136.5) return 'letters';
    return this.turning && near(WHEELS[1].x, WHEELS[1].z, 7) ? 'wheels' : null;
  }
  get restart(): Restart {
    const s = this.game.state, id = this.puzzle;
    if (id === 'wax' && writeWax(this.wax) !== writeWax(WAX_START)) return () => { s.set('gw_wax_at', writeWax(WAX_START)); s.set('gw_four', false); this.measure(); };
    if (id === 'letters' && (this.carried !== null || this.letters.join() !== LETTERS_START.join())) return () => { this.carried = null; s.set('gw_letters_at', LETTERS_START.join()); };
    if (id === 'wheels' && this.wheels.join() !== WHEELS_START.join()) return () => s.set('gw_wheels_at', WHEELS_START.join());
    return null;
  }
  /** As everywhere: a small hint, a plainer one, and then the next step. A cat saves him the first, and walks to the last. */
  hint(): string | null {
    const id = this.puzzle; if (!id) return null;
    const g = this.game, cat = g.cityLife.withKael, step = g.again.isLost(id) ? 2 : this.told[id] ?? (cat ? 1 : 0); this.told[id] = Math.min(2, step + 1);
    if (step === 0) return ARCHIVE_HINTS[id].small; const next = this.nextStep(id); if (cat) g.cityLife.showTheWay(next.x, next.z);
    return step === 1 ? ARCHIVE_HINTS[id].plain : `Umbra: "${next.text}"`;
  }
  private nextStep(id: Puzzle): { x: number; z: number; text: string } {
    if (id === 'wax') { const [move] = waxSteps(this.wax); return { x: WAXHOUSE.x - 0.5, z: WAXHOUSE.z, text: move ? `${STEPS[move]} Then ask me again.` : 'That is four. Pour it into the mould, before somebody sneezes.' }; }
    if (id === 'letters') {
      const at = this.letters, wrong = Math.max(0, at.findIndex((l, i) => l !== i)), held = this.carried === null ? wrong : at[this.carried], from = this.carried ?? at.indexOf(wrong);
      return this.carried === null ? { x: CLIPS[from].x, z: CLIPS[from].z - 1, text: `Take down ${LETTERS[wrong].name}, and hang it ${PLACES[wrong]} from the left.` } : { x: CLIPS[held].x, z: CLIPS[held].z - 1, text: `That one goes ${PLACES[held]} from the left.` };
    }
    const wheel = Math.max(0, this.wheels.findIndex((k, i) => k !== CATALOGUE[i].answer)), { asks, words, answer } = CATALOGUE[wheel];
    return { x: WHEELS[wheel].x, z: WHEELS[wheel].z - 1, text: `${asks}? Turn that one until it says ${words[answer]}. You know that it is true.` };
  }

  /** In every mode: the letter in Kael's hand is not on the rail. */
  animate(): void {
    if (!this.here || this.carried === null) return; const p = this.game.player;
    if (!this.sorting || p.x < AX + 18 || p.y > -5) { this.carried = null; this.game.world.sync(false); } else this.game.world.archive!.letters[this.letters[this.carried]].hold();
  }
}
