/**
 * Chapter Four: the older city beneath Ostrey. Places, quest, things to use, patrols and hints. The conversations are in
 * underTalk.ts, the plan of the streets in world/UnderShape.ts, and the scenes in story/UnderLife.ts and UnderFinale.ts.
 */
import { BASIN, HALLS_Y, LAMPS, STREET_Y, THE_DOOR, UX } from '../world/UnderShape';
import type { PatrolDef } from './enemies';
import type { InteractionDef, TriggerDef } from './interactions';
import type { QuestStep, SideStory } from './quests';

const Y = STREET_Y, H = HALLS_Y;
export const UNDER_TITLE = 'Beneath the Throne';
export const UNDER_START = { x: UX, y: Y, z: 5, yaw: 0 };
/** Hidden things, for the count at the end of the chapter. */
export const UNDER_FINDS = ['used_lamp_chest', 'used_roll_chest', 'used_court_chest', 'used_u_barrel', 'used_child_chest', 'used_nan_chest', 'used_basin', 'used_niche_ring'];
export const UNDER_DECISIONS = ['idony_with', 'queue', 'oldsquare', 'servants', 'boy', 'truth', 'nan', 'guard', 'king'];

/** Where people stand: x, y, z and the way they face. */
export const NAN = [UX + 36, Y, 82.6, -2.2] as const, BOY = [UX + 35.4, Y, 79.4, -1.1] as const;
export const STAIR_FOOT = [UX + 2.6, Y, 5.6, 0.4] as const;

export const UNDER_PLACES = [
  { id: 'u_stair', name: 'The Foot of the Stair', x: UX, z: 4, radius: 6 }, { id: 'u_street', name: 'The Long Street', x: UX, z: 24, radius: 8 },
  { id: 'u_lampman', name: 'The Lamplighter\'s House', x: UX - 12, z: 23, radius: 5 }, { id: 'u_rolls', name: 'The House of Rolls', x: UX + 12.5, z: 38, radius: 6 },
  { id: 'u_court', name: 'The Dry Garden', x: UX + 27, z: 55, radius: 8 }, { id: 'u_square', name: 'The Square of Lamps', x: UX, z: 82, radius: 15 },
  { id: 'u_children', name: 'The Children\'s House', x: UX - 32, z: 82, radius: 9 }, { id: 'u_chapel', name: 'Nan\'s House', x: UX + 32, z: 81, radius: 9 },
  { id: 'u_servants', name: 'The Servants\' Hall', x: UX, z: 120, radius: 9 }, { id: 'u_guard', name: 'The Guard Hall', x: UX, z: 144, radius: 13 }, { id: 'u_door', name: 'The Door', x: UX, z: 182, radius: 15 },
];

export const UNDER_QUEST: QuestStep[] = [
  { id: 'u_down', done: 'u_street', objective: 'Follow the voice down the long street', target: [UX, Y, 40], xp: 10 },
  { id: 'u_dark', done: 'u_square', objective: 'Follow the lamps north to the square', target: [UX, Y, 70], xp: 10 },
  { id: 'u_nan', done: 'nan_met', objective: 'Somebody is singing, on the east side of the square', target: [UX + 24, Y, 81], xp: 20 },
  { id: 'u_lamps', done: 'lamps_done', objective: 'The children\'s door opens when all five lamps burn. Each tap turns its own lamp, and the one on either side', target: [UX, Y, 76], xp: 40 },
  { id: 'u_toys', done: 'toys_done', objective: 'Nan wants the children\'s things put back. Find out whose is whose, and lay each on the right bed', target: [UX - 31, Y, 82], xp: 40 },
  { id: 'u_letter', done: 'u_choice', objective: 'Read the letter that was under the beds', target: [UX - 38.5, Y, 82], xp: 30 },
  { id: 'u_gate', done: 'u_guard', objective: 'The north gate has opened. Go down to the guard hall', target: [UX, H, 136], xp: 0 },
  { id: 'u_king', done: 'u_king', objective: 'Somebody is kneeling at the door', target: [UX, H, 186], xp: 30 },
  { id: 'u_free', done: 'never', objective: 'The King has gone, and the dead are stirring in every grave in the kingdom. The older city is yours to explore, and the stair will take you back to the places you know', xp: 0 },
];

export const UNDER_STORIES: SideStory[] = [
  { title: 'The boy with the wooden sword', started: ['boy_found'], done: 'boy_home', finished: 'He has gone up the stair, counting the steps out loud, with his sword on his shoulder.', steps: [{ text: 'Nan has kept him awake with stories for a night and a day. Speak to him, and send him home.' }] },
  { title: 'A light for Nan', started: ['nan_met'], done: 'nan_settled', finished: 'Nan has had her answer.', steps: [{ text: 'Nan asks everybody who passes whether the children are coming home. When you have read the letter, you will know what to say to her.' }] },
];

export const UNDER_PATROLS: PatrolDef[] = [
  { id: 'u_queue', level: 'surface', y: Y, members: ['counted', 'counted'], route: [[UX - 1.8, 42], [UX + 0.8, 56]], speed: 0.6, bark: '"Is it our turn? Is this the front?"', loot: [['potion', 1]] },
  { id: 'u_garden', level: 'surface', y: Y, members: ['tally_guard', 'counted'], route: [[UX + 27, 58]], speed: 0.8, ambush: { hide: [[UX + 24.3, 60.5], [UX + 29.8, 61.5]], area: { minX: UX + 22, maxX: UX + 33, minZ: 49, maxZ: 63 } }, bark: 'Two of the shapes along the garden wall were not statues.', loot: [['potion', 1]] },
  { id: 'u_square', level: 'surface', y: Y, members: ['tally_guard', 'tally_guard'], route: [[UX - 14, 76], [UX - 13, 93], [UX + 12, 95], [UX + 14, 87]], speed: 0.8, bark: '"One not on the list. One not on the list."', loot: [['potion', 1]] },
  { id: 'u_servants', level: 'surface', y: H, members: ['tally_guard', 'half_woken', 'half_woken'], route: [[UX - 3, 121], [UX + 3, 122.5]], speed: 0.5, bark: '"Hush. He is just about to call us."', loot: [['potion', 2]] },
];

const LAMP_NAMES = ['north', 'north-east', 'south-east', 'south-west', 'north-west'];
export const UNDER_INTERACTIONS: InteractionDef[] = [
  { id: 'stair_up', at: [UX, Y, 3.4], radius: 2.1, prompt: 'Climb the stair, and travel', repeat: true, if: [{ flag: 'u_opened' }], do: [{ run: 'travel' }] },
  // --- The long street --------------------------------------------------------
  { id: 'u_plaque', at: [UX + 3.2, Y, 4], radius: 1.7, prompt: 'Read the wall', glint: true, repeat: true, read: { title: 'Cut beside the stair', body: 'ALL WHO SERVE ME ARE SAFE.\nNONE WHO SERVE ME ARE LOST.\nNONE WHO SERVE ME MAY GO.\n\nThe first two lines are carved beautifully, and gilded. The third has been added later, in a hurry, by the same hand.' } },
  { id: 'lamp_book', at: [UX - 14.5, Y, 20.9], radius: 1.7, prompt: 'Read the lamplighter\'s book', glint: true, repeat: true, do: [{ set: 'clue_lamp' }], read: { title: 'The lamplighter\'s book', body: 'KING\'S HOUSE: twelve lamps, all night.\nGUARD HALL: eight, till the change.\nTHE CHILDREN\'S HOUSE: one, very small, with a shutter.\n\n"That is for the younger. She does not care for the dark, and does not care to have it known. So I leave it lit and say that I forgot it. The elder has never needed one. That child sleeps like a stone, and is up before I am."' } },
  { id: 'lamp_chest', at: [UX - 9, Y, 26.4], radius: 1.8, prompt: 'Open the lamplighter\'s chest', secret: true, do: [{ give: 'tally_cord' }, { gold: 24 }, { xp: 25 }], read: { title: 'The lamplighter\'s chest', body: 'Wicks, a clean shirt, and a long knotted cord. There is one knot for every night that he has gone round since the city was told that nobody need ever leave it.\n\nYou stop counting at nine thousand.' } },
  { id: 'roll_book', at: [UX + 12.8, Y, 38.8], radius: 1.8, prompt: 'Read the open roll', glint: true, repeat: true, do: [{ set: 'clue_boots' }], read: { title: 'The King\'s household, day by day', body: '"The elder twin was missed again at first light. Found in the barley, in her nightgown and both boots, waiting for the sun to come up, \'in case nobody else had\'. Boots ruined. Fourth pair."\n\n"His Majesty has asked for the whole city to be counted every night, and not every year. He cannot sleep until it comes out right."\n\n"It did not come out right. The old groom died on Tuesday. His Majesty has said that he does not accept it."' } },
  { id: 'roll_chest', at: [UX + 16, Y, 34.3], radius: 1.8, prompt: 'Open the clerk\'s chest', secret: true, do: [{ give: 'first_roll' }, { gold: 30 }, { give: 'potion' }, { xp: 25 }], read: { title: 'The last roll', body: '@first_roll' } },
  { id: 'u_barrel', at: [UX + 4.3, Y, 51.6], radius: 1.6, prompt: 'Look behind the barrel', secret: true, do: [{ gold: 40 }, { give: 'ration', count: 2 }, { xp: 15 }], read: { title: 'Behind the barrel', body: 'A purse, and a packed bag: bread like stone, two shirts, a map of a road that has been a river for eight hundred years.\n\nSomebody meant to go. There is a tally-mark chalked on the bag, to show that it had been noticed.' } },
  { id: 'court_well', at: [UX + 25.4, Y, 55], radius: 1.8, prompt: 'Look into the well', repeat: true, thought: 'Water, a long way down, and quite clear. It is the only thing in this city that has gone anywhere.' },
  { id: 'court_chest', at: [UX + 33, Y, 48], radius: 1.9, prompt: 'Open the long chest', secret: true, do: [{ give: 'bronze_harness' }, { xp: 35 }], read: { title: 'A guardsman\'s harness', body: 'Bronze, and as bright as a new pan. There is a note tucked into the collar.\n\n"I am going over the garden wall on the night of the count. I have left this so that nobody can call it stealing. If I am still here when you read it, then I did not get over the wall."\n\nEquip it from the inventory ({inventory}).' } },
  // --- The square -----------------------------------------------------------------
  { id: 'basin', at: [BASIN.x, Y, BASIN.z - 3.6], radius: 1.8, prompt: 'Look into the dry basin', secret: true, do: [{ gold: 26 }, { give: 'potion' }, { xp: 20 }], read: { title: 'The dry basin', body: 'A man holds two children by the hand. The faces have been taken off, one tap of the chisel at a time, by somebody who was taking care not to hurt them.\n\nRound the rim it says: HE NEVER LET GO.' } },
  { id: 'tap_plate', at: [UX - 2.6, Y, 70.5], radius: 1.8, prompt: 'Read the plate in the ground', glint: true, repeat: true, do: [{ set: 'tap_read' }], read: { title: 'To the lamplighter\'s boy', body: 'THESE FIVE SHARE ONE PIPE OF OIL.\n\nTURN A TAP, AND YOU TURN THREE: THAT LAMP, AND THE LAMP ON EITHER SIDE OF IT. WHAT WAS LIT GOES OUT. WHAT WAS OUT IS LIT.\n\nWHEN ALL FIVE BURN, THE CHILDREN\'S DOOR IS OPENED, AND NOT UNTIL.\n\nTHERE IS NO USE IN HITTING IT.' } },
  ...LAMPS.map((l, i): InteractionDef => ({ id: `tap_${i}`, at: [BASIN.x + (l.x - BASIN.x) * 1.12, Y, BASIN.z + (l.z - BASIN.z) * 1.12], radius: 1.7, prompt: `Turn the ${LAMP_NAMES[i]} tap`, repeat: true, if: [{ notFlag: 'lamps_done' }], do: [{ run: `tap_${i}` }] })),
  { id: 'children_shut', at: [UX - 21.4, Y, 82], radius: 1.9, prompt: 'Try the door', repeat: true, if: [{ notFlag: 'lamps_done' }], thought: 'A sun and a moon, side by side, at the height of a child\'s hand. It will not move. There is a pipe that runs from it, under the flags, to the lamps.' },
  { id: 'gate_shut', at: [UX, Y, 97.4], radius: 2, prompt: 'Look through the bars', repeat: true, if: [{ notFlag: 'u_choice' }], thought: 'A stair, going down. The sun and the moon are over the arch. The bars have no lock, only two slots, one beside the other, and each of them is exactly as wide as a sword.' },
  { id: 'gate_open', at: [UX, Y, 97.4], radius: 2.2, prompt: 'Set the swords in the two slots', if: [{ flag: 'u_choice' }, { notFlag: 'u_gate' }], do: [{ set: 'u_gate' }, { xp: 15 }, { run: 'gate_opens' }] },
  // --- The children's house ---------------------------------------------------------
  { id: 'door_marks', at: [UX - 24, Y, 84.6], radius: 1.7, prompt: 'Look at the marks on the wall', glint: true, repeat: true, thought: 'Two rows of pencil marks, going up side by side. They are measured on the same day every year. At seventeen they both stop, on the same day.' },
  { id: 'child_chest', at: [UX - 25.2, Y, 74], radius: 1.8, prompt: 'Open the dressing-up box', secret: true, do: [{ give: 'noon_pommel' }, { xp: 30 }], read: { title: 'The dressing-up box', body: 'A paper crown. A beard on a string. Two wooden swords, one of them painted yellow and the other black, and both very much dented.\n\nThe yellow one has a real stone in the end of it. Somebody must have said that she could have it if she stopped asking.\n\nIt comes away in your hand, and Solara gives a small start, like somebody who has been spoken to in church.' } },
  { id: 'letter_again', at: [UX - 38.8, Y, 82], radius: 1.9, prompt: 'Read the letter again', repeat: true, if: [{ flag: 'toys_done' }], do: [{ run: 'letter' }] },
  // --- Nan's house ---------------------------------------------------------------------
  { id: 'nan_chest', at: [UX + 25.2, Y, 73.4], radius: 1.8, prompt: 'Open the mending chest', secret: true, if: [{ flag: 'nan_met' }], do: [{ give: 'dusk_guard' }, { xp: 30 }], read: { title: 'The mending chest', body: 'Small clothes, folded, with a darn in every elbow. At the bottom there is a crossguard in black silver, shaped like a moth with its wings spread.\n\nThe smith\'s label is still on it: FOR THE YOUNGER, WHEN IT IS DONE. SHE SAYS SHE DOES NOT WANT ANYTHING PRETTY. MAKE IT PRETTY.' } },
  { id: 'cradle', at: [UX + 34, Y, 77.8], radius: 1.7, prompt: 'Look at the cradle', repeat: true, thought: 'It was made for two. It still rocks. The floor under it is worn into a pair of grooves.' },
  // --- Below ------------------------------------------------------------------------------
  { id: 'niche_ring', at: [UX + 11, H, 114.8], radius: 1.7, prompt: 'Look into the lowest niche', secret: true, do: [{ give: 'nurse_ribbon' }, { gold: 20 }, { xp: 25 }], read: { title: 'An empty niche', body: 'Everybody else in this hall has lain down as they were told. This one has been slept in once and left, and the blanket has been folded.\n\nThere is a ribbon on the pillow, and a scratched line: I WOULD RATHER HAVE GONE SOMEWHERE.' } },
  { id: 'guard_board', at: [UX - 5.5, H, 131.4], radius: 1.8, prompt: 'Read the guard list', glint: true, repeat: true, read: { title: 'Of the present King\'s guard', body: 'It is a new sheet of paper, pinned over a very old one.\n\n"SIR GODFREY STANE, CAPT. DAME LINNET CREWE. SIR WYSTAN HOLT.\n\nHe has gone down by himself and told us to stay. We have talked it over. We are not going to.\n\nIf it calls one of us it can have all three. We said that we would stand together, and nobody put an end to it."' } },
  { id: 'the_door', at: [UX, H, THE_DOOR.z - 2.2], radius: 2.6, prompt: 'Stand before the door', repeat: true, if: [{ flag: 'chapter_four_complete' }], talk: 'the_door' },
];

export const UNDER_TRIGGERS: TriggerDef[] = [
  { id: 'u_intro', at: [UX, Y, 9], radius: 4, do: [{ run: 'under_opening' }], if: [{ notFlag: 'u_opened' }] },
  { id: 'u_street', at: [UX, Y, 27], radius: 6, do: [{ set: 'u_street' }], thought: 'A whole street, with a roof on it. Doors, and washing, and lamps lit. There is no dust. Somebody ought to be cross about something, somewhere, and nobody is.' },
  { id: 'u_steps', at: [UX - 7, Y, 23], radius: 2.4, thought: 'Umbra: "Mind the step. There is one that is not level." There is, too. I did not tell her that there was a step.' },
  { id: 'u_smell', at: [UX + 13, Y, 54], radius: 4, thought: 'Solara: "There were pears. Along that wall." Nothing has grown here for eight hundred years.' },
  { id: 'u_five_lamps', at: [UX, Y, 71], radius: 8, do: [{ set: 'u_square' }], thought: 'A square, and five great lamps round it. Two are burning. And, very faintly, on the right, somebody is singing a child to sleep.' },
  { id: 'u_child', at: [UX - 27, Y, 82], radius: 4, if: [{ flag: 'lamps_done' }, { notFlag: 'room_seen' }], do: [{ run: 'children_room' }] },
  { id: 'u_guards', at: [UX, H, 135], radius: 4, if: [{ notFlag: 'u_guard' }], do: [{ run: 'kings_guard' }] },
  { id: 'u_lastway', at: [UX, H, 161], radius: 3.4, if: [{ flag: 'u_guard' }], thought: 'I can hear a man talking. He is speaking very low, and stopping, and waiting, the way that people do at a sickbed.' },
  { id: 'u_king', at: [UX, H, 176], radius: 7, if: [{ flag: 'u_guard' }, { notFlag: 'chapter_four_complete' }], do: [{ run: 'the_king' }] },
];

/** What the swords say when Kael listens beside a puzzle: a small hint, a plainer one, and then the next step. */
export const UNDER_HINTS = {
  lamps: { small: 'Solara: "Every tap turns three. So it is never the lamp that is out that you should look at. It is the ones beside it."', plain: 'Umbra: "Turning a tap twice is the same as leaving it alone, and it does not matter which you do first. So each of them is turned once, or not at all. That is a great deal less to think about."' },
  toys: { small: 'Solara: "Somebody here will have written it down. A lamplighter knows who is afraid of the dark. A clerk knows who has ruined a pair of boots. And there is Nan."', plain: 'Umbra: "The elder got up early, and counted things. The younger lay awake, and mended them. The elder has the sun. I do not know how I know that."' },
};
