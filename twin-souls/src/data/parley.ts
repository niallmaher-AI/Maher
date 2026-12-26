/**
 * What can be said to a patrol instead of fighting it. The conversation is called `parley_` and the patrol's id. A patrol with
 * no conversation here simply fights.
 *
 * Setting `talked_` and the patrol's id means that the words worked. If a conversation ends without it, the fight begins.
 * Each patrol can be moved by mercy, by fear or by a lie, and people hear about it (see data/reputation.ts).
 */
import type { Conversation } from './dialogue';

export const FIGHT = 'Draw both swords.';

export const PARLEY: Record<string, Conversation> = {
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
      fear: { who: 'Forsaken Soldier', text: 'It\'s Pell, sir. Sorry, sir. I\'m going, sir. Please don\'t write it down.',
        do: [{ set: 'talked_lone_soldier' }, { set: 'soldier_fear' }, { decision: 'soldier', text: 'You sent a dead soldier away in shame.' }] },
    },
  },
  parley_pass_nameless: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'They stop a spear\'s length away and wait. The nearer one puts its head on one side, like somebody at a door who has not quite caught what you said.', to: 'hub' },
      hub: { text: 'Neither of them speaks. They seem to be hoping that you will.',
        choices: [
          { text: '"Say \'here\'. That is all you have to do. Say it, and you are."', if: [{ flag: 'roll_told' }], to: 'mercy', tag: 'What Kerrow told you' },
          { text: '"Your names are written down at the gate. Go and ask for them."', to: 'deceit' },
          { text: 'Draw both swords an inch, and let light and shadow fall on the snow.', to: 'fear' },
          { text: '"I will call you Harrow."', to: 'harrow' },
          { text: FIGHT },
        ] },
      harrow: { text: 'It tries the name on. You can see it trying. It turns the name over, finds nobody inside, and lowers its spear.' },
      mercy: { text: 'For a long while there is only the wind. Then the nearer one says it, in a voice like a gate that has not been opened for a hundred years. "Here." And the other, very quickly, as if it might be too late: "Here."', to: 'mercy2' },
      mercy2: { text: 'They stand the spears in the snow, side by side, and lie down next to them.',
        do: [{ set: 'talked_pass_nameless' }, { set: 'pass_mercy' }, { decision: 'pass', text: 'You taught two of the nameless dead to answer "here".' }] },
      deceit: { text: 'Both heads come up at once. They turn towards the fortress, and they hurry. You had not known that they could hurry.',
        do: [{ set: 'talked_pass_nameless' }, { set: 'pass_deceit' }, { decision: 'pass', text: 'You told two of the nameless dead that their names were waiting for them at the gate.' }] },
      fear: { text: 'They back away with their arms across their eyes, off the road and in among the rocks. One of them has left its spear behind. It does not come back for it.',
        do: [{ set: 'talked_pass_nameless' }, { set: 'pass_fear' }, { decision: 'pass', text: 'You drove two of the nameless dead off the road.' }] },
    },
  },
};
/** With this flag set, the dead of that patrol lie down where they are. Otherwise a patrol that has been talked round walks away. */
export const AT_REST: Record<string, string> = { field_forsaken: 'field_mercy', lone_soldier: 'soldier_mercy', pass_nameless: 'pass_mercy' };
