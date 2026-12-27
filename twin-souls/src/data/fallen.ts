/**
 * Chapter Nine: the Fallen King. Ostrey again, with people in it. Quest, things to use, patrols and hints. The conversations are in
 * fallenTalk.ts, where things stand is in world/FallenShape.ts, the rules of the puzzles are in story/FallenPuzzles.ts, and the scenes
 * are in story/FallenLife.ts and FallenFinale.ts.
 *
 * What Kael did in earlier chapters decides who stands in which street, and how well: see STRENGTH in FallenPuzzles.ts.
 * `king_fate` says what became of the King: judged, spared, or daughter when he left it to her.
 */
import { CX, STATUES, THRONE, TOWER } from '../world/CityShape';
import { COURT_FLOOR, DOG_GRAVE, HALL_FLOOR, HIDING, HOME, LAMPS, PALACE_DOOR, TABLES } from '../world/FallenShape';
import { CITY_PLACES } from './city';
import type { PatrolDef } from './enemies';
import type { InteractionDef, TriggerDef } from './interactions';
import type { QuestStep, SideStory } from './quests';

export const FALLEN_TITLE = 'The Fallen King';
export const FALLEN_START = { x: CX, y: 0, z: -89, yaw: 0 };
/** The names that nobody had said until now. */
export const DAUGHTER = 'Ismay';
export const FALLEN_FINDS = ['used_fk_gate_chest', 'used_fk_rope_chest', 'used_fk_alms_chest', 'used_fk_fountain', 'used_fk_tower_chest', 'used_fk_cart_chest', 'used_fk_hall_chest', 'used_fk_under_bed'];
export const FALLEN_DECISIONS = ['courtiers', 'curfew', 'stewards', 'longdead', 'idony_public', 'fk_promise', 'king_fate'];

type Spot = readonly [number, number, number, number];
/** Where people stand in Bell Square before they have been given a street. */
export const SQUARE_AT = { dead: [CX - 4.6, 0, 13.4, 0.7], sixty: [CX - 6.6, 0, 21.2, 1.4], harrowmere: [CX + 5.4, 0, 27, -2.6], camp: [CX + 5.2, 0, 14.6, -0.7], bakers: [CX + 10.6, 0, 28.4, -2.4] } as const satisfies Record<string, Spot>;
export const IDONY_AT: Spot = [CX - 1.6, 0, 25.4, 0.2], LAMPLIGHTER_AT: Spot = [CX - 15.4, 0, 4, 1], BOY_AT: Spot = [CX + 9.4, 0, 20.6, -1.5];
/** In the house in Lantern Street, on the last quiet night: by the fire, at the table, and outside on the bench. */
export const HOME_AT = { maren: [HOME.x - 1.4, 0.06, HOME.z + 1.7, 2.6], hesper: [HOME.x + 1.8, 0.06, HOME.z + 1.1, -2.2], tam: [HOME.x - 1, 0.06, HOME.z - 1.7, -1.4], idony: [HOME.x + 2.6, 0, HOME.z + 6.6, 0.4], corin: [HOME.x + 4.4, 0, HOME.z + 6.8, -0.4] } as const satisfies Record<string, Spot>;
export const FALLEN_PLACES = CITY_PLACES.map((p) => ({ ...p, id: p.id.replace('c_', 'fk_l_') }));

export const FALLEN_QUEST: QuestStep[] = [
  { id: 'fk_in', done: 'fk_arrived', objective: 'Go in by the South Gate', target: [CX, 0, -86], xp: 10 },
  { id: 'fk_map', done: 'fk_map_seen', objective: 'The bridge is down, and there are people in Bell Square. The baker is keeping a list. Find out what is wanted', target: [SQUARE_AT.bakers[0], 0, SQUARE_AT.bakers[2]], xp: 30 },
  { id: 'fk_post', done: 'fk_posted', objective: 'Five companies, five streets, and five loaves on the baker\'s tables. Ask each company what it wants, and move the loaves until all of them are suited', target: [TABLES[2].x - 1.6, 0, TABLES[2].z], xp: 60 },
  { id: 'fk_said', done: 'fk_cleared', objective: 'Dame Idony is standing by the fountain, and would like a word. She would like everybody to hear it', target: [IDONY_AT[0], 0, IDONY_AT[2]], xp: 30 },
  { id: 'fk_eve', done: 'fk_evening', objective: 'They will come at first light. Go home to Lantern Street', target: [HOME.x, 0, HOME.z + 6], xp: 20 },
  { id: 'fk_rest', done: 'fk_slept', objective: 'Sit with whoever is there. When you are ready, lie down by the fire', target: [HOME.x + 2.4, 0, HOME.z - 1.4], xp: 0 },
  { id: 'fk_hold', done: 'fk_held', objective: 'It is getting light, and somebody is ringing the bell. Go out into the street', target: [HOME.x + 1.5, 0, HOME.z + 6.4], xp: 0 },
  { id: 'fk_father', done: 'fk_father_down', objective: 'The streets are holding. Go up through Bell Square to the Court of Kings', target: [COURT_FLOOR.x, 0, COURT_FLOOR.z - 4], xp: 0 },
  { id: 'fk_seek', done: 'fk_found', objective: 'Somebody small is hiding in the Court of Kings, and has the key to the palace. Find her three times', target: [COURT_FLOOR.x, 0, COURT_FLOOR.z + 6], xp: 60 },
  { id: 'fk_king', done: 'chapter_nine_complete', objective: 'The palace doors are open. He is in the throne hall. Go in, when you are ready', target: [HALL_FLOOR.x, 0, HALL_FLOOR.z - 6], xp: 0 },
  { id: 'fk_free', done: 'never', objective: 'The door under the throne is open, and he is waiting at the bottom of it. That is for tomorrow', target: [CX, 0, PALACE_DOOR.z - 2], xp: 0 },
];
export const FALLEN_STORIES: SideStory[] = [
  { title: 'The lamplighter\'s round', started: ['fk_taper'], done: 'fk_lamps_done', finished: 'All five are lit, and the bakers can see what they are doing.', steps: [{ text: 'The lamplighter of Ostrey has come back to do his round, and his knees have not. Light his five lamps for him: King\'s Way, Lantern Street, Rope Walk, the north quay, and the Court of Kings.' }] },
  { title: 'A collar for Button', started: ['fk_collar'], done: 'fk_collar_given', finished: 'She has it round her wrist. It goes round twice.', steps: [{ text: 'There is a very small grave behind the bell tower, and a dog\'s collar was hanging on the stone. Somebody up at the palace may have been asking for it.' }] },
];

export const FALLEN_PATROLS: PatrolDef[] = [
  { id: 'fk_courtiers', level: 'surface', y: 0, members: ['late_courtier', 'late_courtier'], route: [[CX - 1.6, -69], [CX + 1.4, -58]], speed: 0.6, bark: '"Is this the queue? Are you the queue?"', loot: [['potion', 1]], skipIf: 'fk_evening' },
  { id: 'fk_stewards', level: 'surface', y: 0, members: ['household_guard', 'late_courtier'], route: [[CX + 28, -36.4], [CX + 38, -36.6]], speed: 0.6, bark: '"He\'ll want to be announced. Everybody has to be announced."', loot: [['potion', 1]], skipIf: 'fk_evening' },
  { id: 'fk_curfew', level: 'surface', y: 0, members: ['bell_watchman', 'bell_watchman'], route: [[CX - 20, 2], [CX - 33, 2]], speed: 0.8, bark: '"There are people out of doors! There are HUNDREDS of them!"', loot: [['potion', 1]], skipIf: 'fk_evening' },
  { id: 'fk_longdead', level: 'surface', y: 0, members: ['long_dead', 'long_dead'], route: [[CX - 24, -48.4], [CX - 31, -47.8]], speed: 0.5, bark: 'They are older than the street. They walk where the hedge must have been.', loot: [['potion', 2]], skipIf: 'fk_evening' },
];

const day = { notFlag: 'fk_evening' } as const, over = { flag: 'chapter_nine_complete' } as const;
const PLINTHS = [
  ['Aldren, called the Builder', 'He bridged the water, and never afterwards trusted it out of his sight.\n\nSomebody has put a cabbage in his hand. It suits him.'],
  ['Maude, called the Early', 'She was always up before the sun, to make sure that it came.'],
  ['Edric, called the Tired', 'He asked for nothing at the end but to see the day out.'],
  ['Halvard, father of the King', 'He looked to his own house first, and last, and in between.'],
];
export const FALLEN_INTERACTIONS: InteractionDef[] = [
  // --- The way in ----------------------------------------------------------------------
  { id: 'fk_gate_chalk', at: [CX - 3, 0, -90], radius: 2.1, prompt: 'Read the chalk on the gate', glint: true, repeat: true, read: { title: 'Chalk, on the South Gate', body: 'Somebody has rubbed out EVERYBODY GONE, and has written underneath, in several hands:\n\nBACK\nus too\nbakery open, mind the hole\nHas anybody seen a brown hen' } },
  { id: 'fk_gate_chest', at: [CX - 3.9, 0, -76.6], radius: 1.9, prompt: 'Open the chest with the wax seal', secret: true, do: [{ give: 'ninth_harness' }, { xp: 50 }], read: { title: 'Property of the Ninth', body: 'You know the dent in the shoulder. You were wearing it at the time.\n\nThey took it off you on the morning of the charge, and it was to have been melted down. Somebody has put it here instead, by the gate that you would come in at, with a line pinned to the strap.\n\n"I was told to break it up. I said that I had. Good luck, sir. A SMITH."\n\nEquip it from the inventory ({inventory}).' } },
  { id: 'fk_cart_chest', at: [CX + 3.2, 0, -62.8], radius: 1.9, prompt: 'Look under the little bed', secret: true, do: [{ gold: 70 }, { give: 'potion', count: 2 }, { xp: 25 }], read: { title: 'A child\'s bed', body: 'It is still here. The blanket is turned back, and it is warm.\n\nUnder it there is a tin with a purse in it, and a note. "FOR WHOEVER MINDED IT. We said that we would be back before bedtime. It was a longer day than we thought."' } },
  // --- Rope Walk, and the quays ------------------------------------------------------------
  { id: 'fk_rope_chest', at: [CX + 44, 0, -38.8], radius: 1.9, prompt: 'Open the ropemaker\'s chest', secret: true, do: [{ give: 'bell_guard' }, { xp: 45 }], read: { title: 'READY THURSDAY', body: 'A guard for a sword, cast from the shavings of the great bell when it was last tuned. It is the colour of a wet leaf, and it hums when you breathe on it.\n\n"For Capt. Sorrel. PAID IN FULL," says the ticket, and under that, "He never came for this either. If you are left-handed it is yours."' } },
  { id: 'fk_bridge_look', at: [CX - 3.6, 0, -16.4], radius: 1.8, prompt: 'Look at the winding gear', repeat: true, thought: 'It took nine of the dead and a baker to let it down. The baker told me so herself. She did most of the shouting.' },
  // --- The square ---------------------------------------------------------------------------------
  { id: 'fk_slate', at: [CX + 11.6, 0, 26.6], radius: 1.5, prompt: 'Read the baker\'s slate', glint: true, repeat: true, if: [{ flag: 'fk_map_seen' }, { notFlag: 'fk_posted' }], do: [{ run: 'fk_slate' }] },
  { id: 'fk_fountain', at: [CX, 0, 17.2], radius: 2.2, prompt: 'Look into the fountain', secret: true, do: [{ give: 'wish_penny' }, { xp: 35 }], read: { title: 'Wishes', body: 'It is running again. The pennies have been left where they were, and there is a card. PLEASE DO NOT. SOMEBODY WANTED THOSE.\n\nThere is one more of the King\'s own than there used to be. It is lying by itself on the rim, dry, as though he had stood here, and thought about it, and then not needed to.' } },
  { id: 'fk_alms_chest', at: [CX + 41.4, 0, 28], radius: 1.8, prompt: 'Open the alms chest', secret: true, do: [{ gold: 90 }, { give: 'potion', count: 2 }, { xp: 25 }], read: { title: 'The alms chest', body: 'You had left it empty. It is full.\n\n"For the poor," says the lid, "and today that is everybody, so do not be shy."' } },
  { id: 'fk_tower_chest', at: [TOWER.minX + 4.4, 0, 14], radius: 1.8, prompt: 'Look in the ringers\' locker', secret: true, do: [{ give: 'ringers_knot' }, { xp: 35 }], read: { title: 'The ringers\' locker', body: 'Eight pegs, eight names, and a coil of soft red rope with a knot in it that you have never seen before.\n\n"The Ostrey knot," says a card. "It holds as long as somebody is pulling on the other end. It is no use at all to one man by himself."' } },
  { id: 'fk_dog_grave', at: [DOG_GRAVE.x, 0, DOG_GRAVE.z - 1.6], radius: 1.7, prompt: 'Look at the small grave', glint: true, do: [{ give: 'button_collar' }, { set: 'fk_collar' }, { xp: 20 }], read: { title: 'A very small stone', body: 'BUTTON\nHE WAS A GOOD DOG\nH.\n\nThe letters have been cut by somebody who had never cut any before, and who would not let anyone help. A red collar is hanging over the corner of it. It has a brass button on it, instead of a buckle.' } },
  { id: 'fk_belfry_look', at: [TOWER.minX + 5.2, 0, 21], radius: 2, prompt: 'Look up at the ropes', repeat: true, thought: 'There is a boy on every rope, and a rota. If anybody comes in the night, they are to ring until somebody tells them to stop.' },
  // --- Lantern Street ------------------------------------------------------------------------------------
  { id: 'fk_home_early', at: [HOME.x, 0, HOME.z + 5.6], radius: 2.2, prompt: 'Look at the house', repeat: true, if: [day], thought: 'There is smoke coming out of my chimney. I will not go in yet. If I sit down in there I shall not get up again, and there is still daylight.' },
  { id: 'fk_home_in', at: [HOME.x + 1.5, 0, HOME.z + 5.6], radius: 2.6, prompt: 'Go home', repeat: true, if: [{ flag: 'fk_cleared' }, day], do: [{ run: 'fk_evening' }] },
  { id: 'fk_under_bed', at: [HOME.x + 3, 0.06, HOME.z + 2], radius: 1.7, prompt: 'Look in your old trunk', secret: true, do: [{ gold: 60 }, { give: 'potion', count: 2 }, { xp: 25 }], read: { title: 'Your old trunk', body: 'Somebody has folded your other shirt, and mended it.\n\nThere is a paper bag on the top with a honey cake in it, and written on the bag, "FOR AFTER." It does not say after what.' } },
  { id: 'fk_rest', at: [HOME.x + 2.4, 0.06, HOME.z - 1.4], radius: 1.8, prompt: 'Lie down by the fire', repeat: true, if: [{ flag: 'fk_evening' }, { notFlag: 'fk_slept' }], do: [{ run: 'fk_rest' }] },
  { id: 'fk_out', at: [HOME.x + 1.5, 0, HOME.z + 5.8], radius: 2.8, prompt: 'Go out to the streets', repeat: true, if: [{ flag: 'fk_slept' }, { notFlag: 'fk_held' }], do: [{ run: 'fk_dawn' }] },
  // --- The Court of Kings ------------------------------------------------------------------------------------
  ...PLINTHS.map(([title, body], i): InteractionDef => ({ id: `fk_plinth_${i}`, at: [STATUES[i].x + (STATUES[i].x < CX ? 1.7 : -1.7), 0, STATUES[i].z], radius: 1.35, prompt: 'Read the plinth', repeat: true, if: i === 3 ? [{ notFlag: 'fk_held' }] : [], read: { title, body } })),
  { id: 'fk_plinth_empty', at: [STATUES[3].x - 1.7, 0, STATUES[3].z], radius: 1.35, prompt: 'Read the plinth', repeat: true, if: [{ flag: 'fk_held' }], read: { title: PLINTHS[3][0], body: `${PLINTHS[3][1]}\n\nThe stone has a long crack in it, from the top to the ground, and the ground in front of it has been opened from underneath.` } },
  { id: 'fk_doors_look', at: [PALACE_DOOR.x, 0, PALACE_DOOR.z - 1.6], radius: 2.2, prompt: 'Look at the palace doors', repeat: true, if: [{ notFlag: 'fk_doors' }], do: [{ run: 'fk_drawing' }] },
  { id: 'fk_doors_after', at: [PALACE_DOOR.x, 0, PALACE_DOOR.z - 1.6], radius: 2.4, prompt: 'Look at the palace doors', repeat: true, if: [over], thought: 'They are shut, and there are two people on guard in front of them, one of each kind. It is a long way down. I will go when I have said goodnight to everybody.' },
  // --- The palace --------------------------------------------------------------------------------------------------
  { id: 'fk_hall_chest', at: [CX - 11, 0, 76], radius: 1.9, prompt: 'Open the toy box', secret: true, if: [{ flag: 'fk_doors' }], do: [{ give: 'nightlight_pommel' }, { xp: 45 }], read: { title: 'A toy box', body: 'All of it is new. There are seven dolls, and none of them has been given a name.\n\nRight at the bottom is something old: a night-light in a little gold cage, made to fit on to the end of a sword, so that a knight could sit up beside somebody who was afraid of the dark, and still be on duty.' } },
  { id: 'fk_table_look', at: [CX - 5, 0, THRONE.z - 10.2], radius: 1.8, prompt: 'Look at the table', glint: true, repeat: true, if: [{ flag: 'fk_doors' }], thought: 'Two plates. His has been eaten off. Hers has a boiled egg on it, with a face drawn on the shell, and it is stone cold.' },
  { id: 'fk_king_go', at: [HALL_FLOOR.x, 0, HALL_FLOOR.z - 5.4], radius: 3, prompt: 'Speak to the King', repeat: true, if: [{ flag: 'fk_doors' }, { notFlag: 'chapter_nine_complete' }], do: [{ run: 'fk_king' }] },
];

export const FALLEN_TRIGGERS: TriggerDef[] = [
  { id: 'fk_intro', at: [CX, 0, -88], radius: 5, if: [{ notFlag: 'fk_arrived' }], do: [{ run: 'fk_opening' }] },
  { id: 'fk_see_way', at: [CX, 0, -52], radius: 5, if: [day], thought: 'There is washing out. There is somebody singing, badly, in a back kitchen. I had forgotten how much noise a street makes when nothing is wrong with it.' },
  { id: 'fk_see_bridge', at: [CX, 0, -20], radius: 5, if: [day], thought: 'The King\'s bridge is down. The last time that I came this way I had to ask a barge.' },
  { id: 'fk_see_square', at: [CX, 0, 7], radius: 6, if: [{ notFlag: 'fk_posted' }], thought: 'The living and the dead of four towns, and one queue for the soup. Nobody has pushed in.' },
  { id: 'fk_see_court', at: [CX, 0, 39], radius: 5, if: [{ notFlag: 'fk_held' }], thought: 'Toys. A ball, and a wooden horse, set out in a row on the flagstones, as you put things out for a bird. The palace doors are shut. Somebody has just moved away from a window.' },
  { id: 'fk_father_go', at: [COURT_FLOOR.x, 0, COURT_FLOOR.z - 5], radius: 5, if: [{ flag: 'fk_held' }, { notFlag: 'fk_father_down' }], do: [{ run: 'fk_father' }] },
  { id: 'fk_see_hall', at: [CX, 0, 73], radius: 4, if: [{ flag: 'fk_doors' }, { notFlag: 'king_fate' }], thought: 'Every candle in the place is lit. She is afraid of the dark. He would have remembered that.' },
];

/** What the swords say when Kael listens beside a puzzle: a small hint, a plainer one, and then the next step. */
export const FALLEN_HINTS = {
  posts: { small: 'Solara: "Ask all five of them first. They will each tell you one thing, and she writes it on her slate."', plain: 'Umbra: "Begin with the dead. They will not go near water, or where anybody is asleep. That leaves the gate and Rope Walk, and somebody else has asked for Rope Walk or the bridge."' },
  seek: { small: 'Umbra: "She has told you where she is. Children do. Listen to what she said, and then read the plinths."', plain: 'Solara: "One of the old kings was always yawning, and one of them was always up first. And what goes plip?"' },
};
export { HIDING, LAMPS };
