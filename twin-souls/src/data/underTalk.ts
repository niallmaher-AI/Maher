/**
 * Every conversation in Chapter Four. All of it is invented for this chapter. The places and the quest are in under.ts, and
 * the order of the great scenes is in story/UnderFinale.ts.
 */
import type { Conversation } from './dialogue';

const FIGHT = 'Draw both swords.';

export const UNDER_PARLEY: Record<string, Conversation> = {
  parley_u_queue: {
    start: [{ node: 'a' }],
    nodes: {
      a: { who: 'One of the Counted', text: 'Are you the man with the list? Only we\'ve been stood here since supper, and my wife\'s feet are bad.', to: 'hub' },
      hub: { text: 'Two of them, in clothes that nobody has worn for eight hundred years. They are standing in a queue. There is nobody in front of them.',
        choices: [
          { text: '"I am. You are both on it. That is everybody. You can go in."', to: 'mercy' },
          { text: '"The queue is on the other side of the square now."', to: 'deceit' },
          { text: 'Put Solara\'s light in their eyes. "There is no list."', to: 'fear' },
          { text: '"Who counts you?"', to: 'who' },
          { text: FIGHT },
        ] },
      who: { who: 'One of the Counted', text: 'Himself. Every night. He\'s ever so good, he knows all our names. It\'s only that he can\'t sleep if it comes out one short. So we don\'t like to be the one.', to: 'hub' },
      mercy: { who: 'One of the Counted', text: 'Both? Oh, that\'s nice. That\'s nice, isn\'t it? We needn\'t have worried.', to: 'mercy2' },
      mercy2: { text: 'They go in at the nearest door, and he holds it for her. You hear a chair being pulled out. After that you do not hear anything.', do: [{ set: 'talked_u_queue' }, { set: 'queue_mercy' }, { decision: 'queue', text: 'You told two people who had queued for eight hundred years that they had both been counted.' }] },
      deceit: { who: 'One of the Counted', text: 'The other side! Well, they might have put up a notice. Come on, my love. No, lean on me.', do: [{ set: 'talked_u_queue' }, { set: 'queue_deceit' }, { decision: 'queue', text: 'You sent two of the Counted to stand in a different queue.' }] },
      fear: { text: 'They do not run. They have never been told that they could. They walk away from the light, very fast, holding hands, looking for somebody to report it to.', do: [{ set: 'talked_u_queue' }, { set: 'queue_fear' }, { decision: 'queue', text: 'You told two of the Counted that there was no list, and frightened them into the dark.' }] },
    },
  },
  parley_u_square: {
    start: [{ node: 'a' }],
    nodes: {
      a: { who: 'Tally-Guard', text: 'Stand and be counted. Name, street, and who\'s expecting you.', to: 'hub' },
      hub: { text: 'Bronze to the knee, and a knotted cord at each belt. One of them has a knot half tied, and is waiting to pull it tight.',
        choices: [
          { text: '"Kael. No street. Nobody is expecting me. And the count is finished, soldier. You may put down the cord."', to: 'mercy' },
          { text: '"I am one of the ones you have already done."', to: 'deceit' },
          { text: '"Put me on that cord and I will cut it, and everybody on it."', to: 'fear' },
          { text: '"What happens if it comes out wrong?"', to: 'wrong' },
          { text: FIGHT },
        ] },
      wrong: { who: 'Tally-Guard', text: 'It came out two short, once. Two! His own, and all. He\'s not been right since. We do it again every night, in case we missed them.', to: 'hub', do: [{ set: 'heard_two_short' }] },
      mercy: { who: 'Tally-Guard', text: 'Finished? What did it come to?', to: 'mercy2' },
      mercy2: { text: '"Everybody," you say. They look at each other. The older one undoes the last knot, and then the one before it, and is still undoing them when the cord slips through his fingers and he does not pick it up.', do: [{ set: 'talked_u_square' }, { set: 'oldsquare_mercy' }, { decision: 'oldsquare', text: 'You told the Tally-Guard that the count was finished, and they put down the cord.' }] },
      deceit: { who: 'Tally-Guard', text: 'Already? Did we? Then that\'s one over. That\'s one over, Hal. Back to the top of the street.', do: [{ set: 'talked_u_square' }, { set: 'oldsquare_deceit' }, { decision: 'oldsquare', text: 'You told the Tally-Guard that they had counted you already, and they went back to the beginning.' }] },
      fear: { text: 'The hand with the knot in it begins to shake. They have carried that cord for eight hundred years, and nobody has ever said what they were afraid of out loud.', do: [{ set: 'talked_u_square' }, { set: 'oldsquare_fear' }, { decision: 'oldsquare', text: 'You threatened to cut the cord of the Tally-Guard, and they ran to hide it.' }] },
    },
  },
  parley_u_servants: {
    start: [{ node: 'a' }],
    nodes: {
      a: { who: 'One of the Counted', text: 'Ssh. You\'ll have to find a place on the end. He calls the kitchens first, and then the stables.', to: 'hub' },
      hub: { text: 'A guard with a lantern, and two maids sitting up in their niches with their hands in their laps. All round the hall, in rows to the roof, the rest are lying down.',
        choices: [
          { text: '"He is not going to call tonight. You may as well sleep in."', to: 'mercy' },
          { text: '"He has called. He called the stables, and you missed it."', to: 'deceit' },
          { text: 'Draw Umbra, and let the lantern go out.', to: 'fear' },
          { text: '"Did none of you want to leave?"', to: 'leave' },
          { text: FIGHT },
        ] },
      leave: { who: 'One of the Counted', text: 'Leave? He\'d have been that upset. He came down himself, and tucked in the little ones. He was crying. You couldn\'t have, sir. Nobody could.', to: 'hub' },
      mercy: { who: 'One of the Counted', text: 'Not tonight? Truly? I haven\'t had a lie-in since I was nine.', to: 'mercy2' },
      mercy2: { text: 'They lie down. The guard goes along the row and pulls up a blanket here and there, and then sits on the floor with the lantern between his feet, and lets it burn out.', do: [{ set: 'talked_u_servants' }, { set: 'servants_mercy' }, { decision: 'servants', text: 'You told the servants of the older city that they might sleep in.' }] },
      deceit: { who: 'One of the Counted', text: 'Missed it! Oh, he\'ll be beside himself. Get up, Dot. Get up. We\'ll say we were ill.', do: [{ set: 'talked_u_servants' }, { set: 'servants_deceit' }, { decision: 'servants', text: 'You told the servants of the older city that they had missed the call.' }] },
      fear: { text: 'In the dark there is a rustling, all the way up to the roof, as several hundred people pull their blankets over their heads.', do: [{ set: 'talked_u_servants' }, { set: 'servants_fear' }, { decision: 'servants', text: 'You put out the light in the servants\' hall.' }] },
    },
  },
};
export const UNDER_AT_REST: Record<string, string> = { u_square: 'oldsquare_mercy', u_servants: 'servants_mercy' };

export const UNDER_DIALOGUE: Record<string, Conversation> = {
  // --- Coming down -----------------------------------------------------------------
  under_opening: {
    start: [{ if: [{ flag: 'cat_with' }], node: 'cat' }, { if: [{ flag: 'boy_below' }], node: 'boy' }, { node: 'a' }],
    nodes: {
      cat: { text: 'Three hundred and eleven steps. {cat} has come down every one of them ahead of you, tail like a bottle-brush, stopping at each turn to make sure that you are still behind.', to: 'b' },
      boy: { text: 'Three hundred and eleven steps. You have the wooden sword in your belt. It is much too short, and you keep putting your hand on it.', to: 'b' },
      a: { text: 'Three hundred and eleven steps. Your mother\'s voice stopped at the hundredth. You have been listening for it ever since, and you are ashamed of that.', to: 'b' },
      b: { text: 'You had expected a cave, or a tomb. It is a street. There are lamps, and front doors, and somebody\'s washing. It is quite dry, and it is as warm as a kitchen.', to: 'c' },
      c: { who: 'Solara', text: 'This is under Ostrey? This is a better street than any of the ones on top.', to: 'd' },
      d: { who: 'Umbra', text: 'They built the new one over it so as not to have to look at it. That is what one does with a thing like this.', to: 'e' },
      e: { who: 'Solara', text: 'How do you know that?', to: 'f' },
      f: { who: 'Umbra', text: 'I have not the least idea.', to: 'g' },
      g: { text: 'Then there are footsteps on the stair behind you: one person, not hurrying, and swearing under her breath at every turn.', do: [{ run: 'idony_comes' }], to: 'h' },
      h: { who: 'Dame Idony', text: 'Three hundred and eleven. I counted, so as not to think. Do not look like that. I have already lost you once by reading something out. I am not going to lose you by sitting on a bucket.', to: 'i' },
      i: { text: '"And the sleepers?" you say.', to: 'j' },
      j: { who: 'Dame Idony', text: 'The baker is up. He has found out how long he was asleep, and he is too angry to lie down again. He is making them all walk round the square. They do not need me.', choices: [
        { text: '"Then I should be glad of you."', to: 'with', tag: 'Idony will fight beside you' },
        { text: '"Somebody has to keep this stair open. I want it to be you."', to: 'stay', tag: 'You will go on alone. You can change your mind here.' },
      ] },
      with: { who: 'Dame Idony', text: 'Good. I have a shield, and eleven yards of bandage. You go in front. You always did, and I always had to pick up what fell off.', do: [{ set: 'with_idony' }, { set: 'u_opened' }, { decision: 'idony_with', text: 'You let Idony Marsh go down into the dark with you.' }] },
      stay: { who: 'Dame Idony', text: 'That is either sensible or kind, and I notice that you do not say which. Very well. I shall be here. If you want me, come and say so. I shan\'t be asked twice.', do: [{ set: 'u_opened' }, { decision: 'idony_with', text: 'You asked Idony Marsh to keep the stair, and went on alone.' }] },
    },
  },
  idony_under: {
    start: [{ if: [{ flag: 'with_idony' }], node: 'with' }, { if: [{ flag: 'chapter_four_complete' }], node: 'after' }, { node: 'wait' }],
    nodes: {
      wait: { who: 'Dame Idony', text: 'Nothing has come up, and nothing has gone down. I have been reading the wall. I do not care for the third line.', choices: [
        { text: '"I was wrong. Come with me."', to: 'come', tag: 'Idony will fight beside you' }, { text: '"May I ask you about Harrowmere?"', if: [{ notFlag: 'edda_told' }], to: 'edda' }, { text: '"Keep the stair."' }] },
      come: { who: 'Dame Idony', text: 'I said that I shouldn\'t be asked twice. You will observe that I already have my gloves on.', do: [{ set: 'with_idony' }] },
      with: { who: 'Dame Idony', text: 'I am here. What is it?', choices: [
        { text: '"What do you make of all this?"', to: 'think' }, { text: '"May I ask you about Harrowmere?"', if: [{ notFlag: 'edda_told' }], to: 'edda' },
        { text: '"What did the letter say, if you had been asked?"', if: [{ flag: 'u_choice' }], to: 'letter' }, { text: '"Go back and keep the stair for me."', to: 'back', tag: 'Idony will wait at the foot of the stair' }, { text: '"Nothing. I only wanted to be sure."', to: 'sure' }] },
      sure: { who: 'Dame Idony', text: 'So did I. Go on.' },
      think: { who: 'Dame Idony', text: 'I think that somebody loved this place so much that he would not let it stop. I nursed forty people for a week and I know exactly how it begins. You sit there at four in the morning and you think: just let me keep them. That is all. That is the whole of it.' },
      edda: { who: 'Dame Idony', text: 'You had better. I have been waiting for you to work it out. Edda was my sister. Edda Marsh, the lacemaker, at the end of the lane. She was nine years older, and she thought that swords were for people who could not sew.', to: 'edda2' },
      edda2: { who: 'Dame Idony', text: 'When I stood up in that court and read out that you had refused to empty Harrowmere, I was reading out that you had refused to kill my sister. That is why I wanted you to look at me. And then they sent somebody else, and he did not refuse.', choices: [
        { text: '"I found her bobbin in the ashes. It was still wound."', if: [{ flag: 'names_known' }], to: 'bobbin', tag: 'You carried it back to Maren' }, { text: '"I should have been there."', to: 'there' }, { text: 'Say nothing, and stand beside her for a moment.', to: 'quiet' }] },
      bobbin: { who: 'Dame Idony', text: 'It would be. She never left a thing half done in her life. Where is it now? No. Leave it where it is. Maren will have put it somewhere sensible.', to: 'eddaEnd' },
      there: { who: 'Dame Idony', text: 'You were in a cell, because I had put you there. Let us not have a competition. I should win it.', to: 'eddaEnd' },
      quiet: { text: 'She lets you. She smells of soap and lamp oil. After a while she gives you a push with her shoulder, the way that she used to when an officer was coming.', to: 'eddaEnd' },
      eddaEnd: { who: 'Dame Idony', text: 'She would have hated this street. Not a clean window in it.', do: [{ set: 'edda_told' }, { xp: 25 }] },
      letter: { who: 'Dame Idony', text: 'I read things out. It is what I am known for. I read out what I was given, word for word, and it was true, and look what it did. I am the last person whom you should ask. But I am glad that you did not decide it quickly.' },
      back: { who: 'Dame Idony', text: 'As you like. Shout, if you want me. It echoes beautifully.', do: [{ set: 'with_idony', to: false }] },
      after: { who: 'Dame Idony', text: 'I heard it. I should think that they heard it in the next kingdom. We ought to get up to the air, Kael. If the graves are opening, there are people sleeping beside them.', choices: [{ text: '"Come with me."', to: 'come' }, { text: '"In a moment."' }] },
    },
  },

  // --- Nan ------------------------------------------------------------------------------
  nan: {
    start: [{ if: [{ notFlag: 'nan_met' }], node: 'a' }, { if: [{ flag: 'nan_settled' }], node: 'done' }, { if: [{ flag: 'u_choice' }], node: 'answer' }, { node: 'hub' }],
    nodes: {
      a: { text: 'It was a chapel once. Somebody has moved a kitchen into it. A very old woman is rocking an empty cradle with one foot, and singing to it, and darning. She has been dead for a long time, and it does not seem to have got in her way.', to: 'b' },
      b: { who: 'Nan', text: 'No blades by the fire. I don\'t care who you are. There\'s a hook on the outside of the door, and they can hang on that and mind their manners.', to: 'c' },
      c: { text: 'You find that you have done it before you have thought about it. The door is thick. For the first time since the hills above Harrowmere there is nobody in your head but you.', to: 'd' },
      d: { who: 'Nan', text: 'That\'s better. Sit down. You\'ve been listening to him, haven\'t you? You\'ve the look. He does voices. He always did, they used to scream with laughing. He\'ll do anybody, if he thinks that it will fetch you in.', choices: [
        { text: '"Who is he?"', to: 'he' }, { text: '"Who are you?"', to: 'who' }] },
      who: { who: 'Nan', text: 'I\'m Nan. I had the bringing up of the twins. He\'s told everybody to stop where they are for ever, and I said that I would stop when I was asked nicely. So I just get on.', to: 'he' },
      he: { who: 'Nan', text: 'Him. The King. The first one, there wasn\'t a kingdom till he said so. He was a lovely man. I want you to know that, because you\'ll hear otherwise. But he couldn\'t lose anybody. He\'d go round at night with a lamp, counting us. And then the old groom died, and he went down to that hole in the rock and shouted into it until something answered.', to: 'he2' },
      he2: { who: 'Nan', text: 'He asked that nobody who served him should ever leave him. And it said yes. That\'s all. Nobody was wicked. It just said yes.', to: 'twins' },
      twins: { who: 'Nan', text: 'It was the children who stopped it. Seventeen, they were. Sunny and Moth, I called them, never mind what they were christened. They went down there and shut the door on him, with him on the other side of it, and they never came home.', to: 'twins2' },
      twins2: { text: 'She bites off the thread.', to: 'twins3' },
      twins3: { who: 'Nan', text: 'I kept their things. But then I moved in here, and somebody put it all on the shelf anyhow, and I can\'t get in at the door now that the lamps have gone wrong. I should like it put right. Each on its own bed. They\'ll want it right, when they come in.', do: [{ set: 'nan_met' }], to: 'hub' },
      hub: { who: 'Nan', text: 'What do you want to know, my duck? I\'ve only the one sock left to do.', choices: [
        { text: '"Tell me about Sunny."', to: 'sunny' }, { text: '"Tell me about Moth."', to: 'moth' }, { text: '"How do I light the lamps?"', if: [{ notFlag: 'lamps_done' }], to: 'lamps' },
        { text: '"Whose is the boy?"', if: [{ flag: 'boy_below' }, { notFlag: 'boy_home' }], to: 'boy' }, { text: '"What became of them?"', to: 'became' }, { text: '"I will see to it."' }] },
      sunny: { who: 'Nan', text: 'The elder, by the time that it takes to boil an egg. Up before the birds. And she counted. She got that from him. Everybody who left the house, she had a button off them, to remember them by, and she\'d tip them out on the bed and count them. She said that somebody should.', to: 'hub', do: [{ set: 'clue_jar' }] },
      moth: { who: 'Nan', text: 'Sharp! She\'d take the skin off you. And then you\'d find that she\'d been up half the night mending something of yours, and if you thanked her she would say that it was the mice. Lovely little stitches. She\'d a hare that she must have sewn up forty times. She would never say that she minded about it.', to: 'hub', do: [{ set: 'clue_hare' }] },
      lamps: { who: 'Nan', text: 'Bless you, I don\'t know. There were five, and they shared the oil. The lad used to say that you should never turn the same one twice.', to: 'hub' },
      boy: { who: 'Nan', text: 'He came down the stair with his eyes shut and thirty-nine others behind him. I got hold of his collar. I\'ve told him every story I know, and I have had to start making them up, because if he lies down he won\'t get up again. He\'d better go home.', to: 'hub', do: [{ set: 'boy_found' }] },
      became: { who: 'Nan', text: 'The smith knew. He came up from there by himself, with two long bundles, and he couldn\'t look at me. I didn\'t ask him. You\'d think that I would have. I\'ve had a good long time to wish it.', to: 'hub' },
      answer: { text: 'The needle has stopped. She does not look at you. She looks at the door, on the other side of which there are two swords on a hook.', to: 'answer2' },
      answer2: { who: 'Nan', text: 'You\'ve been in the room. You\'ve put it straight, I heard the shutter go. So you\'ll have read whatever they left. I\'d like to know if they\'re coming home. You needn\'t dress it up.', choices: [
        { text: 'Go and fetch the swords, and lay them across her knees.', if: [{ flag: 'u_choice', is: 'told' }], to: 'home', tag: 'You told them who they were' },
        { text: '"They are nearer than you think. They are together, and they are not unhappy."', to: 'near' },
        { text: '"No, Nan. They are not coming home."', to: 'no' },
        { text: '"I do not know yet."' }] },
      home: { text: 'No blades by the fire. She looks at them for a long time. She puts out one finger, and touches the end of one hilt, and then the other.', to: 'home2' },
      home2: { who: 'Umbra', text: 'It was the mice.', to: 'home3' },
      home3: { text: 'She laughs. It is a very young noise. She laughs until she has to put down the darning, and Solara\'s light comes up, slowly, until the whole of the old chapel is as bright as a morning.', to: 'home4' },
      home4: { who: 'Solara', text: 'A hundred and forty-three, Nan. You were the last one. I never got to tell you.', to: 'home5' },
      home5: { who: 'Nan', text: 'Well. There. I only wanted to see you in. You\'ve got big.', do: [{ set: 'nan_settled' }, { set: 'nan_reunion' }, { give: 'button_143' }, { xp: 60 }, { decision: 'nan', text: 'You laid the two swords across their old nurse\'s knees.' }] },
      near: { who: 'Nan', text: 'Together. That\'s the main thing. They fought like cats, you know, but you couldn\'t get a knife between them. Not unhappy. No. You\'ve a nice way of saying a thing, and I shan\'t ask you what you\'ve left out.', do: [{ set: 'nan_settled' }, { xp: 40 }, { decision: 'nan', text: 'You told Nan that the children were together, and not unhappy.' }] },
      no: { who: 'Nan', text: 'No. No, I didn\'t think so. Thank you. You\'d be surprised how many people have sat there and told me that it was late. I\'ll just finish this.', do: [{ set: 'nan_settled' }, { xp: 40 }, { decision: 'nan', text: 'You told Nan the truth: that the children were not coming home.' }] },
      done: { who: 'Nan', text: 'You\'re letting the warm out, my duck. In or out.' },
    },
  },
  boy: {
    start: [{ node: 'a' }],
    nodes: {
      a: { who: 'The boy', text: 'I\'m not asleep. I\'m resting one eye at a time. Is that my sword?', to: 'b', do: [{ set: 'boy_found' }] },
      b: { text: 'It is a little scratched. You give it to him hilt first, as you would to anybody. He takes it, and stands up straight, and goes red.', to: 'c' },
      c: { who: 'The boy', text: 'It did my mum\'s voice. It said that I should call you, and I said I didn\'t want to, and it said to say please. I\'m sorry. I did say please.', choices: [
        { text: '"You did well. I need somebody to go up and tell them that we are all right. It is three hundred and eleven steps. Can you count that high?"', to: 'count' },
        { text: '"It has done my mother, too. I nearly went. There is no shame in it."', to: 'same' },
        { text: '"Go home."', to: 'home' }] },
      same: { who: 'The boy', text: 'You nearly did? But you\'re old.', to: 'count' },
      count: { who: 'The boy', text: 'I can count to anything. You just keep going. Is it an order?', to: 'order' },
      order: { text: '"It is an order," you say. He salutes Nan, and you, and the cradle. Then you hear him on the street outside, getting quieter: one, two, three, four.', do: [{ set: 'boy_home' }, { xp: 50 }, { decision: 'boy', text: 'You found the boy with the wooden sword, and sent him home with a message to carry.' }] },
      home: { text: 'He looks at Nan, and Nan nods. At the door he turns round and says "Thank you for having me," because somebody once taught him to. Then he runs.', do: [{ set: 'boy_home' }, { xp: 50 }, { decision: 'boy', text: 'You found the boy with the wooden sword, and sent him home.' }] },
    },
  },

  // --- The children's house --------------------------------------------------------------------
  children_room: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'One room, and two beds. There is a sun painted over one, and a moon over the other. Somebody has drawn a line down the middle of the floor in chalk, and somebody else has rubbed out just enough of it to get to the window.', to: 'b' },
      b: { who: 'Solara', text: 'What a nice room.', to: 'c' },
      c: { who: 'Umbra', text: 'It is cold. Can we go?', to: 'd' },
      d: { text: 'It is not cold. On the shelf there are four things, in a row, that belong on the beds.', do: [{ set: 'room_seen' }] },
    },
  },
  toys_done: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'The last of them settles into a hollow in the blanket that is exactly its own shape. Between the beds a board lifts at one end, by itself, as a lid does when the spring is still good.', to: 'b' },
      b: { text: 'It is a letter. On the outside it says TO WHOEVER IS CARRYING US. And underneath: READ IT TO YOURSELF. DO NOT READ IT OUT.', to: 'c' },
      c: { text: 'You turn towards the window, and hold it where the light is, and do not move your lips.' },
    },
  },
  letter_choice: {
    start: [{ if: [{ flag: 'u_choice' }], node: 'again' }, { node: 'a' }],
    nodes: {
      again: { text: 'You fold it along the old creases. You know most of it by heart.' },
      a: { text: 'You read it twice. Then you fold it up again, very small.', to: 'b' },
      b: { who: 'Solara', text: 'You have been quiet for a long time, Kael. Is it bad?', to: 'c' },
      c: { who: 'Umbra', text: 'He is holding it so that we cannot see it. That is interesting, because we have no eyes.', to: 'd' },
      d: { text: 'They are waiting. They have never in your life lied to you, and they would know if you lied to them. But you need not lie. You need only say nothing.', choices: [
        { text: 'Tell them what they were.', to: 'told', tag: 'They will know themselves. So will he: he can call them as their father did.' },
        { text: 'Put the letter inside your coat. "It is about somebody else."', to: 'kept', tag: 'He cannot call what does not know its name. But you will have kept it from them.' },
        { text: '"Give me a moment."' }] },
      told: { text: 'You tell them. It does not take long. It was two children, and a man who could not bear to lose anybody, and a door. You tell them about the boots, and the hare.', to: 'told2', do: [{ set: 'u_choice', to: 'told' }, { add: 'moon_way', by: 1 }, { xp: 40 }, { decision: 'truth', text: 'You told Solara and Umbra who they had been.' }] },
      told2: { text: 'Nobody speaks. The yellow light and the dark one have both gone very small, and close together.', to: 'told3' },
      told3: { who: 'Solara', text: 'There was barley. I used to go and stand in it. I thought that I had made that up.', to: 'told4' },
      told4: { who: 'Umbra', text: 'I asked not to be told, or she did, and I said that we ought to be asked. Is that right? It sounds like us. Well. We have been asked. Thank you.', to: 'told5' },
      told5: { who: 'Umbra', text: 'And that thing below, with all the voices. That is Papa.' },
      kept: { text: 'It is true, in a way. You put it in your inside pocket, where the charge sheet used to be. You had not thought that a sheet of paper could be so heavy twice.', to: 'kept2', do: [{ set: 'u_choice', to: 'kept' }, { add: 'sun_way', by: 1 }, { xp: 40 }, { decision: 'truth', text: 'You kept from Solara and Umbra who they had been.' }] },
      kept2: { who: 'Solara', text: 'Oh. Poor things, whoever they were. Was it a long time ago?', to: 'kept3' },
      kept3: { text: '"Yes," you say.', to: 'kept4' },
      kept4: { who: 'Umbra', text: 'You did that very well. I only want you to know that I noticed that you did it.' },
    },
  },
  gate_opens: { start: [{ if: [{ flag: 'u_choice', is: 'told' }], node: 'told' }, { node: 'kept' }], nodes: {
    told: { who: 'Umbra', text: 'We came this way. It was the middle of the night, and she held the lamp, and I said that we should be back for breakfast.' },
    kept: { who: 'Solara', text: 'It fits. Kael, why would there be a lock down here that is made for us?' } } },

  // --- The King's guard ----------------------------------------------------------------------------
  kings_guard: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'Three of them, back to back, in the middle of a floor made for three hundred. Their armour is new. It is the only new thing in the city, and they have not been dead for a month.', to: 'b' },
      b: { who: 'Sir Godfrey Stane', text: 'That is far enough, Sir Kael. The King is at his prayers. Godfrey Stane. You will not remember me. I held your horse once.', to: 'c' },
      c: { who: 'Dame Linnet Crewe', text: 'It called Wystan first. It did his little brother.', to: 'd' },
      d: { who: 'Sir Wystan Holt', text: 'I said no. I said no for three days. And then they both sat down, one on each side of me, and Linnet said, "Well, go on, then. We\'ll come too."', choices: [
        { text: '"Then you know what it is. Stand aside, and I will stop it."', to: 'aside' }, { text: '"You kept faith with one another. It was still the wrong side of the door."', to: 'faith' }, { text: '"I do not want to fight you."', to: 'want' }] },
      aside: { who: 'Sir Godfrey Stane', text: 'I should like that. I should like it very much. My feet will not do it. I have tried.', to: 'e' },
      faith: { who: 'Sir Godfrey Stane', text: 'Yes. We rather think so too. It is a pity that one cannot do these things in the other order.', to: 'e' },
      want: { who: 'Dame Linnet Crewe', text: 'No. You\'ve a nice face. Do it anyway, would you? And do it properly. We\'d know.', to: 'e' },
      e: { text: 'The three swords come up together, like one thing with six hands.', to: 'f' },
      f: { who: 'Umbra', text: 'They are watching one another\'s backs. Strike the same one twice and he will be ready for you. And when they lift all three together, break one of them. The others will miss the step.' },
    },
  },
  guard_yield: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'The other two have sat down, back to back. Stane is on one knee, because somebody has to be. He turns his sword round, and holds it out to you by the blade.', to: 'b' },
      b: { who: 'Sir Godfrey Stane', text: 'That was fair. That was as fair as anything I have ever been in. I yield, Sir Kael, and they yield with me. I find that I can say it. I could not have said it to him.', choices: [
        { text: 'Take the sword. "You are relieved, all three. Go off together."', to: 'relieve', tag: 'They yielded in a fair fight. Let them go.' },
        { text: '"You let him go down there alone. You do not get to be relieved."', to: 'finish', tag: 'End it with the sword' }] },
      relieve: { who: 'Sir Godfrey Stane', text: 'Relieved. Did you hear that? Linnet, wake up. Wystan. We are relieved.', do: [{ set: 'guard_fate', to: 'relieved' }, { decision: 'guard', text: 'The King\'s guard yielded to you in a fair fight, and you let them go together.' }] },
      finish: { who: 'Sir Godfrey Stane', text: 'No. No, that is just. I should have said the same. Do the other two first, would you? They have never liked to be last.', do: [{ set: 'guard_fate', to: 'slain' }, { decision: 'guard', text: 'The King\'s guard yielded to you, and you finished it with the sword.' }] },
    },
  },
  guard_after: {
    start: [{ if: [{ flag: 'guard_fate', is: 'relieved' }], node: 'free' }, { node: 'slain' }],
    nodes: {
      free: { who: 'Solara', text: 'They have gone. Not back to him: gone. I felt it. He was holding on to all three of them, and he had to open his hand.', to: 'free2' },
      free2: { who: 'Umbra', text: 'So that is how it is done. They have to lose, fairly, and say so. What a very inconvenient rule.', do: [{ set: 'knows_yield' }] },
      slain: { who: 'Umbra', text: 'They are quiet. I would not say that they had gone. It is more as though somebody had put them away in a drawer.' },
    },
  },

  // --- The door ---------------------------------------------------------------------------------------
  the_king: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'The door is as high as a house. There is a man kneeling in front of it, in his shirt, with both his palms flat against the bronze. He has been there long enough for the metal to be bright beneath them.', to: 'b' },
      b: { who: 'The King', text: 'Yes, my heart. Yes. I know that it is dark. Papa is just here.', to: 'c' },
      c: { text: 'He turns his head. You last saw that face on a coin. It has not slept for a month, and it is alive.', to: 'd' },
      d: { who: 'The King', text: 'Sir Kael. You will have to forgive me for not getting up. If I take my hands away she cries.', choices: [
        { text: '"Who is on the other side of that door, sire?"', to: 'who' }, { text: '"Your guard are dead. They came down after you."', to: 'guard' }, { text: '"You burned Harrowmere for this."', to: 'burned' }] },
      who: { who: 'The King', text: 'My daughter. She was six. She does not like the dark, and I promised her that there was nothing in it.', to: 'e' },
      guard: { who: 'The King', text: 'I told them to stay. I told everybody to go, or to stay. I have tried so hard to have nobody in the way.', to: 'e' },
      burned: { who: 'The King', text: 'Yes. I should like to say that it was done without my knowing. I signed it, and I read it first. You do not have children, I think.', to: 'e' },
      e: { who: 'The King', text: 'It has kept her. It has everybody, you know. It never lost a single one. It will give her back, and it asks for so little. It only wants to come out and see that they are all safe.', choices: [
        { text: '"She died, sire. That is not her. It did my mother on the stair."', to: 'not', do: [{ set: 'king_words', to: 'truth' }, { decision: 'king', text: 'You told the King that the voice was not his daughter.' }] },
        { text: '"Take my hand. Come away from it. We will go up together."', to: 'hand', do: [{ set: 'king_words', to: 'hand' }, { decision: 'king', text: 'You held out your hand to the King.' }] },
        { text: 'Draw both swords. "Get away from that door."', to: 'swords', do: [{ set: 'king_words', to: 'steel' }, { decision: 'king', text: 'You drew your swords on the King.' }] }] },
      not: { who: 'The King', text: 'I know. Do you suppose that I don\'t know? I have been here for a month, and she has not once asked for the dog. I know what it is. But it is so very like.', to: 'f' },
      hand: { text: 'He looks at it. For a moment you think that he will. One of his palms comes away from the bronze, with a small sound, and behind the door a child begins to cry.', to: 'f' },
      swords: { who: 'The King', text: 'Oh, well done. Yes. Bring them a little closer.', to: 'f' },
      f: { text: 'It is then that you understand what was cut into the slab. DO NOT BRING THEM HERE. Nobody has touched the door. It has felt the two swords come into the room, and it is opening by itself.', do: [{ run: 'door_opens' }], to: 'g' },
      g: { text: 'A hand\'s width, and no more. There is a light behind it, of a colour that you have no name for. And there is somebody standing on the other side, very close, as people do who have been waiting to be let in.', to: 'h' },
      h: { who: 'The voice behind the door', text: 'There you are. There you both are. Oh, you have been such a long time.' },
    },
  },
  door_call: {
    start: [{ if: [{ flag: 'u_choice', is: 'told' }], node: 'told' }, { node: 'kept' }],
    nodes: {
      told: { text: 'You feel them go. It is as if somebody had taken hold of both your wrists. He is not using a voice that he has borrowed. It is his own, and it is kind, and they know it.', to: 'told2' },
      told2: { who: 'Solara', text: 'Papa, no.', to: 'told3' },
      told3: { who: 'Umbra', text: 'We shut that door, and we meant it. I am sorry about breakfast.', to: 'told4' },
      told4: { text: 'It costs them something: you hear it. The bronze shudders, and stops. It does not close. But it does not open any further.', to: 'king' },
      kept: { text: 'The swords turn over in your hands like people in their sleep. He is calling, and they do not know that it is for them.', to: 'kept2' },
      kept2: { who: 'Solara', text: 'He sounds so sad. Who is he talking to? Kael, who does he think we are?', to: 'kept3' },
      kept3: { text: 'You do not answer. You put your shoulder to the bronze, and your back into it. It does not close. But it does not open any further, and behind it somebody sighs.', to: 'king' },
      king: { who: 'The King', text: 'Not enough. A hand is not enough. It said that it might not be. It said, "Then come round by the other way, and I will show you."', to: 'king2' },
      king2: { text: 'He takes up his lamp. He is quite calm. There is a little door in the wall beside him that was not there before, or that nobody had been told about, and he goes through it like a man who has remembered an appointment. When you get to it there is only the wall.', do: [{ run: 'king_leaves' }], to: 'king3' },
      king3: { who: 'The voice behind the door', text: 'Never mind. I can reach a long way, now. Is everybody listening? It is time to get up.' },
    },
  },
  graves_stir: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'It is not loud. It goes past you like a draught, and up the stair, and out. In the wall beside you there are nine hundred people, in rows, wrapped in linen. All together, very gently, they turn over.', to: 'b' },
      b: { text: 'In Harrowmere there are six graves with a small thing laid on each of them: a thimble, a spoon, a child\'s shoe. The thimble rolls off, and drops in the grass.', to: 'c', do: [{ run: 'graves_above' }] },
      c: { text: 'On the mountain. Under the churches of the east road, where sixty thousand people are camped among the stones because there was nowhere else that was flat. In every field that was ever fought over. They have all heard their names.', to: 'd' },
      d: { text: 'They are not angry. They have been told that it is morning.' },
    },
  },
  under_end: {
    start: [{ if: [{ flag: 'with_idony' }], node: 'idony' }, { node: 'alone' }],
    nodes: {
      idony: { who: 'Dame Idony', text: 'The camp, Kael. They are all in one place. He sent them all to one place.', to: 'last' },
      alone: { text: 'You think of the fires that you saw from the belfry, thousands of them, small and close together. He had sent them all to one place.', to: 'last' },
      last: { text: 'Behind the door somebody has begun to count.' },
    },
  },
  the_door: { start: [{ if: [{ flag: 'cat_with' }], node: 'cat' }, { node: 'a' }], nodes: { a: { text: 'It stands open by the width of a hand. The light comes out, and lies along the floor. Somebody on the other side is counting, slowly, and has reached some enormous number. He breaks off. "You could come in," he says. "You look tired." Then he goes back to the beginning.' },
    cat: { text: 'It stands open by the width of a hand. {cat} sits down in front of it, just outside the line of the light, and stares at whoever is there. After a moment, on the other side, somebody loses count.' } } },
};
