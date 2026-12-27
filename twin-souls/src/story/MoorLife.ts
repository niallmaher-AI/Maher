/**
 * What Kael can work on the high moor: the way over the Moss, the balance beside the gate, the quarry bell, and the hints. The
 * rules of the two puzzles are in MoorPuzzles.ts, and the great scenes are in MoorFinale.ts.
 *
 * Which sword is still with him decides who gives the hints, and what the other one has against him. Both are worked out here and
 * put into the words of the conversations as {mate} and {grudges}.
 */
import { MOOR_HINTS } from '../data/moor';
import { GRUDGES } from '../data/moorTalk';
import { controls } from '../game/Controls';
import type { Game } from '../game/Game';
import { HOOTER, MOSS, MX, tussockAt, TUSSOCKS, WEIGHT_SPOTS } from '../world/MoorShape';
import { SOLARA_COLOUR as SOLARA, UMBRA_COLOUR as UMBRA } from '../world/Materials';
import { balanced, cellAt, FLOWERS, lean, movePan, nextTussock, PANS_RIGHT, PANS_START, readPans, stepOn, WEIGHTS, type Cell, type Flower, type Pan } from './MoorPuzzles';
import type { Restart } from './StartAgain';

type Puzzle = keyof typeof MOOR_HINTS;
interface Offer { x: number; y: number; z: number; radius: number; prompt: string; use: () => void; quiet: boolean }

const NAMES = ['nine', 'three', 'one'], WHERE: Record<Pan, string> = { grass: 'on the grass', far: 'in the far pan', near: 'in the near pan' };
const COLOUR: Record<Flower, string> = { gorse: 'gold', heather: 'purple', cotton: 'white' };
/** How far on to a tussock he has to be before it counts, so that cutting a corner a little does not drop him in the bog. */
const MARGIN = 0.32;
/** The most that she says about what he did. A list of seven would be a speech. */
const MOST = 2;

export class MoorLife {
  /** The tussocks that Kael has come over by. Not saved: whoever loads a game in the middle of the Moss begins again from the bank. */
  private way: Cell[] = [];
  private sinking = false;
  private told: Partial<Record<Puzzle, number>> = {};
  constructor(private readonly game: Game) {}
  private get here(): boolean { return this.game.chapter === 7; }
  private get pans(): Pan[] { return readPans(this.game.state.data.flags.mq_pans_at); }
  /** The sword who is still on his back. */
  private get mate(): 'Solara' | 'Umbra' { return this.game.state.data.flags.sword_left === 'umbra' ? 'Solara' : 'Umbra'; }

  reset(): void { this.way = []; this.sinking = false; this.told = {}; this.words(); }
  /** Before every conversation in which one of them is angry. */
  words(): void {
    const { state, consequences } = this.game, of = state.data.flags.sword_left, sore = GRUDGES.filter((g) => g.of === of && consequences.allowed([g.if])).slice(-MOST);
    controls.words.mate = this.mate; controls.words.grudges = sore.length ? sore.map((g) => g.text).join(' ') : 'You never did anything that I could point at. You only never asked.';
  }

  // --- The Moss ---------------------------------------------------------------------------

  /** In every mode. The bog only counts while Kael is walking about, and has both feet on it. */
  animate(): void {
    const g = this.game, p = g.player, s = g.state; if (!this.here || s.mode !== 'explore' || this.sinking || s.has('mq_crossed')) return;
    if (p.z <= MOSS.minZ) { this.way = []; return; } if (!p.grounded) return;
    if (p.z >= MOSS.maxZ) { if (this.way.at(-1)?.row === FLOWERS.length - 1) this.crossed(); else if (p.z < MOSS.maxZ + 3) void this.sink(); return; }
    const at = cellAt(p.x, p.z, MARGIN); if (!at) return;
    const step = stepOn(this.way, at), last = this.way.at(-1);
    if (step === 'sinks') { void this.sink(); return; }
    if (step === 'back') { this.way.pop(); return; }
    if (!last || last.col !== at.col || last.row !== at.row) { this.way.push(at); g.audio.play('step'); }
  }
  /** Up to the knee, and out again on the bank where he began. It costs him nothing but the walk. */
  private async sink(): Promise<void> {
    const g = this.game, { player: p } = g; if (this.sinking) return; this.sinking = true; const { x, y, z, yaw } = p;
    await g.playScene(async () => {
      g.kael.play('stagger'); g.audio.play('jump'); await g.clock.tween(0.7, (k) => p.place(x, y - 0.55 * k, z, yaw));
      await g.fade(async () => { p.place(Math.max(TUSSOCKS.minX, Math.min(TUSSOCKS.maxX, x)), 0, MOSS.minZ - 1.3, 0); g.camera.yaw = 0; g.camera.snap(); });
    });
    this.way = []; this.sinking = false; g.again.turned('moss');
    g.hud.think(g.state.has('mq_rhyme') ? 'Up to the knee, and cold. Not that one, then. Gold, purple, white, and gold again, and never from corner to corner.' : 'Up to the knee, and cold. Some of them hold, and some only look as if they do. There is a stone with writing on it, on this bank.');
  }
  private crossed(): void {
    const g = this.game; g.state.set('mq_crossed'); g.audio.play('perfect'); this.way = [];
    g.hud.think('Firm ground. Behind me somebody whom I cannot see is putting down planks, from one good tussock to the next, and whistling. I shall not have to do that again.'); g.save();
  }

  // --- The balance ---------------------------------------------------------------------------

  private get weighing(): boolean { const s = this.game.state; return s.has('mq_crossed') && !s.has('mq_gate_open'); }
  offers(): Offer[] {
    if (!this.here || !this.weighing) return []; const at = this.pans, next: Record<Pan, string> = { grass: 'Put it in the far pan, against the block', far: 'Move it to the near pan, beside the block', near: 'Put it back on the grass' };
    return WEIGHTS.map((_, i) => ({ x: WEIGHT_SPOTS[i].x, y: 0, z: WEIGHT_SPOTS[i].z, radius: 1.15, prompt: `The ${NAMES[i]} is ${WHERE[at[i]]}. ${next[at[i]]}`, use: () => this.move(i), quiet: false }));
  }
  private move(weight: number): void {
    const g = this.game, now = movePan(this.pans, weight), by = lean(now); g.kael.play('reach'); g.audio.play('stone'); g.state.set('mq_pans_at', now.join()); g.world.sync(false);
    if (balanced(now)) { g.state.set('mq_gate_open'); g.camera.bump(0.15); void g.playScene(async () => { await g.clock.wait(0.6); await g.dialogue.run('mq_gate_done'); }).then(() => g.save()); return; }
    g.hud.think(`${by > 0 ? 'The near side, with the block, is heavier' : 'The far side is heavier'} by ${Math.abs(by)}.`); g.again.turned('pans'); g.saveSoon();
  }

  // --- The bell -----------------------------------------------------------------------------------

  /** The end of a very long shift. Before they go, they tell him the one thing that they saw. */
  bell(): void {
    const g = this.game; g.state.set('mq_shift_over'); g.audio.play('bell'); g.world.atmosphere.burst(HOOTER.x - 0.9, 3, HOOTER.z, g.state.data.flags.sword_left === 'umbra' ? UMBRA : SOLARA, 24, true);
    g.consequences.apply([{ set: 'mq_gift_word' }, { xp: 60 }]); void g.playScene(() => g.dialogue.run('mq_bell')).then(() => g.save());
  }

  // --- Beginning again, and hints -----------------------------------------------------------------

  private get puzzle(): Puzzle | null {
    if (!this.here) return null; const { player: p, state: s } = this.game;
    if (!s.has('mq_crossed') && Math.abs(p.x - MX) < 14 && p.z > MOSS.minZ - 7 && p.z < MOSS.maxZ + 1) return 'moss';
    return this.weighing && p.z > 33 && Math.abs(p.x - MX) < 14 ? 'pans' : null;
  }
  get restart(): Restart {
    const g = this.game, id = this.puzzle;
    if (id === 'moss' && this.way.length) return () => { this.way = []; g.player.place(g.player.x, 0, MOSS.minZ - 1.3, 0); };
    if (id === 'pans' && this.pans.join() !== PANS_START.join()) return () => { g.state.set('mq_pans_at', PANS_START.join()); g.world.sync(false); };
    return null;
  }
  /** As everywhere: a small hint, a plainer one, and then the next step. A cat saves him the first, and walks to the last. */
  hint(): string | null {
    const id = this.puzzle; if (!id) return null; this.words();
    const g = this.game, cat = g.cityLife.withKael, step = g.again.isLost(id) ? 2 : this.told[id] ?? (cat ? 1 : 0); this.told[id] = Math.min(2, step + 1);
    if (step === 0) return controls.fill(MOOR_HINTS[id].small); const next = this.nextStep(id); if (cat) g.cityLife.showTheWay(next.x, next.z);
    return step === 1 ? controls.fill(MOOR_HINTS[id].plain) : `${this.mate}: "${next.text}"`;
  }
  private nextStep(id: Puzzle): { x: number; z: number; text: string } {
    if (id === 'pans') {
      const at = this.pans, i = Math.max(0, at.findIndex((p, k) => p !== PANS_RIGHT[k])); return { x: WEIGHT_SPOTS[i].x, z: WEIGHT_SPOTS[i].z, text: `The ${NAMES[i]} wants to be ${WHERE[PANS_RIGHT[i]]}.` };
    }
    const { cell, back } = nextTussock(this.way), spot = tussockAt(cell.col, cell.row), last = this.way.at(-1), colour = COLOUR[FLOWERS[cell.row][cell.col]];
    const turn = !last ? `It is the ${['first', 'second', 'third', 'fourth', 'last'][cell.col]} tussock from the left` : cell.row > last.row ? 'Straight on' : cell.row < last.row ? 'Back, towards the bank' : cell.col < last.col ? 'To the left' : 'To the right';
    return { ...spot, text: back ? `Not that way. ${turn}, the way that you came.` : `${turn}. The ${colour} one.` };
  }
}
