/**
 * The end of Chapter Two: the vault beneath Cairnhold, the General's offer, both endings and the march. mountain.ts joins
 * these lists to those of the pass and the fortress. The fights and scenes are run by story/Finale.ts.
 */
import type { Conversation } from './dialogue';
import type { PatrolDef } from './enemies';
import type { InteractionDef, TriggerDef } from './interactions';
import type { QuestStep, SideStory } from './quests';
import { WARD } from '../world/CairnholdShape';
import { roadHeight, roadX } from '../world/MountainShape';
import { GALLERY, HALL, HALL_X, VAULT_Y as V } from '../world/VaultShape';

const Y = WARD.y;
/** The black door in the ward, seen from in front. */
export const VAULT_DOOR = [1017, Y, 132.4] as const;
/** Where General Thrale stands to receive a guest. */
export const THRALE_AT = [HALL_X, HALL.y + 0.2, HALL.z1 - 3.6, Math.PI] as const;

export const FINALE_PLACES = [
  { id: 'vault', name: 'The Vault', x: 1100, z: 22, radius: 7 },
  { id: 'niches', name: 'The Hall of Niches', x: 1100, z: 47, radius: 9 },
  { id: 'last_muster', name: 'The Last Muster', x: 1100, z: 78, radius: 12 },
  { id: 'hall', name: 'The Hall of the Banner', x: HALL_X, z: 14, radius: 10 },
];

export const FINALE_QUEST: QuestStep[] = [
  { id: 'm_down', done: 'm_vault', objective: 'Go down to the oldest dead, through the black door behind the granary', target: [...VAULT_DOOR], xp: 15 },
  { id: 'm_ranks', done: 'm_rank_stilled', objective: 'Fight your way down to the last muster, and quiet the dead who have no names', target: [1100, V, 80], from: { above: [...VAULT_DOOR] }, xp: 60 },
  { id: 'm_offer', done: 'm_choice', objective: 'The General has sent for you. Go to the Hall of the Banner', target: [1000, Y, 131.6], from: { vault: [1104, V, 89.6], hall: [THRALE_AT[0], HALL.y, THRALE_AT[2]] }, xp: 30 },
  { id: 'm_end', done: 'chapter_two_complete', objective: 'Stand by what you told the General. They are waiting for you beyond the hall door', target: [1000, Y, 131.6], from: { vault: [1104, V, 89.6], hall: [HALL_X, HALL.y, 1.4] }, xp: 0 },
];

export const FINALE_STORIES: SideStory[] = [
  { title: 'The west watch', started: ['m_watch_found'], done: 'watch_called', finished: 'Dunn and Ferris answered to their names, and went back up to the wall.',
    steps: [{ text: 'Dunn and Ferris took off their helmets and went down into the dark. Look for them among the niches in the vault.' }] },
];

export const FINALE_PATROLS: PatrolDef[] = [
  // Low on the pass. They were Ninth Banner, sent up the road after Kael, and they half remember an order that he refused.
  { id: 'road_soldiers', level: 'surface', y: roadHeight(-58), members: ['forsaken_soldier', 'forsaken_soldier'], route: [[roadX(-60) - 3, -60], [roadX(-54) + 3, -54], [roadX(-50) - 2, -50]], speed: 0.8, loot: [['ration', 1]],
    bark: '"Sir Kael? They sent us up to bring you back. It was, it was some time ago."' },
  { id: 'field_nameless', level: 'surface', y: 50, members: ['nameless_shieldbearer', 'nameless_spearman'], route: [[1013, 38], [1008, 43], [1014, 43]], speed: 0.7, skipIf: 'm_admitted', loot: [['potion', 1]],
    bark: 'A shield, and a spear beside it. They are walking the wall of a fort that is not there any more.' },
  { id: 'vault_muster', level: 'under', y: V, members: ['nameless_shieldbearer', 'nameless_spearman'], route: [[1093.4, 25], [1106.6, 25]], speed: 0.7, loot: [['potion', 1]],
    ambush: { hide: [[1093.6, 24], [1106.4, 24.6]], area: { minX: 1094, maxX: 1106, minZ: 19.5, maxZ: 26 } }, bark: 'Two of them have stepped out of the line. Nobody told them to.' },
  { id: 'vault_niches', level: 'under', y: V, members: ['nameless_shieldbearer', 'nameless_shieldbearer'], route: [[1096, 53], [1104, 55], [1106, 48.5], [1097, 48]], speed: 0.7, loot: [['potion', 2]],
    bark: 'They turn with the shield first, and the rest of them follows.' },
];

export const FINALE_INTERACTIONS: InteractionDef[] = [
  { id: 'vault_door', at: [...VAULT_DOOR], radius: 2.4, prompt: 'Go down to the vault', repeat: true, if: [{ flag: 'm_roll_called' }], do: [{ run: 'go_down' }] },
  { id: 'vault_stair', at: [1100, V, 3.2], radius: 2.4, prompt: 'Climb back up to the ward', repeat: true, do: [{ run: 'go_up' }] },
  { id: 'vault_rise', at: [1104, V, 89.6], radius: 2.2, prompt: 'Take the old stair up to the ward', repeat: true, if: [{ flag: 'm_rank_stilled' }], do: [{ run: 'go_up' }] },
  { id: 'west_watch', at: [1109.8, V, 48.9], radius: 2.2, prompt: 'Look at the two men in the niche', repeat: true, if: [{ flag: 'beat_vault_niches' }, { notFlag: 'watch_called' }], do: [{ run: 'west_watch' }] },
  { id: 'nightiron', at: [1090.7, GALLERY.top, 49], radius: 2, prompt: 'Take the black iron from the lectern', secret: true, do: [{ give: 'nightiron_guard' }, { set: 'nightiron_found' }, { xp: 40 }],
    read: { title: 'The counting place', body: 'Whoever kept the count stood here, with the whole hall below them.\n\nThe last line cut into the lectern is a tally, and after it, in a hurry, one word.\n\nALL.\n\nA cross-guard of black iron lies beneath it. Umbra has gone very quiet, as you do when you see somebody that you used to know.\n\n(Open your inventory ({inventory}) to fit it.)' } },
  { id: 'second_inscription', at: [1100, V, 89.9], radius: 2.2, prompt: 'Read the inscription', repeat: true, if: [{ flag: 'm_rank_stilled' }], talk: 'second_inscription' },
  { id: 'hall_table', at: [HALL_X - 2.6, HALL.y, 8], radius: 1.7, prompt: 'Look at the table', repeat: true, read: { title: 'A table laid for eighty', body: 'The plates are pewter, and polished. At each place there is a card with a name.\n\nOne of the cards is new. The ink is still wet, and the hand is very even.\n\nSIR KAEL.' } },
  { id: 'thrale_talk', at: [THRALE_AT[0], THRALE_AT[1], THRALE_AT[2]], radius: 2.6, prompt: 'Speak to General Thrale', repeat: true, if: [{ notFlag: 'm_choice' }], do: [{ run: 'offer' }] },
  { id: 'hall_enter', at: [1000, Y, 131.8], radius: 2.2, prompt: 'Go in to the General', repeat: true, if: [{ flag: 'm_rank_stilled' }, { notFlag: 'm_choice' }], do: [{ run: 'enter_hall' }] },
  { id: 'hall_empty', at: [1000, Y, 131.8], radius: 2.2, prompt: 'Go into the empty hall', repeat: true, if: [{ flag: 'chapter_two_complete' }], do: [{ run: 'enter_hall' }] },
  { id: 'stand_by_it', at: [1000, Y, 131.8], radius: 2.2, prompt: 'Go out to them', repeat: true, if: [{ flag: 'm_choice' }, { notFlag: 'chapter_two_complete' }], do: [{ run: 'finale' }] },
  { id: 'hall_out', at: [HALL_X, HALL.y, 1.4], radius: 2, prompt: 'Go out to the ward', repeat: true, do: [{ run: 'leave_hall' }] },
];

export const FINALE_TRIGGERS: TriggerDef[] = [
  { id: 'v_landing', at: [1100, V, 6], radius: 4, do: [{ set: 'm_vault' }], thought: 'Black stone, like the Sanctuary. The fortress was built on top of this. I do not think that the builders knew.' },
  { id: 'v_niches', at: [1100, V, 39], radius: 3.5, thought: 'There is somebody in every one of these. And up there on the left, a gallery. Two ladders would do it.' },
  { id: 'v_drum', at: [1100, V, 61], radius: 3, thought: 'Someone ahead is beating time. It is very good. I have started walking to it.' },
  { id: 'v_rank', at: [1100, V, 73.5], radius: 4.5, if: [{ notFlag: 'm_rank_stilled' }], do: [{ run: 'first_rank' }] },
];

const NOT_YET = '"Not yet. There are things I must see to first."';
export const FINALE_DIALOGUE: Record<string, Conversation> = {
  // =========================================================================
  // THE VAULT
  // =========================================================================
  west_watch: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'Two men stand side by side in a niche that was cut for one. They wear Cairnhold\'s grey, and they have no helmets. Their eyes are open, and they have gone as pale as the rest.', to: 'b' },
      b: { who: 'Umbra', text: 'They have not been here long enough to forget. Ask them. But ask them by name.', choices: [{ text: '"Dunn. Ferris. The Sergeant called you."', to: 'c' }] },
      c: { text: 'For a while there is nothing. Then the one on the left blinks. "Here," he says. And then, much more like a man who has been caught asleep, "Here! Sergeant, here!"', to: 'd' },
      d: { who: 'Dunn', text: 'They kept answering, sir. Under the grating. Every night she read us all out, and they said "here", and nobody ever wrote them down. We thought somebody ought to come and say so.', to: 'e' },
      e: { who: 'Ferris', text: 'It is easy to stand in a line. You would be surprised. Which way is the stair?', do: [{ set: 'watch_called' }, { xp: 35 }, { decision: 'west_watch', text: 'You found Dunn and Ferris among the nameless dead, and called them back by name.' }], to: 'f' },
      f: { text: 'They go up together, arguing in whispers about who is going to tell her that they left their helmets.' },
    },
  },
  first_rank_meet: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'The hall is full. They stand against every wall, rank behind rank, so old that the stone has begun to grow over them. In the middle of the floor three of them are still drilling.', to: 'b' },
      b: { text: 'Two carry shields. The third carries a sword as long as a man, and beats time with his heel. When he sees you he stops, and every head in the hall turns.', to: 'c' },
      c: { who: 'The Ensign', text: 'Relief?', to: 'd' },
      d: { who: 'Solara', text: 'He is asking if you have come to take his place.', to: 'e' },
      e: { who: 'Umbra', text: 'He has asked everyone who ever came down here. He did not like their answers.', choices: [{ text: '"I have come to tell you that you can stand down."' }, { text: '"No. Nobody is coming."' }] },
    },
  },
  first_rank_done: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'The beat has stopped. Along the walls they are all still looking at you. They are waiting, as people wait who have been told that it will not be long.', to: 'b' },
      b: { who: 'Umbra', text: 'You do not know their names. Nobody does.', choices: [
        { text: 'Count them. Out loud, every one.', to: 'count', do: [{ set: 'nameless_told', to: 'counted' }, { decision: 'nameless', text: 'You counted the nameless dead beneath Cairnhold aloud, all three hundred and six of them.' }] },
        { text: '"You were heard. You can rest now."', to: 'heard', do: [{ set: 'nameless_told', to: 'heard' }, { decision: 'nameless', text: 'You told the nameless dead beneath Cairnhold that they had been heard, and could rest.' }] },
      ] },
      count: { text: 'It takes a long time. You touch each one on the shoulder as you say the number. By the end your voice has gone, and it is three hundred and six.', to: 'c' },
      heard: { text: 'You say it to the whole hall, and then, because that does not seem to be enough, you walk down the ranks and say it again to each of them.', to: 'c' },
      c: { text: 'As you pass, they sit down. Some of them lean against each other. By the time you reach the end, there is nothing in the hall but stone, and it is only cold.', to: 'd' },
      d: { who: 'Solara', text: 'Kael. Behind where he stood, on the wall. I know that chisel.', do: [{ set: 'm_rank_stilled' }, { xp: 30 }] },
    },
  },
  second_inscription: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'THREE HUNDRED AND SIX STOOD HERE AGAINST THE DARK\nAND IT WENT BY THEM, AND WAS SHUT IN.\nWHAT WAS SHUT IN WILL LEARN TO CALL.\nIT WILL CALL THE DEAD FIRST, FOR THEY ARE NEAREST.\nTHEN IT WILL CALL', to: 'b' },
      b: { text: 'The rest has been cut away. The strokes are small, level and careful. You have seen them before, in the Sanctuary beneath a burned village: the same chisel, and very likely the same hand.', to: 'c' },
      c: { text: 'In the corner of the gap there is a crumb of red wax. It still has the edge of a crown on it.', do: [{ set: 'read_second' }, { xp: 25 }] },
    },
  },

  // =========================================================================
  // THE HALL OF THE BANNER
  // =========================================================================
  thrale: {
    start: [{ if: [{ flag: 'thrale_met' }], node: 'again' }, { node: 'a' }],
    nodes: {
      a: { text: 'An old man in dull plate is lighting the last of the candles himself. He puts out the taper, sets it down exactly parallel to the edge of the table, and turns round.', do: [{ set: 'thrale_met' }], to: 'b' },
      b: { who: 'General Thrale', text: 'Sir Kael. Oswin Thrale. You have been under my floor, and it is the first quiet evening we have had in forty years. I am obliged to you. Will you stand? I find that I cannot sit while a guest is standing.', to: 'c' },
      c: { who: 'Kael', text: 'I was taught about you. At nine years old. You sold this pass for a chest of gold.', to: 'd' },
      d: { who: 'General Thrale', text: 'A chest? It was a cart when I was first told it. No. I held it for eleven years, and lost nobody. In the capital they had begun to sing about that. So the King sent me a letter of thanks, and a commission of engineers.', to: 'e' },
      e: { who: 'General Thrale', text: 'They sawed the bridge from the far side. It was November. There were four hundred and twelve of us. The last was the drummer, in March. He was still keeping time.', to: 'f' },
      f: { text: 'He tells it very evenly. He has had years to take the shaking out of it.', choices: [
        { text: '"He called me a traitor too. For not burning a village."', to: 'same' },
        { text: '"And you are still here."', to: 'here' },
      ] },
      same: { who: 'General Thrale', text: 'I know. The dead talk, Sir Kael, and a great many of them have come from Harrowmere. You refused, and he burned it all the same, and put your name on it. I read that and thought: why, that is my letter.', to: 'g' },
      here: { who: 'General Thrale', text: 'One morning I was cold, and then I was not. I do not know who woke us. I have not enquired. One does not ask who left the gate open when one has been shut in for forty years.', to: 'g' },
      g: { who: 'Umbra', text: 'He should have enquired.', to: 'h' },
      again: { who: 'General Thrale', text: 'Sir Kael. Is there nothing left undone? Then let us talk about the King.', to: 'h' },
      h: { text: 'He draws out a chair for you, opposite his own.\n\n(The end of this chapter begins here. Whatever you still wish to do on the mountain, do it first.)', choices: [{ text: 'Sit down. "Go on."', to: 'i' }, { text: NOT_YET }] },
      i: { who: 'General Thrale', text: 'I am going down the mountain. Every one of my people is going with me, and there will be more on the road, because there are always more. I should like you at the head of it. A living man, with those two swords. They would open the gates to you.', to: 'j' },
      j: { who: 'General Thrale', text: 'You have a sword in each hand and nobody at your back. I have four hundred at mine, and nobody whom the living will listen to. I offer you my army. I ask you to accept it.', to: 'k' },
      k: { who: 'Solara', text: 'He has not told you a single lie. I should like you to notice how carefully he has not.', to: 'l' },
      l: { text: 'The candles burn quite straight. Behind him hangs the King\'s banner, with a neat hole in it where the crest used to be.', choices: [
        { text: '"I accept. We march together."', to: 'yes', tag: 'Join the army of the dead', do: [{ set: 'm_choice', to: 'accept' }, { decision: 'army', text: 'You accepted the army of Cairnhold.' }] },
        { text: '"No. I will not walk home at the head of the dead."', to: 'no', tag: 'Refuse him', do: [{ set: 'm_choice', to: 'refuse' }, { decision: 'army', text: 'You refused the army of Cairnhold.' }] },
        { text: '"I need more time."', to: 'time' },
      ] },
      time: { who: 'General Thrale', text: 'Of course. It is one of the few things we have plenty of.' },
      yes: { text: 'He does not smile. He takes your hand, and his is so cold that it feels like a burn. Somewhere below, a bell begins to ring. It is not the bell for the roll.', to: 'yes2' },
      yes2: { who: 'Sergeant Kerrow', text: 'General. Sir. There are torches on the road. Living men, and engineers with them. They have brought saws.' },
      no: { text: 'He is silent for a moment. Then he takes off his gloves, one finger at a time, and lays them together on the table.', to: 'no2' },
      no2: { who: 'General Thrale', text: 'Then I am sorry. You know my numbers, and my road, and my grievance. I cannot let that walk down to him ahead of me. But I will not have it said that Cairnhold murdered a guest.', to: 'no3' },
      no3: { who: 'General Thrale', text: 'The yard, I think. One sword against two. If you win, you go where you like, and nobody here will lay a hand on you. You have my word, and it has never been worth less than it was then.' },
    },
  },

  // =========================================================================
  // REFUSED: THE DUEL
  // =========================================================================
  duel: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'They have made a square in the ward, four deep, and nobody is talking. Lowrie has taken the pot off the fire. Sergeant Kerrow holds the General\'s cloak-pin in her closed hand.', to: 'b' },
      b: { who: 'General Thrale', text: 'You will find that I learn. Do try not to show me anything twice. On your guard, Sir Kael.' },
    },
  },
  duel_won: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'Nobody moves. There is a sword standing in the snow, and nobody is holding it. The place where he stood is only a place.', to: 'b' },
      b: { text: 'Then Sergeant Kerrow comes out of the line. She stops in front of you, with her heels together, and she salutes. Behind her, four hundred of them do the same. It makes one sound.', to: 'c' },
      c: { who: 'Sergeant Kerrow', text: 'He said the command was mine, if you beat him. He\'d have wanted it done properly. You\'re free to go, Sir Kael. That was his word, so now it\'s mine.', choices: [
        { text: '"I am sorry, Sergeant."', to: 'sorry' }, { text: '"Then rest, all of you. I could let you go as well."', to: 'stay' },
      ] },
      sorry: { who: 'Sergeant Kerrow', text: 'Don\'t be. Did you see his face? I served with him eleven years and forty more, and I never once saw him put it down.', to: 'd' },
      stay: { who: 'Sergeant Kerrow', text: 'You couldn\'t. He was beaten fairly, sir, and he was willing. That\'s the only way out there is for us, and we\'re not willing. It was his grievance, but it\'s our winter.', to: 'd' },
      d: { text: 'A bell is ringing at the gate. There are torches on the road: living men, with the King\'s colours, and engineers with saws. They have come to shut the pass again.', to: 'e' },
      e: { text: 'Kerrow does not raise her voice. "Walls," she says, and they go up and stand there, all of them, shoulder to shoulder, with their eyes alight. Down on the road the torches stop. One of them is dropped. Then they are all running.', to: 'f' },
      f: { who: 'Sergeant Kerrow', text: 'Well. Now they know. Open the gates.' },
    },
  },

  // =========================================================================
  // ACCEPTED: THE KING'S VANGUARD
  // =========================================================================
  vanguard: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'They have come up over your bridge. Thirty men, cold and frightened, in the King\'s red. The one in front has a good breastplate and a paper in his hand.', to: 'b' },
      b: { who: 'Captain Verrin', text: 'By order of the King, this pass is to be closed! Whoever is up there, God help you, stand away from the gate! We will not ask twice.', to: 'c' },
      c: { who: 'Captain Verrin', text: 'That is Kael. That is the man from Harrowmere! He is standing with them!', choices: [
        { text: '"Go home, Captain. You do not have to do this a second time."', to: 'home' }, { text: '"Come and close it, then."', to: 'come' },
      ] },
      home: { text: 'Something goes across his face. He was here before, then. He would have been very young. But his men are watching him, and he folds up the paper.', to: 'd' },
      come: { text: 'The men look at each other. The captain does not. He folds up the paper.', to: 'd' },
      d: { who: 'Captain Verrin', text: 'First file. Forward.' },
    },
  },
  vanguard_captain: { start: [{ node: 'a' }], nodes: {
    a: { text: 'The first file is down in the snow. Nobody in the second is moving, so the captain comes himself. He pulls his shield round, and two of them, ashamed, come with him.', to: 'b' },
    b: { who: 'Captain Verrin', text: 'I have a wife in the capital, Kael! You understand? He knows where all of us live!' },
  } },
  vanguard_done: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'A sword drops in the snow, and then a great many. They have put up their hands. They are looking past you, at what is standing on the wall.', to: 'b' },
      b: { who: 'General Thrale', text: 'They sawed a bridge, once. Men in that same red. I should like to know what you would do with these, Sir Kael. I find that I am not the right person to ask.', choices: [
        { text: '"Let them go down. Let them tell the King who is coming."', to: 'go', do: [{ set: 'vanguard_fate', to: 'freed' }, { decision: 'vanguard', text: 'You let the King\'s vanguard go home, to say who was coming.' }] },
        { text: '"Keep them. Nobody warns him."', to: 'keep', do: [{ set: 'vanguard_fate', to: 'held' }, { decision: 'vanguard', text: 'You had the King\'s vanguard locked in Cairnhold, so that nobody could warn him.' }] },
      ] },
      go: { text: 'They back away at first, and then they run. One of them, a boy, stops at the bridge and looks round, as if he had thought of something to say. Then he runs as well.', to: 'c' },
      keep: { text: 'They are marched in under the gate, past the mat. Pell writes down thirty names, and asks each of them, politely, how he spells it. There is flour for none of them.', to: 'c' },
      c: { who: 'General Thrale', text: 'So be it. Sergeant! Open the gates. All of them.' },
    },
  },

  // =========================================================================
  // THE MARCH
  // =========================================================================
  march_lead: {
    start: [{ if: [{ flag: 'm_choice', is: 'refuse' }], node: 'kerrow' }, { node: 'thrale' }],
    nodes: {
      kerrow: { text: 'Kerrow walks at the head of them, with the book under her arm. She has put the General\'s pin inside it, to mark the page. As she comes to you she slows, but the column does not, and so neither can she.', to: 'kerrow2' },
      kerrow2: { who: 'Sergeant Kerrow', text: 'I\'ve left you in, sir. In the book. As a visitor. Mind the road.' },
      thrale: { text: 'Thrale walks at the head of them, on foot, bareheaded in the snow. There is a space beside him the width of one man. He does not look to see whether you will fill it.', to: 'thrale2' },
      thrale2: { who: 'General Thrale', text: 'We shall go slowly, Sir Kael. You will need to sleep, and to eat. You must remind us. We forget.' },
    },
  },
  march_pell: {
    start: [{ if: [{ flag: 'pell_settled', is: 'shown' }], node: 'shown' }, { if: [{ flag: 'pell_settled', is: 'kept' }], node: 'kept' }, { node: 'plain' }],
    nodes: {
      shown: { text: 'Pell is not going. Somebody must mind the stores. But he has put a folded paper into the breast pocket of every man who passed him, and on every one of them there is the same thing, in a clear round hand: an invoice, made out to the King.' },
      kept: { text: 'Pell stands at the gate with his ledger closed, and wishes each of them good evening by name. It is the first time that anyone has seen him with nothing in his hands.' },
      plain: { text: 'Pell stands at the gate and counts them out. He counts them twice. His lips are still moving when the last one has gone by.' },
    },
  },
  march_towers: {
    start: [{ if: [{ flag: 'towers_met' }], node: 'met' }, { node: 'apart' }],
    nodes: {
      met: { text: 'Jem and Piers go past, in step. One of them has brought the iron dish from the tower, with the fire still in it. They are arguing about whose turn it is to carry it.' },
      apart: { text: 'Two soldiers go past, ten ranks apart. Neither of them looks round for the other. Behind you, on the towers of the hall, there are two small lights, and nobody to feed them.' },
    },
  },
  march_ansel: {
    start: [{ if: [{ flag: 'ansel_settled', is: 'read' }], node: 'read' }, { if: [{ flag: 'ansel_settled', is: 'sealed' }], node: 'sealed' }, { node: 'plain' }],
    nodes: {
      read: { text: 'Ansel comes last, behind his drum. He is saying something under his breath, in time with his feet. It is the last line of the letter: do not let Nan give away my bed.', to: 'drum' },
      sealed: { text: 'Ansel comes last, behind his drum. He has one hand pressed flat against the left side of his coat.', to: 'drum' },
      plain: { text: 'Ansel comes last, behind his drum. He is looking at the ground, like a boy who has lost something and has stopped saying so.', to: 'drum' },
      drum: { text: 'The lights go down the mountain, four abreast, towards the living. You can hear the drum for a long time: slow, steady, and very good.', to: 'drum2' },
      drum2: { who: 'Ansel', text: 'Sir? That isn\'t me.', to: 'drum3' },
      drum3: { text: 'He is holding both of his sticks up, so that you can see them. The beat goes on. It is coming from beneath the fortress, from under the empty hall, and nobody in the garrison has ordered it.', to: 'drum4' },
      drum4: { who: 'Umbra', text: 'We told them that they could rest, and they did. That is somebody else.' },
    },
  },
};
