/**
 * The Game object creates every system, connects them, and runs the loop: about sixty times a second it reads input,
 * moves everything forward by a small slice of time, and asks Babylon.js to draw the result.
 */
import { Engine, Scene, Vector3, CreatePlane, type InstancedMesh, Mesh, Color3 } from '@babylonjs/core';
import { AudioManager } from '../audio/AudioManager';
import { BuildManager } from '../building/BuildManager';
import { Gathering } from '../building/Gathering';
import type { CombatPlayer } from '../combat/CombatManager';
import { CombatStage, type FightOptions } from '../combat/CombatStage';
import type { Outcome } from '../combat/CombatTurn';
import { DIFFICULTY, TIMING_HELP } from '../data/balance';
import { ENEMIES } from '../data/enemies';
import { ALL_CHAPTERS, CHAPTERS } from '../data/chapters';
import { allyWith } from '../data/allies';
import { VISITS } from '../data/visits';
import type { EquipSlot } from '../data/items';
import type { InteractionDef } from '../data/interactions';
import { MANNERS, type Manner } from '../data/reputation';
import { Cinema } from '../cinema/Cinema';
import { Director } from '../cinema/Director';
import { Inventory } from '../inventory/Inventory';
import { SpiritEnergy } from '../magic/SpiritEnergy';
import { TwinSouls } from '../magic/TwinSouls';
import type { CharacterModel } from '../player/CharacterModel';
import { Wardrobe } from '../player/Extras';
import { createCharacter } from '../player/PersonModel';
import { PlayerController } from '../player/PlayerController';
import { PlayerStats } from '../player/PlayerStats';
import { ConsequenceManager } from '../story/ConsequenceManager';
import { DialogueManager } from '../story/DialogueManager';
import { CampLife } from '../story/CampLife';
import { ArchiveLife } from '../story/ArchiveLife';
import { MoorLife } from '../story/MoorLife';
import { FallenLife } from '../story/FallenLife';
import { LastLife } from '../story/LastLife';
import { QuietLife } from '../story/QuietLife';
import { QUIET_EDGE } from '../world/QuietShape';
import { CLEFT, MOSS } from '../world/MoorShape';
import { CityLife } from '../story/CityLife';
import { StartAgain } from '../story/StartAgain';
import { UnderLife } from '../story/UnderLife';
import { MountainLife } from '../story/MountainLife';
import { QuestManager } from '../story/QuestManager';
import { knownFor } from '../story/Reputation';
import { speakerOf } from '../story/Speaker';
import { StoryManager, type Offer } from '../story/StoryManager';
import { BuildUI } from '../ui/BuildUI';
import { VillageLife } from '../story/VillageLife';
import { CombatUI } from '../ui/CombatUI';
import { DialogueUI } from '../ui/DialogueUI';
import { el } from '../ui/dom';
import { HUD } from '../ui/HUD';
import { InventoryUI } from '../ui/InventoryUI';
import { MapUI } from '../ui/MapUI';
import { PauseMenu, TEXT_SIZES, type Settings } from '../ui/PauseMenu';
import type { Actor } from '../world/Actor';
import { Detail } from '../world/Detail';
import { World } from '../world/World';
import { CameraManager } from './CameraManager';
import { controls } from './Controls';
import { carryOver, canCarryOver, readyMade, startOf } from './Chapters';
import { travelTo } from './Travel';
import { AutoQuality, LAST_STEP, STEPS } from './AutoQuality';
import { Clock } from './Clock';
import { SpeedTest } from './SpeedTest';
import { here, Notes } from './Notes';
import { Gamepad } from './Gamepad';
import { isBelow, regionAt } from '../world/VaultShape';
import { GameState, newGame, type Attribute, type Chapter, type SaveData } from './GameState';
import { InputManager } from './InputManager';
import { SaveManager } from './SaveManager';
import { SwordsPull } from './SwordsPull';
import { ago, Trouble } from './Trouble';
import { Steps } from './Steps';

/** A closer lens for conversations, so that faces can be read. */
const TALK_LENS = 0.47;
const SETTINGS_KEY = 'twin-souls.settings';
/** After this long away, Continue opens with the story so far. In milliseconds. */
const RECAP_AFTER = 60 * 60 * 1000;

export class Game {
  readonly engine: Engine;
  readonly scene: Scene;
  readonly clock = new Clock();
  readonly state = new GameState();
  readonly saves: SaveManager = this.newSaves();
  readonly notes = new Notes();
  readonly audio = new AudioManager();
  readonly input: InputManager;
  readonly inventory = new Inventory(this.state);
  stats = new PlayerStats(this.state, this.inventory);
  energy = new SpiritEnergy(this.state, this.inventory);
  souls = new TwinSouls(this.state);
  readonly quests = new QuestManager(this.state, this.stats);
  readonly consequences = new ConsequenceManager(this.state, this.inventory, this.stats);
  readonly camera: CameraManager;
  readonly world: World;
  /** The figure and the controls of whoever acts. With two players these change hands, and so do the health, the energy and the powers. */
  kael: CharacterModel;
  player: PlayerController;
  readonly story: StoryManager;
  readonly life: VillageLife;
  readonly mountainLife: MountainLife;
  readonly cityLife: CityLife;
  readonly underLife: UnderLife;
  readonly campLife: CampLife;
  readonly archiveLife: ArchiveLife;
  readonly moorLife: MoorLife;
  readonly quietLife: QuietLife;
  readonly fallenLife: FallenLife;
  readonly lastLife: LastLife;
  /** Puts the puzzle beside Kael back to its start. */
  readonly again: StartAgain;
  private readonly wardrobe: Wardrobe;
  private readonly pull = new SwordsPull(this);
  private readonly gamepad = new Gamepad(this);
  readonly stage: CombatStage;
  readonly gathering: Gathering;
  readonly build: BuildManager;
  readonly buildUI: BuildUI;
  readonly hud: HUD;
  readonly combatUI: CombatUI;
  readonly dialogueUI: DialogueUI;
  /** The one a conversation is with, and whose mouth is moving now. */
  /** Whoever a conversation is with, if it is with one person. */
  facing: Actor | null = null;
  private speaking: CharacterModel | null = null;
  readonly dialogue: DialogueManager;
  readonly inventoryUI: InventoryUI;
  readonly mapUI: MapUI;
  readonly menu: PauseMenu;
  /** Short films, such as the death of a boss. */
  readonly cinema: Cinema;
  /** The camera, light and music of story scenes. */
  readonly director: Director;
  readonly settings: Settings = { sensitivity: 1, invertY: false, volume: 0.7, music: true, musicVolume: 0.5, natureVolume: 0.5, sprint: false, quality: 'auto', difficulty: 'normal', timingHelp: 'off', timingSound: true, textSize: 1, plainText: false, shake: true, marker: true };
  readonly combatPlayer: CombatPlayer;
  /** Measures how fast this computer draws the busiest places. */
  readonly speedTest = new SpeedTest(this);
  protected readonly curtain = el('div', { class: 'fade' });
  private readonly glints: { def: InteractionDef; chapter: Chapter; mesh: InstancedMesh }[] = [];
  private pausedFrom: 'explore' | 'dialogue' | 'combat' | 'scripted' | 'panel' = 'explore';
  protected autosaveIn = 30;
  private burnCooldown = 0;
  private edgeCooldown = 0;
  private quality = '';

  constructor(canvas: HTMLCanvasElement, layer: HTMLElement) {
    this.engine = new Engine(canvas, false, { stencil: false, powerPreference: 'high-performance' });
    this.scene = new Scene(this.engine); this.scene.skipPointerMovePicking = true; this.scene.autoClear = true;
    // Otherwise Babylon swallows every click on the picture, and the mouse can neither be captured nor dragged.
    this.scene.preventDefaultOnPointerDown = false;
    this.input = new InputManager(canvas);
    // The camera needs the collision world and the world needs the camera, so the camera asks for it later.
    this.camera = new CameraManager(this.scene, { ray: (...a: Parameters<World['collision']['ray']>) => this.world.collision.ray(...a), terrain: (x: number, z: number) => this.world.collision.terrain(x, z) } as World['collision']);
    this.world = new World(this.scene, this.camera.camera, this.state);
    this.kael = createCharacter(this.scene, this.world.materials, 'kael');
    this.world.atmosphere.castShadow(this.kael.root.getChildMeshes());
    this.player = new PlayerController(this.input, this.world.collision, this.kael);
    this.combatPlayer = { stats: this.stats, energy: this.energy, inventory: this.inventory, souls: this.souls };
    this.hud = new HUD(this, layer); this.combatUI = this.newCombatUI(layer); this.dialogueUI = this.newDialogueUI(layer);
    this.inventoryUI = new InventoryUI(this, layer); this.mapUI = new MapUI(this, layer); this.cinema = new Cinema(this, layer); this.director = new Director(this, layer); layer.append(this.curtain); this.menu = this.newMenu(layer);
    this.dialogueUI.heard = (who, text) => this.speak(who, text);
    this.dialogue = new DialogueManager(this.dialogueUI, this.consequences, this.director);
    this.stage = this.newStage(); this.story = this.newStory(); this.life = new VillageLife(this); this.mountainLife = new MountainLife(this); this.cityLife = new CityLife(this); this.underLife = new UnderLife(this); this.campLife = new CampLife(this); this.archiveLife = new ArchiveLife(this); this.moorLife = new MoorLife(this); this.quietLife = new QuietLife(this); this.fallenLife = new FallenLife(this); this.lastLife = new LastLife(this); this.again = new StartAgain(this); this.wardrobe = new Wardrobe(this.kael, this.world.atmosphere);
    this.gathering = new Gathering(this); this.build = new BuildManager(this); this.buildUI = new BuildUI(this, layer);
    this.buildGlints();
    this.connect();
    this.loadSettings();
    this.toMenu();
  }

  // --- Parts that the game for two replaces with its own (see src/coop/twin/) ---
  protected newSaves(): SaveManager { return new SaveManager(); }
  protected newCombatUI(layer: HTMLElement): CombatUI { return new CombatUI(layer); }
  protected newDialogueUI(layer: HTMLElement): DialogueUI { return new DialogueUI(layer); }
  protected newMenu(layer: HTMLElement): PauseMenu { return new PauseMenu(this, layer); }
  protected newStage(): CombatStage { return new CombatStage(this); }
  protected newStory(): StoryManager { return new StoryManager(this); }
  /** Does this computer move the people and the animals? With two players, only one of the two does. */
  get leads(): boolean { return true; }
  /** The name shown beside the health bar. At the very end of the story it may be somebody else who walks through Harrowmere. */
  get heroName(): string { const f = this.state.data.flags; return f.ln_home && f.last_end === 'hold' ? 'Wren' : 'Kael'; }
  /** The player uses whatever the prompt offers. */
  protected useOffer(offer: Offer): void { offer.use(); }
  /** A change made in the inventory: something put on, taken off or used, or an attribute raised. */
  manage(what: 'equip' | 'unequip' | 'use' | 'raise', id: string): void {
    if (what === 'equip') this.inventory.equip(id); else if (what === 'unequip') this.inventory.unequip(id as EquipSlot); else if (what === 'raise') this.stats.spendPoint(id as Attribute); else if (this.stats.consume(id) !== null) this.audio.play('heal');
    if (what !== 'use') { this.stats.clampHealth(); this.audio.play('click'); }
  }

  /** The place Kael is in, named by the chapter that is set there. The chapter of the STORY is state.data.chapter: the two differ only when he has travelled back. */
  get chapter(): Chapter { return this.state.data.visiting ?? this.state.data.chapter; }
  /** Gathering and building begin in Chapter Two. Houses in older Chapter One saves still stand, but nothing can be added or taken down there. */
  get canBuild(): boolean { return CHAPTERS[this.chapter].building || this.buildAnywhere; }
  private buildAnywhere = false;
  /** Only for the automated tests: they use Harrowmere as a flat building site. Nothing in the game calls this. */
  useAsBuildingSite(): void { this.buildAnywhere = true; this.gathering.restore(); }

  /** Who needs to hear about what. Keeping this in one place makes the flow of the game easy to follow. */
  private connect(): void {
    this.state.onFlag = (flag) => {
      this.quests.flagSet(flag); this.hearOfDeeds(); this.world.sync(false);
      if (['hatch_open', 'altar_open', 'door_open', 'hoard_open', 'read_prophecy', 'trial_light', 'trial_shadow'].includes(flag)) this.audio.play('stone');
      if (flag === 'wren_freed' || flag === 'patrol_dismissed' || flag === 'tam_safe' || flag === 'with_idony' || flag === 'boy_home' || flag === 'corin_saved' || flag === 'camp_dead' || flag === 'with_corin' || flag === 'gw_light_lit' || flag === 'with_edda') this.refreshPeople = true;
    };
    this.state.onModeChange = (mode) => { if (mode === 'explore') this.input.lock(); else { this.input.unlock(); this.build.close(); } };
    this.quests.region = () => (this.chapter === 2 ? regionAt(this.player.x, this.player.y) : 'above');
    this.consequences.onNotice = (text, kind) => this.hud.notice(text, kind);
    this.consequences.onRun = (action) => this.story.run(action);
    this.quests.onSideStory = (title, finished) => this.hud.notice(finished ? `Side story finished: ${title}` : `Side story: ${title}. See your inventory ({inventory})`);
    this.stats.onLevelUp = (level) => { this.audio.play('level'); this.hud.notice(`Level ${level}. You have attribute points to spend ({inventory})`, 'level'); };
    this.input.wantsLock = () => this.state.mode === 'explore';
    this.input.onLockLost = () => { if (this.state.mode === 'explore') this.pause(); };
    this.player.onStep = () => this.audio.play('step'); this.player.onJump = () => this.audio.play('jump'); this.player.onLand = () => this.audio.play('step');
    this.player.onDash = () => { this.audio.play('shadow'); this.world.atmosphere.burst(this.player.x, this.player.y + 1, this.player.z, new Color3(0.45, 0.12, 1), 30); };
    this.player.onBoundary = () => { if (this.edgeCooldown <= 0) { this.edgeCooldown = 12; this.hud.think(this.chapter === 10 ? 'A wall, and it is very well made. Whoever built this had all the time that there is.' : this.chapter === 9 ? (this.player.z > 60 ? 'Stone, and more stone. The way is through the front door, for once.' : 'Doors, all shut, and somebody behind every one of them. I am on the right side of these.') : this.chapter === 8 ? (this.player.z > -7 && this.player.z < 9 ? 'It is only water, and it does not move. I do not want to find out what happens to somebody who gets into it.' : this.player.z > 48 ? 'White stone, and a sky with nothing in it. There is one way out of this place, and he is standing in front of it.' : 'Hedges, all exactly the same height. I do not believe that there is anything behind them.') : this.chapter === 7 ? (this.player.z > MOSS.minZ - 1 && this.player.z < MOSS.maxZ + 1 ? 'Black water, and no bottom that I should like to find. The only way over is by the tussocks.' : this.player.z > 50 ? 'Straight up, and as smooth as a table. They were good at this.' : 'An old wall, and more moor behind it, and nobody at all. She did not go that way.') : this.chapter === 6 ? (this.player.y < -5 ? 'Shelves, and behind them rock, and then the sea.' : 'Cold, and a good deal deeper than it looks. I came here in a boat for a reason.') : this.chapter === 5 ? (this.player.z < -30 ? 'That is where they are coming from. I am no use to anybody out there.' : 'More tents, and more people, and all of them behind me. My place is at the wall.') : this.chapter === 4 ? 'Stone, and behind it more stone, and then the bottom of a river. There is no way round.' : this.chapter === 3 ? 'That is the city wall. What I came for is inside it.' : this.chapter === 2 ? (this.player.z < -88 ? 'Down there is only smoke. The lights went the other way.' : 'Ice on bare rock. Nobody is climbing that.') : 'The woods close up ahead. What I came for is behind me.'); } };
    this.dialogueUI.listening = this.combatUI.listening = () => this.state.mode !== 'paused';
    window.addEventListener('resize', () => this.engine.resize());
    window.addEventListener('keydown', (e) => this.hotkeys(e)); window.addEventListener('pointerdown', () => this.audio.start());
    window.addEventListener('beforeunload', () => { if (this.canSave) this.save(); });
    this.watchForTrouble();
  }
  private refreshPeople = false;
  /** Tells the player when a deed has been noticed, and when it has changed what Kael is known for. */
  private hearOfDeeds(): void {
    const now = this.consequences.deeds, was = this.deeds; this.deeds = now;
    for (const m of ['mercy', 'fear', 'deceit'] as const) if (now[m] > was[m]) { this.hud.notice(MANNERS[m].deed); if (knownFor(now) === m && knownFor(was) !== m) this.hud.notice(MANNERS[m].known); }
  }
  private deeds: Record<Manner, number> = { mercy: 0, fear: 0, deceit: 0 };

  private hotkeys(e: KeyboardEvent): void {
    this.audio.start();
    if (e.repeat) return;
    const mode = this.state.mode;
    if (e.code === 'Escape') {
      if (mode === 'panel' && this.dialogueUI.open) this.dialogueUI.hide();
      else if (this.inventoryUI.isOpen || this.mapUI.isOpen) this.closePanels();
      else if (mode === 'paused') this.resume(); else if (mode !== 'menu') this.pause();
    }
    if (controls.matches('sprintToggle', e.code) && mode === 'explore') this.toggleSprint();
    if (controls.matches('sneak', e.code) && mode === 'explore' && !this.build.active && this.player.grounded) this.player.sneaking = !this.player.sneaking;
    if (controls.matches('inventory', e.code)) this.togglePanel('inventory');
    if (controls.matches('map', e.code)) this.togglePanel('map');
    if (controls.matches('note', e.code) && !this.menu.isOpen) { e.preventDefault(); /* or the letter would be typed into the note */ this.pause(); if (this.state.mode === 'paused') this.menu.writeNote(() => this.resume()); }
  }

  // --- Starting, pausing, saving --------------------------------------------

  protected begin(data: SaveData, keepMenu = false): void {
    // Anything still in progress (a fight, a conversation) belongs to the old game, so drop it.
    this.playing = null; this.nextScenes.length = 0; this.steps.clear(); this.input.release();
    this.lookAway(); this.clock.clear(); this.cinema.clear(); this.director.clear(); this.dialogueUI.hide(); this.combatUI.end(); this.stage.current = null; this.stage.effects.end(); this.hud.clear(); this.closePanels(); if (!keepMenu) this.menu.close(); this.souls.endLoan(); this.curtain.classList.remove('on');
    this.state.data = data; this.deeds = this.consequences.deeds; this.world.enter(this.chapter); this.world.tidy(); this.stats.clampHealth();
    this.kael.clear(); this.kael.guard = false; this.kael.drawWeapons(false);
    const p = data.player; this.player.place(p.x, p.y, p.z, p.yaw); this.camera.yaw = p.yaw; this.camera.pitch = 0.16; this.camera.snap();
    this.gathering.restore(); this.build.restore(); this.campLife.reset(); this.archiveLife.reset(); this.moorLife.reset();
    this.world.sync(true); this.story.reset(); this.life.reset(); this.mountainLife.reset(); this.cityLife.reset(); this.quietLife.reset(); this.fallenLife.reset(); this.lastLife.reset(); this.underLife.reset(); this.again.reset(); this.refreshPeople = false; this.burnCooldown = 1;
    if (this.state.has('trial_light') && !this.state.has('shadow_solved')) this.souls.lend(['umbra_dash']);
  }
  /** Moves the sun and the moon on, when Kael sleeps. Nothing but the light changes. */
  passHours(hours: number): void { const { sky } = this.state.data; sky.hour = (sky.hour + hours) % 24; }
  startNew(): void { this.saves.clear(1); this.begin(newGame()); this.save(); this.state.mode = 'explore'; this.director.arrive(1); }
  /** A later chapter, with the Kael who finished the one before or with a ready-made one. The earlier chapter's own save stays as it is. */
  startChapter(chapter: Chapter, own: boolean): void { const old = chapter > 1 ? this.saves.load((chapter - 1) as Chapter) : null; this.saves.clear(chapter); this.begin(own && canCarryOver(old) ? carryOver(old) : readyMade(chapter)); this.save(); this.state.mode = 'explore'; this.director.arrive(chapter); }
  continueGame(chapter: Chapter = this.state.data.chapter): void { const data = this.saves.load(chapter); if (!data) return; this.begin(data); this.state.mode = 'explore'; this.hud.notice('Game loaded');
    if (Date.now() - data.savedAt > RECAP_AFTER) { this.pausedFrom = 'explore'; this.state.mode = 'paused'; this.menu.storySoFar('Carry on', () => this.resume()); }
  }
  /** Goes to an earlier place, or back to where the story is. See Travel.ts. */
  async travel(to: Chapter, change?: (d: SaveData) => void): Promise<void> {
    // `change` is for the end of the story, which cannot be saved until Kael has arrived.
    if (!change) this.save(); this.state.mode = 'scripted'; this.curtain.classList.add('on'); this.audio.play('step'); await this.clock.wait(0.7);
    const next = travelTo(this.state.data, to, this.saves.load(to)); change?.(next); this.begin(next); this.state.mode = 'explore'; this.save(); this.hud.notice(VISITS[to] && this.state.data.visiting ? VISITS[to]!.name : CHAPTERS[to].title, 'story');
  }
  /** Back to the moment before the last fight, to see how else it might end. The endings that have been seen are remembered. */
  standAgain(): void {
    const { lastStand, flags } = this.state.data; if (!lastStand) return; const next = structuredClone(lastStand); for (const e of ['free', 'hold', 'crown']) if (flags[`ln_seen_${e}`]) next.flags[`ln_seen_${e}`] = true;
    this.begin(next); this.state.mode = 'explore'; this.save(); this.hud.notice('He is still counting', 'story');
  }
  toMenu(): void { this.begin(newGame()); this.state.mode = 'menu'; this.menu.main(); }
  get canSave(): boolean { return (this.state.mode === 'explore' || (this.state.mode === 'paused' && this.pausedFrom === 'explore')) && this.player.grounded; }

  /** During scenes the position is still safe to store, because scenes save only at points that can be resumed. */
  save(): boolean {
    const p = this.player; if ([p.x, p.y, p.z, p.yaw].every(Number.isFinite)) this.state.data.player = { x: p.x, y: p.y, z: p.z, yaw: p.yaw };
    this.autosaveIn = 30; const kept = this.saves.save(this.state.data);
    // Said once, or the player would find out only when it is too late.
    if (!kept && !this.toldNotKept && this.state.mode !== 'menu') { this.toldNotKept = true; this.hud.notice('This browser is not keeping your saved game. Pause, return to the main menu and choose Back up my progress'); }
    return kept;
  }
  private toldNotKept = false;
  /** Helps a player whose keys work against each other, or who has been walled in. */
  private watchSteps(dt: number): void {
    const held = (a: 'forward' | 'back' | 'left' | 'right') => this.input.isHeld(a), why = this.steps.trying(dt, { forward: held('forward'), back: held('back'), left: held('left'), right: held('right') }, this.camera.yaw, this.player);
    if (why === 'keys') this.input.release(); else if (why === 'caught' && this.wayOut) this.hud.notice(this.wayOut);
  }
  /** What to tell somebody who has been walled in, if there is a way out to tell them of. */
  protected get wayOut(): string | null { return 'Can Kael not get out? Press Esc and choose I am stuck'; }
  /** Just before something happens that may take long or go wrong, so that nothing done until now can be lost. */
  protected saveFirst(): void { if (this.canSave && this.autosaveIn < 27) this.save(); }
  /** After a small change worth keeping: save within a few seconds, so that many changes make one save. */
  saveSoon(): void { this.autosaveIn = Math.min(this.autosaveIn, 3); }
  pause(): void { const m = this.state.mode; if (m === 'menu' || m === 'paused' || this.menu.isOpen) return; this.pausedFrom = m; this.state.mode = 'paused'; this.menu.pause(); }
  /** Was the inventory or the map open when the game was paused? */
  get pausedInPanel(): boolean { return this.state.mode === 'paused' && this.pausedFrom === 'panel'; }
  resume(): void { this.menu.close(); this.state.mode = this.pausedFrom; }

  toggleSprint(): void { this.settings.sprint = !this.settings.sprint; if (this.settings.sprint) this.player.sneaking = false; this.applySettings(); this.audio.play('click'); }

  togglePanel(which: 'inventory' | 'map'): void {
    const panel = which === 'inventory' ? this.inventoryUI : this.mapUI, wasOpen = panel.isOpen;
    if (this.dialogueUI.open || (this.state.mode !== 'explore' && this.state.mode !== 'panel')) return;
    this.closePanels(); if (!wasOpen) { this.state.mode = 'panel'; this.audio.play('page'); panel.open(); }
  }
  protected closePanels(): void { this.inventoryUI.close(); this.mapUI.close(); if (this.state.mode === 'panel') this.state.mode = 'explore'; }
  readFromInventory(title: string, body: string): void { this.audio.play('page'); void this.dialogueUI.read(title, body); }

  // --- Tools for the story ---------------------------------------------------

  /**
   * Runs a scene. The player loses direct control until it finishes. A scene that is begun during another, for example by an
   * answer in a conversation, follows it: two at once would take the words out of each other's mouths, and one would never end.
   */
  playScene(scene: () => Promise<void>): Promise<void> {
    if (this.playing) return new Promise((done) => { this.nextScenes.push({ scene, done }); });
    return this.runScene(scene);
  }
  private async runScene(scene: () => Promise<void>): Promise<void> {
    const mark = this.playing = {}; this.player.stop(); this.hud.setPrompt(null); this.state.mode = 'dialogue';
    try { await scene(); } catch (error) { if (this.playing === mark) this.goBack('during a scene', error); else this.noteTrouble('in a scene that was over', error); }
    // Another game has been loaded since, and with it everything here.
    if (this.playing !== mark) return new Promise(() => {});
    this.camera.frame(null); this.lookAway();
    const next = this.nextScenes.shift(); if (next) { void this.runScene(next.scene).then(next.done); return; }
    this.playing = null; this.state.mode = 'explore';
    this.input.endFrame(); // The key that closed the conversation must not start another.
  }
  /** The scene that is running, so that one from before a game was loaded knows that it is over. */
  private playing: object | null = null;
  private readonly nextScenes: { scene: () => Promise<void>; done: () => void }[] = [];

  // --- When something goes wrong (see Trouble.ts) ------------------------------

  private readonly trouble = new Trouble();
  /** Where Kael has walked lately, for a player who cannot get out of a corner. */
  readonly steps = new Steps();

  private watchForTrouble(): void {
    // Something that failed outside a scene. Whatever was waiting for it is found by `trouble.forgotten`.
    window.addEventListener('unhandledrejection', (e) => this.noteTrouble('in the background', e.reason));
    window.addEventListener('error', (e) => { if (e.error) this.noteTrouble('in the background', e.error); });
    const lost = el('div', { class: 'loading fault' }); let slow: ReturnType<typeof setTimeout> | undefined;
    this.engine.onContextLostObservable.add(() => {
      if (this.canSave) this.save(); this.pause();
      lost.replaceChildren(el('p', { text: 'The computer has taken the graphics away for a moment. Your game is saved. Please wait.' })); document.body.append(lost);
      slow = setTimeout(() => lost.append(el('button', { text: 'Start the game again', onclick: () => location.reload() })), 8000);
    });
    this.engine.onContextRestoredObservable.add(() => { clearTimeout(slow); lost.remove(); });
  }
  /** Writes a fault down among the player's own notes, where it can be passed on. */
  protected noteTrouble(when: string, error: unknown): void {
    console.error(error); const text = this.trouble.report(when, error); if (!text) return;
    try { this.notes.add(here(this, 'bug', text)); } catch { /* the place cannot be described */ }
  }
  /** Something cannot go on. Writes it down, and goes back to the last save. */
  protected goBack(when: string, error: unknown): void {
    this.noteTrouble(when, error); if (this.state.mode === 'menu') return;
    const chapter = this.state.data.chapter, often = !this.trouble.mayGoBack(performance.now() / 1000), data = this.saves.load(chapter);
    if (often || !data) { this.toMenu(); this.menu.fault('The game has met the same fault several times, and has stopped here so that it does not go round in circles. Your saved games are safe. Choose Load saved game, and then the chapter: it offers an earlier save as well.', () => this.menu.main()); return; }
    this.openSave(data); this.pausedFrom = 'explore'; this.state.mode = 'paused';
    this.menu.fault(`The game met a fault and could not go on, so it has gone back to your save from ${ago(data.savedAt)}. Nothing from before then is lost.`, () => this.resume());
  }
  private openSave(data: SaveData): void { this.begin(data); this.state.mode = 'explore'; }
  /** The older copy of this chapter's save. */
  loadEarlier(chapter: Chapter): void { const data = this.saves.earlier(chapter); if (!data) return; this.openSave(data); this.hud.notice(`Loaded the save from ${ago(data.savedAt)}`); }
  /** Is Kael the player's to move, apart from the pause? */
  get canUnstick(): boolean { return this.state.mode === 'paused' && this.pausedFrom === 'explore'; }
  /** For a player who cannot move: lets go of every key, and puts Kael where he last walked freely, or where the chapter began. */
  unstick(): void {
    if (!this.canUnstick) return; this.resume(); const p = this.player, c = this.world.collision; this.input.release(); this.build.close();
    const at = this.steps.last(p, (s) => !c.push(s.x, s.z, s.y, 0.3).hit && Math.abs(c.groundAt(s.x, s.z, s.y + 0.3) - s.y) < 0.6);
    if (at) p.place(at.x, at.y, at.z); else this.toSafety(); this.camera.snap(); this.hud.notice(at ? 'Back to where you last walked freely' : 'Back to where this chapter begins. Nothing else has changed');
  }
  /** Something small that happens to whoever is walking here, and to nobody else, such as a foot in the bog. */
  aside(scene: () => Promise<void>): Promise<void> { return this.playScene(scene); }
  async fight(o: FightOptions): Promise<Outcome> {
    this.life.clearTheWay(); this.cityLife.clearTheWay(o.actors[0]);
    const companion = this.chapter === 1 && this.story.corin && this.state.has('corin_saved') ? { name: 'Corin', power: 9 } : this.story.ally ? allyWith(this.state.data.flags, this.chapter) : undefined;
    const outcome = await this.stage.run({ ...o, ally: o.ally === null ? null : o.ally ?? companion }); this.state.mode = 'dialogue'; return outcome;
  }
  rewards(enemies: string[], experience = true): void {
    const xp = enemies.reduce((n, e) => n + ENEMIES[e].xp, 0), gold = enemies.reduce((n, e) => n + ENEMIES[e].gold, 0);
    this.consequences.apply([...(experience ? [{ xp }] : []), ...(gold ? [{ gold }] : [])]);
  }
  revive(fraction: number): void { this.state.data.stats.health = Math.max(this.stats.health, Math.round(this.stats.maxHealth * fraction)); this.kael.clear(); }
  /** Frames Kael and someone else for a conversation. */
  focusOn(a: Actor): void {
    const p = this.player, dx = a.x - p.x, dz = a.z - p.z, d = Math.max(0.6, Math.hypot(dx, dz)), fx = dx / d, fz = dz / d, c = this.world.collision, h = a.model.height;
    p.place(p.x, p.y, p.z, Math.atan2(dx, dz)); a.yaw = Math.atan2(-dx, -dz); a.show();
    const from = new Vector3(p.x, p.y + 1.6, p.z), tries = [1, -1].map((s) => { const to = new Vector3(p.x - fx * 1.1 + fz * s * 0.95, p.y + 1.72, p.z - fz * 1.1 - fx * s * 0.95); return { to, k: c.ray(from.x, from.y, from.z, to.x, to.y, to.z, true) }; });
    const best = tries[0].k >= tries[1].k ? tries[0] : tries[1];
    this.camera.frame(Vector3.Lerp(from, best.to, Math.max(0.35, best.k * 0.9)), new Vector3(a.x - fz * 0.1, a.y + h * (h > 2.6 ? 0.66 : 0.82), a.z), h > 2.6 ? undefined : TALK_LENS); // A giant needs the wide lens.
    this.lookAway(); this.facing = a; a.model.watch(this.kael); this.kael.watch(a.model);
  }
  /** Who says a line, by the name in the text: somebody near by, Kael, or nobody whom one can see. */
  voice(who: string | undefined, about: Actor | null = this.facing): Actor | 'kael' | null {
    const { x, z } = this.player, near = this.story.people.filter((p) => p.actor.distanceTo(x, z) < 12).sort((a, b) => a.actor.distanceTo(x, z) - b.actor.distanceTo(x, z)).map(({ name, actor }) => ({ name, actor }));
    const said = speakerOf(who, near, about && (near.find((p) => p.actor === about) ?? { name: '', actor: about })); return said === 'kael' ? said : said?.actor ?? null;
  }
  /** Others who walk with Kael and are not people of the story. The camera keeps out of their way. */
  get company(): Actor[] { return []; }
  /** Moves the mouth of whoever says this line, and stops everybody else's. An empty text ends the talking. */
  speak(who: string | undefined, text: string, film?: { boss: Actor; others?: Actor[] }): void {
    this.speaking?.say(''); this.speaking = null; if (!text) return;
    const said = this.director.speaker(who) ?? this.voice(who, film?.boss ?? this.facing), model = said === 'kael' ? this.kael : said?.model; if (!model) return;
    this.speaking = model; if (model !== this.kael) { model.watch(this.kael); this.kael.watch(model); } model.say(text);
  }
  /** After a scene, nobody is stared at. */
  protected lookAway(): void { this.facing?.model.watch(null); this.kael.watch(null); this.speaking?.say(''); this.speaking?.watch(null); this.speaking = this.facing = null; }
  async fade(middle: () => Promise<void>): Promise<void> { this.curtain.classList.add('on'); await this.clock.wait(0.55); await middle(); await this.clock.wait(0.15); this.curtain.classList.remove('on'); await this.clock.wait(0.4); }

  private toSafety(): void { const { visiting } = this.state.data, at = visiting ? VISITS[visiting]!.arrive : this.chapter === 1 ? { x: 0, y: 0, z: -4.5 } : startOf(this.chapter); this.player.place(at.x, at.y, at.z); }

  // --- Settings --------------------------------------------------------------

  private loadSettings(): void {
    try { Object.assign(this.settings, JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}')); } catch { /* use the defaults */ }
    if (!(['auto', 'low', 'medium', 'high'] as unknown[]).includes(this.settings.quality)) this.settings.quality = 'auto';
    // Since then the game can choose for itself. Everybody starts with that, once. Low was mostly chosen by the older game, so it starts there.
    if (this.settings.look !== 3) { if (this.settings.look === 2 && this.settings.quality === 'low') this.settings.autoStep = LAST_STEP; this.settings.quality = 'auto'; this.settings.look = 3; }
    this.auto = new AutoQuality(this.settings.autoStep);
    if (!(this.settings.difficulty in DIFFICULTY)) this.settings.difficulty = 'normal';
    if (!(this.settings.timingHelp in TIMING_HELP)) this.settings.timingHelp = 'off';
    if (!TEXT_SIZES.some(([size]) => size === this.settings.textSize)) this.settings.textSize = 1;
    this.applySettings();
  }
  applySettings(): void {
    const s = this.settings; this.camera.sensitivity = s.sensitivity; this.camera.invertY = s.invertY; this.audio.volume = s.volume; this.audio.musicOn = s.music; this.audio.musicVolume = s.musicVolume; this.audio.natureVolume = s.natureVolume; this.player.sprintOn = s.sprint; this.camera.shakes = s.shake; this.stage.effects.calm = !s.shake || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    document.documentElement.style.setProperty('--text', String(s.textSize)); document.documentElement.classList.toggle('plain-text', s.plainText);
    if (s.quality === 'auto' && (s.autoStep ?? 0) !== this.auto.step) this.auto = new AutoQuality(s.autoStep);
    const quality = s.quality === 'auto' ? `auto ${this.auto.step}` : s.quality;
    if (this.quality !== quality) { this.quality = quality; if (s.quality === 'auto') this.world.atmosphere.setPicture(STEPS[this.auto.step]); else this.world.atmosphere.setQuality(s.quality); }
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch { /* not kept */ }
  }

  /** Small glimmers over things that are easy to miss. */
  private buildGlints(): void {
    const m = this.world.materials.drawn('glint', 64, (c, s) => { const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.15, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, s, s); }, { emissive: new Color3(1, 0.8, 0.5), additive: true });
    const base = CreatePlane('glint', { size: 0.32 }, this.scene); base.material = m; base.isVisible = false;
    for (const chapter of ALL_CHAPTERS) for (const i of CHAPTERS[chapter].interactions) if (i.glint) { const mesh = base.createInstance(`glint:${i.id}`); mesh.position.set(i.at[0], i.at[1] + 0.95, i.at[2]); mesh.billboardMode = Mesh.BILLBOARDMODE_ALL; mesh.isPickable = false; this.glints.push({ def: i, chapter, mesh }); }
  }

  // --- The loop --------------------------------------------------------------

  start(): void {
    this.engine.runRenderLoop(() => {
      const real = this.engine.getDeltaTime() / 1000, dt = Math.min(0.05, real);
      this.frame(dt, real);
    });
  }

  /** One picture. Babylon stops for good if anything fails in here, so nothing may. One bad picture is hardly seen: the next one usually works. */
  private frame(dt: number, real: number): void {
    try { this.update(dt); this.audio.tick(); this.scene.render(); this.watchSpeed(real); this.speedTest.frame(real); this.trouble.goodFrame(); }
    catch (error) {
      this.input.endFrame(); this.noteTrouble('while drawing', error);
      if (this.trouble.badFrame()) try { this.goBack('while drawing', error); } catch (worse) { this.noteTrouble('while going back', worse); }
    }
  }
  /** In a scene or a fight: is nothing at all being waited for? */
  protected get idle(): boolean { return ['dialogue', 'combat', 'scripted'].includes(this.state.mode) && this.clock.idle && !this.dialogueUI.busy && !this.menu.isOpen && !this.combatUI.waiting && !this.cinema.playing && !this.director.opens; }

  /** Automatic quality: a little less when the game runs slowly, and a little more when it has run well for a while. Any other choice in Settings is left alone. */
  private auto = new AutoQuality();
  private watchSpeed(seconds: number): void {
    // Only while walking about: a change in a fight could spoil the moment to press a key.
    if (this.state.mode !== 'explore' || this.settings.quality !== 'auto' || !this.auto.frame(seconds)) return;
    this.settings.autoStep = this.auto.step; this.applySettings();
  }
  /** What the graphics are doing now, for a tester's note. */
  get graphics(): string { return this.settings.quality === 'auto' ? `automatic (step ${this.auto.step + 1} of ${LAST_STEP + 1})` : this.settings.quality; }
  /** Shows a chapter's place without starting a game there. Nothing is saved. For the speed test. */
  look(chapter: Chapter): void { this.begin(chapter === 1 ? newGame() : readyMade(chapter), true); this.state.mode = 'menu'; }

  update(dt: number): void {
    this.gamepad.update(dt);
    const { state, player: p, input } = this, mode = state.mode;
    if (mode === 'paused') { this.input.takeLook(); this.input.endFrame(); return; }
    this.clock.advance(dt);
    if (this.trouble.forgotten(this.idle, dt)) { this.goBack('because a scene had stopped', new Error(`Nothing left to wait for in ${mode}`)); return; }
    const look = input.takeLook();
    if (mode === 'explore') {
      state.data.playSeconds += dt;
      this.camera.look(look.x, look.y);
      p.update(dt, this.camera.yaw, this.souls.canUse('umbra_dash') && !this.mountainLife.dashBlocked);
      this.energy.whileExploring(dt);
      this.mapUI.explore();
      // Any of these can begin a scene, and the rest of them then wait until it is over.
      for (const part of [this.story, this.life, this.mountainLife, this.cityLife]) if (state.mode === 'explore') part.update(dt);
      if (state.mode === 'explore') {
        this.build.update(); this.pull.update(dt);
        const story = this.story.nearest(), near = this.build.active ? null : story && !story.quiet ? story : this.gathering.nearest() ?? story; // The dog waits her turn
        this.hud.setPrompt(near?.prompt ?? null);
        if (near && input.wasPressed('interact')) { this.saveFirst(); this.useOffer(near); }
      }
      this.edgeCooldown -= dt; this.autosaveIn -= dt; if (this.autosaveIn <= 0 && this.canSave) this.save();
      if (p.y < -60 || !Number.isFinite(p.x + p.y + p.z)) this.toSafety(); // Safety net: never fall forever.
      this.steps.walked(p); if (state.mode === 'explore') this.watchSteps(dt);
    }
    if (this.refreshPeople && state.mode === 'explore') { this.refreshPeople = false; this.story.refresh(); }
    Detail.of(this.scene).closeness = this.cinema.playing || this.director.filming ? 2.5 : mode === 'explore' || mode === 'menu' ? 1 : 1.6; // Films, fights and conversations look closely at people.
    if (mode === 'menu' && !this.speedTest.running) { const t = this.clock.now * 0.035; this.camera.frame(new Vector3(Math.sin(t) * 9 + 3, 3.4, -19), new Vector3(-1 + Math.sin(t * 0.7) * 3, 2.6, 20)); }
    const pace = this.cinema.speed * this.stage.effects.pace; // A film can slow people down, and a blow that lands holds them for a moment.
    this.cinema.update(dt); this.kael.update(dt * pace); this.story.animate(dt * pace); this.stage.effects.update(dt); this.life.animate(dt); this.mountainLife.animate(); this.cityLife.animate(dt); this.underLife.animate(); this.campLife.animate(); this.archiveLife.animate(); this.moorLife.animate(); this.quietLife.animate(dt * this.cinema.speed); this.wardrobe.show(this.state.data.equipment, this.state.data.flags.sword_left, state.data.flags.last_end === 'crown' ? 'crown' : state.data.flags.last_end === 'hold' && state.data.flags.ln_home ? 'wren' : undefined);
    const { burning } = this.world.update(dt, p.x, p.y, p.z);
    this.burnCooldown -= dt;
    if (burning && state.mode === 'explore' && this.burnCooldown <= 0) { this.burnCooldown = 0.9; this.stats.damage(16); this.hud.hurt(); this.audio.play('hurt'); this.camera.bump(0.12); if (this.stats.health <= 0) this.story.collapse(); }
    this.glints.forEach((g, i) => { const { def } = g, on = g.chapter === this.chapter && this.story.available(def) && Math.abs(p.y - def.at[1]) < 3; g.mesh.setEnabled(on); if (on) g.mesh.scaling.setAll(0.75 + Math.sin(this.clock.now * 2.4 + i) * 0.35); });
    this.director.update(dt); this.camera.update(dt, p.x, p.y, p.z);
    // Two scenes of Chapter Eight are played in the quarry.
    const quiet = this.chapter === 8 && p.x > QUIET_EDGE;
    this.audio.setPlace(this.chapter === 8 && !quiet ? 7 : this.chapter, this.chapter === 10 ? (p.z > 142 ? 'calling' : p.z > 104 ? 'lamps' : 'below') : this.chapter === 9 ? (p.z > 67 ? 'palace' : 'city') : quiet ? (p.z > 50 ? 'gate' : 'quiet') : this.chapter >= 7 ? (p.z > CLEFT.minZ + 4 ? 'quarry' : 'moor') : this.chapter === 6 ? (p.y < -5 ? 'archive' : 'island') : this.chapter === 5 ? 'camp' : this.chapter === 4 ? (p.z > 128 ? 'door' : 'undercity') : this.chapter === 3 ? (p.z > 67 ? 'palace' : 'city') : this.chapter === 2 && !isBelow(p.y) ? 'mountain' : p.y < -12 ? 'sanctuary' : p.y < -3 ? 'tunnels' : state.has('chapter_complete') ? 'peace' : 'surface', state.mode === 'combat');
    this.audio.setWeather(state.mode === 'menu' ? null : this.world.atmosphere.weather);
    this.hud.update(); this.buildUI.update(); input.endFrame();
  }
}