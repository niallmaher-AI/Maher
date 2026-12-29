/**
 * Chapter Ten: the Last Name. What is below the door, and then Harrowmere at dawn. Quest, things to use, patrols and hints. The
 * conversations are in lastTalk.ts, where things stand is in world/LastShape.ts, the rules of the puzzles are in story/LastPuzzles.ts,
 * and the scenes are in story/LastLife.ts and LastFinale.ts.
 *
 * `last_end` says how the story ended: free, hold or crown. Whether the first of them is open depends on the sixteen lamps, and
 * those are the hopes in data/legacy.ts: what Kael did in the nine chapters before. Three of them can still be lit down here.
 */
import { BEDTIME_AT, LAST_FLOOR, LOWER_Y as L, NAME_WALL, NX, POST_FLOOR, UPPER_Y as U } from '../world/LastShape';
import type { PatrolDef } from './enemies';
import type { InteractionDef, TriggerDef } from './interactions';
import type { QuestStep, SideStory } from './quests';

export const LAST_TITLE = 'The Last Name';
export const LAST_START = { x: NX, y: U, z: 6, yaw: 0 };
/** What the First King was called before he was a king. It is the only name that is on nobody's list. */
export const LAST_NAME = 'Wilf';
export const LAST_FINDS = ['used_ln_stair_chest', 'used_ln_long_chest', 'used_ln_names_chest', 'used_ln_ford_chest', 'used_ln_bed_chest', 'used_ln_arms_chest', 'used_ln_cot_chest'];
export const LAST_DECISIONS = ['hearthfolk', 'called', 'fordfolk', 'masons', 'late_idony', 'late_pell', 'late_nan', 'last_end'];
/** What each way of ending is called, on the last page. */
export const ENDINGS = { free: 'Let them go', hold: 'Hold the door', crown: 'Take the crown' } as const;
export type Ending = keyof typeof ENDINGS;

export const LAST_PLACES = [
  { id: 'ln_l_stair', name: 'The Foot of the Stair', x: NX, z: 11, radius: 10 }, { id: 'ln_l_long', name: 'The Long Room', x: NX, z: 43, radius: 13 }, { id: 'ln_l_names', name: 'The Wall of Names', x: NX - 28, z: 41, radius: 10 },
  { id: 'ln_l_room', name: 'The Room with Two Beds', x: NX + 25, z: 37, radius: 8 }, { id: 'ln_l_ford', name: 'The Ford', x: NX + 27, z: 55, radius: 8 }, { id: 'ln_l_post', name: 'The Last Post', x: NX, z: 91, radius: 11 },
  { id: 'ln_l_arms', name: 'The Harness Room', x: NX - 23, z: 91, radius: 7 }, { id: 'ln_l_cottage', name: 'A Very Small House', x: NX + 21, z: 91, radius: 6 }, { id: 'ln_l_lamps', name: 'The Sixteen Lamps', x: NX, z: 123, radius: 12 }, { id: 'ln_l_calling', name: 'The Hall of the Roll', x: NX, z: 167, radius: 20 },
];

/** Where the living wait at the foot of the stair. */
export const FOOT_AT = {
  wren: [NX - 4.6, U, 9.4, 1.2], brannoc: [NX + 5.2, U, 17.6, -2.6], maren: [NX + 6.4, U, 9.6, -1.6], hesper: [NX - 6.8, U, 15.6, 1.9], baker: [NX + 8.6, U, 13.2, -1.7], hal: [NX - 8.4, U, 11.6, 1.4], keeper: [NX - 8.8, U, 18.8, 2.4], idony: [NX - 2.4, U, 19.4, Math.PI], corin: [NX + 2.6, U, 19.6, Math.PI],
} as const satisfies Record<string, readonly [number, number, number, number]>;
export const NAN_AT = [NX + 29.4, U, 42.2, -2.4] as const, PELL_AT = [NX + 8.4, U, 27, Math.PI] as const, KNIGHT_AT = [NX, L, 101, Math.PI] as const;

const home = { flag: 'ln_home' } as const, ends = (is: Ending) => [home, { flag: 'last_end', is }];
export const LAST_QUEST: QuestStep[] = [
  { id: 'ln_in', done: 'ln_arrived', objective: 'Go on down', target: [NX, U, 8], xp: 10 },
  { id: 'ln_names', done: 'ln_names_done', objective: 'Beyond the Long Room, to the west, there are four people who do not know what they are called. Read the wall, listen to them, and give each of them a name', target: [NX - 28, U, 41], xp: 90 },
  { id: 'ln_bed', done: 'ln_bed_done', objective: 'To the east there is a room with two beds in it. Find out what they did on their last evening, and do it in the same order', target: [NX + 25, U, 38], xp: 90 },
  { id: 'ln_post', done: 'ln_knight_down', objective: 'The gate at the north end of the Long Room is open. Go down the steps', target: [NX, L, 88], xp: 0 },
  { id: 'ln_name', done: 'ln_name_known', objective: 'He holds everybody by name, and nobody knows his. There is a very small house beside the last post. Look inside', target: [NX + 21, L, 91], xp: 70 },
  { id: 'ln_lamps', done: 'ln_lamps_seen', objective: 'Go on, between the lamps', target: [NX, L, 124], xp: 30 },
  { id: 'ln_king', done: 'chapter_ten_complete', objective: 'He is in the hall at the end, and he is counting. Go to him, when you are ready', target: [LAST_FLOOR.x, L, LAST_FLOOR.z - 6], xp: 0 },
  { id: 'ln_walk', done: 'ln_story_over', objective: 'It is morning', target: [0, 0, 0], xp: 0 },
  { id: 'ln_after', done: 'never', objective: 'That is the end of the story. Stay for as long as you like', xp: 0 },
];
/** In Harrowmere, afterwards: what there is left to do, by how it ended. */
export const HOME_WALK: Record<Ending, { objective: string; target: [number, number, number] }> = {
  free: { objective: 'Walk down through Harrowmere, and say good morning to people. The road to the sea begins at the south end', target: [0, 0, -66] },
  hold: { objective: 'Wren has the lantern this morning. Walk up through Harrowmere to the chapel', target: [0, 0, 39.4] },
  crown: { objective: 'Everybody is here. Walk up through your village to the graveyard. Somebody has asked for a word with you', target: [15.4, 0, 52] },
};
export const LAST_STORIES: SideStory[] = [
  { title: 'Three late lamps', started: ['ln_late_known'], done: 'ln_late_done', finished: 'You have done what could still be done.', steps: [{ text: 'It is late to put things right, but it is not too late for all of them. Nan, Quartermaster Pell and Dame Idony are down here, and if you never gave them what they asked you for, then you can do it now.' }] },
];

export const LAST_PATROLS: PatrolDef[] = [
  { id: 'ln_hearthfolk', level: 'surface', y: U, members: ['hearth_keeper', 'hearth_keeper'], route: [[NX - 1, 31], [NX + 2, 38]], speed: 0.5, bark: '"You will let the warm out! Shut the door! Were you born in a field?"', loot: [['potion', 1]], skipIf: 'ln_king_met' },
  { id: 'ln_called', level: 'surface', y: U, members: ['called_knight', 'hearth_keeper'], route: [[NX + 1, 49], [NX - 2, 57]], speed: 0.7, bark: '"I came when I was called. Everybody comes when he is called."', loot: [['potion', 1]], skipIf: 'ln_king_met' },
  { id: 'ln_fordfolk', level: 'surface', y: U, members: ['ford_man', 'ford_man'], route: [[NX + 24, 52.6], [NX + 30, 52.2]], speed: 0.5, bark: 'They do not say anything. One of them points at the water, and shakes his head.', loot: [['potion', 2]], skipIf: 'ln_king_met' },
  { id: 'ln_masons', level: 'surface', y: L, members: ['wall_builder', 'called_knight'], route: [[NX - 26, 88], [NX - 21, 93.6]], speed: 0.6, bark: '"Nobody through here! It is not finished! It is never finished!"', loot: [['potion', 1]], skipIf: 'ln_king_met' },
];

const below = { notFlag: 'ln_home' } as const, bed = [{ notFlag: 'ln_bed_done' }] as const;
const WALL = 'OSRIC. He could not abide a closed door.\nELFLED. She never once said that she was cold.\nGODWIN. He was only resting his eyes.\nBERTHA. She always counted the geese twice.';
export const LAST_INTERACTIONS: InteractionDef[] = [
  // --- The foot of the stair ------------------------------------------------------------------
  { id: 'ln_up', at: [NX, U, 3.6], radius: 2.2, prompt: 'Climb the stair, and travel', repeat: true, if: [{ flag: 'ln_arrived' }, below], do: [{ run: 'travel' }] },
  { id: 'ln_stair_chest', at: [NX - 9.6, U, 4.4], radius: 1.9, prompt: 'Open the picnic basket', secret: true, do: [{ give: 'potion', count: 3 }, { gold: 60 }, { xp: 30 }], read: { title: 'A picnic basket', body: 'A cloth, eleven spoons, and three bottles of what Maren calls "the good stuff, so do not drop it".\n\n"FOR AFTER," says the label, and somebody else has written, "there are eleven of us and I have packed for twelve. YOU KNOW WHO YOU ARE."' } },
  // --- The Long Room -------------------------------------------------------------------------------
  { id: 'ln_ranks', at: [NX - 7.4, U, 28.6], radius: 2.2, prompt: 'Look at the people who are standing here', glint: true, repeat: true, thought: 'All in rows, and all facing north. They are not sad. They have the look that people have when they are waiting for their name to be read out.' },
  { id: 'ln_perrin', at: [NX + 7.6, U, 34.2], radius: 1.9, prompt: 'Look at the man with the shovel', repeat: true, thought: 'Old Perrin. He has his mouth open. He had got as far as the vinegar.' },
  { id: 'ln_long_chest', at: [NX - 14.4, U, 60], radius: 1.9, prompt: 'Look in the box of lost things', secret: true, do: [{ give: 'goose_feather' }, { xp: 50 }], read: { title: 'Lost things', body: 'Everything that anybody was holding when they were called, put away tidily and labelled, by somebody who meant to give it all back.\n\nA thimble. A set of false teeth. Half of a letter. And a white goose feather, which is labelled, "Bertha? Ask her when she remembers."' } },
  { id: 'ln_gate_look', at: [NX, U, 60.8], radius: 2.1, prompt: 'Look at the gate', repeat: true, if: [{ notFlag: 'ln_way_open' }], thought: 'There is no lock on it. It has two bolts, on the other side, and a very small hatch at the height of a child. Somebody has to want to let me in.' },
  // --- The Wall of Names ------------------------------------------------------------------------------
  { id: 'ln_wall', at: [NAME_WALL.x + 1.4, U, NAME_WALL.z], radius: 2.4, prompt: 'Read the wall', glint: true, repeat: true, do: [{ set: 'ln_wall_read' }], read: { title: 'The wall', body: `It goes all the way up. Every name that he has ever called is cut into it, and beside each of them there is a line, in the same hand, so that he would not forget who they were.\n\nFour of them have been worn away, and cut again:\n\n${WALL}\n\nAnd right at the top, where the first name should be, there is a smooth place. That one was never worn. Somebody took a chisel to it.` } },
  { id: 'ln_names_chest', at: [NX - 36.6, U, 50.4], radius: 1.8, prompt: 'Look in the mason\'s bag', secret: true, do: [{ gold: 120 }, { give: 'potion', count: 2 }, { xp: 30 }], read: { title: 'A mason\'s bag', body: 'Chisels, all worn down to the handle. A purse that nobody has ever opened. And a scrap of slate, for practising on:\n\n"He says that I may stop when there are no more names. I asked him when that would be. He said NEVER, as though it was good news."' } },
  // --- The Room with Two Beds ----------------------------------------------------------------------------
  { id: 'ln_sampler', at: [NX + 25, U, 30.4], radius: 1.9, prompt: 'Read the sampler', glint: true, repeat: true, read: { title: 'Sewn, and hung up over the wash-stand', body: 'BOOTS by the door\nBASIN, both hands\nMILK, all of it\nBOOK, one story, NOT two\nCANDLE\n\nEVERY NIGHT THE SAME AND THEN YOU WILL SLEEP.\n\nUnder it, in brown ink, and much smaller, "Every night but one."' } },
  { id: 'ln_scratches', at: [NX + 21.6, U, 40.6], radius: 1.8, prompt: 'Look under the bed', glint: true, repeat: true, do: [{ set: 'ln_scratches_read' }], read: { title: 'Scratched on the underneath of the bed', body: 'THE LAST NIGHT. HOW WE DID IT. In case anybody wants to know.\n\nWe put the candle out FIRST, so that Nan would think that we were asleep.\n\nMoth drank her milk the very minute that she had washed, as she will not touch a cup with ink on her hands.\n\nWe had the story before the milk. You cannot listen properly when you have finished your milk. Sunny did it by heart, in the dark. She did all of the voices.\n\nBoots LAST. You do not put your boots on in bed.\n\nThen we went to shut the door.' } },
  { id: 'ln_bed_candle', at: [BEDTIME_AT.candle.x, U, BEDTIME_AT.candle.z], radius: 1.6, prompt: 'Put out the candle', repeat: true, if: [...bed], do: [{ run: 'ln_bed_candle' }] },
  { id: 'ln_bed_book', at: [BEDTIME_AT.book.x, U, BEDTIME_AT.book.z], radius: 1.6, prompt: 'Open the story book', repeat: true, if: [...bed], do: [{ run: 'ln_bed_book' }] },
  { id: 'ln_bed_basin', at: [BEDTIME_AT.basin.x, U, BEDTIME_AT.basin.z], radius: 1.7, prompt: 'Wash your hands', repeat: true, if: [...bed], do: [{ run: 'ln_bed_basin' }] },
  { id: 'ln_bed_milk', at: [BEDTIME_AT.milk.x, U, BEDTIME_AT.milk.z], radius: 1.7, prompt: 'Drink the milk', repeat: true, if: [...bed], do: [{ run: 'ln_bed_milk' }] },
  { id: 'ln_bed_boots', at: [BEDTIME_AT.boots.x, U, BEDTIME_AT.boots.z], radius: 1.7, prompt: 'Pick up the boots', repeat: true, if: [...bed], do: [{ run: 'ln_bed_boots' }] },
  { id: 'ln_bed_chest', at: [NX + 31.6, U, 31], radius: 1.8, prompt: 'Look on top of the wardrobe', secret: true, do: [{ give: 'candle_pommel' }, { xp: 60 }], read: { title: 'Hidden, but not very well', body: 'A stub of a candle, set in a gold cup that would fit the end of a sword.\n\n"This is the one that we blew out," says the label. "It is for whoever has Sunny. She does not like to say so, but she would like it lit again."' } },
  // --- The Ford ------------------------------------------------------------------------------------------------
  { id: 'ln_ford_stone', at: [NX + 21, U, 59], radius: 2, prompt: 'Read the milestone', glint: true, repeat: true, read: { title: 'A stone, with moss on it', body: 'It is older than the writing on it, and the writing is very old.\n\nFORD\nMind the third stone\n\nThere is a hedge here, and a stream with stones across it, and a roof of rock over the top of them. This is what there was before there was a city. He had it brought down with him, so that it should not be changed.' } },
  { id: 'ln_ford_chest', at: [NX + 35.4, U, 60], radius: 1.9, prompt: 'Look under the third stone', secret: true, do: [{ give: 'sea_shell' }, { xp: 60 }], read: { title: 'Under the third stone', body: 'It rocks, as the milestone says. There is a tin under it, and in the tin there is a shell, and two lines in round, careful letters.\n\n"Papa says that he will take us to see where this came from when he is not so busy. IOU ONE SEA."' } },
  // --- The Last Post ----------------------------------------------------------------------------------------------
  { id: 'ln_shields', at: [NX - 23.5, L, 97.6], radius: 2.4, prompt: 'Look at the harness on the wall', glint: true, repeat: true, read: { title: 'Nine pegs', body: 'EMERIC. JOCELYN. HUGH OF THE FEN. A LADY WHO WOULD NOT GIVE HER NAME. ROLAND. ROLAND\'S SON.\n\nEvery king of Ostrey made one, and sent him down here to see whether he would do. They were all of them brave, and all of them belonged to somebody. The door knows the difference.\n\nThe seventh and the eighth pegs are empty. Over the ninth there is a piece of new card. KAEL.' } },
  { id: 'ln_arms_chest', at: [NX - 29.4, L, 84.6], radius: 1.9, prompt: 'Take down the last harness', secret: true, do: [{ give: 'last_harness' }, { xp: 70 }], read: { title: 'Made to measure', body: 'It is your size. The steel is nearly black, and there is a gold line round the edge of every plate, as thin as a hair.\n\n"I was told to make this for the ninth," says the ticket, "and to put the King\'s badge on it. I have left off the badge. I thought that you might like to belong to yourself. A SMITH."\n\nEquip it from the inventory ({inventory}).' } },
  // --- A very small house --------------------------------------------------------------------------------------------
  { id: 'ln_mug', at: [NX + 24.6, L, 94.4], radius: 1.8, prompt: 'Look at the mug on the shelf', glint: true, repeat: true, do: [{ run: 'ln_mug' }] },
  { id: 'ln_doorpost', at: [NX + 17.6, L, 88], radius: 1.7, prompt: 'Look at the marks on the post', repeat: true, thought: 'Somebody has been measured here, once a year, with a knife. He was a very small boy, and then he was quite a tall one, and then nobody was measuring him any more.' },
  { id: 'ln_cot_chest', at: [NX + 25.4, L, 86.6], radius: 1.8, prompt: 'Look behind the door', secret: true, do: [{ give: 'latch_guard' }, { xp: 60 }], read: { title: 'A latch', body: 'It is only an iron latch, bent into a ring by somebody who had the time. A person could wear it on a sword.\n\n"This was the first door that I ever had," it says on a tag, in the same hand as the wall. "Anybody could open it from either side. I do not know when I stopped making them like that."' } },
  // --- The hall at the end ---------------------------------------------------------------------------------------------
  { id: 'ln_king_go', at: [LAST_FLOOR.x, L, LAST_FLOOR.z - 6], radius: 3.4, prompt: 'Speak to the First King', repeat: true, if: [{ flag: 'ln_lamps_seen' }, { notFlag: 'chapter_ten_complete' }], do: [{ run: 'ln_king' }] },
  // --- Harrowmere, at dawn ------------------------------------------------------------------------------------------------
  { id: 'ln_h_sea', at: [0, 0, -66], radius: 3.4, prompt: 'Take the road to the sea', repeat: true, if: [...ends('free'), { notFlag: 'ln_story_over' }], do: [{ run: 'ln_close' }] },
  { id: 'ln_h_door', at: [0, 0, 39.4], radius: 3, prompt: 'Say good morning to him', repeat: true, if: [...ends('hold'), { notFlag: 'ln_story_over' }], do: [{ run: 'ln_close' }] },
  { id: 'ln_h_grave', at: [15.4, 0, 52], radius: 3, prompt: 'Hear what old Perrin has to ask', repeat: true, if: [...ends('crown'), { notFlag: 'ln_story_over' }], do: [{ run: 'ln_close' }] },
  { id: 'ln_h_table', at: [0, 0, 8.6], radius: 2, prompt: 'Look at the long table', repeat: true, if: ends('free'), thought: 'Breakfast for sixty, on nine tables that do not match. Somebody has laid one place too many at the end, and put a flower in the cup.' },
  { id: 'ln_h_table_2', at: [0, 0, 8.6], radius: 2, prompt: 'Look at the long table', repeat: true, if: ends('hold'), thought: 'There is a place laid at the end that nobody sits in. They do it every day. Tam eats the egg, so that it shall not be wasted.' },
  { id: 'ln_h_table_3', at: [0, 0, 8.6], radius: 2, prompt: 'Look at the long table', repeat: true, if: ends('crown'), thought: 'Everybody has a place, and there is a card at every one of them, with a name on it. It is my writing. Nobody has eaten anything.' },
  { id: 'ln_h_again', at: [2.6, 0, -7.4], radius: 2, prompt: 'Look back at how it ended', repeat: true, if: [{ flag: 'ln_story_over' }], do: [{ run: 'ln_last_page' }] },
];

export const LAST_TRIGGERS: TriggerDef[] = [
  { id: 'ln_intro', at: [NX, U, 6], radius: 5, if: [{ notFlag: 'ln_arrived' }], do: [{ run: 'ln_opening' }] },
  { id: 'ln_see_long', at: [NX, U, 26], radius: 3, thought: 'Hundreds of them. I know some of those coats. They have all been told to stand still, and they are all standing so WELL.' },
  { id: 'ln_see_names', at: [NX - 20, U, 41], radius: 3, thought: 'A wall with writing on it, right up into the dark. And four people sitting about underneath it, like people who have come in without a ticket.' },
  { id: 'ln_see_room', at: [NX + 19.4, U, 37], radius: 2.4, thought: 'I have been in this room. It was up in the older city, on the other side of the door. He has made another one, and he has got everything right except for the light.' },
  { id: 'ln_see_ford', at: [NX + 19.4, U, 54], radius: 2.4, thought: 'Water. A hedge. There is a smell of wet grass. It is the only place down here that he did not build.' },
  { id: 'ln_see_post', at: [NX, L, 80], radius: 2.6, if: [{ notFlag: 'ln_knight_down' }], do: [{ run: 'ln_knight' }] },
  { id: 'ln_see_lamps', at: [NX, L, 124], radius: 4.4, if: [{ flag: 'ln_name_known' }, { notFlag: 'ln_lamps_seen' }], do: [{ run: 'ln_lamps' }] },
];

/** What the swords say when Kael listens beside a puzzle: a small hint, a plainer one, and then the next step. */
export const LAST_HINTS = {
  names: { small: 'Solara: "Read the wall first. He wrote something kind about every one of them. Then go and see what each of them is DOING."', plain: 'Umbra: "One of them has a foot in a door. One of them has feathers all over her. Do not go by what they say about it. They say that they are quite all right."' },
  bed: { small: 'Umbra: "That sampler is how it went on every other night. We were not very good on the last one."', plain: 'Solara: "We wrote it down! It is under the bed. I did the spelling."' },
};
export { POST_FLOOR };
