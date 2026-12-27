/**
 * What can be said to a patrol instead of fighting it. The conversation is called `parley_` and the patrol's id. A patrol with
 * no conversation here simply fights.
 *
 * Setting `talked_` and the patrol's id means that the words worked. If a conversation ends without it, the fight begins.
 * Each patrol can be moved by mercy, by fear or by a lie, and people hear about it (see data/reputation.ts).
 */
import type { Conversation } from './dialogue';
import { CITY_PARLEY } from './cityTalk';
import { ARCHIVE_AT_REST, ARCHIVE_PARLEY } from './archiveTalk';
import { MOOR_AT_REST, MOOR_PARLEY } from './moorTalk';
import { FALLEN_AT_REST, FALLEN_PARLEY } from './fallenTalk';
import { LAST_AT_REST, LAST_PARLEY } from './lastTalk';
import { QUIET_AT_REST, QUIET_PARLEY } from './quietTalk';
import { CAMP_AT_REST, CAMP_PARLEY } from './campTalk';
import { UNDER_AT_REST, UNDER_PARLEY } from './underTalk';
import { VISIT_AT_REST, VISIT_PARLEY } from './visits';

export const FIGHT = 'Draw both swords.';

export const PARLEY: Record<string, Conversation> = {
  ...CITY_PARLEY,
  ...UNDER_PARLEY,
  ...VISIT_PARLEY,
  ...CAMP_PARLEY, ...ARCHIVE_PARLEY, ...MOOR_PARLEY, ...QUIET_PARLEY, ...FALLEN_PARLEY, ...LAST_PARLEY,
  parley_kings_patrol: {
    start: [{ node: 'a' }],
    nodes: {
      a: { who: 'King\'s Soldier', text: 'Stop there! Hands off those swords! Oh, saints. He\'s stopped. Hob, he\'s actually stopped, what do we do now?', to: 'hub' },
      hub: { text: 'Two men in the King\'s red. The spare hand of the shorter one is holding on to the other\'s sleeve.',
        choices: [
          { text: '"Sergeant Brannoc is alive. He would tell you to go home."', if: [{ flag: 'brannoc_met' }], to: 'mercy', tag: 'You met Brannoc' },
          { text: 'Hold up the King\'s dispatch. "Read the seal. You are relieved."', if: [{ item: 'dispatch' }], to: 'deceit', tag: 'King\'s Dispatch' },
          { text: 'Let both swords ring in their scabbards. "Run."', if: [{ flag: 'swords_stirred' }], to: 'fear', tag: 'The swords are awake' },
          { text: '"Stand aside, and nobody is hurt."', to: 'aside' },
          { text: FIGHT },
        ] },
      aside: { who: 'King\'s Soldier', text: 'Can\'t, sir. He\'d hang us both. Unless there was somebody to say we could. The sergeant, or a bit of paper with a seal on. Is there?', to: 'hub' },
      mercy: { who: 'King\'s Soldier', text: 'Alive? They told us he\'d turned, and then they told us he was dead, and then they told us not to ask. Home. I\'ve got a home. Come on, Hob. We never saw you, Sir Kael.',
        do: [{ set: 'talked_kings_patrol' }, { set: 'patrol_dismissed' }, { decision: 'patrol', text: 'You told the King\'s patrol that their sergeant was alive, and they went home.' }] },
      deceit: { who: 'King\'s Soldier', text: 'What\'s it say? I can\'t read. Can you read? It\'s got the black wax on, look. Relieved! We\'re relieved, Hob! Quick, before it says something else.',
        do: [{ set: 'talked_kings_patrol' }, { set: 'kings_deceit' }, { set: 'patrol_dismissed' }, { decision: 'patrol', text: 'You told the King\'s patrol that they had been relieved. They had not.' }] },
      fear: { text: 'The sound goes through the street like a finger round the rim of a glass. One of them is already running. The other tries to say something brave, and finds that he has dropped his sword.',
        do: [{ set: 'talked_kings_patrol' }, { set: 'kings_fear' }, { set: 'patrol_dismissed' }, { decision: 'patrol', text: 'You frightened the King\'s patrol out of Harrowmere.' }] },
    },
  },
  parley_field_forsaken: {
    start: [{ node: 'a' }],
    nodes: {
      a: { who: 'Forsaken Villager', text: 'Is it harvest? Is it time to come in? Nobody rang. We\'ve been out here such a while, and nobody rang.', to: 'hub' },
      hub: { text: 'Two of them, in aprons, with their hands held out. They are blocking the way without seeming to know it.',
        choices: [
          { text: '"It is all in. You did well. You can stop now."', to: 'mercy' },
          { text: '"Your children are waiting for you at the chapel."', to: 'deceit' },
          { text: 'Draw Solara a hand\'s width, and let her light fall on them.', if: [{ flag: 'swords_stirred' }], to: 'fear', tag: 'The swords are awake' },
          { text: '"Get back, or you will burn."', to: 'burn' },
          { text: FIGHT },
        ] },
      burn: { who: 'Forsaken Villager', text: 'Burn? We did burn. We did that. We did that already.' },
      mercy: { who: 'Forsaken Villager', text: 'All in? All of it? Oh, that\'s good. That\'s good. My back\'s been dreadful.', to: 'mercy2' },
      mercy2: { text: 'They sit down where they are, the way people do at the end of a long day. Then they lie down.',
        do: [{ set: 'talked_field_forsaken' }, { set: 'field_mercy' }, { decision: 'field', text: 'You told two of the dead that the harvest was in, and they rested.' }] },
      deceit: { who: 'Forsaken Villager', text: 'At the chapel! In this cold? They\'ll want their coats. We\'ve got to find their coats.',
        do: [{ set: 'talked_field_forsaken' }, { set: 'field_deceit' }, { decision: 'field', text: 'You sent two of the dead to look for children who were not there.' }] },
      fear: { text: 'They do not scream. They put their aprons up over their faces and go stumbling away across the furrows, holding on to one another.',
        do: [{ set: 'talked_field_forsaken' }, { set: 'field_fear' }, { decision: 'field', text: 'You drove two of the dead off their own field with Solara\'s light.' }] },
    },
  },
  parley_lone_soldier: {
    start: [{ node: 'a' }],
    nodes: {
      a: { who: 'Forsaken Soldier', text: 'Sir Kael. Ninth Banner. Forming up, sir. There\'s only me. I\'ve formed up as best I can.', to: 'hub' },
      hub: { text: 'He is standing to attention. It is not a very good attention, because of the leg.',
        choices: [
          { text: '"Stand easy, soldier. The watch is over. You are dismissed."', to: 'mercy' },
          { text: '"The Banner is mustering at the south gate. Join them."', to: 'deceit' },
          { text: '"You broke ranks. Get out of my sight before I remember your name."', to: 'fear' },
          { text: '"I am not your captain any more."', to: 'captain' },
          { text: FIGHT },
        ] },
      captain: { who: 'Forsaken Soldier', text: 'No. No, that\'s right. You left. You said no, and you left, and then it was only us there to say yes.' },
      mercy: { who: 'Forsaken Soldier', text: 'Dismissed. Yes, sir. Thank you, sir. I didn\'t like to go until somebody said.', to: 'mercy2' },
      mercy2: { text: 'He salutes, and gets it right this time. Then there is nothing holding him up.',
        do: [{ set: 'talked_lone_soldier' }, { set: 'soldier_mercy' }, { decision: 'soldier', text: 'You dismissed a dead soldier of the Ninth Banner from his last watch.' }] },
      deceit: { who: 'Forsaken Soldier', text: 'All of them? They came back for me? South gate. At the double, sir.',
        do: [{ set: 'talked_lone_soldier' }, { set: 'soldier_deceit' }, { decision: 'soldier', text: 'You sent a dead soldier to join a banner that was not there.' }] },
      fear: { who: 'Forsaken Soldier', text: 'It\'s Oddy, sir. Sorry, sir. I\'m going, sir. Please don\'t write it down.',
        do: [{ set: 'talked_lone_soldier' }, { set: 'soldier_fear' }, { decision: 'soldier', text: 'You sent a dead soldier away in shame.' }] },
    },
  },
  parley_road_soldiers: {
    start: [{ node: 'a' }],
    nodes: {
      a: { who: 'Forsaken Soldier', text: 'Sir Kael? We\'ve to bring you back, sir. It was an order. We\'ve been bringing you back ever such a long time.', to: 'hub' },
      hub: { text: 'Ninth Banner, both of them, with the snow lying unmelted on their shoulders. One has a hand half out, as if to take you by the elbow.',
        choices: [
          { text: '"You have found me. The order is carried out. Stand down."', to: 'mercy' },
          { text: '"Kael? He went south, a week ago. You have passed him."', to: 'deceit' },
          { text: 'Draw both swords an inch, and let them hear what is in there.', to: 'fear' },
          { text: '"Who gave you the order?"', to: 'who' },
          { text: '"I am not coming back."', to: 'no' },
          { text: FIGHT },
        ] },
      who: { who: 'Forsaken Soldier', text: 'It was, he was. He had a desk. I remember the desk. Is it important, sir? We only ever wanted to be able to say that we\'d done it.', to: 'hub' },
      no: { who: 'Forsaken Soldier', text: 'Oh. Then it\'s got to be the other way, sir. I\'m sorry. There was another way written underneath.' },
      mercy: { who: 'Forsaken Soldier', text: 'Carried out. Did you hear that? We did it. We found him, and it\'s carried out.', to: 'mercy2' },
      mercy2: { text: 'They shake hands on it, rather formally. Then they sit down with their backs against the rock, out of the wind, and do not get up again.',
        do: [{ set: 'talked_road_soldiers' }, { set: 'road_mercy' }, { decision: 'road', text: 'You let two dead soldiers of the Ninth carry out their last order.' }] },
      deceit: { who: 'Forsaken Soldier', text: 'South! We\'ve come too far, then. I said we had. Sorry to have troubled you, sir. You\'ve a look of him.',
        do: [{ set: 'talked_road_soldiers' }, { set: 'road_deceit' }, { decision: 'road', text: 'You told two dead soldiers that you were not the man they were looking for, and sent them back down the road.' }] },
      fear: { text: 'They hear it. You can see them hear it. They go back down the road without turning round, one step and then another, still holding on to each other\'s belts so as not to be the one who is left.',
        do: [{ set: 'talked_road_soldiers' }, { set: 'road_fear' }, { decision: 'road', text: 'You frightened two dead soldiers of the Ninth back down the mountain.' }] },
    },
  },
};
/** With this flag set, the dead of that patrol lie down where they are. Otherwise a patrol that has been talked round walks away. */
export const AT_REST: Record<string, string> = { field_forsaken: 'field_mercy', lone_soldier: 'soldier_mercy', road_soldiers: 'road_mercy', c_lantern: 'lantern_mercy', c_square: 'square_mercy', ...UNDER_AT_REST, ...VISIT_AT_REST, ...CAMP_AT_REST, ...ARCHIVE_AT_REST, ...MOOR_AT_REST, ...QUIET_AT_REST, ...FALLEN_AT_REST, ...LAST_AT_REST };
