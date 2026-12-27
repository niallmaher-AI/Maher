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
export type AppearanceId = 'forsakenVillager' | 'forsakenSoldier' | 'kingsman' | 'spearman' | 'shieldbearer' | 'firstRank' | 'thrale' | 'captain' | 'corin' | 'shadeOfLight' | 'shadeOfWrath' | 'guardian' | 'risenWatch' | 'warden' | 'herald' | 'counted' | 'tallyGuard' | 'royalGuard' | 'risenLevy' | 'marshalsMan' | 'marshal' | 'drownedHand' | 'archivePorter' | 'copyist' | 'sealbearer' | 'archivist' | 'seeker' | 'seekerSerjeant' | 'drover' | 'quarryman' | 'lostSolara' | 'lostUmbra' | 'halfHewn' | 'unfinished' | 'gateUsher' | 'nameTaker' | 'unrelieved' | 'gateWarden' | 'gatekeeper' | 'lateCourtier' | 'householdGuard' | 'bellWatchman' | 'longDead' | 'oldKing' | 'fallenKing' | 'hearthKeeper' | 'calledKnight' | 'fordMan' | 'wallBuilder' | 'knightBefore' | 'firstKingNear';

/** Ways of working together. See combat/Tactics.ts. */
export type TacticId = 'flank' | 'guard' | 'withdraw' | 'together';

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
  /** What it can do together with others. Filled in from DRILL, below. */
  tactics?: TacticId[];
  xp: number;
  gold: number;
  lore: string;
}

const list: EnemyDef[] = [
  { id: 'forsaken_villager', name: 'Forsaken Villager', appearance: 'forsakenVillager', health: 46, armour: 0, weakness: 'light', xp: 18, gold: 2,
    lore: 'Still wearing an apron. Still, now and then, wiping its hands on it.',
    moves: [
      { name: 'Clutch', power: 19, weight: 3, telegraph: 'reaches out as if to greet you' },
      { name: 'Wail', power: 34, heavy: true, weight: 2, telegraph: 'draws a long breath it does not need' },
    ] },
  { id: 'forsaken_soldier', name: 'Forsaken Soldier', appearance: 'forsakenSoldier', health: 64, armour: 2, weakness: 'light', xp: 26, gold: 6,
    lore: 'Ninth Banner colours. Kael may have trained this one.',
    moves: [
      { name: 'Rusted cut', power: 24, weight: 3, telegraph: 'lifts its blade in a drill-yard guard' },
      { name: 'Executioner\'s swing', power: 45, heavy: true, weight: 2, telegraph: 'raises its blade high in both hands' },
    ] },
  { id: 'kingsman', name: 'King\'s Soldier', appearance: 'kingsman', health: 55, armour: 2, weakness: 'shadow', xp: 24, gold: 9,
    lore: 'Alive, frightened, and paid to be neither.',
    moves: [
      { name: 'Thrust', power: 20, weight: 3, telegraph: 'levels a sword at your chest' },
      { name: 'Shield rush', power: 37, heavy: true, weight: 2, telegraph: 'drops a shoulder and digs in both feet' },
    ] },

  { id: 'kings_guard', name: 'Soldier of the Vanguard', appearance: 'kingsman', health: 70, armour: 3, weakness: 'shadow', xp: 38, gold: 8,
    lore: 'Alive, a long way from home, and more afraid of the captain than of you. Slightly.',
    moves: [
      { name: 'Drill thrust', power: 29, weight: 3, telegraph: 'levels a sword at your chest, exactly as he was taught' },
      { name: 'Shield rush', power: 44, heavy: true, weight: 1, telegraph: 'drops a shoulder and digs in both feet' },
    ] },
  { id: 'nameless_spearman', name: 'Nameless Spearman', appearance: 'spearman', health: 115, armour: 1, weakness: 'light', thrusts: true, xp: 40, gold: 4,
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
  { id: 'first_rank', name: 'Ensign of the First Rank', appearance: 'firstRank', health: 72, armour: 3, weakness: 'light', xp: 180, gold: 0,
    lore: 'He was told to hold the rank until he was relieved. Nobody remembers by whom, and nobody came.',
    moves: [
      { name: 'Dress the line', power: 15, blows: 2, telegraph: 'beats the time twice with the foot of his standard. Block twice' },
      { name: 'Slow cut', power: 22, uneven: 0.6, telegraph: 'draws back his sword and counts under his breath' },
      { name: 'Trample', power: 38, heavy: true, telegraph: 'lowers the standard like a lance, and the whole floor leans with him' },
    ], pattern: [0, 1, 0, 2] },
  { id: 'thrale', name: 'General Oswin Thrale', appearance: 'thrale', health: 312, armour: 4, weakness: 'shadow', xp: 260, gold: 0,
    lore: 'He held this pass for eleven years and lost nobody. Then he was thanked for it.',
    moves: [
      { name: 'A lesson in measure', power: 38, uneven: 0.4, telegraph: 'opens his guard, courteously, to see what you will do with it' },
      { name: 'Two for the King', power: 28, blows: 2, telegraph: 'turns his wrist twice, as if warming it. Block twice' },
      { name: 'The sentence', power: 70, heavy: true, telegraph: 'takes his sword in both hands, and bows his head over it' },
      { name: 'Three for the garrison', power: 25, blows: 3, telegraph: 'sets his feet and breathes out. Block three times' },
    ], pattern: [0, 1, 2, 0, 3, 2] },
  { id: 'kings_captain', name: 'Captain Aldous Verrin', appearance: 'captain', health: 185, armour: 4, weakness: 'shadow', xp: 146, gold: 45,
    lore: 'He has sealed this pass once already, as a very young man. He has told nobody that he dreams about it.',
    moves: [
      { name: 'Drill cut', power: 36, telegraph: 'steps in behind a clean, practised cut' },
      { name: 'Left and right', power: 28, blows: 2, telegraph: 'crosses his sword from one side to the other. Block twice' },
      { name: 'By order of the King', power: 54, heavy: true, telegraph: 'shouts for his men to stand clear, and swings with everything' },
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
  { id: 'bell_warden', name: 'Warden of the Ropes', appearance: 'warden', health: 108, armour: 3, weakness: 'light', xp: 110, gold: 0,
    lore: 'There are always two of them. One to ring, and one to say when.',
    moves: [
      { name: 'Two strokes', power: 20, blows: 2, telegraph: 'swings his hammer out and back, like a bell. Block twice' },
      { name: 'Hold', power: 33, uneven: 0.6, telegraph: 'lets the hammer hang at the top of its swing. Wait for it' },
      { name: 'Tenor', power: 50, heavy: true, telegraph: 'takes hold with both hands, and leans his whole weight back' },
    ], pattern: [0, 1, 2] },
  { id: 'herald', name: 'Sir Ambrose Quill, the King\'s Herald', appearance: 'herald', health: 365, armour: 4, xp: 320, gold: 0,
    lore: 'He had the finest voice in the kingdom. When something under the palace began to call, he was the first to answer it, because it had asked so nicely.',
    moves: [
      { name: 'By your leave', power: 38, uneven: 0.5, telegraph: 'bows, and does not come up again when he should. Wait for it' },
      { name: 'Hear ye, hear ye', power: 27, blows: 2, telegraph: 'opens his mouth, and two voices come out of it. Block twice' },
      { name: 'Roll of the dead', power: 24, blows: 3, telegraph: 'begins to read a list of names. Block three times' },
      { name: 'In the King\'s own voice', power: 70, heavy: true, telegraph: 'draws himself up, and speaks with a voice that you have knelt to' },
    ], pattern: [0, 1, 3, 0, 2, 3] },

  // --- Chapter Four -------------------------------------------------------
  { id: 'counted', name: 'One of the Counted', appearance: 'counted', health: 128, armour: 1, weakness: 'light', xp: 64, gold: 5,
    lore: 'They were told that they were safe, and that they must not leave. Eight hundred years later they are still being good about it.',
    moves: [
      { name: 'Keep your place', power: 38, weight: 3, telegraph: 'takes you by the sleeve, to put you back in the line' },
      { name: 'All of us together', power: 60, heavy: true, weight: 2, telegraph: 'holds out both arms, and takes a long breath' },
    ] },
  { id: 'half_woken', name: 'One of the Half-Woken', appearance: 'counted', health: 70, armour: 0, weakness: 'light', xp: 34, gold: 2,
    lore: 'Not properly up yet. It has come because the others did.',
    moves: [
      { name: 'Lean on you', power: 22, weight: 3, telegraph: 'puts both hands out in front of it, with its eyes shut' },
      { name: 'What is it? What is it?', power: 36, heavy: true, weight: 1, telegraph: 'wakes up all at once' },
    ] },
  { id: 'tally_guard', name: 'Tally-Guard', appearance: 'tallyGuard', health: 150, armour: 4, weakness: 'shadow', xp: 82, gold: 14,
    lore: 'He has a cord with a knot for every soul in the city. He is not cruel. He only wants it to come out right.',
    moves: [
      { name: 'One, two', power: 24, blows: 2, weight: 3, telegraph: 'taps his shield twice with the flat of his blade. Block twice' },
      { name: 'Wait your turn', power: 41, uneven: 0.6, weight: 2, telegraph: 'holds up one finger. Wait for it' },
      { name: 'Strike off the list', power: 64, heavy: true, weight: 2, telegraph: 'loops the cord round his fist, and draws right back' },
    ] },
  // The King's guard keep one time: every third turn all three raise their swords together. See guardRule in combat/BossRules.ts.
  { id: 'guard_crewe', name: 'Dame Linnet Crewe', appearance: 'royalGuard', health: 120, armour: 4, xp: 130, gold: 0,
    lore: 'She sat down beside a friend, and said that she would come too.',
    moves: [{ name: 'Left of the line', power: 28, telegraph: 'glances at the other two, and steps in' }, { name: 'And again', power: 19, blows: 2, telegraph: 'reverses her grip. Block twice' }, { name: 'The King\'s salute', power: 43, heavy: true, telegraph: 'raises her sword with the others' }], pattern: [0, 1, 2] },
  { id: 'guard_stane', name: 'Sir Godfrey Stane', appearance: 'royalGuard', health: 145, armour: 4, xp: 170, gold: 0,
    lore: 'He held your horse once. He has thought since that he might have said something.',
    moves: [{ name: 'Captain\'s measure', power: 31, uneven: 0.5, telegraph: 'sets his feet and does not hurry. Wait for it' }, { name: 'Beat, and thrust', power: 21, blows: 2, telegraph: 'knocks your blade aside, and comes in behind it. Block twice' }, { name: 'The King\'s salute', power: 47, heavy: true, telegraph: 'says "Guard," very quietly, and lifts his sword' }], pattern: [0, 1, 2] },
  { id: 'guard_holt', name: 'Sir Wystan Holt', appearance: 'royalGuard', health: 120, armour: 4, xp: 130, gold: 0,
    lore: 'It called him first. He said no for three days.',
    moves: [{ name: 'Right of the line', power: 28, telegraph: 'waits for a nod, and gets it' }, { name: 'And again', power: 19, blows: 2, telegraph: 'swings, and lets the swing carry him round. Block twice' }, { name: 'The King\'s salute', power: 43, heavy: true, telegraph: 'raises his sword with the others' }], pattern: [0, 1, 2] },
  /** Met when Kael goes back to places that he knew, once the graves have stirred. */
  { id: 'risen_neighbour', name: 'Risen Neighbour', appearance: 'counted', health: 122, armour: 0, weakness: 'light', xp: 60, gold: 2,
    lore: 'Somebody has told this one that it is morning.',
    moves: [
      { name: 'Where is everybody?', power: 36, weight: 3, telegraph: 'catches hold of your coat with both hands' },
      { name: 'Get up, get up', power: 57, heavy: true, weight: 2, telegraph: 'lifts its hands, as if to shake somebody awake' },
    ] },

  // --- Chapter Five -------------------------------------------------------
  { id: 'risen_walker', name: 'One of the Walkers', appearance: 'counted', health: 132, armour: 1, weakness: 'light', xp: 70, gold: 3,
    lore: 'Forty miles in good shoes. It would like to know whether this is the place.',
    moves: [
      { name: 'Mind, please', power: 40, weight: 3, telegraph: 'puts a shoulder down, as one does in a crowd' },
      { name: 'Are we there?', power: 24, blows: 2, weight: 1, telegraph: 'reaches for you with one hand, and then the other. Block twice' },
      { name: 'Straight through', power: 66, heavy: true, weight: 2, telegraph: 'leans forward, and begins to walk as if you were a door' },
    ] },
  { id: 'risen_levy', name: 'Soldier of a Lost War', appearance: 'risenLevy', health: 158, armour: 3, weakness: 'light', xp: 92, gold: 9,
    lore: 'Nobody remembers what the war was about. He has asked.',
    moves: [
      { name: 'Point, and edge', power: 27, blows: 2, weight: 3, telegraph: 'drops the point, and turns his wrist. Block twice' },
      { name: 'Wait for the word', power: 45, uneven: 0.6, weight: 2, telegraph: 'holds quite still, listening for an order. Wait for it' },
      { name: 'Over the wall', power: 70, heavy: true, weight: 2, telegraph: 'takes his sword in both hands, and looks at something behind you' },
    ] },
  { id: 'marshals_man', name: 'Marshal\'s Man', appearance: 'marshalsMan', health: 146, armour: 4, weakness: 'shadow', xp: 88, gold: 18,
    lore: 'He was told that it was a matter of counting. He is good at counting.',
    moves: [
      { name: 'By the drill', power: 42, weight: 3, telegraph: 'steps in behind his shield' },
      { name: 'Shield, and sword', power: 25, blows: 2, weight: 2, telegraph: 'knocks at you with the rim first. Block twice' },
      { name: 'Put him down', power: 68, heavy: true, weight: 2, telegraph: 'looks across at his friend, and lifts his arm' },
    ] },
  { id: 'marshal', name: 'Everard Coyle, the King\'s Marshal', appearance: 'marshal', health: 450, armour: 5, weakness: 'shadow', xp: 420, gold: 0,
    lore: 'He is alive. He has a house, and a pear tree, and goes to bed at nine. He has done the sum many times.',
    moves: [
      { name: 'As it is written', power: 45, telegraph: 'comes on in a straight line, without hurrying' },
      { name: 'First, second, third', power: 27, blows: 3, telegraph: 'says the numbers under his breath. Block three times' },
      { name: 'Fire the row', power: 77, heavy: true, telegraph: 'takes the torch in his left hand, and turns towards the tents' },
      { name: 'With regret', power: 51, uneven: 0.6, telegraph: 'lowers his sword, as though he had thought better of it. Wait for it' },
    ], pattern: [0, 1, 2, 3, 0, 2] },

  // --- Chapter Six: Greywater ----------------------------------------------------------------------
  { id: 'drowned_hand', name: 'Drowned Hand', appearance: 'drownedHand', health: 140, armour: 1, weakness: 'light', xp: 92, gold: 12,
    lore: 'He came ashore a long time ago. Nobody has told him.',
    moves: [
      { name: 'Haul away', power: 43, weight: 3, telegraph: 'reaches out hand over hand, as though there were a rope' },
      { name: 'Wave, and wave', power: 26, blows: 2, weight: 2, telegraph: 'sways back, and forward, and back. Block twice' },
      { name: 'The big one', power: 70, heavy: true, weight: 2, telegraph: 'looks up at something behind you, a good deal taller than you are' },
    ] },
  { id: 'archive_porter', name: 'Porter', appearance: 'archivePorter', health: 162, armour: 4, weakness: 'shadow', xp: 94, gold: 20,
    lore: 'His name is Humphrey. So is the other one\'s. It has never been a difficulty.',
    moves: [
      { name: 'Mind your backs', power: 44, weight: 3, telegraph: 'comes straight on, with his head down' },
      { name: 'Stamp, and counter-stamp', power: 26, blows: 2, weight: 2, telegraph: 'lifts the mallet a very short way. Block twice' },
      { name: 'Top shelf', power: 71, heavy: true, weight: 2, telegraph: 'takes the mallet right back over his shoulder, and stands on his toes' },
    ] },
  { id: 'copyist', name: 'Copyist', appearance: 'copyist', health: 132, armour: 1, weakness: 'light', xp: 90, gold: 10,
    lore: 'She was told to go on until somebody said stop.',
    moves: [
      { name: 'Ditto', power: 41, weight: 3, telegraph: 'does what you have just done, rather more neatly' },
      { name: 'Ditto, ditto, ditto', power: 18, blows: 3, weight: 2, telegraph: 'makes three small marks on the air. Block three times' },
      { name: 'Blot', power: 66, heavy: true, weight: 2, telegraph: 'holds up both black hands, and they run' },
      { name: 'A pause, for the ink', power: 46, uneven: 0.6, weight: 1, telegraph: 'has stopped, and is waiting for something to dry. Wait for it' },
    ] },
  { id: 'sealbearer', name: 'Sealbearer', appearance: 'sealbearer', health: 176, armour: 6, weakness: 'shadow', xp: 110, gold: 26,
    lore: 'What is cut stays cut. There may once have been somebody in there.',
    moves: [
      { name: 'Closed', power: 46, weight: 3, telegraph: 'puts itself between you and the table' },
      { name: 'Signed, and sealed', power: 27, blows: 2, weight: 2, telegraph: 'lifts its sword a little, and then a little more. Block twice' },
      { name: 'By order', power: 74, heavy: true, weight: 2, telegraph: 'raises its sword until the point touches the roof' },
    ] },
  { id: 'archivist', name: 'Constance Vellacott, the Archivist', appearance: 'archivist', health: 590, armour: 5, weakness: 'light', xp: 460, gold: 0,
    lore: 'She has read every fight that you were ever in. She has been hoping, for thirty-one years, that you would never have this one.',
    moves: [
      { name: 'As he did at the ford', power: 56, telegraph: 'moves her feet the way you move yours, half a step sooner' },
      { name: 'See also, see also', power: 34, blows: 3, telegraph: 'swings the long hook low, and across, and back. Block three times' },
      { name: 'The top shelf', power: 97, heavy: true, telegraph: 'hooks something very heavy, a long way up, and begins to pull' },
      { name: 'He looks at the door', power: 64, uneven: 0.6, telegraph: 'waits. She knows that you are going to look at the door. Wait for it' },
    ], pattern: [0, 1, 2, 0, 3, 2] },

  // --- The high moor. Kael has one sword here, so these are a little lighter than the people of the archive.
  { id: 'kings_seeker', name: 'King\'s Seeker', appearance: 'seeker', health: 154, armour: 3, weakness: 'shadow', xp: 92, gold: 16,
    lore: 'He was told to look for something bright, and not to touch it. He has not been told why, and he has noticed that.',
    moves: [
      { name: 'Hold there', power: 46, weight: 3, telegraph: 'comes in behind his shield, looking over your shoulder for the other sword' },
      { name: 'Left, and right', power: 27, blows: 2, weight: 2, telegraph: 'shifts his feet in the wet grass, twice. Block twice' },
      { name: 'In the King\'s name', power: 74, heavy: true, weight: 2, telegraph: 'swings his sword all the way back, and nearly over-balances' },
    ] },
  { id: 'lost_drover', name: 'Lost Drover', appearance: 'drover', health: 148, armour: 1, weakness: 'light', xp: 90, gold: 8,
    lore: 'He has walked round this moor so many times that there is a path. He is not looking at you. He is counting you.',
    moves: [
      { name: 'Get by', power: 45, weight: 3, telegraph: 'puts out an arm, as you would to turn a ewe' },
      { name: 'One, and two, and three', power: 20, blows: 3, weight: 2, telegraph: 'begins to count, out loud. Block three times' },
      { name: 'Begin again', power: 72, heavy: true, weight: 2, telegraph: 'has lost his place, and shuts his eyes, and lifts both fists' },
    ] },
  { id: 'seeker_serjeant', name: 'Serjeant of Seekers', appearance: 'seekerSerjeant', health: 184, armour: 4, weakness: 'shadow', xp: 104, gold: 28,
    lore: 'He wrote to ask what they were looking for. The answer came back in red wax, and he has not shown it to his men.',
    moves: [
      { name: 'By the book', power: 50, weight: 3, telegraph: 'does it exactly as it is done in the drawings' },
      { name: 'By the book, page two', power: 29, blows: 2, weight: 2, telegraph: 'turns his wrist over, and back. Block twice' },
      { name: 'Not in the book', power: 79, heavy: true, weight: 2, telegraph: 'throws the book away, and takes his sword in both hands' },
    ] },
  { id: 'dead_quarryman', name: 'Dead Quarryman', appearance: 'quarryman', health: 174, armour: 3, weakness: 'light', xp: 100, gold: 12,
    lore: 'Nobody has rung the bell, so it is not time to stop. He thinks that you are a stone.',
    moves: [
      { name: 'Dress it', power: 49, weight: 3, telegraph: 'looks along you for the flat side' },
      { name: 'Tap, and tap', power: 29, blows: 2, weight: 2, telegraph: 'finds the place with the hammer, and lifts it a very little way. Block twice' },
      { name: 'Split it', power: 81, heavy: true, weight: 2, telegraph: 'spits on his hands, and swings the hammer right over his head' },
      { name: 'Wait for the crack', power: 52, uneven: 0.6, weight: 1, telegraph: 'has put his ear to the rock, with one hand up. Wait for it' },
    ] },
  /** The boss of Chapter Seven is whichever of them went. Her guard, and what can be said to her, are in combat/BossRules.ts. */
  { id: 'lost_solara', name: 'Solara, who was called Sunny', appearance: 'lostSolara', health: 604, armour: 4, xp: 480, gold: 0,
    lore: 'She is seventeen. She is not trying to kill you. She is trying to find out whether you will go away.',
    moves: [
      { name: 'You did not ask me', power: 68, telegraph: 'comes straight at you, with her chin up' },
      { name: 'Not once, not once, not once', power: 39, blows: 3, telegraph: 'counts something on her fingers. Block three times' },
      { name: 'Every one of them', power: 123, heavy: true, telegraph: 'lifts her hands, and all the light in the quarry goes to them' },
      { name: 'Say something', power: 77, uneven: 0.6, telegraph: 'waits, to see whether you are going to say anything. Wait for it' },
    ], pattern: [0, 1, 2, 0, 3, 2] },
  { id: 'lost_umbra', name: 'Umbra, who was called Moth', appearance: 'lostUmbra', health: 442, armour: 4, xp: 480, gold: 0,
    lore: 'She is seventeen, and barefoot. She would like it understood that she is not crying.',
    moves: [
      { name: 'You were not listening', power: 81, telegraph: 'is somewhere else, and then is not' },
      { name: 'And another thing, and another', power: 46, blows: 3, telegraph: 'comes from the left, and the right, and the left. Block three times' },
      { name: 'Then I shall go, shall I', power: 146, heavy: true, telegraph: 'pulls every shadow in the quarry in behind her' },
      { name: 'Fine', power: 91, uneven: 0.6, telegraph: 'turns her back on you. She has not finished. Wait for it' },
    ], pattern: [0, 1, 2, 0, 3, 2] },
  { id: 'half_hewn', name: 'Half-made Figure', appearance: 'halfHewn', health: 128, armour: 5, xp: 60, gold: 0,
    lore: 'Somebody began it, and thought better of it. It has the beginning of a face.',
    moves: [
      { name: 'Reach', power: 36, weight: 3, telegraph: 'puts out an arm that has no hand on the end of it yet' },
      { name: 'Fall on it', power: 60, heavy: true, weight: 1, telegraph: 'leans back, as a wall does before it goes' },
    ] },
  { id: 'unfinished', name: 'The Third That Was Never Finished', appearance: 'unfinished', health: 330, armour: 7, xp: 160, gold: 0,
    lore: 'The King asked for three. The smith had two children in front of him, and said that the stone had cracked.',
    moves: [
      { name: 'Sweep', power: 42, telegraph: 'drags its arm round behind it, across the floor' },
      { name: 'The rest of the hill', power: 78, heavy: true, telegraph: 'lifts up a piece of the wall that it is still joined to' },
    ], pattern: [0, 0, 1] },

  // --- Ostrey again. Everybody who was ever buried under it.
  { id: 'late_courtier', name: 'Late Courtier', appearance: 'lateCourtier', health: 168, armour: 4, weakness: 'light', thrusts: true, xp: 130, gold: 40,
    lore: 'He has been waiting to be seen for a hundred years, and has kept his place.',
    moves: [
      { name: 'I believe that I was next', power: 70, weight: 3, telegraph: 'clears his throat, and brings up a very thin sword' },
      { name: 'My card, and my other card', power: 40, blows: 2, weight: 2, telegraph: 'bows from the waist, twice. Block twice' },
      { name: 'I shall mention it to the King', power: 112, heavy: true, weight: 2, telegraph: 'draws himself up, and takes off one glove' },
      { name: 'After you. No, after YOU', power: 74, uneven: 0.6, weight: 1, telegraph: 'waits for you to go first. Wait for it' },
    ] },
  { id: 'household_guard', name: 'Household Guard', appearance: 'householdGuard', health: 190, armour: 8, weakness: 'shadow', xp: 148, gold: 26,
    lore: 'He stood outside a nursery door for a week, and heard all of it. He had his orders.',
    moves: [
      { name: 'Stand back from the door', power: 73, weight: 3, telegraph: 'sets his feet, and lowers his head' },
      { name: 'Left post, right post', power: 42, blows: 2, weight: 2, telegraph: 'strikes the ground to one side, and then to the other. Block twice' },
      { name: 'By order', power: 118, heavy: true, weight: 2, telegraph: 'lifts his sword in both hands, looking straight ahead of him' },
    ] },
  { id: 'bell_watchman', name: 'Old Watchman', appearance: 'bellWatchman', health: 176, armour: 6, weakness: 'light', thrusts: true, xp: 136, gold: 18,
    lore: 'He went off duty in the year of the flood. There is still some of it in his boots.',
    moves: [
      { name: 'Move along', power: 71, weight: 3, telegraph: 'gives you a prod, in the manner of the old watch' },
      { name: 'One o\'clock, two o\'clock, three', power: 31, blows: 3, weight: 2, telegraph: 'calls the hours. Block three times' },
      { name: 'And all is WELL', power: 115, heavy: true, weight: 2, telegraph: 'fills what is left of his chest' },
    ] },
  { id: 'long_dead', name: 'One of the Long Dead', appearance: 'longDead', health: 180, armour: 5, weakness: 'light', xp: 140, gold: 0,
    lore: 'There was no city when she was buried. There was a hill, and a hedge, and a ford.',
    moves: [
      { name: 'As you would drive an ox', power: 72, weight: 3, telegraph: 'makes a clicking noise with her tongue' },
      { name: 'Flint, and flint', power: 42, blows: 2, weight: 2, telegraph: 'knocks two stones together. Block twice' },
      { name: 'The hill comes down', power: 117, heavy: true, weight: 2, telegraph: 'goes down on one knee, and gets both hands under something' },
    ] },
  // --- Below the door. They have been here for longer than there has been a kingdom.
  { id: 'hearth_keeper', name: 'Keeper of the Fire', appearance: 'hearthKeeper', health: 178, armour: 5, weakness: 'shadow', xp: 150, gold: 0,
    lore: 'She had it from her mother. It has never once gone out.',
    moves: [
      { name: 'Mind yourself, it is hot', power: 77, weight: 3, telegraph: 'puts the poker back into the coal, and takes it out again' },
      { name: 'Feet. FEET', power: 45, blows: 2, weight: 2, telegraph: 'sweeps at the floor, one way and then the other. Block twice' },
      { name: 'Who left that door open?', power: 121, heavy: true, weight: 2, telegraph: 'draws herself up to her full height, which is more than you had thought' },
    ] },
  { id: 'called_knight', name: 'A Knight Who Was Called', appearance: 'calledKnight', health: 200, armour: 9, weakness: 'light', xp: 164, gold: 0,
    lore: 'There were four of them called Hugh. They all got up.',
    moves: [
      { name: 'Present', power: 79, weight: 3, telegraph: 'comes to attention, and brings his sword down with it' },
      { name: 'Present. Present', power: 45, blows: 2, weight: 2, telegraph: 'answers for himself, and then for somebody else. Block twice' },
      { name: 'I came as fast as I could', power: 124, heavy: true, weight: 2, telegraph: 'takes three steps back, and lowers his head' },
      { name: 'Was it me that you wanted?', power: 80, uneven: 0.6, weight: 1, telegraph: 'stops, with a hand behind his ear. Wait for it' },
    ] },
  { id: 'ford_man', name: 'Man of the Ford', appearance: 'fordMan', health: 184, armour: 4, weakness: 'light', thrusts: true, xp: 152, gold: 0,
    lore: 'He was here first. He does not make a point of it.',
    moves: [
      { name: 'As you would take a pike', power: 77, weight: 3, telegraph: 'stands on one leg, quite still, and looks at your feet' },
      { name: 'Net, and pole', power: 45, blows: 2, weight: 2, telegraph: 'throws the net, and has the pole ready behind it. Block twice' },
      { name: 'The river gets up', power: 122, heavy: true, weight: 2, telegraph: 'puts both arms into the water, up to the shoulder' },
    ] },
  { id: 'wall_builder', name: 'Builder of the Wall', appearance: 'wallBuilder', health: 214, armour: 8, weakness: 'shadow', xp: 160, gold: 0,
    lore: 'He was told that he might stop when there were no more names.',
    moves: [
      { name: 'Tap it home', power: 78, weight: 3, telegraph: 'spits on his hands' },
      { name: 'Chisel, mallet, mallet', power: 34, blows: 3, weight: 2, telegraph: 'has found his rhythm. Block three times' },
      { name: 'Mind your heads below', power: 124, heavy: true, weight: 2, telegraph: 'gets his shoulder under a very large stone' },
    ] },
  /** The first who was ever sent down to be the third soul. His rule is in combat/BossRules.ts. */
  { id: 'knight_before', name: 'Sir Emeric', appearance: 'knightBefore', health: 600, armour: 6, xp: 480, gold: 0,
    lore: 'He was told to keep this post until he was relieved. Nobody came.',
    moves: [
      { name: 'As they taught us', power: 66, telegraph: 'salutes, and comes in under the salute' },
      { name: 'Left, and right, and left', power: 33, blows: 3, telegraph: 'has a sword in each hand, as you have. Block three times' },
      { name: 'Nobody goes through', power: 105, heavy: true, telegraph: 'crosses both of his swords above his head, and sets his back to the door' },
      { name: 'Forgive me', power: 70, uneven: 0.6, telegraph: 'lowers his point, as if he had thought better of it. Wait for it' },
    ], pattern: [0, 1, 2, 3, 0, 2] },
  /** Wilf. His rule is in combat/BossRules.ts. */
  { id: 'first_king', name: 'The First King', appearance: 'firstKingNear', health: 590, armour: 8, xp: 900, gold: 0,
    lore: 'He went to look for a light on the stairs, and has not been able to stop.',
    moves: [
      { name: 'Come away from there', power: 67, telegraph: 'puts out a hand as big as a door, quite gently' },
      { name: 'And one, and one, and one', power: 34, blows: 3, telegraph: 'is counting you. Block three times' },
      { name: 'I will not lose another', power: 107, heavy: true, telegraph: 'lifts up his sword, and all of them lean forward with him' },
      { name: 'What was that?', power: 74, uneven: 0.6, telegraph: 'turns his head to listen for something on the stairs. Wait for it' },
    ], pattern: [0, 1, 2, 3, 0, 2, 1] },
  /** Halvard, father of the King, off his own plinth. His rule is in combat/BossRules.ts. */
  { id: 'old_king', name: 'Halvard the Elder', appearance: 'oldKing', health: 350, armour: 7, xp: 360, gold: 0,
    lore: 'He used to stand on the other side of the nursery door. He never told anybody.',
    moves: [
      { name: 'Do not slouch', power: 60, telegraph: 'taps the flagstone in front of your feet' },
      { name: 'I shall count to three', power: 29, blows: 3, telegraph: 'holds up one finger. Block three times' },
      { name: 'The last word', power: 98, heavy: true, telegraph: 'lifts the sword that was carved for him, and all of the pigeons go up' },
    ], pattern: [0, 1, 2, 0, 2] },
  /** The boss of Chapter Nine. What the crown does to him, and what he can still hear, are in combat/BossRules.ts. */
  { id: 'fallen_king', name: 'The Fallen King', appearance: 'fallenKing', health: 540, armour: 7, xp: 640, gold: 0,
    lore: 'He was seven when they took the dog away, and nobody would tell him where.',
    moves: [
      { name: 'You were to say yes', power: 60, telegraph: 'points the sword at you, with his arm shaking' },
      { name: 'Mine. Mine. Mine', power: 32, blows: 3, telegraph: 'has stopped looking at you. Block three times' },
      { name: 'I will not be sent out of the room', power: 100, heavy: true, telegraph: 'takes the sword in both hands, and the crown closes another notch' },
      { name: 'Hush. She is asleep', power: 68, uneven: 0.6, telegraph: 'turns to listen for something behind him. Wait for it' },
    ], pattern: [0, 1, 2, 0, 3, 2] },
  // --- The quiet country. The strongest of the ordinary dead: Kael has both swords again, and all of their powers.
  { id: 'gate_usher', name: 'Usher', appearance: 'gateUsher', health: 190, armour: 5, weakness: 'light', xp: 116, gold: 14,
    lore: 'He has shown a great many people to their places. He would like, one day, to see somebody sit down.',
    moves: [
      { name: 'This way, sir', power: 66, weight: 3, telegraph: 'takes you by the elbow, very firmly' },
      { name: 'Mind the step, and the next one', power: 38, blows: 2, weight: 2, telegraph: 'puts out one white glove, and then the other. Block twice' },
      { name: 'Everybody has a place', power: 107, heavy: true, weight: 2, telegraph: 'opens both arms, as if to show you a very large room' },
    ] },
  { id: 'name_taker', name: 'Name-taker', appearance: 'nameTaker', health: 172, armour: 3, weakness: 'shadow', thrusts: true, xp: 118, gold: 30,
    lore: 'He keeps them in a net, and thinks that they are singing.',
    moves: [
      { name: 'Hold still', power: 64, weight: 3, telegraph: 'looks at a point a little way above your head, and lifts the net' },
      { name: 'First name, last name, and any other', power: 29, blows: 3, weight: 2, telegraph: 'licks the end of a pencil. Block three times' },
      { name: 'What do they call you at home?', power: 102, heavy: true, weight: 2, telegraph: 'leans in very close, and draws a long breath' },
      { name: 'It is on the tip of my tongue', power: 70, uneven: 0.6, weight: 1, telegraph: 'has nearly got it. Wait for it' },
    ] },
  { id: 'unrelieved', name: 'Unrelieved Sentry', appearance: 'unrelieved', health: 202, armour: 6, weakness: 'light', thrusts: true, xp: 122, gold: 12,
    lore: 'He was told to stay until somebody came. He has been told nothing since.',
    moves: [
      { name: 'Halt', power: 67, weight: 3, telegraph: 'brings his spear down level, for perhaps the ten thousandth time' },
      { name: 'Who goes there, and who else', power: 39, blows: 2, weight: 2, telegraph: 'looks at you, and then behind you. Block twice' },
      { name: 'Nobody passes', power: 110, heavy: true, weight: 2, telegraph: 'plants both feet in the two holes that he has worn' },
    ] },
  { id: 'gate_warden', name: 'Warden of the Gate', appearance: 'gateWarden', health: 236, armour: 8, weakness: 'shadow', xp: 140, gold: 24,
    lore: 'There is nobody inside it. There does not have to be. It was only ever meant to be stood behind.',
    moves: [
      { name: 'Shut', power: 70, weight: 3, telegraph: 'moves across you, like a door' },
      { name: 'Bolted, top and bottom', power: 41, blows: 2, weight: 2, telegraph: 'lifts its sword high, and drops the point low. Block twice' },
      { name: 'And barred', power: 115, heavy: true, weight: 2, telegraph: 'takes the sword by both ends, and raises it over its head' },
    ] },
  /** General Thrale again, for those who took his army and would like to be let go. His rule is the one that he had in Chapter Two. */
  { id: 'thrale_again', name: 'General Oswin Thrale', appearance: 'thrale', health: 430, armour: 7, xp: 420, gold: 0,
    lore: 'He hopes very much that you will win. He will not make it any easier.',
    moves: [
      { name: 'As it should be done', power: 61, telegraph: 'salutes, and comes in behind the salute' },
      { name: 'Left, right, left', power: 33, blows: 3, telegraph: 'walks forward in step. Block three times' },
      { name: 'What I should have done', power: 102, heavy: true, telegraph: 'has thought about this one every night for thirty years' },
      { name: 'After you', power: 68, uneven: 0.6, telegraph: 'waits, out of courtesy. Wait for it' },
    ], pattern: [0, 1, 2, 0, 3, 2] },
  /** The boss of Chapter Eight. What he writes in his book is in combat/BossRules.ts. */
  { id: 'gatekeeper', name: 'The Gatekeeper', appearance: 'gatekeeper', health: 540, armour: 6, thrusts: true, xp: 540, gold: 0,
    lore: 'He only ever wanted to be sure that nobody was left outside.',
    moves: [
      { name: 'Surname first', power: 57, telegraph: 'points at you with the pen, and a drop falls off the end of it' },
      { name: 'In block letters', power: 31, blows: 3, telegraph: 'dots something, three times. Block three times' },
      { name: 'A great downstroke', power: 95, heavy: true, telegraph: 'dips the pen right up to his elbow, and lifts it as high as it will go' },
      { name: 'How is that spelt?', power: 65, uneven: 0.6, telegraph: 'stops, with the pen in the air, and thinks. Wait for it' },
    ], pattern: [0, 1, 2, 0, 3, 2] },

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
      { name: 'Mirrored cut', power: 30, telegraph: 'copies your stance exactly' },
      { name: 'Every blow you regret', power: 72, heavy: true, telegraph: 'crosses both blades behind its head' },
    ], pattern: [0, 1] },
  { id: 'guardian', name: 'The Guardian of Two Souls', appearance: 'guardian', health: 140, armour: 2, xp: 120, gold: 0,
    lore: 'It has waited so long that its hands have worn grooves in its own sword.',
    moves: [
      { name: 'Stone sweep', power: 22, telegraph: 'drags its greatsword in a slow arc' },
      { name: 'Judgement', power: 52, heavy: true, telegraph: 'raises its greatsword to the ceiling' },
    ], pattern: [0, 1] },
];

/**
 * Who can do what together. It says something about each of them: soldiers keep their drill, even dead ones; thieves look for
 * your blind side and value their skins; and those who are simply lost only follow one another. The Forsaken of
 * Chapter One are missing on purpose, because a first fight has enough to teach.
 */
const DRILL: Record<string, TacticId[]> = {
  kingsman: ['flank'], kings_guard: ['flank', 'guard', 'together'],
  nameless_spearman: ['together'], nameless_shieldbearer: ['guard', 'together'],
  looter: ['flank', 'withdraw'], deserter_sergeant: ['guard', 'flank', 'withdraw'], risen_townsman: ['together'], risen_watch: ['guard', 'together'],
  counted: ['together'], half_woken: ['together'], tally_guard: ['guard', 'flank', 'together'],
  risen_neighbour: ['together'], risen_walker: ['guard', 'together'], risen_levy: ['guard', 'together'], marshals_man: ['flank', 'guard', 'withdraw', 'together'],
  drowned_hand: ['flank', 'together'], archive_porter: ['guard', 'together'], copyist: ['withdraw', 'flank'], sealbearer: ['guard'],
  kings_seeker: ['flank', 'withdraw'], seeker_serjeant: ['guard', 'flank', 'together'], lost_drover: ['together', 'guard'], dead_quarryman: ['together', 'guard'],
  late_courtier: ['withdraw', 'flank'], household_guard: ['guard', 'together'], bell_watchman: ['flank', 'together'], long_dead: ['together', 'guard'],
  hearth_keeper: ['guard', 'withdraw'], called_knight: ['guard', 'flank', 'together'], ford_man: ['flank', 'together'], wall_builder: ['guard', 'together'],
  gate_usher: ['together', 'flank'], name_taker: ['flank', 'withdraw'], unrelieved: ['guard', 'flank', 'together'], gate_warden: ['guard'],
};
export const ENEMIES: Record<string, EnemyDef> = Object.fromEntries(list.map((e) => [e.id, { ...e, tactics: DRILL[e.id] }]));

/** Patrols that walk the world. `route` points are x, z in metres. Defeated patrols stay defeated (saved by id). */
export interface PatrolDef { id: string; level: 'surface' | 'under'; y: number; members: string[]; route: [number, number][]; speed: number; bark: string; skipIf?: string; /** A flag to set when they have been beaten, besides beat_<id>. */ beaten?: string; loot?: [item: string, quantity: number][];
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
