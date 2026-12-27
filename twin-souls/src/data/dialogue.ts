/** Every conversation in the game. Each one is a set of nodes; choices lead from node to node. */
import type { Condition, Effect } from '../story/Script';
import { ARCHIVE_DIALOGUE } from './archiveTalk';
import { CAMP_DIALOGUE } from './campTalk';
import { CITY_DIALOGUE } from './cityTalk';
import { MOUNTAIN_DIALOGUE } from './mountain';
import { MOOR_DIALOGUE } from './moorTalk';
import { FALLEN_DIALOGUE } from './fallenTalk';
import { LAST_DIALOGUE } from './lastTalk';
import { QUIET_DIALOGUE } from './quietTalk';
import { PARLEY } from './parley';
import { UNDER_DIALOGUE } from './underTalk';
import { VISIT_DIALOGUE } from './visits';
import { SIDE_DIALOGUE } from './sideDialogue';

export interface Choice { text: string; to?: string; if?: Condition[]; do?: Effect[]; /** Short note shown after the text. */ tag?: string }
export interface Node {
  who?: string; text: string; choices?: Choice[]; do?: Effect[]; to?: string;
  /** Where to go instead of `to`: the first of these whose conditions are met, once the line has been read. */
  fork?: { if: Condition[]; to: string }[];
}
export interface Conversation {
  /** Which node to open with: the first whose conditions are met. */
  start: { if?: Condition[]; node: string }[];
  nodes: Record<string, Node>;
}

export const DIALOGUE: Record<string, Conversation> = {
  ...SIDE_DIALOGUE,
  ...MOUNTAIN_DIALOGUE,
  ...PARLEY,
  ...CITY_DIALOGUE,
  ...UNDER_DIALOGUE,
  ...VISIT_DIALOGUE,
  ...CAMP_DIALOGUE,
  ...ARCHIVE_DIALOGUE,
  ...MOOR_DIALOGUE,
  ...QUIET_DIALOGUE, ...FALLEN_DIALOGUE, ...LAST_DIALOGUE,

  // =========================================================================
  // THE LOST VILLAGER
  // =========================================================================
  corin_meet: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'A man kneels in the road with his hands in the ash, turning it over as if he had dropped something. He wears a cooper\'s apron. He has been dead for months.', to: 'b' },
      b: { who: 'Corin', text: 'I know that step. Two swords. Two swords, and they came up the road behind you.', to: 'c' },
      c: { who: 'Corin', text: 'Kael. Sir Kael of the Ninth. You ate at my table. You ate at my table and then you brought them.',
        choices: [
          { text: '"I refused the order, Corin. I tried to get you all out."', to: 'truth', do: [{ add: 'corin_trust', by: 12 }] },
          { text: '"You are right. I came too late for you, and I am sorry."', to: 'sorry', do: [{ add: 'corin_trust', by: 20 }] },
          { text: '"You are dead, cooper. Lie down."', to: 'cold', do: [{ add: 'corin_trust', by: -10 }] },
        ] },
      truth: { who: 'Corin', text: 'All. All? I had a daughter in the cellar. Did you count her, when you counted all?', to: 'wren' },
      sorry: { who: 'Corin', text: 'Sorry. That is... nobody has said that. The other voice never says that.', to: 'wren' },
      cold: { who: 'Corin', text: 'Yes. Yes, that is how they said it too.', to: 'end' },
      wren: { who: 'Corin', text: 'She was in the cellar. I shut the door on her to keep the smoke out.',
        choices: [
          { text: '"Wren is alive. I pulled her out of that cellar myself."', if: [{ flag: 'wren_freed' }], to: 'alive', do: [{ add: 'corin_trust', by: 16 }], tag: 'You freed Wren' },
          { text: '"Then help me find out what they were digging for."', to: 'end' },
          { text: 'Say nothing. Lower your hand from your sword.', to: 'end', do: [{ add: 'corin_trust', by: 6 }] },
        ] },
      alive: { who: 'Corin', text: 'Alive. Alive? Don\'t. Don\'t you put that in my head. It is so loud in here already.', to: 'end' },
      end: { text: 'Something under the road pulls him upright, the way a hand lifts a puppet. On Kael\'s back both swords begin to ring. For the first time, he can tell their voices apart.', do: [{ set: 'swords_stirred' }] },
    },
  },
  corin_saved: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'The hammer drops. The ember light goes out of his eyes, and what is left is only a tired man standing in a road.', to: 'b' },
      b: { who: 'Corin', text: 'It let go. It still has hold of the others, I can hear them, but it let go of me. How long have I got?',
        choices: [
          { text: '"I don\'t know. Longer than you had this morning."', to: 'c' },
          { text: '"Long enough to help me end it."', to: 'c' },
        ] },
      c: { who: 'Corin', text: 'You want what they were digging for. They dug in the wrong place. There is a way down under the Lantern, for the brandy trade. I made the casks and I made the catch on the hatch. Come on, before I forget which hand is mine.', to: 'd' },
      d: { text: 'Corin will lead you to the tavern, and fight beside you while he can.', do: [{ decision: 'corin', text: 'You broke the curse on Corin Hale and gave him back his name.' }] },
    },
  },
  corin_lost: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'He goes down slowly, one hand out to break a fall that no longer matters.', to: 'b' },
      b: { who: 'Corin', text: 'There was... a way under the Lantern. Only I had the knack of the catch. Tell her I...', to: 'c' },
      c: { text: 'He does not finish. Beneath the road something sighs, as though a rope had gone slack. The tavern hatch is barred from below. You will need another way down, and the swords are both pointing at the chapel.', do: [{ decision: 'corin', text: 'Corin Hale died a second time, by your hand.' }] },
    },
  },
  corin_walk: {
    start: [{ if: [{ flag: 'hatch_open' }], node: 'down' }, { node: 'a' }],
    nodes: {
      a: { who: 'Corin', text: 'The Lantern. West side of the square. Keep up, I don\'t trust these legs.' },
      down: { who: 'Corin', text: 'It is louder down here. They say the same thing over and over. "Is it time yet." I don\'t know what they\'re waiting for.' },
    },
  },
  corin_hatch: {
    start: [{ node: 'a' }],
    nodes: { a: { who: 'Corin', text: 'Under the casks. Put your shoulder there. No, lower. There.', do: [{ set: 'hatch_open' }] } },
  },
  corin_vents: {
    start: [{ node: 'a' }],
    nodes: { a: { who: 'Corin', text: 'Pitch vents ahead. Jory lost his eyebrows to those, twice. Hold a moment, there is a cock behind this post.', to: 'b' }, b: { text: 'Metal squeals. Along the north passage the flames sink and go out.', do: [{ set: 'vents_off' }] } },
  },
  corin_farewell: {
    start: [{ if: [{ flag: 'wren_freed' }], node: 'wren' }, { node: 'a' }],
    nodes: {
      a: { who: 'Corin', text: 'No further for me. That door knows what I am. If I go through it, I don\'t think I\'d come back out as anybody.', to: 'b' },
      b: { who: 'Corin', text: 'My girl was in our cellar, over on the west street. If you haven\'t looked, look. I couldn\'t make myself.', to: 'go' },
      wren: { who: 'Corin', text: 'No further for me. That door knows what I am. And you said she was alive. I would like to see that before the light goes.', to: 'go' },
      go: { who: 'Corin', text: 'You did come back. I\'ll tell the others that, if they can still hear me.', do: [{ set: 'corin_left' }] },
    },
  },
  corin_after: {
    start: [{ if: [{ flag: 'wren_freed' }], node: 'a' }, { node: 'b' }],
    nodes: {
      a: { who: 'Corin', text: 'She has got tall. Did you see how tall she\'s got? I keep forgetting things, but I haven\'t forgotten that.' },
      b: { who: 'Corin', text: 'I went as far as our gate. I can hear her moving about in there. Will you go in first? I don\'t want to frighten her.' },
    },
  },

  // =========================================================================
  // SURVIVORS
  // =========================================================================
  wren_trapped: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'A burned roof beam lies across a cellar trapdoor. Something under the boards is tapping: three knocks, a pause, three knocks.', to: 'b' },
      b: { who: 'Voice', text: 'If you\'re one of them, I\'ve got a mallet. If you\'re not, I\'ve got a mallet and I\'m very thirsty.',
        choices: [
          { text: 'Lever the beam aside with the pry bar.', if: [{ item: 'tools' }], to: 'free', tag: 'Basic Tools' },
          { text: 'Rig the rope over a rafter and haul.', if: [{ item: 'rope' }], to: 'free', tag: 'Rope' },
          { text: 'Leave it for now.' },
        ] },
      free: { text: 'The beam rolls clear. A young woman climbs out, grey with ash, holding the mallet the whole time.', do: [{ set: 'wren_freed' }, { xp: 25 }, { decision: 'wren', text: 'You freed Wren Hale from beneath her father\'s workshop.' }], to: 'c' },
      c: { who: 'Wren', text: 'I come up for food and that beam came down behind me, two days ago. I know you. You held the mill race open. Everyone who got out got out because of you.', to: 'd' },
      d: { who: 'Wren', text: 'My da walks the chapel road. It isn\'t him. It is, though. He still puts his weight on his left leg. Take this. He made it for me. If anything in there is still listening, it\'ll know that.', do: [{ give: 'wooden_horse' }] },
    },
  },
  wren: {
    start: [{ if: [{ flag: 'corin_lost' }, { flag: 'told_wren' }], node: 'after' }, { if: [{ flag: 'corin_lost' }], node: 'lost' }, { if: [{ flag: 'corin_saved' }], node: 'saved' }, { node: 'a' }],
    nodes: {
      a: { who: 'Wren', text: 'He walks the chapel road, north of the square. Please don\'t just cut him down. He gets angrier if you hurt him. He always did.',
        choices: [
          { text: '"What were the soldiers digging for?"', to: 'dig' },
          { text: '"Is there a way under the village?"', to: 'way' },
          { text: '"I\'ll find him."' },
        ] },
      dig: { who: 'Wren', text: 'They asked about old stones. Black ones. The priest had four of them round his altar and he went white when they asked. He said they had an order to them, like a rhyme.', to: 'a' },
      way: { who: 'Wren', text: 'Da knew one. He\'d never say where. He\'d come home smelling of brandy and pitch and tell us he\'d been at evening prayers.', to: 'a' },
      saved: { who: 'Wren', text: 'He knew me. He called me by the wrong name first, my mother\'s, and then he knew me. However long it is. Thank you.' },
      lost: { who: 'Wren', text: 'I heard the hammer stop. Was it quick?',
        choices: [
          { text: '"He talked about you at the end."', to: 'told', do: [{ set: 'told_wren' }, { decision: 'wren_told', text: 'You told Wren that her father spoke of her.' }] },
          { text: '"I killed him. I could not reach him."', to: 'told2', do: [{ set: 'told_wren' }, { decision: 'wren_told', text: 'You told Wren the truth about how her father died.' }] },
        ] },
      told: { who: 'Wren', text: 'Did he. All right. Leave me the mallet and go on. I\'d like to sit here a while.' },
      told2: { who: 'Wren', text: 'At least you say it to my face. The King never did. Go and finish what you came for, so it was for something.' },
      after: { who: 'Wren', text: 'I\'m all right. I\'m going to dig him a proper place, up by the chapel. Go on.' },
    },
  },
  maren: {
    start: [{ if: [{ flag: 'chapter_complete' }], node: 'end' }, { if: [{ flag: 'maren_met' }, { notFlag: 'maren_heard' }, { known: 'mercy' }], node: 'mercy' }, { if: [{ flag: 'maren_met' }, { notFlag: 'maren_heard' }, { known: 'fear' }], node: 'fear' }, { if: [{ flag: 'maren_met' }, { notFlag: 'maren_heard' }, { known: 'deceit' }], node: 'deceit' }, { if: [{ flag: 'maren_met' }], node: 'hub' }, { node: 'a' }],
    nodes: {
      mercy: { who: 'Maren', text: 'I\'ve been hearing about you. Not from anybody. It\'s only that it\'s got quieter out there, and nobody was shouting when it did. Here. I was keeping this for somebody who\'d earned it.', do: [{ set: 'maren_heard' }, { give: 'potion' }], to: 'hub' },
      fear: { who: 'Maren', text: 'I saw them run from you, Sir Kael. I\'ll see to you, I see to everybody. But you\'ll leave those by the wall while you\'re in here, and you\'ll not raise your voice.', do: [{ set: 'maren_heard' }], to: 'hub' },
      deceit: { who: 'Maren', text: 'You\'ve a very easy way of telling people things. I\'ve been thinking over what you\'ve told me. So it\'s coin on the table first from now on, if it\'s all the same to you.', do: [{ set: 'maren_heard' }], to: 'hub' },
      a: { who: 'Maren', text: 'Shut the door, there\'s a draught. Oh. There isn\'t a door. I keep doing that.', do: [{ set: 'maren_met' }], to: 'b' },
      b: { who: 'Maren', text: 'Sir Kael. You look dreadful. You can stop standing like that, I\'m not going to scream. I stayed because somebody had to sit with the ones who couldn\'t walk. Then there weren\'t any, and I had got used to the chair.', to: 'hub' },
      hub: { who: 'Maren', text: 'What do you need?',
        choices: [
          { text: '"Why is the ash still warm?"', to: 'ash' },
          { text: '"What do you know about the dead?"', to: 'dead' },
          { text: 'Give her a food ration.', if: [{ item: 'ration' }, { notFlag: 'maren_fed' }], to: 'fed', do: [{ take: 'ration' }, { set: 'maren_fed' }, { give: 'potion' }, { decision: 'maren', text: 'You shared your food with Maren the healer.' }], tag: 'Food Ration' },
          { text: '"Who is buried by the chapel?"', if: [{ notFlag: 'names_known' }], to: 'graves', do: [{ set: 'names_asked' }] },
          { text: 'Show her the bobbin, the whistle and the ring.', if: [{ item: 'token_bobbin' }, { item: 'token_whistle' }, { item: 'token_band' }], to: 'names', do: [{ take: 'token_bobbin' }, { take: 'token_whistle' }, { take: 'token_band' }, { set: 'names_known' }], tag: 'Three keepsakes' },
          // One of these at a time. A liar pays first, and somebody who is known for mercy pays least.
          { text: '"Can you see to this wound?"', if: [{ flag: 'maren_fed' }, { notKnown: 'deceit' }], to: 'heal', do: [{ heal: 999 }] },
          { text: '"Can you see to this wound?"', if: [{ flag: 'maren_fed' }, { known: 'deceit' }, { gold: 6 }], to: 'heal', do: [{ gold: -6 }, { heal: 999 }], tag: '6 gold, paid first' },
          { text: '"May I buy a potion?"', if: [{ known: 'mercy' }, { gold: 8 }], to: 'sold', do: [{ gold: -8 }, { give: 'potion' }], tag: '8 gold' },
          { text: '"May I buy a potion?"', if: [{ notKnown: 'mercy' }, { notKnown: 'deceit' }, { gold: 14 }], to: 'sold', do: [{ gold: -14 }, { give: 'potion' }], tag: '14 gold' },
          { text: '"May I buy a potion?"', if: [{ known: 'deceit' }, { gold: 20 }], to: 'sold', do: [{ gold: -20 }, { give: 'potion' }], tag: '20 gold, paid first' },
          { text: '"Look after yourself, Maren."' },
        ] },
      graves: { who: 'Maren', text: 'Six, and the soldiers who dug didn\'t know a name between them. I couldn\'t look. If you find anything in the houses with a mark on it, anything small that somebody loved, bring it here. I delivered half this village. I\'ll know.', to: 'hub' },
      names: { who: 'Maren', text: 'Oh. Oh, that\'s Edda\'s. Edda Marsh, that had the little sister in the King\'s service. And Col Reeve, he never had that thing out of his mouth. And that\'s Anneke Voss, she made me read the inside at the wedding.', to: 'names2' },
      names2: { who: 'Maren', text: 'You keep them, no, put them on the graves. And say it out loud, would you? People ought to be told their names. Here. I tie one for every baby. I\'ve nobody to give this one to.', do: [{ give: 'healers_charm' }, { xp: 25 }], to: 'hub' },
      ash: { who: 'Maren', text: 'Months, and it still smokes. Fire doesn\'t do that. Put your palm on the ground by the chapel and tell me that heat is coming from above.', to: 'hub' },
      dead: { who: 'Maren', text: 'They aren\'t beasts. The butcher came by and tried to sell me a chop. They\'re people with somebody else\'s hand inside them. The King\'s lads are frightened of light. The dead aren\'t frightened, but it hurts them, and I think it helps.', to: 'hub' },
      fed: { who: 'Maren', text: 'Bread. Real bread. Here, take this, I\'ve nobody to dose with it. And come back if you\'re hurt. I\'ll patch you for as long as I\'ve got thread.', to: 'hub' },
      sold: { who: 'Maren', text: 'Comfrey, honey, and something I don\'t tell people about until afterwards. Mind the cork, it bites.', to: 'hub' },
      heal: { who: 'Maren', text: 'Hold still. Hold still. There. You were always a terrible patient.', to: 'hub' },
      end: { who: 'Maren', text: 'The ground\'s gone cold. First time since that night. What did you do down there? No, don\'t tell me. Sit. Eat something.', choices: [{ text: 'Let her see to your wounds.', do: [{ heal: 999 }] }, { text: '"Another time."' }] },
    },
  },
  brannoc: {
    start: [{ if: [{ flag: 'brannoc_helped' }], node: 'after' }, { if: [{ flag: 'brannoc_met' }], node: 'again' }, { node: 'a' }],
    nodes: {
      a: { text: 'A man in the King\'s red sits against the wall with one hand pressed to his side. He looks at the swords on your back, then at the door behind you, and gives up on the idea.', do: [{ set: 'brannoc_met' }], to: 'b' },
      b: { who: 'Brannoc', text: 'Sergeant Brannoc. Was. I dug the graves up at the chapel, so if you\'re here for revenge, you\'ll have to fill the last one in yourself.', to: 'hub' },
      again: { who: 'Brannoc', text: 'Still here. So am I, more or less.', to: 'hub' },
      hub: { who: 'Brannoc', text: 'Ask, if you\'re asking.',
        choices: [
          { text: '"Why did you desert?"', to: 'why' },
          { text: '"What does the King want here?"', to: 'king' },
          { text: 'Give him a healing potion.', if: [{ item: 'potion' }], to: 'help', do: [{ take: 'potion' }, { set: 'brannoc_helped' }, { xp: 20 }, { decision: 'brannoc', text: 'You spent a potion on Sergeant Brannoc, who had worn the King\'s colours.' }], tag: 'Healing Potion' },
          { text: '"I found a letter with your name on it."', if: [{ item: 'bee_letter' }], to: 'later' },
          { text: 'Leave him.' },
        ] },
      later: { who: 'Brannoc', text: 'Keep it for now. If it\'s bad news I haven\'t the blood for it, and if it\'s good news I\'d like to live to answer it. See to the hole in me first, if you\'re seeing to things.', to: 'hub' },
      why: { who: 'Brannoc', text: 'First night on guard, the hole started talking. It had my brother\'s voice. My brother\'s alive, he keeps bees. I put down my spear and one of my own lads put a knife in me for it.', to: 'hub' },
      king: { who: 'Brannoc', text: 'Your swords. And whatever they open. He sits up at night with maps of this place, very old ones, and there\'s no village on them. Just a door.', to: 'hub' },
      help: { who: 'Brannoc', text: 'You\'re a strange sort of traitor.',
        choices: [
          { text: '"Are there more of you?"', if: [{ notFlag: 'beat_kings_patrol' }, { notFlag: 'patrol_dismissed' }, { notKnown: 'fear' }], to: 'more' },
          { text: '"Are there more of you?"', if: [{ notFlag: 'beat_kings_patrol' }, { notFlag: 'patrol_dismissed' }, { known: 'fear' }], to: 'afraid' },
          { text: '"I met your two on the east street. They have gone home."', if: [{ flag: 'patrol_dismissed' }], to: 'gone' },
          { text: '"I met your two on the east street. They are dead."', if: [{ flag: 'beat_kings_patrol' }], to: 'dead' },
          { text: '"Rest while you can."' },
        ] },
      afraid: { who: 'Brannoc', text: 'Two, on the east street. I\'d whistle them off for you, but they won\'t come to it now. They\'ve seen what runs away from you. Frightened lads don\'t come out for a whistle. They hold on tighter.' },
      gone: { who: 'Brannoc', text: 'Have they? Both of them? Hob\'s mother will feed him until he can\'t stand up. I\'d have liked to see their faces. Well. The backs of their heads.' },
      dead: { who: 'Brannoc', text: 'Ah. No. No, you weren\'t to know. They were frightened, that\'s all it was, they were only ever frightened. Give me a while, would you?' },
      more: { who: 'Brannoc', text: ' Two of mine are still walking the east street, too scared to leave. I can whistle them off, and they\'d thank me for it. Or you can go through them. You\'d get whatever\'s in their purses.',
        choices: [
          { text: '"Whistle them off. Enough people have died here."', to: 'whistle', do: [{ set: 'patrol_dismissed' }, { decision: 'patrol', text: 'You let the King\'s patrol walk away.' }] },
          { text: '"Leave them to me."', to: 'fight', do: [{ decision: 'patrol', text: 'You chose to face the King\'s patrol yourself.' }] },
        ] },
      whistle: { who: 'Brannoc', text: 'Good. That\'s two mothers who\'ll never know to thank you.' },
      fight: { who: 'Brannoc', text: 'Your choice. The tall one drops his shoulder before he rushes. Block that and he\'s open.' },
      after: { who: 'Brannoc', text: 'I\'ll be on my feet by tomorrow. I thought I might fill in that last grave with something other than me.',
        choices: [
          { text: 'Give him his brother\'s letter.', if: [{ item: 'bee_letter' }, { notFlag: 'letter_given' }], to: 'letter', do: [{ take: 'bee_letter' }, { set: 'letter_given' }, { xp: 25 }, { decision: 'letter', text: 'You carried a letter to Sergeant Brannoc from the brother who keeps bees.' }], tag: 'Letter to a Sergeant' },
          { text: '"Are there more of you out there?"', if: [{ notFlag: 'beat_kings_patrol' }, { notFlag: 'patrol_dismissed' }, { notKnown: 'fear' }], to: 'more' },
          { text: '"Are there more of you out there?"', if: [{ notFlag: 'beat_kings_patrol' }, { notFlag: 'patrol_dismissed' }, { known: 'fear' }], to: 'afraid' },
          { text: '"Rest while you can."' },
        ] },
      letter: { who: 'Brannoc', text: 'That\'s Ewan\'s hand. That\'s... he\'s named a bee after Aunt Hild. Give me a minute. No, stay, I just need a minute.', to: 'letter2' },
      letter2: { who: 'Brannoc', text: 'There\'s a room with a window. Well. I won\'t be needing this there, so you have it. It says I was brave at the ford. You were there. You can decide.', do: [{ give: 'banner_ring' }] },
    },
  },

  // =========================================================================
  // ANCIENT PLACES
  // =========================================================================
  great_door: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'Two leaves of black stone. In each, a slot the shape of a blade: one beneath a sun, one beneath a moon. Worn letters run between them, and they arrange themselves into words as the swords come near.\n\n"NEITHER SHALL GUARD HERSELF."',
        choices: [
          { text: 'Set Solara beneath the sun, and Umbra beneath the moon.', to: 'wrong', do: [{ run: 'door_hurt' }] },
          { text: 'Set Solara beneath the moon, and Umbra beneath the sun.', to: 'right' },
          { text: 'Step back.' },
        ] },
      wrong: { text: 'The slots burn cold. The door throws you back a pace and settles again, like someone turning over in their sleep.', to: 'a' },
      right: { text: 'Each sword slides into the other\'s place. There is a sound like a held breath let go, and the stone begins to move.', do: [{ set: 'door_open' }] },
    },
  },
  prophecy: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'The altar is cut from a single block. Its writing has not faded at all. It has only been waiting for someone to stand in the right place.', to: 'b' },
      b: { who: 'Inscription', text: 'When the dark beneath the kingdom learned to call the dead by name, we made two blades, and gave each a soul to answer it. SOLARA, who keeps. UMBRA, who ends. Apart, they are only sharp.', to: 'c' },
      c: { who: 'Inscription', text: 'They will lie sleeping until one comes who has been cast out for a mercy. The knight betrayed shall carry both. Whether he is the answer to the dark, or its door...', to: 'd' },
      d: { text: 'The rest has been cut away. It was done with care, by someone with a chisel and plenty of time. The cuts are not old.', to: 'e' },
      e: { who: 'Solara', text: 'You heard us. You have been hearing us for weeks. There is a trial, Kael. It was not built to be kind.', to: 'f' },
      f: { who: 'Umbra', text: 'She means it might kill you. North, for her. South, for me. Then we shall see what you do with both hands.', do: [{ set: 'read_prophecy' }] },
    },
  },
  prophecy_again: {
    start: [{ if: [{ flag: 'trial_unity' }], node: 'b' }, { node: 'a' }],
    nodes: {
      a: { who: 'Inscription', text: 'SOLARA, who keeps. UMBRA, who ends. The knight betrayed shall carry both. Whether he is the answer to the dark, or its door...' },
      b: { text: 'You run a thumb along the chiselled gap. There is red wax in the corner of it, the kind used on royal seals.' },
    },
  },
  trial_light: {
    start: [{ node: 'a' }],
    nodes: {
      a: { who: 'Solara', text: 'You carried the light where it needed to go. Now something harder. It will strike you, and you cannot strike it back.', to: 'b' },
      b: { who: 'Solara', text: 'Take what is mine for a while. MENDING LIGHT, to close a wound. DAWN SHIELD, to turn a blow. Watch what it means to do, and be ready before it does it.' },
    },
  },
  trial_light_done: {
    start: [{ node: 'a' }],
    nodes: { a: { who: 'Solara', text: 'Everyone who ever failed here failed by attacking. You stood still and lived. Remember that you can.', to: 'b' }, b: { who: 'Umbra', text: 'Charming. Now come and break something.' } },
  },
  trial_shadow_intro: {
    start: [{ node: 'a' }],
    nodes: {
      a: { who: 'Umbra', text: 'Three stones. Break them all before the first one mends. One is across the gap.', to: 'b' },
      b: { who: 'Umbra', text: 'You cannot jump that far. So don\'t only jump. Borrow this: leap, then press Q, and be somewhere else.' },
    },
  },
  trial_shadow: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'The shadows of the three broken stones run together and stand up. It is wearing your shoulders. It has your scar.', to: 'b' },
      b: { who: 'Umbra', text: 'Every blow you wish you hadn\'t struck. Steel won\'t bother it. SHADOW STRIKE will. When it winds up to kill you, be elsewhere: that is what UMBRAL DASH is for.' },
    },
  },
  trial_shadow_done: {
    start: [{ if: [{ flag: 'corin_lost' }], node: 'lost' }, { node: 'a' }],
    nodes: {
      a: { who: 'Umbra', text: 'Good. You looked straight at it. Most people aim a little to one side.', to: 'b' },
      lost: { who: 'Umbra', text: 'Good. It had the cooper\'s blood on its hands, did you notice? You looked anyway.', to: 'b' },
      b: { who: 'Solara', text: 'One more. The east door. It has been standing there since before there were kings, so be polite.' },
    },
  },
  trial_unity: {
    start: [{ if: [{ flag: 'corin_saved' }], node: 'saved' }, { if: [{ flag: 'corin_lost' }], node: 'lost' }, { node: 'a' }],
    nodes: {
      saved: { who: 'The Guardian', text: 'BEARER. YOU MET ONE OF THE CALLED, AND CALLED HIM BACK. THAT IS NOT WHAT THE LAST BEARER DID.', to: 'a' },
      lost: { who: 'The Guardian', text: 'BEARER. YOU MET ONE OF THE CALLED, AND ENDED HIM. SO DID THE LAST BEARER. HE ALSO SAID THERE WAS NO OTHER WAY.', to: 'a' },
      a: { who: 'The Guardian', text: 'I WEAR TWO WARDS. SHADOW BREAKS THE SUN. DAWN BREAKS THE MOON. USE ONE SWORD AND YOU WILL DIE WITH THE OTHER IN YOUR HAND.', to: 'b' },
      b: { who: 'Solara', text: 'Her strike for the Sun Ward. My shield for the Moon, but only against Judgement.', to: 'c' }, c: { who: 'Umbra', text: 'Look at us, helping.' },
    },
  },
  trial_unity_yields: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'The Guardian lowers itself to one knee. It takes a long time. Dust that has not moved in centuries runs off its shoulders.', to: 'b' },
      b: { who: 'The Guardian', text: 'IT IS ENOUGH. THE FIRST GIFTS ARE YOURS. THE LAST IS NOT. THEY WILL NOT SHARE A SINGLE BLOW UNTIL THEY FORGIVE EACH OTHER.', to: 'd' },
      d: { who: 'The Guardian', text: 'GO UP. THE CALLED ARE WAKING FASTER THAN WE COUNTED. SOMEONE IS TEACHING THEM THE WAY OUT, BEARER, AND HE IS USING A KING\'S VOICE.' },
    },
  },
  trial_unity_done: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'The Guardian is gone. So is the plain steel in your hands. One blade holds the colour of early morning. The other holds no colour at all.', to: 'b' },
      b: { who: 'Umbra', text: 'All that time on its feet, waiting for somebody to beat it.', to: 'c' },
      c: { who: 'Solara', text: 'Waiting for somebody to take over. Be kind about it.' },
    },
  },
  ending: {
    start: [{ if: [{ flag: 'corin_saved' }], node: 'saved' }, { node: 'lost' }],
    nodes: {
      saved: { text: 'Evening over Harrowmere. The ash is cold for the first time in months. In the square a cooper sits on the lip of the well, turning his hands over, looking at both sides of them.', to: 'b' },
      lost: { text: 'Evening over Harrowmere. The ash is cold for the first time in months. On the chapel road somebody has laid a cooper\'s hammer across a square of clean cloth.', to: 'b' },
      b: { who: 'Umbra', text: 'He was right about the door, you know. That is what we are for. Opening things.', to: 'c' },
      c: { who: 'Solara', text: 'Or closing them. Look north, Kael.', to: 'd' },
      d: { text: 'Along the far ridge, where the King\'s road crosses the hills, there are lights. Hundreds of them, moving slowly, in good order. They are the colour of embers.', do: [{ set: 'chapter_complete' }] },
    },
  },
};
