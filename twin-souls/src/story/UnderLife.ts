/**
 * What Kael can work in the older city: the five lamps, the four things in the children's house, and the hints that go with
 * them. The rules of the puzzles are in UnderPuzzles.ts, and the great scenes are in UnderFinale.ts.
 */
import { UNDER_HINTS } from '../data/under';
import { ITEMS } from '../data/items';
import type { Game } from '../game/Game';
import { BASIN, BEDS, LAMPS, openPlace, STREET_Y, TOYS_AT, UX } from '../world/UnderShape';
import { within } from '../world/CityShape';
import type { Restart } from './StartAgain';
import { allLit, LAMPS_START, layToy, readLamps, readToys, tapsToTurn, TOYS, toysHome, turnTap, writeLamps, type Child } from './UnderPuzzles';

const LAMP_NAMES = ['north', 'north-east', 'south-east', 'south-west', 'north-west'];
const BED_NAMES: Record<Child, string> = { sun: 'the bed with the sun', moon: 'the bed with the moon' };
type Puzzle = keyof typeof UNDER_HINTS;
interface Offer { x: number; y: number; z: number; radius: number; prompt: string; use: () => void; quiet: boolean }

export class UnderLife {
  /** Which of the four things Kael has in his hands. It goes back on the shelf if he leaves. */
  private carried: number | null = null;
  /** What he laid down last. It is the last to be offered back, so that everything on a bed can be reached in turn. */
  private laid = -1;
  private told: Partial<Record<Puzzle, number>> = {};
  constructor(private readonly game: Game) {}
  private get here(): boolean { return this.game.chapter === 4; }
  private get lamps() { return readLamps(this.game.state.data.flags.u_lamps); }
  private get toys() { return readToys(this.game.state.data.flags.u_toys); }

  reset(): void { this.carried = null; this.laid = -1; this.told = {}; }

  // --- The lamps ----------------------------------------------------------------

  turnTap(tap: number): void {
    const g = this.game, after = turnTap(this.lamps, tap); g.kael.play('reach'); g.state.set('u_lamps', writeLamps(after)); g.audio.play('stone');
    if (allLit(after)) { g.state.set('lamps_done'); g.audio.play('light'); g.camera.bump(0.08); g.hud.think('Five. The whole square is lit from end to end, and on the west side of it a door that has a sun and a moon on it has come open.'); g.save(); return; }
    const lit = after.filter(Boolean).length; g.hud.think(`The ${LAMP_NAMES[tap]} tap. ${lit === 0 ? 'Now they are all out.' : lit === 1 ? 'One lamp is burning.' : `${['', '', 'Two', 'Three', 'Four'][lit]} lamps are burning.`}`); g.again.turned('lamps'); g.saveSoon();
  }

  // --- The children's things --------------------------------------------------------

  offers(): Offer[] {
    const g = this.game; if (!this.here || g.state.has('toys_done') || !g.state.has('room_seen')) return [];
    const at = this.toys, out: Offer[] = [], y = STREET_Y;
    TOYS.forEach((t, i) => { if (at[i] === 'shelf' && i !== this.carried) out.push({ x: TOYS_AT[i].x + 0.8, y, z: TOYS_AT[i].z, radius: 1.5, prompt: `Take ${t.name}`, use: () => this.take(i), quiet: false }); });
    for (const child of ['sun', 'moon'] as const) {
      const lying = TOYS.map((_t, n) => (this.laid + 1 + n) % TOYS.length).findIndex((i) => at[i] === child), next = (this.laid + 1 + lying) % TOYS.length, spot = { x: BEDS[child].x + 1.2, y, z: BEDS[child].z, radius: 2.2, quiet: false };
      if (this.carried !== null) out.push({ ...spot, prompt: `Lay ${TOYS[this.carried].name} on ${BED_NAMES[child]}`, use: () => this.lay(child) });
      else if (lying >= 0) out.push({ ...spot, prompt: `Take back ${TOYS[next].name}`, use: () => this.take(next) });
    }
    return out;
  }
  private take(i: number): void {
    const g = this.game; g.kael.play('reach'); g.audio.play('pickup'); this.carried = i; g.state.set('u_toys', this.toys.map((s, n) => (n === i ? 'shelf' : s)).join()); g.hud.think(TOYS[i].look);
  }
  private lay(child: Child): void {
    const g = this.game, i = this.carried!; g.kael.play('reach'); g.audio.play('step'); this.carried = null; this.laid = i;
    const at = layToy(this.toys, i, child); g.state.set('u_toys', at.join());
    if (toysHome(at)) { g.state.set('toys_done'); g.audio.play('stone'); void this.letter(true); return; }
    if (at.every((s) => s !== 'shelf')) { const wrong = at.filter((s, n) => s !== TOYS[n].whose).length; g.hud.think(`Everything is on a bed, and nothing has happened. ${wrong === 1 ? 'One of them does not look at home.' : 'It does not look right to me. Nan would say so.'}`); }
    g.again.turned('toys'); g.saveSoon();
  }
  /** The letter, and what Kael does about it. It can be read again, for as long as he has not made up his mind and after that. */
  async letter(found = false): Promise<void> {
    const g = this.game;
    await g.playScene(async () => {
      if (found) { await g.clock.wait(0.8); await g.dialogue.run('toys_done'); g.consequences.apply([{ give: 'twins_letter' }]); }
      g.audio.play('page'); await g.dialogueUI.read('To whoever is carrying us', this.body); await g.dialogue.run('letter_choice');
    });
    g.save();
  }
  private get body(): string { return ITEMS.twins_letter.body!; }

  // --- Hints --------------------------------------------------------------------------

  private get puzzle(): Puzzle | null {
    const { player: p, state: s } = this.game; if (!this.here) return null;
    if (!s.has('lamps_done') && within(openPlace('square'), p.x, p.z)) return 'lamps';
    if (s.has('room_seen') && !s.has('toys_done') && within(openPlace('children_house'), p.x, p.z)) return 'toys';
    return null;
  }
  /** Puts the lamps or the children's things back as they were. See StartAgain.ts. */
  get restart(): Restart {
    const s = this.game.state, id = this.puzzle;
    if (id === 'lamps' && writeLamps(this.lamps) !== writeLamps(LAMPS_START)) return () => s.set('u_lamps', writeLamps(LAMPS_START));
    if (id === 'toys' && (this.carried !== null || this.toys.some((at) => at !== 'shelf'))) return () => { this.carried = null; this.laid = -1; s.set('u_toys', TOYS.map(() => 'shelf').join()); };
    return null;
  }
  /** As in Ostrey: a small hint, a plainer one, then the next step. A cat saves him the first, and walks to the last. */
  hint(): string | null {
    const id = this.puzzle; if (!id) return null;
    const g = this.game, cat = g.cityLife.withKael, step = g.again.isLost(id) ? 2 : this.told[id] ?? (cat ? 1 : 0); this.told[id] = Math.min(2, step + 1);
    if (step === 0) return UNDER_HINTS[id].small;
    const next = this.nextStep(id); if (cat) g.cityLife.showTheWay(next.x, next.z); return step === 1 ? UNDER_HINTS[id].plain : next.text;
  }
  private nextStep(id: Puzzle): { x: number; z: number; text: string } {
    if (id === 'lamps') { const taps = tapsToTurn(this.lamps), t = LAMPS[taps[0]]; return { x: BASIN.x + (t.x - BASIN.x) * 1.12, z: BASIN.z + (t.z - BASIN.z) * 1.12, text: `Umbra: "Turn the ${LAMP_NAMES[taps[0]]} tap. ${taps.length > 1 ? `Then ask me again. There are ${['', '', 'two', 'three', 'four', 'five'][taps.length]} left to do.` : 'That is the last of them.'}"` }; }
    const at = this.toys, wrong = at.findIndex((s, i) => s !== TOYS[i].whose), i = this.carried ?? Math.max(0, wrong), { name, whose } = TOYS[i];
    return { ...BEDS[whose], text: `Umbra: "Put ${name} on ${BED_NAMES[whose]}. Do not ask me why I am certain."` };
  }

  /** In every mode: what Kael is holding is not on the shelf. */
  animate(): void { if (!this.here) return; this.game.world.older!.toys.forEach((t, i) => t.node.setEnabled(i !== this.carried)); if (this.carried !== null && Math.abs(this.game.player.x - UX + 32) > 12) this.carried = null; }
}
