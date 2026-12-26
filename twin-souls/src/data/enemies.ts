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
}

/** Which body the 3D code builds for this enemy (see player/Appearance.ts). */
export type AppearanceId = 'forsakenVillager' | 'forsakenSoldier' | 'kingsman' | 'spearman' | 'corin' | 'shadeOfLight' | 'shadeOfWrath' | 'guardian';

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

  { id: 'nameless_spearman', name: 'Nameless Spearman', appearance: 'spearman', health: 100, armour: 1, weakness: 'light', thrusts: true, xp: 40, gold: 4,
    lore: 'Older than the fortress. It turns its head at every name you try, and settles on none of them.',
    moves: [
      { name: 'Two quick thrusts', power: 17, blows: 2, weight: 3, telegraph: 'draws its spear back twice, very fast. Block twice' },
      { name: 'Braced charge', power: 42, heavy: true, weight: 2, telegraph: 'sets the butt of its spear and leans' },
    ] },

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
