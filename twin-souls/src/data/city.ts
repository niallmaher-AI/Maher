/**
 * Chapter Three: Ostrey, the King's city. Places, quest, things to use, patrols and hints. The conversations are in
 * cityTalk.ts, the plan of the streets in world/CityShape.ts, and the scenes in story/CityLife.ts and story/CityFinale.ts.
 */
import type { PatrolDef } from './enemies';
import type { InteractionDef, TriggerDef } from './interactions';
import type { MaterialId } from './buildables';
import type { QuestStep, SideStory } from './quests';
import { ALMSHOUSE, CX, LANE, LODGING, STATUES, TOWER } from '../world/CityShape';

export const CITY_TITLE = 'What the City Left Behind';
export const CITY_START = { x: CX, y: 0, z: -89, yaw: 0 };
/** Hidden things, for the count at the end of the chapter. The cat can find them, and so can a careful player without one. */
export const CITY_FINDS = ['used_way_chest', 'used_rope_chest', 'used_lane_chest', 'used_bench_tin', 'used_ringer_grave', 'used_fountain', 'used_quay_barrel'];
/** What the end of the chapter lists, by the names of the decisions. */
export const CITY_DECISIONS = ['cat', 'cat_keep', 'looters', 'lantern', 'quay', 'square', 'home', 'idony', 'bell'];

/** Where people and things stand. */
export const IDONY = [CX + 23.8, 0.01, 22.7, -Math.PI / 2 - 0.35] as const;
export const BELFRY = { x: TOWER.minX + 5, y: TOWER.belfry, z: 25.4 };
/** Where the cat lives when she has been let go, or told to wait. */
export const CAT_HOME = [LODGING.x + 2.2, 0.06, LODGING.z + 0.6] as const;

export const CITY_PLACES = [
  { id: 'c_gate', name: 'The South Gate', x: CX, z: -86, radius: 8 }, { id: 'c_way', name: 'The King\'s Way', x: CX, z: -60, radius: 8 },
  { id: 'c_lantern', name: 'Lantern Street', x: CX - 26, z: -48, radius: 11 }, { id: 'c_lodging', name: 'Kael\'s Lodging', x: LODGING.x, z: LODGING.z + 2, radius: 5 },
  { id: 'c_rope', name: 'Rope Walk', x: CX + 29, z: -36.5, radius: 14 }, { id: 'c_locks', name: 'The Locks', x: CX + 6, z: -19, radius: 9 },
  { id: 'c_quay', name: 'The North Quay', x: CX - 16, z: 2, radius: 12 }, { id: 'c_square', name: 'Bell Square', x: CX, z: 20, radius: 9 },
  { id: 'c_almshouse', name: 'The Almshouse', x: CX + 30, z: 21, radius: 9 }, { id: 'c_tower', name: 'The Bell Tower', x: CX - 29, z: 20, radius: 9 },
  { id: 'c_court', name: 'The Court of Kings', x: CX, z: 50, radius: 11 }, { id: 'c_throne', name: 'The Throne Hall', x: CX, z: 84, radius: 13 },
];

export const CITY_QUEST: QuestStep[] = [
  { id: 'c_enter', done: 'ch3_canal', objective: 'Follow the King\'s Way north into Ostrey', target: [CX, 0, -19], xp: 10 },
  { id: 'c_locks', done: 'ch3_level', objective: 'The bridge is up. Read the lock-keeper\'s board, and float the barge level with the quay', target: [CX + 14, 0, -18.5], xp: 40 },
  { id: 'c_cross', done: 'ch3_crossed', objective: 'Cross the canal by the barge', target: [CX + 6.8, 0, -8], xp: 10 },
  { id: 'c_light', done: 'idony_met', objective: 'There is candlelight in the almshouse on the square. Somebody has stayed', target: [ALMSHOUSE.minX + 1, 0, 21], xp: 20 },
  { id: 'c_tower', done: 'ch3_wardens', objective: 'Go to the bell tower, on the west side of the square', target: [TOWER.maxX - 4, 0, 20], xp: 0 },
  { id: 'c_ropes', done: 'ch3_ropes', objective: 'Ring the four small bells in the ringers\' order', target: [TOWER.minX + 4.5, 0, 18.6], xp: 40 },
  { id: 'c_bell', done: 'ch3_bell', objective: 'Climb to the belfry, and decide about the great bell', target: [TOWER.minX + 4.4, 0, 25.6], xp: 30 },
  { id: 'c_kings', done: 'ch3_kings', objective: 'The palace gate has no lock. Set the four kings looking the way they should', target: [CX, 0, 50], xp: 40 },
  { id: 'c_palace', done: 'ch3_herald', objective: 'Enter the palace', target: [CX, 0, 80], xp: 0 },
  { id: 'c_throne', done: 'ch3_slab', objective: 'See what lies behind the throne', target: [CX + 6.2, 0, 103.8], xp: 30 },
  { id: 'c_free', done: 'never', objective: 'Something beneath the throne knows a name it should not. Go down the stair behind the throne when you are ready. Ostrey is yours to explore', target: [CX, 0, 104], xp: 0 },
];

export const CITY_STORIES: SideStory[] = [
  { title: 'The house in Lantern Street', started: ['lodging_seen'], done: 'home_done', finished: 'The roof is on, the door shuts and the hearth is warm. You can rest there whenever you like.',
    steps: [{ text: 'Your old lodging needs a roof (6 timber), a door (4 timber) and a hearth (5 stone). There is timber and stone lying about in Lantern Street and Rope Walk.' }] },
  { title: 'The way behind the almshouse', started: ['grating_seen'], done: 'ch3_grating', finished: 'The grating is up. You can reach the almshouse from the quay without crossing the square.',
    steps: [{ text: 'A grating shuts off the lane behind the almshouse. The catch is on the inside.' }] },
];

export const CITY_PATROLS: PatrolDef[] = [
  { id: 'c_gate', level: 'surface', y: 0, members: ['looter', 'looter'], route: [[CX - 1.6, -70], [CX + 1.4, -57]], speed: 0.9,
    bark: '"There\'s somebody. There\'s somebody, and he hasn\'t got a cart."', loot: [['potion', 1]] },
  { id: 'c_lantern', level: 'surface', y: 0, members: ['risen_townsman', 'risen_townsman'], route: [[CX - 14, -48.6], [CX - 30, -47.6]], speed: 0.7,
    bark: 'They are trying the doors, one after another, very politely.', loot: [['ration', 1]] },
  { id: 'c_rope', level: 'surface', y: 0, members: ['risen_watch', 'risen_townsman'], route: [[CX + 30, -36]], speed: 0.8,
    ambush: { hide: [[CX + 30.4, -33.6], [CX + 38.6, -39.6]], area: { minX: CX + 27, maxX: CX + 40, minZ: -39.5, maxZ: -33.2 } },
    bark: 'The ropes are moving. There is no wind.', loot: [['potion', 1]] },
  { id: 'c_quay', level: 'surface', y: 0, members: ['deserter_sergeant', 'looter'], route: [[CX - 14, 2], [CX - 33, 2]], speed: 0.9,
    bark: '"You, on the quay! Who\'s let you across?"', loot: [['potion', 1]] },
  { id: 'c_square', level: 'surface', y: 0, members: ['risen_watch', 'risen_watch'], route: [[CX - 8, 11], [CX + 9, 13], [CX + 8, 29], [CX - 9, 28]], speed: 0.8,
    bark: '"Curfew. Curfew. Everybody\'s to be asleep."', loot: [['potion', 1]] },
];

/** Timber and stone for the lodging and for free building. The lodging needs 10 timber and 5 stone, and there is far more than that. */
export const CITY_PILES: { id: string; x: number; z: number; material: MaterialId }[] = [
  ...([[-18.5, -45.2], [-27.5, -50.9], [-34.5, -45.3], [-41, -50.6], [20.6, -34.2], [27.6, -39.2]] as const).map(([x, z], i) => ({ id: `timber:ostrey-${i}`, x: CX + x, z, material: 'timber' as const })),
  ...([[-23.5, -45.2], [-44.2, -47], [17, -34.4]] as const).map(([x, z], i) => ({ id: `stone:ostrey-${i}`, x: CX + x, z, material: 'stone' as const })),
];

const HOME_YARD = LODGING.z + LODGING.depth / 2 + 1.1, statue = (i: number) => STATUES[i], inward = (i: number) => (statue(i).x < CX ? 1 : -1);
const PLINTHS = [
  ['Aldren, called the Builder', 'He bridged the water, and never afterwards trusted it out of his sight.'],
  ['Maude, called the Early', 'She was always up before the sun, to make sure that it came.'],
  ['Edric, called the Tired', 'He asked for nothing at the end but to see the day out.'],
  ['Halvard, father of the King', 'He looked to his own house first, and last, and in between.'],
];

export const CITY_INTERACTIONS: InteractionDef[] = [
  // --- The King's Way -------------------------------------------------------
  { id: 'gate_chalk', at: [CX - 3, 0, -90], radius: 2.1, prompt: 'Read the chalk on the gate', glint: true, repeat: true, talk: 'gate_chalk' },
  { id: 'gate_order', at: [CX + 3, 0, -90], radius: 2.1, prompt: 'Read the order on the gate', glint: true, do: [{ give: 'leave_order' }, { xp: 5 }], read: { title: 'By Order of the King', body: '@leave_order' } },
  { id: 'way_chest', at: [CX - 3.9, 0, -76.6], radius: 1.9, prompt: 'Open the chest', secret: true, do: [{ gold: 25 }, { give: 'potion' }, { xp: 15 }],
    read: { title: 'Somebody\'s best things', body: 'A christening cup, a coat with the good buttons, and a purse.\n\nThe lid was closed and then, on second thoughts, tied with a ribbon. It is always the last thing to go on the cart that has to come off again.' } },
  { id: 'childs_bed', at: [CX + 3.2, 0, -62.8], radius: 1.9, prompt: 'Look at the little bed', repeat: true, read: { title: 'A child\'s bed', body: 'It has been carried this far, and then there was no more room, or no more arms.\n\nThe blanket has been folded and the pillow plumped. Whoever left it meant to come back before bedtime.' } },
  // --- Lantern Street and Kael's lodging -------------------------------------
  { id: 'bench_tin', at: [CX - 24, 0, -50.5], radius: 1.5, prompt: 'Look under the bench', secret: true, do: [{ give: 'lamplighter_glove' }, { xp: 20 }], read: { title: 'Under the lamplighter\'s bench', body: 'A tin box, and in it one glove, very fine, and a list of every lamp in the street with a tick against each.\n\nThe last tick is dated the night that everybody left. He did his round first.' } },
  { id: 'home_look', at: [LODGING.x, 0, HOME_YARD + 0.3], radius: 2.2, prompt: 'Look at the house', if: [{ notFlag: 'lodging_seen' }], do: [{ set: 'lodging_seen' }], thought: 'My lodging. Half of it. Six timber for the roof, four for a door, five stone for the hearth. I have mended worse. I have mended this.' },
  { id: 'home_roof_fix', at: [LODGING.x - 2.7, 0, HOME_YARD], radius: 1.7, prompt: 'Mend the roof (6 timber)', if: [{ flag: 'lodging_seen' }, { notFlag: 'home_roof' }], needs: [{ item: 'timber', count: 6 }], refuse: 'Six timber for the roof. There is sound wood lying about this street, and in Rope Walk.', do: [{ take: 'timber', count: 6 }, { set: 'home_roof' }, { xp: 20 }, { run: 'home_mended' }] },
  { id: 'home_door_fix', at: [LODGING.x + 1.5, 0, HOME_YARD], radius: 1.6, prompt: 'Hang a new door (4 timber)', if: [{ flag: 'lodging_seen' }, { notFlag: 'home_door' }], needs: [{ item: 'timber', count: 4 }], refuse: 'Four timber for a door that shuts.', do: [{ take: 'timber', count: 4 }, { set: 'home_door' }, { xp: 15 }, { run: 'home_mended' }] },
  { id: 'home_hearth_fix', at: [LODGING.x - 2.2, 0.06, LODGING.z - 1], radius: 1.7, prompt: 'Rebuild the hearth (5 stone)', if: [{ flag: 'lodging_seen' }, { notFlag: 'home_hearth' }], needs: [{ item: 'stone', count: 5 }], refuse: 'Five good stones, and it would draw again.', do: [{ take: 'stone', count: 5 }, { set: 'home_hearth' }, { xp: 15 }, { run: 'home_mended' }] },
  { id: 'home_trunk', at: [LODGING.x + 3, 0.06, LODGING.z + 2], radius: 1.7, prompt: 'Open your old trunk', do: [{ give: 'charge_sheet' }, { give: 'squire_badge' }, { xp: 20 }], read: { title: 'The charge against Sir Kael', body: '@charge_sheet' } },
  { id: 'home_rest', at: [LODGING.x + 2.4, 0.06, LODGING.z - 1.4], radius: 1.8, prompt: 'Rest by the fire', repeat: true, if: [{ flag: 'home_done' }], do: [{ run: 'home_rest' }] },
  // --- Rope Walk --------------------------------------------------------------
  { id: 'rope_chest', at: [CX + 44, 0, -38.8], radius: 1.9, prompt: 'Open the ropemaker\'s chest', secret: true, do: [{ give: 'watch_cuirass' }, { gold: 20 }, { xp: 25 }],
    read: { title: 'The ropemaker\'s chest', body: 'The city watch had its armour let out here, because the ropemaker had the only awl strong enough. One breastplate was never collected.\n\nThe ticket says: "Capt. Sorrel. Ready Thursday. NO CREDIT."' } },
  // --- The south quay -----------------------------------------------------------
  { id: 'lock_board', at: [CX + 16, 0, -18.9], radius: 1.9, prompt: 'Read the lock-keeper\'s board', glint: true, repeat: true, do: [{ set: 'board_read' }],
    read: { title: 'To whoever is minding the locks', body: 'THREE POUNDS OF WATER: UPPER, MIDDLE, LOWER. NONE HOLDS MORE THAN THREE MARKS.\n\nEach turn of a wheel moves ONE mark:\n- the sun wheel, from UPPER to MIDDLE\n- the leaf wheel, from MIDDLE to LOWER\n- the pump, from LOWER up to UPPER, if there is room for it\n\nThe grain barge is in the MIDDLE. At TWO marks her deck is level with both quays.\n\nHer chain is made fast at the bottom of the LOWER pound. I know. I have written to them about it. You will not free her until the lower pound is DRY.' } },
  ...([['sluice_0', 14, -18.1, 'Turn the sun wheel (upper to middle)'], ['sluice_1', -8, -18.1, 'Turn the leaf wheel (middle to lower)'], ['sluice_2', 11, -22.1, 'Work the pump (lower to upper)']] as const).map(([id, x, z, prompt]): InteractionDef =>
    ({ id, at: [CX + x, 0, z], radius: 1.7, prompt, repeat: true, if: [{ notFlag: 'ch3_level' }], do: [{ run: id }] })),
  { id: 'cistern_look', at: [CX + 27, 0, -25.2], radius: 2.1, prompt: 'Look into the cistern', repeat: true, if: [{ flag: 'ch3_canal' }, { notFlag: 'cat_fate' }], do: [{ run: 'cat_choice' }] },
  { id: 'cistern_after', at: [CX + 27, 0, -25.2], radius: 2.1, prompt: 'Look into the cistern', repeat: true, if: [{ flag: 'cat_fate' }], talk: 'cistern_after' },
  { id: 'quay_barrel', at: [CX - 20.6, 0, -21.4], radius: 1.6, prompt: 'Look behind the barrel', secret: true, do: [{ gold: 18 }, { give: 'ferry_token' }, { xp: 15 }], read: { title: 'Behind the barrel', body: 'A ferryman\'s purse, and a brass token stamped ONE CROSSING, PAID.\n\nThere has been no ferry here since they built the bridge. That was two hundred years ago. The purse is wet.' } },
  // --- The north side -------------------------------------------------------------
  { id: 'grating_out', at: [CX + 42, 0, 4.9], radius: 2, prompt: 'Look at the grating', repeat: true, if: [{ notFlag: 'ch3_grating' }], do: [{ set: 'grating_seen' }, { run: 'grating' }] },
  { id: 'grating_in', at: [CX + 42, 0, 7.8], radius: 1.8, prompt: 'Lift the catch on the grating', if: [{ notFlag: 'ch3_grating' }], do: [{ set: 'ch3_grating' }, { xp: 15 }], thought: 'It goes up as sweetly as if somebody oiled it on Tuesday. That is the quay.' },
  { id: 'lane_chest', at: [LANE.minX + 1.4, 0, 28], radius: 1.8, prompt: 'Open the alms chest', secret: true, do: [{ give: 'almoner_ring' }, { give: 'potion', count: 2 }, { xp: 25 }], read: { title: 'The alms chest', body: 'It is for giving to the poor, and the lock is on the inside of the lid, where only the poor could have reached it.\n\nThere is a ring at the bottom. On the inside of the band it says TAKE IT, THEN.' } },
  { id: 'fountain', at: [CX, 0, 17.2], radius: 2.2, prompt: 'Look into the dry fountain', secret: true, do: [{ gold: 31 }, { xp: 15 }], read: { title: 'Wishes', body: 'Pennies, hundreds of them, green with age, and a few very new.\n\nYou take only the ones that you can see are the King\'s own. He seems to have wished for the same thing every day for a year.' } },
  { id: 'ringer_grave', at: [CX - 40, 0, 18.8], radius: 1.7, prompt: 'Look at the newest grave', secret: true, do: [{ give: 'ringer_band' }, { xp: 20 }], read: { title: 'A ringer\'s grave', body: 'HARL TOVEY, TENOR ROPE\nHE CAME IN ON TIME\n\nSomebody has buried him with his wrist-band on the outside, looped over the stone, for the next one to wear.' } },
  { id: 'sleepers', at: [CX + 31, 0, 21], radius: 2.4, prompt: 'Look at the sleepers', repeat: true, if: [{ flag: 'idony_met' }], talk: 'sleepers' },
  // --- The bell tower ---------------------------------------------------------------
  { id: 'ringers_board', at: [CX - 27, 0, 26.3], radius: 2, prompt: 'Read the ringers\' board', glint: true, repeat: true, if: [{ flag: 'ch3_wardens' }], do: [{ set: 'rhyme_read' }],
    read: { title: 'The order of the bells', body: 'FIRST HE THAT GETS THE TOWN FROM BED,\nTHEN THAT WHICH GIVES THE TOWN ITS BREAD,\n\nThe lower half of the board has been broken away. From the look of the edge, somebody needed firewood.\n\nBeneath it, in chalk: "Any child in Ostrey can tell you the rest. Ask one."' } },
  ...[0, 1, 2, 3].map((i): InteractionDef => ({ id: `pull_${i}`, at: [TOWER.minX + 4.5, 0, 15 + i * 2.4], radius: 1.3, prompt: `Pull the rope with the ${['wheatsheaf', 'willow', 'cockerel', 'key'][i]}`, repeat: true, if: [{ flag: 'ch3_wardens' }, { notFlag: 'ch3_ropes' }], do: [{ run: `pull_${i}` }] })),
  { id: 'climb_up', at: [TOWER.minX + 4.4, 0, 25.6], radius: 1.8, prompt: 'Climb to the belfry', repeat: true, if: [{ flag: 'ch3_ropes' }], do: [{ run: 'climb_up' }] },
  { id: 'climb_down', at: [TOWER.minX + 3.4, TOWER.belfry, 25.6], radius: 1.5, prompt: 'Go down', repeat: true, do: [{ run: 'climb_down' }] },
  { id: 'great_bell', at: [CX - 29, TOWER.belfry, 22.4], radius: 2.4, prompt: 'Stand before the great bell', repeat: true, if: [{ notFlag: 'ch3_bell' }], do: [{ run: 'bell_choice' }] },
  { id: 'belfry_view', at: [CX - 29, TOWER.belfry, 13], radius: 2.2, prompt: 'Look out over the city', repeat: true, talk: 'belfry_view' },
  // --- The Court of Kings -------------------------------------------------------------
  ...[0, 1, 2, 3].flatMap((i): InteractionDef[] => [
    { id: `plinth_${i}`, at: [statue(i).x + inward(i) * 1.7, 0, statue(i).z], radius: 1.35, prompt: 'Read the plinth', repeat: true, do: [{ set: 'plinth_read' }], read: { title: PLINTHS[i][0], body: PLINTHS[i][1] } },
    { id: `king_${i}`, at: [statue(i).x, 0, statue(i).z - 1.7], radius: 1.35, prompt: `Turn the statue of ${PLINTHS[i][0].split(',')[0]}`, repeat: true, if: [{ notFlag: 'ch3_kings' }, { flag: 'ch3_bell' }], do: [{ run: `king_${i}` }] },
  ]),
  // --- The palace ---------------------------------------------------------------------
  { id: 'crown', at: [CX, 0.4, 100], radius: 1.7, prompt: 'Look at the crown', repeat: true, if: [{ flag: 'ch3_herald' }], talk: 'crown' },
  { id: 'fallen_slab', at: [CX + 6.2, 0, 103.8], radius: 2.2, prompt: 'Read what is written on the slab', repeat: true, if: [{ flag: 'ch3_herald' }, { notFlag: 'chapter_three_complete' }], do: [{ run: 'city_end' }] },
  { id: 'set_out_under', at: [CX - 2.8, 0, 103.4], radius: 2.4, prompt: 'Go down the stair behind the throne', repeat: true, if: [{ flag: 'chapter_three_complete' }], do: [{ run: 'set_out' }] },
];

export const CITY_TRIGGERS: TriggerDef[] = [
  { id: 'c_intro', at: [CX, 0, -88], radius: 5, thought: 'Ostrey. Sixty thousand people, and I can hear my own boots.' },
  { id: 'c_carts', at: [CX, 0, -78], radius: 5, thought: 'Every cart is pointing outwards. Nobody took this city. They left it.' },
  { id: 'c_corner', at: [CX - 7, 0, -48], radius: 4.5, thought: 'Lantern Street. I lodged at the far end for six years. I still owe for the last month.' },
  { id: 'c_house', at: [LODGING.x + 3, 0, LODGING.z + 8], radius: 5, if: [{ notFlag: 'lodging_seen' }], do: [{ set: 'lodging_seen' }], thought: 'They have had the roof off, looking for something. Six timber, four more for a door, and five stone for the hearth. I could put that right.' },
  { id: 'c_canal', at: [CX, 0, -19], radius: 8, do: [{ set: 'ch3_canal' }], thought: 'The bridge has been wound up from the other side. Twelve metres of water. But there is a barge down there, by the locks.' },
  { id: 'c_mew', at: [CX + 22, 0, -20], radius: 9, if: [{ notFlag: 'cat_fate' }], thought: 'Something is crying. It is coming out of the old cistern.' },
  { id: 'c_barge', at: [CX + 6.8, 0, -16.4], radius: 2.6, if: [{ flag: 'ch3_level' }, { notFlag: 'cat_fate' }], do: [{ run: 'cat_last' }] },
  { id: 'c_wardens', at: [CX - 27, 0, 20], radius: 4.6, if: [{ flag: 'idony_met' }, { notFlag: 'ch3_wardens' }], do: [{ run: 'wardens' }] },
  { id: 'c_early', at: [CX - 25, 0, 20], radius: 5, if: [{ notFlag: 'idony_met' }], thought: 'Two of them, standing at the ropes with their heads bowed. They have not looked round. I should know more before they do. There was a light in the almshouse.' },
  { id: 'c_statues', at: [CX, 0, 42], radius: 7, thought: 'The kings of Ostrey, on turning plinths. When I was a boy they looked at things. Now they are only looking.' },
  { id: 'c_herald', at: [CX, 0, 78], radius: 5, if: [{ flag: 'ch3_kings' }, { notFlag: 'ch3_herald' }], do: [{ run: 'herald' }] },
];

/** What the swords say when Kael listens beside a puzzle: a small hint, a plainer one, and then the answer. The cat makes the first one unnecessary. */
export const CITY_HINTS: Record<'locks' | 'ropes' | 'kings', { small: string; plain: string }> = {
  locks: { small: 'Solara: "The barge must sit two marks deep, and the lowest pound must be dry. Water only goes round: down, down, and up again by the pump."', plain: 'Umbra: "The pump is stuck because the top is full. Let a little out of the top first. And leave the leaf wheel alone."' },
  ropes: { small: 'Solara: "What gets a town out of bed? What do they eat when they are up?"', plain: 'Umbra: "The bird, then the bread. Then somebody locks the door. Then somebody cries by a river. It is not a cheerful song."' },
  kings: { small: 'Solara: "The plinths say what each of them looked at. The compass will tell you the way."', plain: 'Umbra: "The bridge is south. The sun gets up in the east and gives up in the west. And that last one only ever looked at his own front door."' },
};
