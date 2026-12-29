/**
 * The game for two, as one browser sees it. It owns everything on this computer's screen and nothing else: what is TRUE is in
 * the record that the server keeps (rules/Record.ts). When the record changes, this file changes the picture to match.
 *
 * It uses the same engine, camera, controls, building and sound as the one-player game, but none of its story, and it is
 * loaded only by coop.html. The one-player game never loads anything from this folder.
 */
import { Engine, Scene, Vector3 } from '@babylonjs/core';
import { AudioManager } from '../audio/AudioManager';
import { BuildManager } from '../building/BuildManager';
import type { Area } from '../building/BuildPlan';
import type { MaterialId } from '../data/buildables';
import { DIFFICULTY, TIMING_HELP } from '../data/balance';
import { AutoQuality, LAST_STEP, STEPS } from '../game/AutoQuality';
import { CameraManager } from '../game/CameraManager';
import { Clock } from '../game/Clock';
import type { Game } from '../game/Game';
import { InputManager } from '../game/InputManager';
import { controls } from '../game/Controls';
import { Trouble } from '../game/Trouble';
import type { CharacterModel } from '../player/CharacterModel';
import { createCharacter, type PersonModel } from '../player/PersonModel';
import { PlayerController } from '../player/PlayerController';
import { BuildUI } from '../ui/BuildUI';
import { el } from '../ui/dom';
import { TEXT_SIZES, type Settings } from '../ui/PauseMenu';
import { Actor } from '../world/Actor';
import { Atmosphere } from '../world/Atmosphere';
import { CollisionWorld } from '../world/CollisionWorld';
import { Materials, SOLARA_COLOUR, UMBRA_COLOUR } from '../world/Materials';
import './BuildHere';
import { CoopHUD } from './CoopHUD';
import { DuoStage } from './DuoStage';
import { DuoUI } from './DuoUI';
import { Friend } from './Friend';
import { buildHill, type HillParts } from './Hill';
import { BEACON, BEAM, HEAPS, hillHeight, HORN, HX, KEEPER, keepOnHill, RUNES, STAND, START, STONES } from './HillShape';
import { Line } from './Line';
import { Lobby } from './Lobby';
import { lookOf } from './Look';
import type { Act, Tell } from './Messages';
import type { FightView, Who } from './rules/DuoFight';
import { heroName, otherSide } from './rules/Heroes';
import { FIRE, wallsInWords, WAVES } from './rules/Night';
import { heapThere, HOLD, type Rec, type Request, type Together } from './rules/Record';
import { needed } from './rules/Signs';
import { TALK } from './rules/Talk';
import { TalkUI } from './TalkUI';

const SETTINGS_KEY = 'twin-souls.settings', REACH = 2.3;
type Mode = 'menu' | 'explore' | 'combat' | 'dialogue';
/** Something that can be used where the player stands. */
interface Use { x: number; z: number; reach: number; words: string; act: () => void }

export class CoopGame {
  readonly engine: Engine;
  readonly scene: Scene;
  readonly clock = new Clock();
  readonly audio = new AudioManager();
  readonly input: InputManager; private readonly trouble = new Trouble();
  readonly camera: CameraManager;
  readonly line = new Line();
  readonly settings: Settings = { sensitivity: 1, invertY: false, volume: 0.7, music: true, musicVolume: 0.5, natureVolume: 0.5, sprint: false, quality: 'auto', look: 3, difficulty: 'normal', timingHelp: 'off', timingSound: true, textSize: 1, plainText: false, shake: true, marker: true };
  /** `data.built` belongs to BuildManager in the one-player game. Here the record has it, and this stays empty. */
  readonly state = { mode: 'menu' as Mode, data: { built: [] } };
  readonly player: PlayerController;
  /** This player's own hero. BuildManager and others know it by the one-player name. */
  readonly kael: CharacterModel;
  readonly friend: Friend;
  readonly keeper: Actor;
  readonly hill: HillParts;
  readonly world;
  readonly hud: CoopHUD;
  readonly duoUI: DuoUI;
  readonly stage: DuoStage;
  readonly talk: TalkUI;
  readonly build: BuildManager;
  readonly lobby: Lobby;
  readonly inventory = { count: (id: string) => this.rec?.bag[id as MaterialId] ?? 0, add: () => {}, remove: () => {}, has: (id: string) => this.inventory.count(id) > 0 };
  readonly gathering = { covers: (a: Area) => !!this.rec && a.bottom < 1 && HEAPS.some((h) => heapThere(this.rec!, h.id) && Math.hypot(Math.max(a.minX - h.x, 0, h.x - a.maxX), Math.max(a.minZ - h.z, 0, h.z - a.maxZ)) < 0.5) };
  readonly story = { actors: () => [this.friend.actor, this.keeper] };
  private readonly buildUI: BuildUI;
  private quality = '';
  /** The record as it was last shown, to find out what is new. */
  private shown: Rec | null = null;
  /** The game has been entered from the lobby. */
  private entered = false;
  private fight: { view: FightView; busy: boolean } | null = null;
  private hold = 0;
  private sky = 19.3;
  private sent = 0; private lastPose = '';
  private safe: { x: number; y: number; z: number } = { x: START[0].x, y: 0, z: START[0].z };
  private edge = 0;
  private over = false;
  private marks: { at: Vector3; until: number }[] = [];
  private garrison: Actor[] = [];
  private beamBox: ReturnType<CollisionWorld['addBox']>;

  constructor(canvas: HTMLCanvasElement, layer: HTMLElement) {
    this.engine = new Engine(canvas, false, { stencil: false, powerPreference: 'high-performance' });
    this.scene = new Scene(this.engine); this.scene.skipPointerMovePicking = true;
    // Otherwise Babylon swallows every click on the picture, and the mouse can neither be captured nor dragged.
    this.scene.preventDefaultOnPointerDown = false;
    this.input = new InputManager(canvas);
    const collision = new CollisionWorld(); collision.terrain = hillHeight; collision.limit = (x, _y, z) => keepOnHill(x, z);
    this.camera = new CameraManager(this.scene, collision);
    const materials = new Materials(this.scene), atmosphere = new Atmosphere(this.scene, this.camera.camera);
    this.hill = buildHill(this.scene, materials, collision, atmosphere); this.beamBox = collision.addBox(BEAM.x, BEAM.z, 5, 0.6, 0.35, 0, 0.6);
    this.world = { materials, atmosphere, collision, landAt: () => this.hill.root, clearGrass: () => {}, shelter: (roofs: Parameters<Atmosphere['falling']['setRoofs']>[0]) => atmosphere.falling.setRoofs(roofs, { minX: HX - 60, minZ: -60, size: 120 }, 0) };
    atmosphere.setClimate('city'); atmosphere.weather.begin({ hour: this.sky, weather: 'clear', left: 1e9 }, 'city'); atmosphere.running = true;
    const person = (look: Parameters<typeof createCharacter>[2]) => { const m = createCharacter(this.scene, materials, look); atmosphere.castShadow(m.root.getChildMeshes()); return m; };
    this.kael = person('kael'); this.player = new PlayerController(this.input, collision, this.kael);
    this.friend = new Friend(new Actor(person('kael'), START[1].x, 0, START[1].z)); this.keeper = new Actor(person('maren'), KEEPER.x, 0, KEEPER.z, KEEPER.yaw);
    this.hud = new CoopHUD(this, layer); this.duoUI = new DuoUI(layer); this.talk = new TalkUI(layer); this.stage = new DuoStage(this);
    // These two were written for the one-player game. This class has everything that they use.
    const asGame = this as unknown as Game; this.build = new BuildManager(asGame); this.buildUI = new BuildUI(asGame, layer);
    this.build.request = (piece, remove) => { this.ask({ t: remove ? 'remove' : 'place', piece }); this.audio.play(remove ? 'step' : 'hit'); };
    this.lobby = new Lobby(this, layer);
    this.loadSettings(); this.connect();
  }

  // --- What the screens ask ---------------------------------------------------------

  get rec(): Rec { return this.line.rec!; }
  get slot(): Who { return this.line.slot; }
  get names(): [string, string] { return [heroName(this.rec.sides[0]), heroName(this.rec.sides[1])]; }
  get canBuild(): boolean { return !!this.line.rec && this.rec.phase !== 'fight' && this.rec.phase !== 'dawn'; }
  /** Has this player fallen in the fight that is going on? */
  fallen(w: Who): boolean { return this.duoUI.healthOf(w) <= 0; }
  person(w: Who): { body: PlayerController | Actor; model: CharacterModel } { return w === this.slot ? { body: this.player, model: this.kael } : { body: this.friend.actor, model: this.friend.actor.model }; }
  ask(r: Request): void { this.line.ask(r); }
  saveSoon(): void { /* The server saves. */ }

  /** In the game, and past the lobby. */
  get inside(): boolean { return this.entered; }
  /** The night is over, and the garrison has had time to come up the road. */
  get ended(): boolean { return this.rec.phase === 'dawn' && this.garrison.length > 0 && this.garrison.every((a, i) => a.z >= -35.6 - i * 1.7); }

  // --- Joining it all together ------------------------------------------------------

  private connect(): void {
    const { line, input, player, duoUI } = this;
    line.onStatus = () => { if (line.status !== 'on') this.unpress(); this.lobby.show(); this.again(); };
    line.onState = () => {
      if (!this.told && !this.entered) { this.told = true; if (!line.mine.ready && this.rec.difficulty[this.slot] !== this.settings.difficulty) this.ask({ t: 'me', difficulty: this.settings.difficulty }); }
      if (!this.entered && line.mine.ready) this.enter(); // This tab was in the middle of a game, and has been refreshed.
      // The server has the last word: if it knows of no fight, there is none, for example after the host was restarted.
      if (this.fight && this.rec.phase !== 'fight') this.endFight(); else this.match();
      this.again(); if (line.playing !== this.was) { this.was = line.playing; if (!line.playing) this.unpress(); else if (this.state.mode === 'explore') input.lock(); } this.lobby.show();
    };
    line.onPose = (p) => { if (this.state.mode !== 'combat') this.friend.hear(p, performance.now() / 1000); };
    line.onTell = (m) => this.hear(m);
    duoUI.listening = () => line.playing && !this.lobby.open; this.talk.listening = () => line.playing && !this.lobby.open;
    this.talk.pick = (pick) => { if (this.rec.talk) this.ask({ t: 'say', pick, at: this.rec.talk.at }); };
    input.wantsLock = () => this.state.mode === 'explore' && line.playing && !this.lobby.open;
    // Esc lets go of the mouse, and pauses. When the game itself has just let go of it, for a page or a fight, nobody has paused.
    let freed = 0; const unlock = input.unlock.bind(input); input.unlock = () => { freed = performance.now(); unlock(); };
    input.onLockLost = () => { if (this.state.mode === 'explore' && line.playing && !this.lobby.open && performance.now() - freed > 400) this.pause(true); };
    player.onStep = () => this.audio.play('step'); player.onLand = () => this.audio.play('step');
    player.onJump = () => { this.audio.play('jump'); this.act('jump'); };
    player.onDash = () => { this.act('dash'); this.flare(player, this.rec.sides[this.slot] === 'flame', 30); };
    player.onBoundary = () => { if (this.edge <= 0) { this.edge = 12; this.hud.think('Not that way. The fire is here, and so is everybody who needs it.'); } };
    window.addEventListener('resize', () => this.engine.resize()); window.addEventListener('pointerdown', () => this.audio.start());
    // A browser gives the mouse to a page only just after a click or a key. Here the game often goes on because the other player has
    // answered, and then the request is refused. So the next key or click asks again, and until then the mouse turns the view without it.
    const capture = () => { if (input.wantsLock()) input.lock(); };
    window.addEventListener('pointerup', capture); window.addEventListener('keydown', (e) => { if (!e.repeat && e.code !== 'Escape') capture(); });
    window.addEventListener('mousemove', (e) => { if (!input.locked && !e.buttons && input.wantsLock() && Math.abs(e.movementX) < 300) input.addLook(e.movementX, e.movementY); });
    window.addEventListener('keydown', (e) => {
      this.audio.start(); if (e.repeat || !this.entered) return;
      if (e.code === 'Escape') { if (this.build.active) this.build.close(); else this.pause(!line.mine.paused); return; }
      if (!line.playing || this.state.mode !== 'explore') return;
      if (controls.matches('sprintToggle', e.code)) { this.settings.sprint = !this.settings.sprint; this.applySettings(); }
      if (controls.matches('sneak', e.code) && !this.build.active && player.grounded) player.sneaking = !player.sneaking;
      if (controls.matches('listen', e.code)) this.point();
      if (controls.matches('note', e.code)) this.ask({ t: 'hint' });
    });
  }
  private act(a: Act): void { this.line.say({ t: 'act', a }); }
  /** After a restart of the host the server has forgotten who was ready. Whoever was playing carries on without asking. */
  private again(): void { if (this.entered && this.line.status === 'on' && this.line.rec && !this.line.mine.ready) this.line.say({ t: 'ready' }); }
  private was = false; private told = false;
  private unpress(): void { this.input.unlock(); }

  /** From the lobby into the game. */
  enter(): void {
    if (this.entered) return; this.entered = true; const at = this.line.last, seat = START[this.slot], camp = this.rec.phase !== 'dusk';
    this.line.say({ t: 'ready' }); this.audio.start();
    if (at && Math.abs(at.y) < 20) this.player.place(at.x, Math.max(0, at.y), at.z, at.yaw); else if (camp) this.player.place(HX + (this.slot ? 2 : -2), 0, -5, 0); else this.player.place(seat.x, 0, seat.z, 0);
    this.safe = { x: this.player.x, y: this.player.y, z: this.player.z }; this.camera.yaw = this.player.yaw; this.camera.pitch = 0.16; this.camera.frame(null); this.camera.snap(); this.shown = null; this.match(); this.lobby.show(); this.early.splice(0).forEach((m) => this.hear(m));
    const f = this.friend.actor; if (!this.line.friend.here || !this.line.friend.ready) f.place(camp ? HX + (this.slot ? -2 : 2) : START[this.slot ? 0 : 1].x, 0, camp ? -5 : START[0].z, 0);
  }
  pause(on: boolean): void { if (!this.entered) return; this.line.say({ t: 'pause', on }); if (on) this.input.unlock(); }

  // --- The record has changed -------------------------------------------------------

  /** Makes the picture the same as the record. Safe to call at any time, and as often as you like. */
  private match(): void {
    const { rec } = this.line, old = this.shown; if (!rec) return; this.shown = rec; const { hill } = this, me = rec.sides[this.slot], first = !old;
    // The two heroes.
    if (first || old.sides[0] !== rec.sides[0] || old.cloaks.flame !== rec.cloaks.flame || old.cloaks.shade !== rec.cloaks.shade) {
      (this.kael as PersonModel).change(lookOf(me, rec.cloaks[me])); const f = otherSide(me); (this.friend.actor.model as PersonModel).change(lookOf(f, rec.cloaks[f])); for (const m of [this.kael, this.friend.actor.model]) this.world.atmosphere.castShadow(m.root.getChildMeshes());
      this.kael.drawWeapons(this.state.mode === 'combat'); this.friend.actor.model.drawWeapons(this.state.mode === 'combat');
    }
    for (const h of HEAPS) hill.heaps.get(h.id)!.setEnabled(heapThere(rec, h.id));
    const beam = !rec.gathered.includes('beam'); hill.beam.setEnabled(beam); this.beamBox.enabled = beam;
    const need = needed(rec.seed); hill.stones.forEach((s, i) => { s.turn(rec.signs[i]); s.need(rec.phase === 'dusk' && STONES[i].side !== me ? need[i] : null); });
    if (this.state.mode !== 'combat') hill.burn(rec.fuel / FIRE.full);
    const lift = rec.phase === 'dusk' ? 0 : 1; if (first) this.slide(lift); else if (old.phase === 'dusk' && lift) { this.audio.play('stone'); void this.clock.tween(2.4, (k) => this.slide(k)); } else if (!lift) this.slide(0);
    const changed = this.build.match(rec.built); if (!first && (changed.up || changed.down)) this.audio.play(changed.down ? 'crumble' : 'hit');
    if (first) { this.runes(rec.gathered.includes('bridge') ? 1 : 0); this.sky = this.hour(rec); this.world.atmosphere.weather.settle(); }
    if (rec.hands !== old?.hands) this.hold = rec.hands ? HOLD : 0;
    if (!first && rec.seed !== old.seed) { this.runes(0); this.garrison.forEach((a) => { this.world.atmosphere.removeCasters(a.model.root.getChildMeshes()); a.model.dispose(); }); this.garrison = []; const s = START[this.slot]; this.player.place(s.x, 0, s.z, 0); this.friend.forget(); this.camera.yaw = 0; this.camera.snap(); }
    if (!first && rec.gathered.length > old.gathered.length) this.audio.play('pickup');
    if (!first && rec.signs.some((s, i) => s !== old.signs[i])) this.audio.play('stone');
    if (!first && !old.gathered.includes('bridge') && rec.gathered.includes('bridge')) { for (const r of RUNES) this.world.atmosphere.burst(r.x, 1, r.z, r.side === 'flame' ? SOLARA_COLOUR : UMBRA_COLOUR, 90, true); this.audio.play('light'); this.audio.play('shadow'); void this.clock.tween(1.5, (k) => this.runes(k)); }
    if (!first && old.fuel <= 0 && rec.fuel > 0) { this.audio.play('light'); this.world.atmosphere.burst(BEACON.x, 2.4, BEACON.z, SOLARA_COLOUR, 120, true); }
    if (rec.phase === 'dawn' && this.entered && !this.garrison.length) this.relief();
    this.converse();
  }
  private slide(k: number): void { this.hill.hood.position.set(BEACON.x + k * 1.9, 2.35 - k * 1.7, BEACON.z - k * 1.1); this.hill.hood.rotation.z = -k * 0.9; }
  private runes(k: number): void { this.hill.runes.forEach((r) => r.mesh.scaling.setAll(1 + k * 0.5)); }
  /** Opens, moves on or closes the conversation, as the record says. */
  private converse(): void {
    if (!this.entered || this.state.mode === 'combat') return; const { talk } = this.rec;
    if (!talk) { if (this.state.mode === 'dialogue') { this.talk.hide(); this.camera.frame(null); this.state.mode = 'explore'; this.input.lock(); } else this.state.mode = 'explore'; return; }
    if (this.state.mode !== 'dialogue') { this.state.mode = 'dialogue'; this.player.stop(); this.build.close(); this.input.unlock(); this.hud.setPrompt(null); }
    this.talk.show(talk, this.slot, this.names, this.rec.word); this.look(TALK[talk.at]?.who ?? '');
  }
  /** The camera goes to whoever is speaking. */
  private look(who: string): void {
    const w = this.names.indexOf(who) as Who | -1, p = w >= 0 ? this.person(w as Who).body : this.keeper, c = Math.sin(p.yaw), d = Math.cos(p.yaw);
    this.camera.frame(new Vector3(p.x + c * 2.3 + d * 0.8, p.y + 1.65, p.z + d * 2.3 - c * 0.8), new Vector3(p.x - d * 0.25, p.y + 1.35, p.z + c * 0.25));
  }

  // --- What the server says -----------------------------------------------------------

  private hear(m: Tell): void {
    // After a refresh the server tells of a fight in progress before the hill is on the screen.
    if (!this.entered && ['fight', 'choose', 'chose', 'play', 'fightEnd'].includes(m.t)) { if (m.t === 'fight') this.early.length = 0; this.early.push(m); return; }
    switch (m.t) {
      case 'tell': this.hud.notice(m.text); return;
      case 'act': { const a = this.friend.actor; a.model.play(m.a === 'attack' ? 'attack' : m.a); if (m.a === 'dash') this.flare(a, this.rec.sides[m.who] === 'flame', 30); return; }
      case 'point': this.mark(m.who, m.x, m.y, m.z); return;
      case 'fight': this.talk.hide(); this.friend.forget(); this.player.sneaking = false; this.fight = { view: m.view, busy: true }; this.queue.length = 0; this.working++; { const f = this.fight; void this.stage.begin(m.view, m.words, m.again).then(() => { if (this.fight !== f) return; f.busy = false; void this.work(); }); } return;
      case 'choose': case 'chose': case 'play': case 'fightEnd': this.queue.push(m); void this.work(); return;
    }
  }
  /** What happens in a fight is shown strictly in order, however quickly it arrives. */
  private readonly queue: Tell[] = [];
  private readonly early: Tell[] = [];
  private working = 0;
  private async work(): Promise<void> {
    const f = this.fight; if (!f || f.busy) return; f.busy = true; const turn = ++this.working;
    while (this.queue.length && this.fight === f && turn === this.working) {
      const m = this.queue.shift()!;
      if (m.t === 'choose') { f.view = m.view; this.duoUI.show(m.view); this.duoUI.choose((c) => this.line.say({ t: 'choice', round: m.view.round, c })); if (m.friend) this.duoUI.friendChose(m.friend); }
      else if (m.t === 'chose') { if (m.round === f.view.round) this.duoUI.friendChose(m.c); }
      else if (m.t === 'play') { this.duoUI.stopChoosing(); const grade = await this.stage.play(m.e, m.n); if (this.fight === f) this.line.say({ t: 'done', n: m.n, grade }); }
      else if (m.t === 'fightEnd') { this.endFight(); return; }
    }
    if (this.fight === f) f.busy = false;
  }

  private endFight(): void {
    this.fight = null; this.queue.length = 0; this.working++; this.stage.end(); const at = STAND.players[this.slot]; this.player.place(at.x, 0, at.z, 0); this.camera.yaw = 0; this.camera.snap(); this.shown = null; this.match(); this.input.lock();
  }

  // --- On the hill ----------------------------------------------------------------------

  private flare(at: { x: number; y: number; z: number }, flame: boolean, n: number): void { this.audio.play(flame ? 'light' : 'shadow'); this.world.atmosphere.burst(at.x, at.y + 1, at.z, flame ? SOLARA_COLOUR : UMBRA_COLOUR, n); }
  /** "Look there": where the middle of the screen meets the world. */
  private point(): void {
    const eye = this.camera.camera.position, d = this.camera.camera.getForwardRay().direction.scale(45), to = eye.add(d), k = this.world.collision.ray(eye.x, eye.y, eye.z, to.x, to.y, to.z), at = eye.add(d.scale(Math.max(0.05, k - 0.01)));
    this.line.say({ t: 'point', x: at.x, y: at.y, z: at.z });
  }
  private mark(who: Who, x: number, y: number, z: number): void {
    const colour = this.rec.sides[who] === 'flame' ? SOLARA_COLOUR : UMBRA_COLOUR; this.audio.play('tick'); for (let i = 0; i < 3; i++) void this.clock.wait(i * 0.7).then(() => this.world.atmosphere.burst(x, y + 0.2, z, colour, 45, true));
    if (who !== this.slot) { this.marks = [{ at: new Vector3(x, y, z), until: this.clock.now + 5 }]; this.hud.notice(`${this.names[who]} is pointing at something`); }
  }
  /** The place that the compass shows: first the friend's light, then whatever comes next. */
  get target(): { x: number; z: number } | null {
    const m = this.marks[0]; if (m && m.until > this.clock.now) return m.at; if (!this.settings.marker) return null;
    const { rec, player: p } = this, own = rec.sides[this.slot];
    if (rec.phase === 'dusk') { if (!rec.gathered.includes('bridge')) return RUNES.find((r) => r.side === own)!; const need = needed(rec.seed), i = STONES.findIndex((s, k) => s.side !== own && rec.signs[k] !== need[k]); return i >= 0 && p.z > -26 ? STONES[i] : BEACON; }
    return rec.phase === 'open' ? BEACON : rec.phase === 'prepare' ? HORN : null;
  }
  get objective(): string {
    const { rec } = this; if (rec.hands) return `${heroName(rec.sides[rec.hands.who])} has taken hold. ${Math.ceil(this.hold)}`;
    switch (rec.phase) {
      case 'dusk': return !rec.gathered.includes('bridge') ? 'Wake the two runes at the broken bridge together' : !rec.built.some(([k, , z]) => k === 'bridge' && z === -29) ? 'Gather timber, and build the middle of the bridge' : 'Turn the four stones to the signs that they want. You see your friend\'s, and your friend sees yours';
      case 'open': return 'Light the beacon together';
      case 'prepare': return `Before wave ${rec.wave + 1} of ${WAVES}: close the gaps in the wall, feed the fire, and sound the horn together when you are ready`;
      default: return rec.phase === 'dawn' ? 'The night is over' : '';
    }
  }
  get walls(): string { return this.rec.phase === 'prepare' || this.rec.phase === 'open' ? wallsInWords(this.rec.built) : ''; }

  /** Everything that can be used from here, the nearest first. */
  private uses(): Use | null {
    const { rec, player: p } = this, own = rec.sides[this.slot], list: Use[] = [], friend = this.names[this.slot ? 0 : 1];
    const pair = (what: Together, x: number, z: number, reach: number, words: string) => { const h = rec.hands?.what === what ? rec.hands : null; list.push({ x, z, reach, words: h ? h.who === this.slot ? `Hold on. ${friend} has ${Math.ceil(this.hold)}` : `${words}, now, with ${friend}` : `${words}, together with ${friend}`, act: () => { this.kael.play('reach'); this.act('reach'); this.ask({ t: 'together', what }); } }); };
    if (rec.phase === 'dawn' || rec.phase === 'fight') return null;
    if (rec.phase !== 'prepare') list.push({ x: KEEPER.x, z: KEEPER.z, reach: REACH, words: 'Talk to Hollin', act: () => this.ask({ t: 'talk' }) });
    if (!rec.gathered.includes('bridge')) for (const r of RUNES) if (r.side === own) pair('bridge', r.x, r.z, REACH, 'Wake the rune'); else list.push({ x: r.x, z: r.z, reach: 1.8, words: `This rune answers only to ${friend}`, act: () => this.audio.play('block') });
    for (const h of HEAPS) if (heapThere(rec, h.id)) list.push({ x: h.x, z: h.z, reach: REACH, words: `Take the ${h.material}`, act: () => { this.kael.play('reach'); this.act('reach'); this.ask({ t: 'gather', id: h.id }); } });
    if (!rec.gathered.includes('beam')) pair('beam', BEAM.x, BEAM.z, 3.3, 'Lift the beam');
    if (rec.phase === 'dusk') STONES.forEach((s, i) => list.push({ x: s.x, z: s.z, reach: REACH, words: s.side === own ? 'Turn the stone' : `This stone answers only to ${friend}`, act: () => { this.kael.play('reach'); this.act('reach'); this.ask({ t: 'turn', stone: i }); } }));
    if (rec.phase === 'open') pair('light', BEACON.x, BEACON.z, 3.4, 'Light the beacon');
    if (rec.phase === 'prepare') { pair('horn', HORN.x, HORN.z, REACH, 'Sound the horn'); if (rec.fuel < FIRE.full) list.push({ x: BEACON.x, z: BEACON.z, reach: 3.4, words: `Feed the fire (${FIRE.feedCost} timber)`, act: () => { this.kael.play('reach'); this.act('reach'); this.ask({ t: 'feed' }); } }); }
    if (Math.abs(p.y) > 2.5) return null; let best: Use | null = null, near = 1;
    for (const u of list) { const k = Math.hypot(u.x - p.x, u.z - p.z) / u.reach; if (k < near) { near = k; best = u; } } return best;
  }
  /** Those who saw the fire. PLACEHOLDER: they borrow a figure from the one-player game. */
  private relief(): void {
    this.audio.play('horn'); for (let i = 0; i < 4; i++) { const m = createCharacter(this.scene, this.world.materials, 'kingsman'); this.world.atmosphere.castShadow(m.root.getChildMeshes()); const a = new Actor(m, HX - 2.4 + (i % 2) * 1.6 + 1.6, 0, -50 - i * 1.7, 0); this.garrison.push(a); }
  }
  private hour(rec: Rec): number { return rec.phase === 'dawn' ? 30.4 : rec.phase === 'dusk' ? 19.3 : rec.phase === 'open' ? 20 : [21, 24.6, 27.6][Math.min(2, rec.wave)] + (rec.phase === 'fight' ? 0.7 : 0); }

  // --- Settings, shared with the one-player game -----------------------------------------

  private loadSettings(): void {
    const s = this.settings; try { Object.assign(s, JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}')); } catch { /* use the defaults */ }
    if (!(['auto', 'low', 'medium', 'high'] as unknown[]).includes(s.quality)) s.quality = 'auto';
    if (s.look !== 3) { if (s.look === 2 && s.quality === 'low') s.autoStep = LAST_STEP; s.quality = 'auto'; s.look = 3; } // The same step up as in Game.ts.
    this.auto = new AutoQuality(s.autoStep);
    if (!(s.difficulty in DIFFICULTY)) s.difficulty = 'normal'; if (!(s.timingHelp in TIMING_HELP)) s.timingHelp = 'off'; if (!TEXT_SIZES.some(([size]) => size === s.textSize)) s.textSize = 1;
    this.applySettings();
  }
  applySettings(): void {
    const { settings: s, camera, audio } = this; camera.sensitivity = s.sensitivity; camera.invertY = s.invertY; camera.shakes = s.shake; audio.volume = s.volume; audio.musicOn = s.music; audio.musicVolume = s.musicVolume; audio.natureVolume = s.natureVolume; this.player.sprintOn = s.sprint;
    document.documentElement.style.setProperty('--text', String(s.textSize)); document.documentElement.classList.toggle('plain-text', s.plainText);
    if (s.quality === 'auto' && (s.autoStep ?? 0) !== this.auto.step) this.auto = new AutoQuality(s.autoStep);
    const quality = s.quality === 'auto' ? `auto ${this.auto.step}` : s.quality;
    if (this.quality !== quality) { this.quality = quality; if (s.quality === 'auto') this.world.atmosphere.setPicture(STEPS[this.auto.step]); else this.world.atmosphere.setQuality(s.quality); }
    if (this.line.status === 'on' && this.line.rec && this.rec.difficulty[this.slot] !== s.difficulty) this.ask({ t: 'me', difficulty: s.difficulty });
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch { /* not kept */ }
  }

  // --- The loop ----------------------------------------------------------------------------

  start(): void { void this.line.start(); this.engine.runRenderLoop(() => this.frame(this.engine.getDeltaTime() / 1000)); }
  /** One picture. Babylon stops for good if anything fails in here. The host holds the night, so a page that cannot go on only has to be opened again. */
  private frame(real: number): void {
    try { this.update(Math.min(0.05, real)); this.audio.tick(); this.scene.render(); this.watchSpeed(real); this.trouble.goodFrame(); }
    catch (error) {
      this.input.endFrame(); const words = this.trouble.report('while drawing', error); if (words) console.error(words, error);
      if (!this.trouble.badFrame() || document.querySelector('.loading.fault')) return;
      document.exitPointerLock?.(); document.body.append(el('div', { class: 'loading fault' }, el('p', { text: 'This page met a fault. Nothing is lost: the host keeps the night, and your friend can wait for you.' }), el('button', { text: 'Come back in', onclick: () => location.reload() })));
    }
  }
  /** If a computer cannot keep up, its own graphics step down. The friend's stay as they are. */
  private auto = new AutoQuality();
  private watchSpeed(seconds: number): void {
    if (this.state.mode !== 'explore' || this.settings.quality !== 'auto' || !this.auto.frame(seconds)) return;
    this.settings.autoStep = this.auto.step; this.applySettings();
  }
  update(dt: number): void {
    const { input, player: p, line, state } = this, going = this.entered && line.playing, look = input.takeLook();
    // While somebody is away or has paused, the picture stays, and time stands still on both screens.
    if (this.entered && !going) { input.endFrame(); return; }
    this.clock.advance(dt); this.hold = Math.max(0, this.hold - dt); this.edge -= dt;
    if (going && state.mode === 'explore') {
      this.camera.look(look.x, look.y); p.update(dt, this.camera.yaw, true); this.build.update();
      const use = this.build.active ? null : this.uses(); this.hud.setPrompt(use?.words ?? null); if (use && input.wasPressed('interact')) use.act();
      if (p.grounded && !p.climbing && p.y > -1 && p.y < 3) { if (Math.hypot(p.x - this.safe.x, p.z - this.safe.z) > 1.5 && !(p.z > -33 && p.z < -25)) this.safe = { x: p.x, y: p.y, z: p.z }; }
      if (p.y < -6) { p.place(this.safe.x, this.safe.y, this.safe.z); this.camera.snap(); this.hud.think('That was nearly the end of it. Mind the edge.'); this.audio.play('hurt'); }
    }
    if (going && state.mode !== 'combat') { this.friend.update(performance.now() / 1000); this.tellWhere(); }
    if (!this.entered) { const t = this.clock.now * 0.04; this.camera.frame(new Vector3(HX + Math.sin(t) * 7 + 5, 3.2, -19), new Vector3(HX - 3, 2.4, 2)); }
    if (this.line.rec) { const want = this.hour(this.rec); this.sky += Math.sign(want - this.sky) * Math.min(Math.abs(want - this.sky), dt * 0.25); }
    const air = this.world.atmosphere; air.weather.sky.hour = this.sky % 24; air.weather.sky.left = 1e9;
    this.hill.stones.forEach((s) => s.spin(this.clock.now)); this.garrison.forEach((a, i) => { const to = -35.5 - i * 1.7; if (a.z < to) { a.model.speed = 1.5; a.place(a.x, 0, Math.min(to, a.z + dt * 1.5), 0); } else a.model.speed = 0; a.model.update(dt); }); if (this.line.rec && this.ended !== this.over) { this.over = this.ended; this.lobby.show(); }
    for (const m of [this.kael, this.friend.actor.model, this.keeper.model, ...this.stage.foes.map((f) => f.model)]) m.update(dt);
    this.keeper.model.setVisible(!this.line.rec || this.rec.wave === 0 || this.rec.decided.wounded === 'stay' || this.rec.phase === 'dawn');
    air.update(dt, p.x, p.y, p.z); this.camera.update(dt, p.x, p.y, p.z);
    this.audio.setPlace(5, 'camp', state.mode === 'combat'); this.audio.setWeather(this.entered ? air.weather : null);
    this.hud.update(); this.buildUI.update(); input.endFrame();
  }
  /** Tells the friend where this player is, about twenty times a second, and now and then even when nothing has changed. */
  private tellWhere(): void {
    const now = performance.now(), p = this.player; if (now - this.sent < 50) return; const r = (v: number) => Math.round(v * 1000) / 1000;
    const pose = { x: r(p.x), y: r(p.y), z: r(p.z), yaw: r(p.yaw), speed: this.state.mode === 'explore' ? r(this.kael.speed) : 0, climbing: p.climbing, sneaking: p.sneaking }, text = JSON.stringify(pose);
    if (text === this.lastPose && now - this.sent < 1000) return; this.sent = now; this.lastPose = text; this.line.say({ t: 'pose', p: pose });
  }
}
