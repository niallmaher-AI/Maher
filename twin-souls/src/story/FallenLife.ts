/**
 * What Kael can do in Ostrey in Chapter Nine: move the five loaves about, light the lamps, look for somebody who is hiding, and ask
 * the swords for a hint. The rules of the puzzles are in FallenPuzzles.ts, and the great scenes are in FallenFinale.ts.
 */
import { FALLEN_HINTS } from '../data/fallen';
import { WISH_LINES } from '../data/fallenTalk';
import { controls } from '../game/Controls';
import type { Game } from '../game/Game';
import { COURT, CX } from '../world/CityShape';
import { HIDING, LAMPS, REACH, TABLES } from '../world/FallenShape';
import { HIDES, look, nextTrade, postingRight, POSTING_START, readPosting, readRound, ROUNDS, STREETS, trade, type Company, type Hide, type Posting, type Street, type Told } from './FallenPuzzles';
import type { Restart } from './StartAgain';

type Puzzle = keyof typeof FALLEN_HINTS;
interface Offer { x: number; y: number; z: number; radius: number; prompt: string; use: () => void; quiet: boolean }

const STREET_NAMES: Record<Street, string> = { gate: 'the South Gate', lantern: 'Lantern Street', rope: 'Rope Walk', bridge: 'the King\'s bridge', lane: 'Almshouse Lane' };
const LOAVES: Record<Company, string> = { dead: 'the dead\'s black loaf', sixty: 'the soldiers\' square loaf', harrowmere: 'Harrowmere\'s cottage loaf', camp: 'the camp\'s four buns', bakers: 'the bakers\' plait' };
const LAMP_NAMES = ['King\'s Way', 'Lantern Street', 'Rope Walk', 'the north quay', 'the Court of Kings'];
const PLACES: Record<Hide, string> = { aldren: 'behind Aldren the Builder', maude: 'behind Maude the Early', edric: 'behind Edric the Tired', halvard: 'behind the empty plinth', barrel: 'behind the rain barrel', cart: 'behind the cart', yew: 'behind the yew' };
/** What she calls out, from wherever she is. She is never far away, and never frightening. */
const CALLS: Record<Exclude<Told, 'found'>, string> = { warmer: '"WARMER!" says somebody, and claps a hand over her own mouth.', colder: '"Colder. Colder! Oh, you are FREEZING."', cold: '"Not there!" says somebody, very pleased with herself.' };
/** What she said last, in case it has been forgotten. */
const CLUES = ['She said that she was behind somebody who wanted to go to bed.', 'She said that it goes plip in there, and that she was behind it.', 'She said that she got up before I did.'];

export class FallenLife {
  private told: Partial<Record<Puzzle, number>> = {};
  /** How far from her Kael's last look was. */
  private was: number | null = null;
  /** Something here is still going on after it was asked for. */
  busy = false;
  constructor(private readonly game: Game) {}
  private get here(): boolean { return this.game.chapter === 9; }
  private get posting(): Posting { return readPosting(this.game.state.data.flags.fk_posting); }
  private get held(): number | null { const n = this.game.state.data.flags.fk_held_at; return typeof n === 'number' ? n : null; }
  private get round(): number { return readRound(this.game.state.data.flags.fk_seek_at); }
  private get seeking(): boolean { const s = this.game.state; return s.has('fk_seek_on') && !s.has('fk_found'); }

  reset(): void {
    this.told = {}; this.was = null; this.busy = false; if (!this.here) return; const f = this.game.state.data.flags;
    controls.words.leader = f.m_choice === 'accept' && !f.thrale_freed ? 'General Thrale' : 'Sergeant Kerrow'; controls.words.sixty = f.marshal_fate === 'spared' ? 'Everard Coyle' : 'The corporal';
  }

  // --- Things to use ------------------------------------------------------------------------

  offers(): Offer[] { return this.here && !this.busy ? [...this.loaves(), ...this.lamps(), ...this.hides()] : []; }
  private loaves(): Offer[] {
    const s = this.game.state; if (!s.has('fk_map_seen') || s.has('fk_posted')) return []; const p = this.posting, held = this.held;
    return TABLES.map((t, i): Offer => ({ x: t.x - 1, y: 0, z: t.z, radius: REACH + 0.35, quiet: false, use: () => { void this.touch(i); },
      prompt: held === null ? `${upper(STREET_NAMES[STREETS[i]])}. Pick up ${LOAVES[p[i]]}` : held === i ? 'Put it back where it was' : `${upper(STREET_NAMES[STREETS[i]])}. Change with ${LOAVES[p[i]]}` }));
  }
  private async touch(i: number): Promise<void> {
    const g = this.game, s = g.state, held = this.held; g.kael.play('reach'); g.audio.play('pickup');
    if (held === null || held === i) { s.set('fk_held_at', held === null ? i : ''); g.world.sync(false); return; }
    const now = trade(this.posting, held, i); s.set('fk_posting', now.join()); s.set('fk_held_at', ''); g.world.sync(false);
    if (!postingRight(now)) { g.again.turned('posts'); g.saveSoon(); return; }
    this.busy = true; await g.playScene(async () => { g.audio.play('perfect'); await g.dialogue.run('fk_right'); await g.fade(async () => { g.story.refresh(); }); }); this.busy = false; g.save();
  }
  /** The baker writes down what Kael has been told, and only that. */
  async slate(): Promise<void> {
    const g = this.game, s = g.state, order: Company[] = ['dead', 'sixty', 'harrowmere', 'camp', 'bakers'], heard = order.filter((c) => s.has(`fk_heard_${c}`)), left = order.length - heard.length;
    await g.playScene(() => g.dialogueUI.read('WHO WANTS WHAT', `${heard.map((c) => WISH_LINES[c]).join('\n')}\n\n${left ? `(${left} still to ask. They are all standing about in the square, so there is no excuse.)` : 'That is all of them. Now make it FIT.'}\n\nThe streets, from south to north: South Gate, Lantern Street, Rope Walk, King's bridge, Almshouse Lane. "Next to" means the next one on that list.`));
  }

  private lamps(): Offer[] {
    const s = this.game.state; if (!s.has('fk_taper') || s.has('fk_lamps_done')) return [];
    return LAMPS.flatMap(([x, z], i): Offer[] => (s.has(`fk_lamp_${i}`) ? [] : [{ x, y: 0, z, radius: 1.9, prompt: 'Light the lamp', use: () => { void this.light(i); }, quiet: false }]));
  }
  private async light(i: number): Promise<void> {
    const g = this.game, s = g.state; g.kael.play('reach'); g.audio.play('light'); s.set(`fk_lamp_${i}`); g.world.sync(false); const left = LAMP_NAMES.filter((_, k) => !s.has(`fk_lamp_${k}`));
    if (left.length) { g.hud.think(`It wants to light, does a lamp. That leaves ${left.length > 1 ? `${left.slice(0, -1).join(', ')} and ${left.at(-1)}` : left[0]}.`); g.saveSoon(); return; }
    await g.playScene(() => g.dialogue.run('fk_lit')); g.save();
  }

  private hides(): Offer[] {
    if (!this.seeking) return [];
    return HIDES.map((h): Offer => ({ x: HIDING[h].x, y: 0, z: HIDING[h].z, radius: h === 'barrel' || h === 'cart' || h === 'yew' ? 2 : 1.5, prompt: `Look ${PLACES[h]}`, use: () => { void this.seek(h); }, quiet: false }));
  }
  private async seek(h: Hide): Promise<void> {
    const g = this.game, s = g.state, round = this.round, goal = HIDING[ROUNDS[round]], far = Math.hypot(HIDING[h].x - goal.x, HIDING[h].z - goal.z), told = look(round, h, far, this.was); if (this.busy) return;
    if (told !== 'found') { this.was = far; g.audio.play('whisper'); g.hud.think(CALLS[told]); g.again.turned('seek'); return; }
    this.busy = true; this.was = null; await g.story.foundHer(round); s.set('fk_seek_at', round + 1); this.busy = false; g.world.sync(false); g.story.refresh(); g.save();
  }

  // --- Beginning again, and hints ---------------------------------------------------------------

  private get puzzle(): Puzzle | null {
    if (!this.here || this.busy) return null; const { player: p, state: s } = this.game;
    if (s.has('fk_map_seen') && !s.has('fk_posted') && p.z > 4 && p.z < 34 && Math.abs(p.x - CX) < 20) return 'posts';
    return this.seeking && p.z > COURT.minZ && p.z < COURT.maxZ ? 'seek' : null;
  }
  get restart(): Restart {
    const g = this.game, id = this.puzzle;
    if (id === 'posts' && (this.held !== null || this.posting.join() !== POSTING_START.join())) return () => { g.state.set('fk_posting', POSTING_START.join()); g.state.set('fk_held_at', ''); g.world.sync(false); };
    if (id === 'seek' && this.round > 0) return () => { g.state.set('fk_seek_at', 0); this.was = null; g.hud.think('"From the beginning? All RIGHT. I am behind somebody who wants to go to BED!"'); };
    return null;
  }
  /** As everywhere: a small hint, a plainer one, and then the next step. A cat saves him the first, and walks to the last. */
  hint(): string | null {
    const id = this.puzzle; if (!id) return null; const g = this.game, cat = g.cityLife.withKael, step = g.again.isLost(id) ? 2 : this.told[id] ?? (cat ? 1 : 0); this.told[id] = Math.min(2, step + 1);
    const next = this.nextStep(id); if (cat && step > 0) g.cityLife.showTheWay(next.x, next.z);
    return step === 0 ? `${FALLEN_HINTS[id].small}${id === 'seek' ? ` ${CLUES[this.round]}` : ''}` : step === 1 ? FALLEN_HINTS[id].plain : next.text;
  }
  private nextStep(id: Puzzle): { x: number; z: number; text: string } {
    if (id === 'seek') { const h = ROUNDS[this.round]; return { ...HIDING[h], text: `Solara: "Look ${PLACES[h]}. Do be surprised."` }; }
    const p = this.posting, held = this.held, [i, j] = nextTrade(p) ?? [0, 0];
    if (held !== null && held !== i && held !== j) return { x: TABLES[held].x - 1.4, z: TABLES[held].z, text: `Umbra: "Put that one down again. It is not one of the two that I would begin with."` };
    const goal = held === i ? j : i; return { x: TABLES[goal].x - 1.4, z: TABLES[goal].z, text: `Umbra: "Change ${LOAVES[p[i]]}, at ${STREET_NAMES[STREETS[i]]}, with ${LOAVES[p[j]]}, at ${STREET_NAMES[STREETS[j]]}."` };
  }
}
const upper = (text: string): string => text[0].toUpperCase() + text.slice(1);
