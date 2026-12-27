/**
 * The ten chapters for two. Both browsers run the whole one-player game, on the same maps and with the same story. This class
 * keeps the two alike:
 *
 *  - Walking about is free. Each player moves their own hero, and the other browser is told where they are.
 *  - Everything that changes the story is a DEED. It is sent to the server, comes back with a number, and is carried out by
 *    both browsers in that order. Before each deed both compare what they know, and if anything differs, Kael's copy counts.
 *  - A SCENE brings the two together. In a scene both see the same, and every answer is given by both (TwinDialogueUI.ts).
 *  - "WEARING" a hero means standing in the place that the one-player code calls `player`: first Kael, then Umbra, and back.
 *
 * See docs/HOW-IT-WORKS.md, "The ten chapters for two".
 */
import { Matrix, Vector3 } from '@babylonjs/core';
import type { CombatPlayer } from '../../combat/CombatManager';
import type { SavedPiece } from '../../building/BuildPlan';
import { PIECES, type MaterialId } from '../../data/buildables';
import { Game } from '../../game/Game';
import { newGame, type Chapter, type FlagValue, type SaveData } from '../../game/GameState';
import { parseSave } from '../../game/SaveManager';
import type { TwinSouls } from '../../magic/TwinSouls';
import type { CharacterModel } from '../../player/CharacterModel';
import { createCharacter } from '../../player/PersonModel';
import { PlayerController } from '../../player/PlayerController';
import type { Effect } from '../../story/Script';
import type { Offer } from '../../story/StoryManager';
import type { Actor } from '../../world/Actor';
import { Friend } from '../Friend';
import { NAMES, pact, wire } from './link';
import type { Act, Pose, Second, Tell, TwinSave, Who } from './Messages';
import { Crowd, type CrowdNews } from './Crowd';
import { newSecond, twoHeroes, umbraStays } from './SecondHero';
import { apart, gateFor, Plates } from './Together';
import type { Choice } from './TwinCombat';
import { TwinCombatUI } from './TwinCombatUI';
import { TwinDialogueUI } from './TwinDialogueUI';
import { TwinHud } from './TwinHud';
import { TwinLobby } from './TwinLobby';
import { TwinMenu } from './TwinMenu';
import { TwinSaves } from './TwinSaves';
import { TwinStage } from './TwinStage';
import { TwinStory } from './TwinStory';

interface Meeting { hash: string; health: number; energy: number; x: number; y: number; z: number; yaw: number; /** Only from Kael's browser. */ data?: TwinSave; refuse?: string | null; starter?: Who }
interface Waiting { scene: () => Promise<void>; done: () => void }
type Word = CrowdNews | { k: 'want'; round: number; c: Choice } | { k: 'move'; a: 'jump' | 'dash' };

/** What the two may know differently without any harm. */
const LOOSE = ['playSeconds', 'savedAt', 'player', 'second', 'sky', 'explored', 'discovered', 'lastStand', 'places'], LOCAL = /^(bark_|heard_|taught_|seen_hint)/;
const hashOf = (text: string): string => { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
const sorted = (v: unknown): unknown => (Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, sorted(x)])) : v);

export class TwinGame extends Game {
  /** Both heroes: how they look, how they move, and what they can do. Kael is 0 and Umbra is 1. */
  readonly figures!: [CharacterModel, CharacterModel];
  readonly walkers!: [PlayerController, PlayerController];
  readonly heroes!: [CombatPlayer, CombatPlayer];
  worn: Who = 0;
  /** A page or a lesson that each sees alone, in the middle of a scene. */
  alone = false;
  /** How often Kael's copy had to be used, and what for. The tests expect none. */
  readonly mended: string[] = [];
  private readonly ready: boolean = false;
  private readonly all!: TwinSouls;
  private readonly friend!: Friend;
  private readonly crowd!: Crowd;
  private readonly friendHud!: TwinHud;
  private readonly plates!: Plates;
  readonly lobby!: TwinLobby;
  private sceneOn = false;
  private inFrame = false;
  private deed: Act | null = null;
  private performed = false;
  private calm = 0;
  private readonly nested: Waiting[] = [];
  private readonly sudden: Waiting[] = [];
  private asked = new Map<string, number>();
  private sent = 0;
  private restoring = false;
  private wasPlaying = false;
  private begun = false;

  constructor(canvas: HTMLCanvasElement, layer: HTMLElement) {
    super(canvas, layer);
    const mine = this as unknown as Record<string, unknown>, umbra = createCharacter(this.scene, this.world.materials, 'lostUmbra'); this.world.atmosphere.castShadow(umbra.root.getChildMeshes()); umbra.drawWeapons(false);
    mine.figures = [this.kael, umbra]; const second = new PlayerController(this.input, this.world.collision, umbra); mine.walkers = [this.player, second];
    second.onStep = this.player.onStep; second.onLand = this.player.onLand; second.onBoundary = this.player.onBoundary;
    for (const p of this.walkers) { const { onJump, onDash } = this.player; p.onJump = () => { onJump(); this.tellFriend({ k: 'move', a: 'jump' }); }; p.onDash = () => { onDash(); this.tellFriend({ k: 'move', a: 'dash' }); }; }
    mine.all = this.souls; mine.heroes = twoHeroes(this.state, this.inventory, this.souls, { stats: this.stats, energy: this.energy });
    mine.friend = new Friend(null as unknown as Actor); mine.crowd = new Crowd(this); mine.plates = new Plates(this);
    mine.friendHud = new TwinHud(this, layer); mine.lobby = new TwinLobby(this, layer);
    (this.dialogueUI as TwinDialogueUI).twin = this; mine.ready = true;
    this.shareWhatIsShared(); this.listen(); this.lobby.show(); void wire.start();
  }
  protected override newSaves(): TwinSaves { return new TwinSaves(); }
  protected override newCombatUI(layer: HTMLElement): TwinCombatUI { return new TwinCombatUI(layer); }
  protected override newDialogueUI(layer: HTMLElement): TwinDialogueUI { return new TwinDialogueUI(layer); }
  protected override newMenu(layer: HTMLElement): TwinMenu { return new TwinMenu(this, layer); }
  protected override newStage(): TwinStage { return new TwinStage(this); }
  protected override newStory(): TwinStory { return new TwinStory(this); }

  // --- Who is who -----------------------------------------------------------------

  get slot(): Who { return wire.slot; }
  override get leads(): boolean { return wire.slot === 0; }
  override get heroName(): string { if (!this.ready) return NAMES[0]; const { flags } = this.state.data; return this.worn === 0 && flags.ln_home && flags.last_end === 'hold' ? 'Wren' : NAMES[this.worn]; }
  /** Both are in a scene, and answer together. */
  get shared(): boolean { return this.ready && this.sceneOn && !this.alone && pact.epoch > 0; }
  /** Nothing is going on: whatever happens now was set off by one of the two, or by the clock. */
  get resting(): boolean { return this.ready && this.begun && !this.sceneOn && (this.inFrame || !this.performed); }

  wear(who: Who): void { this.worn = who; this.player = this.walkers[who]; this.kael = this.figures[who]; const h = this.heroes[who]; this.stats = h.stats; this.energy = h.energy; this.souls = h.souls; }
  private get twin(): TwinSave & { second: Second } { return this.state.data as TwinSave & { second: Second }; }

  /** The parts of the one-player game that act on "the player" at once now act on both, and changes at rest become deeds. */
  private shareWhatIsShared(): void {
    const { state, consequences } = this, [a, b] = this.heroes, fighting = () => !!this.stage.current;
    const restore = a.stats.restore.bind(a.stats), heal = a.stats.heal.bind(a.stats), fill = a.energy.fill.bind(a.energy), grew = a.stats.onLevelUp;
    a.stats.restore = () => { restore(); b.stats.restore(); }; a.energy.fill = () => { fill(); b.energy.fill(); };
    a.stats.heal = (n) => { if (!fighting() && this.performed && !this.one) b.stats.heal(n); return heal(n); };
    a.stats.onLevelUp = (level) => { b.stats.restore(); grew(level); };
    // Umbra's step through the shadow takes Kael along, as long as she is near him.
    const can = a.souls.canUse.bind(a.souls); a.souls.canUse = (id) => (id === 'umbra_dash' && !fighting() ? this.together(12) && !apart(this) && this.all.canUse(id) : can(id));
    const place = this.walkers[0].place.bind(this.walkers[0]); this.walkers[0].place = (x, y, z, yaw) => { place(x, y, z, yaw); if (this.sceneOn && !fighting() && !this.together(3.5)) this.bringUmbra(); };
    // A flag set at rest is there at once for whoever asks, so that nothing happens twice. What follows from it, such as experience, waits for the deed.
    const set = state.set.bind(state); state.set = (flag: string, value: FlagValue = true) => {
      const { flags } = state.data, was = flags[flag];
      if (this.resting && !LOCAL.test(flag)) { if (was === value) return; if (!this.early.has(flag)) this.early.set(flag, was); flags[flag] = value; this.propose(`flag:${flag}=${JSON.stringify(value)}`); return; }
      if (this.early.has(flag)) { this.withoutEarly(flags, flag); this.early.delete(flag); } set(flag, value);
    };
    const apply = consequences.apply.bind(consequences); consequences.apply = (effects: Effect[] | undefined) => { if (effects?.length && this.resting) this.propose(`fx:${JSON.stringify(effects)}`); else apply(effects); };
    this.build.request = (piece, remove) => this.propose(`build:${remove ? '-' : '+'}${JSON.stringify(piece)}`);
  }
  /** An item is being used by one of the two for themselves. */
  private one = false;
  together(metres: number): boolean { const [a, b] = this.walkers; return Math.hypot(a.x - b.x, a.z - b.z) < metres && Math.abs(a.y - b.y) < 4; }

  // --- The line ---------------------------------------------------------------------

  private listen(): void {
    const { input } = this;
    this.dialogueUI.listening = this.combatUI.listening = () => wire.playing && !this.lobby.open;
    input.wantsLock = () => this.begun && this.state.mode === 'explore' && wire.playing && !this.lobby.open;
    let freed = 0; const unlock = input.unlock.bind(input); input.unlock = () => { freed = performance.now(); unlock(); };
    input.onLockLost = () => { if (this.state.mode === 'explore' && wire.playing && !this.lobby.open && performance.now() - freed > 400) this.pause(); };
    // A browser gives the mouse to a page only just after a click or a key. Here the game often goes on because the other player has answered.
    const capture = () => { if (input.wantsLock()) input.lock(); }; window.addEventListener('pointerup', capture); window.addEventListener('keydown', (e) => { if (!e.repeat && e.code !== 'Escape') capture(); });
    window.addEventListener('mousemove', (e) => { if (!input.locked && !e.buttons && input.wantsLock() && Math.abs(e.movementX) < 300) input.addLook(e.movementX, e.movementY); });
    wire.onChange = () => this.changed(); wire.onTell = (m) => this.hear(m);
  }
  private changed(): void {
    if (this.settings.difficulty !== wire.room.difficulty) { this.settings.difficulty = wire.room.difficulty; this.applySettings(); }
    const now = wire.playing; if (now !== this.wasPlaying) { this.wasPlaying = now; if (!now) { this.input.unlock(); if (this.begun && !wire.friend.here && !this.sceneOn) this.save(); } }
    this.lobby.show(); if (now && this.begun && this.state.mode === 'explore') this.input.lock();
  }
  private hear(m: Tell): void {
    if (m.t === 'load') { this.load(m); return; } if ('epoch' in m && m.epoch !== pact.epoch) return;
    switch (m.t) {
      case 'act': pact.queue.push(m.a); return;
      case 'vote': pact.hearVote(m.v); return;
      case 'done': pact.hearResult(m.r); return;
      case 'pose': this.hearPose(m.p); return;
      case 'peer': { const w = m.m as Word; if (w.k === 'crowd') { if (!this.leads) this.crowd.hear(w); } else if (w.k === 'want') (this.stage as TwinStage).asked(w.round, w.c); else if (!this.sceneOn) { this.figures[this.slot ? 0 : 1].play(w.a); if (w.a === 'dash') this.audio.play('shadow'); } return; }
    }
  }
  tellFriend(m: Word): void { if (pact.epoch) wire.say({ t: 'peer', epoch: pact.epoch, m }); }
  private hearPose(p: Pose): void {
    if (this.sceneOn || p.n !== pact.finished) return; const who = this.slot ? 0 : 1; this.friend.hear(p, performance.now() / 1000); this.friendAir = !!p.air;
    const at = who ? this.twin.second : this.state.data.stats; if (at && Number.isFinite(p.health) && Number.isFinite(p.energy)) { at.health = p.health; at.energy = p.energy; }
  }
  private friendAir = false;

  /** Both begin at the same moment, from the same saved game. */
  private load(m: Extract<Tell, { t: 'load' }>): void {
    pact.restart(m.epoch); (this.stage as TwinStage).drop(); this.deed = this.working = null; this.performed = false; this.asked.clear(); this.early.clear(); this.begun = true; this.waitFor(false);
    (this.saves as TwinSaves).fill(m.saves); const data = m.data ? parseSave(JSON.stringify(m.data)) as TwinSave | null : null;
    if (data) { this.restoring = true; this.begin(data); this.restoring = false; } else if (m.plan.kind === 'chapter') super.startChapter(m.plan.chapter, true); else { this.begin(newGame()); this.save(); }
    this.state.mode = 'explore'; if (!data && (m.plan.kind !== 'chapter' || m.plan.chapter === 1)) this.director.arrive(1); if (m.why) this.hud.notice(m.why, 'story'); this.changed();
  }

  // --- Deeds ------------------------------------------------------------------------

  /** Asks for a deed. Nothing happens until it comes back. */
  propose(key: string): void {
    const now = performance.now(), last = this.asked.get(key); if (last !== undefined && now - last < 1500 || !this.begun) return;
    this.asked.set(key, now); pact.deed(key);
  }
  /** Flags that were set here already, while the deed is still on its way, and what they were before. */
  private readonly early = new Map<string, FlagValue | undefined>();
  /** Puts back what these flags were before. */
  private withoutEarly(flags: Record<string, FlagValue>, only?: string): Record<string, FlagValue> { for (const [k, was] of this.early) if (only === undefined || k === only) { if (was === undefined) delete flags[k]; else flags[k] = was; } return flags; }
  /** People may still be walking to their new places after a deed. The next one waits for that, or one side might miss it. */
  private get unfinished(): boolean { return this.quietLife.busy || this.fallenLife.busy || this.lastLife.busy; }
  private get mode(): string { return this.state.mode; }
  private get digest(): string {
    const d = this.state.data as unknown as Record<string, unknown>, o: Record<string, unknown> = {}; for (const k of Object.keys(d)) if (!LOOSE.includes(k)) o[k] = d[k];
    const { health: _h, energy: _e, ...stats } = this.state.data.stats; void _h; void _e; o.stats = stats; o.flags = Object.fromEntries(Object.entries(this.withoutEarly({ ...this.state.data.flags })).filter(([k]) => !LOCAL.test(k))); return JSON.stringify(sorted(o));
  }
  private async carry(a: Act): Promise<void> {
    this.deed = a; this.performed = false; this.calm = 0; this.asked.delete(a.key); const { epoch } = pact, me = this.slot, p = this.walkers[me], { stats, energy } = this.heroes[me], digest = this.digest;
    const mine: Meeting = { hash: hashOf(digest), health: stats.health, energy: energy.current, x: p.x, y: p.y, z: p.z, yaw: p.yaw, ...(this.leads ? { data: { ...this.twin, flags: this.withoutEarly({ ...this.twin.flags }) }, ...this.judge(a) } : {}) };
    const r = await pact.meet('both', `deed ${a.n} ${a.key.slice(0, 80)}`, mine); if (epoch !== pact.epoch) return;
    const both = r.values as [Meeting, Meeting], [k, u] = both;
    Object.assign(this.state.data.stats, { health: k.health, energy: k.energy }); Object.assign(this.twin.second, { health: u.health, energy: u.energy });
    if (k.hash !== u.hash) { if (me) this.adopt(k.data!, digest); this.mended.push(a.key); }
    const other: Who = me ? 0 : 1, { x, y, z, yaw } = both[other]; this.walkers[other].place(x, y, z, yaw); this.friend.forget();
    const starter = k.starter ?? a.who; this.starter = starter; this.performed = true;
    if (k.refuse !== null && k.refuse !== undefined) { if (k.refuse && starter === me) { this.audio.play('block'); } if (k.refuse) this.hud.think(k.refuse); return; }
    this.wear(starter); this.working = a; try { await this.perform(a); } catch (e) { console.error(e); wire.say({ t: 'fault', epoch, why: `${a.key}: ${(e as Error).message}` }); } finally { if (this.working === a) this.working = null; if (!this.sceneOn && epoch === pact.epoch) this.wear(me); }
  }
  private starter: Who = 0;
  /** The deed that is still waiting for something here, such as a scene that the other side has come to first. It is not over yet. */
  private working: Act | null = null;
  /** Kael's browser says whether it can be done, and by whom. */
  private judge(a: Act): Pick<Meeting, 'refuse' | 'starter'> {
    const story = this.story as TwinStory, kind = a.key.slice(0, a.key.indexOf(':')), id = a.key.slice(kind.length + 1);
    if (kind === 'q') { const q = story.patrol(id); if (!q) return { refuse: '' }; const far = (w: PlayerController) => q.actors[0].distanceTo(w.x, w.z); return { refuse: null, starter: far(this.walkers[1]) < far(this.walkers[0]) ? 1 : 0 }; }
    if (['i', 'p', 'o'].includes(kind) && !story.offered(a.key)) return { refuse: '' };
    return { refuse: gateFor(this, a.key, a.who) };
  }
  /** Something was different on this side. Kael's copy counts. */
  private adopt(data: TwinSave, mine: string): void {
    const old = this.twin, theirs = structuredClone(data); console.warn('Put right from the other copy:', firstDifference(mine, (() => { this.state.data = theirs; return this.digest; })()));
    Object.assign(theirs, { explored: old.explored, discovered: old.discovered, sky: old.sky, playSeconds: old.playSeconds, second: old.second }); Object.assign(theirs.flags, Object.fromEntries(Object.entries(old.flags).filter(([k]) => LOCAL.test(k))));
    this.early.clear(); this.world.sync(false); this.gathering.restore(); this.build.match(theirs.built); this.story.refresh();
  }
  private async perform(a: Act): Promise<void> {
    const story = this.story as TwinStory, at = a.key.indexOf(':'), kind = at < 0 ? a.key : a.key.slice(0, at), id = at < 0 ? '' : a.key.slice(at + 1);
    switch (kind) {
      // Something here may still be moving for a moment longer than on the other side.
      case 'i': case 'p': case 'o': { let o = story.offered(a.key); for (let n = 0; !o && n < 150; n++) { await new Promise((r) => setTimeout(r, 20)); o = story.offered(a.key); } if (!o) throw new Error('not offered here'); o.use(); return; }
      case 'q': { const q = story.patrol(id); if (q) story.confront(q); return; }
      case 't': story.trigger(id); return;
      case 'g': this.gathering.gather(id); return;
      case 'run': story.run(id); return;
      case 'flag': { const cut = id.indexOf('='); this.state.set(id.slice(0, cut), JSON.parse(id.slice(cut + 1)) as FlagValue); return; }
      case 'fx': this.consequences.apply(JSON.parse(id) as Effect[]); return;
      case 'bag': { const [what, item] = id.split(':'); this.one = true; super.manage(what as 'use', item); this.one = false; this.inventoryUI.refresh(); return; }
      case 'build': this.erect(id[0] === '-', JSON.parse(id.slice(1)) as SavedPiece, a.who === this.slot); return;
      case 'again': this.again.run(); return;
      // Something that both have come to by themselves, such as the end of a wait. One may be a moment behind.
      case 'scene': { for (let n = 0; !this.sudden.length; n++) { if (n > 200) throw new Error('nothing to show'); await new Promise((r) => setTimeout(r, 20)); } const s = this.sudden.shift()!; void this.stageScene(s.scene).then(s.done); return; }
      default: throw new Error('unknown deed');
    }
  }
  private erect(remove: boolean, piece: SavedPiece, own: boolean): void {
    const { data } = this.state, costs = Object.entries(PIECES[piece[0]].cost) as [MaterialId, number][], name = piece.join(), have = data.built.filter((q) => [...q, 0].slice(0, 6).join() === name).length > 0;
    if (remove ? !have : have || costs.some(([m, n]) => this.inventory.count(m) < n)) return;
    for (const [m, n] of costs) if (remove) this.inventory.add(m, n); else this.inventory.remove(m, n);
    this.build.match(remove ? data.built.filter((q) => [...q, 0].slice(0, 6).join() !== name) : [...data.built, piece]); data.built = this.build.plan.store();
    this.audio.play(piece[0] === 'stone_wall' && !remove ? 'block' : 'hit'); if (remove && own) this.hud.notice('Taken down. Materials returned', 'item'); this.saveSoon();
  }
  protected override useOffer(offer: Offer): void { this.propose(offer.key); }
  override manage(what: 'equip' | 'unequip' | 'use' | 'raise', id: string): void { this.propose(`bag:${what}:${id}`); }

  // --- Scenes -----------------------------------------------------------------------

  override playScene(scene: () => Promise<void>): Promise<void> {
    if (!this.ready || !pact.epoch) return super.playScene(scene);
    // Begun by an answer in a conversation: it follows when the conversation is over.
    // A scene that begins inside a scene follows it on both sides. One that begins by itself, from a frame, may find the last one over here and not there.
    if (this.sceneOn && !this.inFrame) return new Promise((done) => { this.nested.push({ scene, done }); });
    if (this.resting || this.sceneOn) return new Promise((done) => { this.sudden.push({ scene, done }); this.propose('scene'); });
    return this.stageScene(scene);
  }
  /** Only for the hero of this browser. The friend walks on. */
  override aside(scene: () => Promise<void>): Promise<void> { return this.sceneOn ? Promise.resolve() : super.playScene(scene); }
  private async stageScene(scene: () => Promise<void>): Promise<void> {
    const { epoch } = pact, here = () => epoch === pact.epoch, never = new Promise<void>(() => {});
    this.sceneOn = true; this.closePanels(); this.build.close(); this.hud.setPrompt(null); this.walkers.forEach((p) => p.stop()); this.state.mode = 'dialogue'; this.wear(0); this.souls = this.all; this.friend.forget(); this.gather();
    const n = this.scenes; try { await scene(); } catch (error) { if (here() && n === this.scenes) this.goBack('during a scene', error); return never; } if (!here() || n !== this.scenes) return here() ? undefined : never; // The place has changed, and with it everything here.
    this.camera.frame(null); this.lookAway();
    const next = this.nested.shift();
    if (next) { void (async () => { await new Promise((r) => setTimeout(r, 0)); if (!here() || n !== this.scenes) return; this.sceneOn = false; await this.stageScene(next.scene); next.done(); })(); return; }
    this.endScene(); this.state.mode = 'explore'; this.input.endFrame();
  }
  /** Rises whenever a place is entered, so that a scene from before knows that it is over. */
  private scenes = 0;
  private endScene(): void { this.sceneOn = false; this.calm = 0; this.friend.forget(); if (!this.together(5)) this.bringUmbra(); this.wear(this.slot); }
  /** Kael goes to whoever has begun it, and Umbra stands beside him. */
  private gather(): void { const [k, u] = this.walkers; if (this.starter === 1) k.place(u.x, u.y, u.z, u.yaw); this.bringUmbra(); }
  private bringUmbra(side: 1 | -1 = 1): void { (this.story as TwinStory).atSide(this.walkers[1], this.walkers[0], side); }

  /** In a conversation she stands on the side that the camera does not look over. */
  override focusOn(a: Actor): void {
    super.focusOn(a); if (!this.sceneOn) return; const [k, u] = this.walkers, { from } = this.camera; if (!from) return;
    this.bringUmbra(((from.x - k.x) * Math.cos(k.yaw) - (from.z - k.z) * Math.sin(k.yaw)) > 0 ? -1 : 1); u.place(u.x, u.y, u.z, Math.atan2(a.x - u.x, a.z - u.z)); this.figures[1].watch(a.model);
  }
  /** Umbra as somebody whom the camera can look at. When she speaks, it is her face that one sees, and not Kael listening to a sword. */
  private readonly herself = ((g: TwinGame) => ({ get x() { return g.walkers[1].x; }, get y() { return g.walkers[1].y; }, get z() { return g.walkers[1].z; }, get yaw() { return g.walkers[1].yaw; }, get model() { return g.figures[1]; } }))(this) as unknown as Actor;
  override get company(): Actor[] { return this.ready && this.sceneOn ? [this.herself] : []; }
  override voice(who: string | undefined, about?: Actor | null): Actor | 'kael' | null { return who === 'Umbra' && this.ready && this.sceneOn ? this.herself : super.voice(who, about); }
  protected override lookAway(): void { super.lookAway(); if (this.ready) this.figures[1].watch(null); }
  override revive(fraction: number): void {
    if (!this.ready || this.resting) { super.revive(fraction); return; }
    this.heroes.forEach(({ stats }, w) => { stats.heal(Math.max(0, Math.round(stats.maxHealth * fraction) - stats.health)); if (w) this.twin.second.health = Math.max(this.twin.second.health, Math.round(stats.maxHealth * fraction)); this.figures[w].clear(); });
  }

  /** A scene may be waiting for the friend, and the server watches over that. */
  protected override get idle(): boolean { return !this.ready || !this.begun ? super.idle : false; }
  /** The pause page for two has other ways out. */
  protected override get wayOut(): null { return null; }
  /** Something cannot go on here. The server takes both back to the last save together. */
  protected override goBack(when: string, error: unknown): void { if (!this.ready || !pact.epoch) { super.goBack(when, error); return; } this.noteTrouble(when, error); wire.say({ t: 'fault', epoch: pact.epoch, why: `${when}: ${error instanceof Error ? error.message : String(error)}` }); }

  // --- Beginning and saving -----------------------------------------------------------

  protected override begin(data: SaveData, keepMenu = false): void {
    if (!this.ready) { super.begin(data, keepMenu); return; }
    this.scenes++; this.nested.length = this.sudden.length = 0; this.wear(0); const next = data as TwinSave, own = this.slot; umbraStays(next); (this.stage as TwinStage).drop(); this.waitFor(false);
    super.begin(data, keepMenu); if (!next.second) newSecond(this.state, this.inventory);
    const s = this.twin.second; for (const m of this.figures) { m.clear(); m.guard = false; m.drawWeapons(false); }
    if (this.restoring && [s.x, s.y, s.z].every(Number.isFinite) && Math.hypot(s.x - data.player.x, s.z - data.player.z) < 200) this.walkers[1].place(s.x, s.y, s.z, s.yaw); else this.bringUmbra();
    this.sceneOn = false; this.calm = 0; this.friend.forget(); this.crowd.reset(); this.wear(own); const p = this.player; this.camera.yaw = p.yaw; this.camera.snap(); this.autosaveIn = 30;
  }
  override continueGame(chapter: Chapter = this.state.data.chapter): void { const data = this.saves.load(chapter); if (!data) return; this.restoring = true; this.begin(data); this.restoring = false; this.state.mode = 'explore'; }
  override toMenu(): void { if (!this.ready) super.toMenu(); else { this.save(); location.href = 'index.html'; } }
  override get canSave(): boolean { return this.begun && !this.sceneOn && this.walkers.every((p) => p.grounded) && !this.friendAir && (this.mode === 'explore' || this.mode === 'panel'); }
  override save(): boolean {
    if (!this.ready) return super.save(); if (!this.begun) return false;
    const [k, u] = this.walkers, d = this.twin; d.player = { x: k.x, y: k.y, z: k.z, yaw: k.yaw }; if (d.second) Object.assign(d.second, { x: u.x, y: u.y, z: u.z, yaw: u.yaw }); this.autosaveIn = 30; return this.saves.save(d);
  }
  override pause(): void { if (this.begun && wire.status === 'on' && !wire.mine.paused) wire.say({ t: 'pause', on: true }); }
  override resume(): void { wire.say({ t: 'pause', on: false }); }
  override applySettings(): void { super.applySettings(); if (this.ready) for (const p of this.walkers) p.sprintOn = this.settings.sprint; }

  // --- What the pages ask -------------------------------------------------------------

  waitFor(on: boolean): void { this.friendHud?.waiting(on); }
  get canJoinFriend(): boolean { return this.begun && !this.sceneOn && !this.together(4); }
  goToFriend(): void { const f = this.walkers[this.slot ? 0 : 1]; if (!this.sceneOn) (this.story as TwinStory).atSide(this.walkers[this.slot], f, 1); this.camera.snap(); }
  get canStartAgain(): boolean { return !this.sceneOn && this.again.possible; }
  onScreen(x: number, y: number, z: number): { x: number; y: number } | null {
    const cam = this.camera.camera, v = Vector3.Project(new Vector3(x, y, z), Matrix.IdentityReadOnly, cam.getTransformationMatrix(), cam.viewport.toGlobal(1, 1)); return v.z > 0 && v.z < 1 && v.x > 0 && v.x < 1 && v.y > 0 && v.y < 1 ? { x: v.x, y: v.y } : null;
  }

  // --- Every frame --------------------------------------------------------------------

  override update(dt: number): void {
    if (!this.ready || !this.begun) { super.update(dt); return; }
    if (!wire.playing) { this.input.takeLook(); this.input.endFrame(); return; } // Nobody goes on alone.
    const now = performance.now(), quiet = !this.sceneOn && (this.mode === 'explore' || this.mode === 'panel');
    if (quiet) {
      if (!this.deed) { const a = pact.next(); if (a) void this.carry(a); }
      else if (this.performed && !this.working && !this.unfinished && !this.nested.length && ++this.calm > 2) { pact.finished = this.deed.n; this.deed = null; this.performed = false; this.wear(this.slot); }
    }
    if (!this.sceneOn) { this.showFriend(now / 1000); if (!this.leads) this.crowd.update(now / 1000); }
    this.inFrame = true; try { super.update(dt); } finally { this.inFrame = false; }
    const pace = this.cinema.speed * this.stage.effects.pace, rest = this.figures[this.worn ? 0 : 1]; rest.update(dt * pace); this.figures[1].setVisible(!this.cinema.playing); this.friendHud.update(); this.plates.update();
    if (!this.sceneOn && now - this.sent > 48) {
      this.sent = now; const p = this.walkers[this.slot], { stats, energy } = this.heroes[this.slot];
      wire.say({ t: 'pose', p: { x: p.x, y: p.y, z: p.z, yaw: p.yaw, speed: this.figures[this.slot].speed, climbing: p.climbing, sneaking: p.sneaking, air: !p.grounded, health: stats.health, energy: energy.current, n: pact.finished } });
      if (this.leads) { const c = this.crowd.news(); if (c) this.tellFriend(c); }
    }
  }
  /** The friend's hero glides to where their browser says they are. */
  private showFriend(now: number): void {
    const who = this.slot ? 0 : 1, p = this.walkers[who], m = this.figures[who], at = this.friend.at(now); if (!at || this.worn === who) return;
    p.x = at.x; p.y = at.y; p.z = at.z; p.yaw = at.yaw; p.sneaking = m.sneaking = !!at.sneaking; p.climbing = m.climbing = !!at.climbing; p.grounded = !this.friendAir; m.speed = at.speed; m.root.position.set(at.x, at.y, at.z); m.root.rotation.y = at.yaw;
  }
}
/** For the console: where two copies part. */
function firstDifference(a: string, b: string): string { let i = 0; while (i < a.length && a[i] === b[i]) i++; return `...${a.slice(Math.max(0, i - 60), i + 60)}   instead of   ...${b.slice(Math.max(0, i - 60), i + 60)}`; }
