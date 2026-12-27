/** Enemy statistics and moves. Combat code reads these; it contains no enemy-specific numbers. */

export type DamageType = 'steel' | 'light' | 'shadow';

export interface EnemyMove {
  name: string;
  power: number;
  /** Heavy moves hit hard, and reward the player for defending. */
  heavy?: boolean;
  /** Shown to the player BEFORE the move happens, so that they can plan. */
  telegraph: string;
  /** Relative chance of being picked. Ignored when the enemy has a fixed `pattern`. */
  weight?: number;
  /** Blows in this one move, each with its own key press. One if left out. */
  blows?: number;
  /** Holds the blow back by up to this many extra seconds, so that blocking on a guess comes too early. */
  uneven?: number;
}

/** Which body the 3D code builds for this enemy (see player/Appearance.ts). */
export type AppearanceId = 'forsakenVillager' | 'forsakenSoldier' | 'kingsman' | 'spearman' | 'shieldbearer' | 'firstRank' | 'thrale' | 'captain' | 'corin' | 'shadeOfLight' | 'shadeOfWrath' | 'guardian' | 'risenWatch' | 'warden' | 'herald';

export interface EnemyDef {
  id: string;
  name: string;
  appearance: AppearanceId;
  health: number;
  armour: number;
  weakness?: DamageType;
  moves: EnemyMove[];
  /** Fixed order of moves (indexes into `moves`), for scripted fights. Repeats. */
  pattern?: number[];
  /** Stabs with a long weapon instead of swinging. */
  thrusts?: boolean;
  xp: number;
  gold: number;
  lore: string;
}

const list: EnemyDef[] = [
  { id: 'forsaken_villager', name: 'Forsaken Villager', appearance: 'forsakenVillager', health: 38, armour: 0, weakness: 'light', xp: 18, gold: 2,
    lore: 'Still wearing an apron. Still, now and then, wiping its hands on it.',
    moves: [
      { name: 'Clutch', power: 17, weight: 3, telegraph: 'reaches out as if to greet you' },
      { name: 'Wail', power: 30, heavy: true, weight: 2, telegraph: 'draws a long breath it does not need' },
    ] },
  { id: 'forsaken_soldier', name: 'Forsaken Soldier', appearance: 'forsakenSoldier', health: 52, armour: 2, weakness: 'light', xp: 26, gold: 6,
    lore: 'Ninth Banner colours. Kael may have trained this one.',
    moves: [
      { name: 'Rusted cut', power: 21, weight: 3, telegraph: 'lifts its blade in a drill-yard guard' },
      { name: 'Executioner\'s swing', power: 37, heavy: true, weight: 2, telegraph: 'raises its blade high in both hands' },
    ] },
  { id: 'kingsman', name: 'King\'s Soldier', appearance: 'kingsman', health: 48, armour: 2, weakness: 'shadow', xp: 24, gold: 9,
    lore: 'Alive, frightened, and paid to be neither.',
    moves: [
      { name: 'Thrust', power: 19, weight: 3, telegraph: 'levels a sword at your chest' },
      { name: 'Shield rush', power: 34, heavy: true, weight: 2, telegraph: 'drops a shoulder and digs in both feet' },
    ] },

  { id: 'kings_guard', name: 'Soldier of the Vanguard', appearance: 'kingsman', health: 68, armour: 3, weakness: 'shadow', xp: 38, gold: 8,
    lore: 'Alive, a long way from home, and more afraid of the captain than of you. Slightly.',
    moves: [
      { name: 'Drill thrust', power: 29, weight: 3, telegraph: 'levels a sword at your chest, exactly as he was taught' },
      { name: 'Shield rush', power: 44, heavy: true, weight: 1, telegraph: 'drops a shoulder and digs in both feet' },
    ] },
  { id: 'nameless_spearman', name: 'Nameless Spearman', appearance: 'spearman', health: 100, armour: 1, weakness: 'light', thrusts: true, xp: 40, gold: 4,
    lore: 'Older than the fortress. It turns its head at every name you try, and settles on none of them.',
    moves: [
      { name: 'Two quick thrusts', power: 17, blows: 2, weight: 3, telegraph: 'draws its spear back twice, very fast. Block twice' },
      { name: 'Braced charge', power: 42, heavy: true, weight: 2, telegraph: 'sets the butt of its spear and leans' },
    ] },

  { id: 'nameless_shieldbearer', name: 'Nameless Shieldbearer', appearance: 'shieldbearer', health: 84, armour: 4, weakness: 'light', xp: 50, gold: 5,
    lore: 'The shield has been painted over many times, each time with a different badge. Nobody can say which was his.',
    moves: [
      { name: 'Slow cut', power: 32, uneven: 0.7, weight: 3, telegraph: 'lifts its sword behind the shield, and holds it there. Wait for it' },
      { name: 'Shield drop', power: 50, heavy: true, uneven: 0.5, weight: 1, telegraph: 'raises the whole shield over its head' },
    ] },
  { id: 'first_rank', name: 'Ensign of the First Rank', appearance: 'firstRank', health: 100, armour: 3, weakness: 'light', xp: 180, gold: 0,
    lore: 'He was told to hold the rank until he was relieved. Nobody remembers by whom, and nobody came.',
    moves: [
      { name: 'Dress the line', power: 18, blows: 2, telegraph: 'beats the time twice with the foot of his standard. Block twice' },
      { name: 'Slow cut', power: 27, uneven: 0.6, telegraph: 'draws back his sword and counts under his breath' },
      { name: 'Trample', power: 46, heavy: true, telegraph: 'lowers the standard like a lance, and the whole floor leans with him' },
    ], pattern: [0, 1, 0, 2] },
  { id: 'thrale', name: 'General Oswin Thrale', appearance: 'thrale', health: 345, armour: 4, weakness: 'shadow', xp: 260, gold: 0,
    lore: 'He held this pass for eleven years and lost nobody. Then he was thanked for it.',
    moves: [
      { name: 'A lesson in measure', power: 38, uneven: 0.4, telegraph: 'opens his guard, courteously, to see what you will do with it' },
      { name: 'Two for the King', power: 28, blows: 2, telegraph: 'turns his wrist twice, as if warming it. Block twice' },
      { name: 'The sentence', power: 70, heavy: true, telegraph: 'takes his sword in both hands, and bows his head over it' },
      { name: 'Three for the garrison', power: 25, blows: 3, telegraph: 'sets his feet and breathes out. Block three times' },
    ], pattern: [0, 1, 2, 0, 3, 2] },
  { id: 'kings_captain', name: 'Captain Aldous Verrin', appearance: 'captain', health: 270, armour: 4, weakness: 'shadow', xp: 146, gold: 45,
    lore: 'He has sealed this pass once already, as a very young man. He has told nobody that he dreams about it.',
    moves: [
      { name: 'Drill cut', power: 36, telegraph: 'steps in behind a clean, practised cut' },
      { name: 'Left and right', power: 28, blows: 2, telegraph: 'crosses his sword from one side to the other. Block twice' },
      { name: 'By order of the King', power: 60, heavy: true, telegraph: 'shouts for his men to stand clear, and swings with everything' },
    ], pattern: [0, 1, 2] },

  // --- Chapter Three ------------------------------------------------------
  { id: 'looter', name: 'Deserter', appearance: 'kingsman', health: 96, armour: 3, weakness: 'shadow', xp: 46, gold: 14,
    lore: 'He is wearing three coats, none of them his. He came back for the silver, and now he cannot sleep.',
    moves: [
      { name: 'Hurried thrust', power: 31, weight: 3, telegraph: 'looks at your purse, and then at your throat' },
      { name: 'Everything at once', power: 48, heavy: true, weight: 1, telegraph: 'shuts his eyes and lifts his sword' },
    ] },
  { id: 'deserter_sergeant', name: 'Deserter Sergeant', appearance: 'captain', health: 132, armour: 4, weakness: 'shadow', xp: 70, gold: 30,
    lore: 'He kept the red cloak. It is easier to give orders in, and there is nobody left to ask him whose they are.',
    moves: [
      { name: 'Left and right', power: 21, blows: 2, weight: 3, telegraph: 'crosses his sword from one side to the other. Block twice' },
      { name: 'Parade-ground cut', power: 52, heavy: true, weight: 2, telegraph: 'plants his feet, and roars at a line of men who are not there' },
    ] },
  { id: 'risen_townsman', name: 'Risen Citizen', appearance: 'forsakenVillager', health: 92, armour: 0, weakness: 'light', xp: 42, gold: 3,
    lore: 'Somebody has called this one out of a very quiet churchyard. It is still in its best clothes.',
    moves: [
      { name: 'Take your arm', power: 30, weight: 3, telegraph: 'puts out a hand, as if to steady itself on you' },
      { name: 'Answer the call', power: 49, heavy: true, weight: 2, telegraph: 'tips back its head to listen, and then looks at you' },
    ] },
  { id: 'risen_watch', name: 'Risen Watchman', appearance: 'risenWatch', health: 118, armour: 3, weakness: 'light', xp: 56, gold: 8,
    lore: 'He walked this beat for thirty years. Being dead has made very little difference to it.',
    moves: [
      { name: 'Move along', power: 34, uneven: 0.6, weight: 3, telegraph: 'raises his blade, and waits for you to give him a reason. Wait for it' },
      { name: 'Curfew', power: 54, heavy: true, weight: 2, telegraph: 'lifts his blade in both hands and calls out the hour' },
    ] },
  { id: 'bell_warden', name: 'Warden of the Ropes', appearance: 'warden', health: 158, armour: 3, weakness: 'light', xp: 110, gold: 0,
    lore: 'There are always two of them. One to ring, and one to say when.',
    moves: [
      { name: 'Two strokes', power: 23, blows: 2, telegraph: 'swings his hammer out and back, like a bell. Block twice' },
      { name: 'Hold', power: 38, uneven: 0.6, telegraph: 'lets the hammer hang at the top of its swing. Wait for it' },
      { name: 'Tenor', power: 60, heavy: true, telegraph: 'takes hold with both hands, and leans his whole weight back' },
    ], pattern: [0, 1, 2] },
  { id: 'herald', name: 'Sir Ambrose Quill, the King\'s Herald', appearance: 'herald', health: 430, armour: 4, xp: 320, gold: 0,
    lore: 'He had the finest voice in the kingdom. When something under the palace began to call, he was the first to answer it, because it had asked so nicely.',
    moves: [
      { name: 'By your leave', power: 40, uneven: 0.5, telegraph: 'bows, and does not come up again when he should. Wait for it' },
      { name: 'Hear ye, hear ye', power: 29, blows: 2, telegraph: 'opens his mouth, and two voices come out of it. Block twice' },
      { name: 'Roll of the dead', power: 26, blows: 3, telegraph: 'begins to read a list of names. Block three times' },
      { name: 'In the King\'s own voice', power: 74, heavy: true, telegraph: 'draws himself up, and speaks with a voice that you have knelt to' },
    ], pattern: [0, 1, 3, 0, 2, 3] },

  { id: 'corin', name: 'Corin, the Lost Villager', appearance: 'corin', health: 80, armour: 0, weakness: 'light', xp: 60, gold: 0,
    lore: 'Corin Hale, cooper of Harrowmere. He once mended your water barrel and would not take a coin.',
    moves: [
      { name: 'Grasping blow', power: 23, telegraph: 'staggers towards you, fists closed' },
      { name: 'Cooper\'s hammer', power: 40, heavy: true, telegraph: 'lifts the hammer above his head' },
    ], pattern: [0, 0, 1] },

  { id: 'echo_light', name: 'Echo of the Last Dawn', appearance: 'shadeOfLight', health: 999, armour: 99, xp: 40, gold: 0,
    lore: 'It cannot be cut. It is only asking whether you will still be standing at sunrise.',
    moves: [
      { name: 'Searing gaze', power: 42, telegraph: 'turns its burning face towards you' },
      { name: 'Noonfall', power: 100, heavy: true, telegraph: 'gathers the light of the whole room above you' },
    ], pattern: [0, 1, 0, 0, 1] },
  { id: 'shade_wrath', name: 'Shade of Wrath', appearance: 'shadeOfWrath', health: 125, armour: 0, xp: 50, gold: 0,
    lore: 'It stands the way you stand. It holds its swords the way you hold yours.',
    moves: [
      { name: 'Mirrored cut', power: 25, telegraph: 'copies your stance exactly' },
      { name: 'Every blow you regret', power: 72, heavy: true, telegraph: 'crosses both blades behind its head' },
    ], pattern: [0, 1] },
  { id: 'guardian', name: 'The Guardian of Two Souls', appearance: 'guardian', health: 150, armour: 2, xp: 120, gold: 0,
    lore: 'It has waited so long that its hands have worn grooves in its own sword.',
    moves: [
      { name: 'Stone sweep', power: 22, telegraph: 'drags its greatsword in a slow arc' },
      { name: 'Judgement', power: 52, heavy: true, telegraph: 'raises its greatsword to the ceiling' },
    ], pattern: [0, 1] },
];

export const ENEMIES: Record<string, EnemyDef> = Object.fromEntries(list.map((e) => [e.id, e]));

/** Patrols that walk the world. `route` points are x, z in metres. Defeated patrols stay defeated (saved by id). */
export interface PatrolDef { id: string; level: 'surface' | 'under'; y: number; members: string[]; route: [number, number][]; speed: number; bark: string; skipIf?: string; loot?: [item: string, quantity: number][];
  /** They do not walk about. They crouch at these spots, and spring when Kael is inside the area, so the area should be well inside the room. */
  ambush?: { hide: [x: number, z: number][]; area: { minX: number; maxX: number; minZ: number; maxZ: number } } }
export const PATROLS: PatrolDef[] = [
  { id: 'kings_patrol', level: 'surface', y: 0, members: ['kingsman', 'kingsman'], route: [[24, 12], [62, 12]], speed: 1.3,
    bark: '"There! Two swords. That is him. That is the traitor!"', skipIf: 'patrol_dismissed', loot: [['potion', 1]] },
  { id: 'field_forsaken', level: 'surface', y: 0, members: ['forsaken_villager', 'forsaken_villager'], route: [[-54, 9], [-30, 14], [-32, 21], [-54, 18]], speed: 0.8,
    bark: '"Is it... is it harvest? Is it time to come in?"', loot: [['ration', 1]] },
  { id: 'lone_soldier', level: 'surface', y: 0, members: ['forsaken_soldier'], route: [[14, 48], [24, 62], [14, 64]], speed: 0.8,
    bark: '"Ninth Banner... form up... Sir Kael, we cannot find our feet..."' },
  { id: 'tunnel_dead', level: 'under', y: -7, members: ['forsaken_soldier', 'forsaken_villager'], route: [[-34.1, 43]], speed: 0.8,
    ambush: { hide: [[-34.1, 43], [-24.6, 46.4]], area: { minX: -33.8, maxX: -24.3, minZ: 39.8, maxZ: 44.4 } },
    bark: '"It is behind the door. It has always been behind the door."', loot: [['potion', 1]] },
];
