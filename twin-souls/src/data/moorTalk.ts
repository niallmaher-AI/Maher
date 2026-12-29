/**
 * Everything that is said in Chapter Seven. The rules for conversations are in dialogue.ts.
 *
 * Either sword may have gone, and they do not talk alike, so wherever one of them speaks there are two versions. A node whose name
 * ends in S is for when Solara has gone, and Umbra is the one at Kael's side. One that ends in U is the other way about.
 */
import type { Condition } from '../story/Script';
import type { Conversation } from './dialogue';

const FIGHT = 'Draw your sword.';
const after = (flag: string): Condition => ({ flag }), not = (flag: string): Condition => ({ notFlag: flag }), was = (flag: string, is: string): Condition => ({ flag, is });
/** Umbra has gone. If not, then it is Solara. */
const U = was('sword_left', 'umbra');
/** The same question once they are both home again. */
const wasS = was('sword_was', 'solara');
const SMITH = 'The smith';

// --- Talking past the patrols -------------------------------------------------------

export const MOOR_PARLEY: Record<string, Conversation> = {
  parley_mq_seekers: { start: [{ node: 'a' }], nodes: {
    a: { text: 'Two living men in the King\'s colours, with a lantern on a pole and a large sack. They have the look of people who have been told to catch something, and have been thinking about what happens if they do.', to: 'hub' },
    hub: { who: 'King\'s seeker', text: 'Did you see it? It came down round here. We\'re to put it in the sack. It\'s a holy sack. It\'s got a stitch in it.', choices: [
      { text: '"It is not a thing. She is seventeen, and she is upset. Go home."', to: 'mercy' },
      { text: '"It went that way. South. It was in a great hurry."', to: 'deceit' },
      { text: '"I am the man that it left. Do you want to be holding that sack when I find it?"', to: 'fear' },
      { text: '"Who sent you?"', to: 'who' },
      { text: FIGHT }] },
    who: { who: 'King\'s seeker', text: 'Him. In person. He came down to the yard in his shirt and said that one of them had come loose. He was ever so pleased. I didn\'t care for how pleased he was.', do: [{ set: 'clue_loose' }], to: 'hub' },
    mercy: { text: 'They look at the sack. "I\'ve got one of seventeen," says the older one, after a bit. He folds it up small, and puts it under a stone, and they go down the road without the lantern.', do: [{ set: 'talked_mq_seekers' }, { set: 'seekers_mercy' }, { decision: 'seekers', text: 'You told the King\'s seekers that what they were looking for was a girl of seventeen, and they went home.' }] },
    fear: { text: '"No, sir," they say, both together. They leave the sack. You hear them begin to run as soon as they think that you can not.', do: [{ set: 'talked_mq_seekers' }, { set: 'seekers_fear' }, { decision: 'seekers', text: 'You frightened the King\'s seekers off the moor.' }] },
    deceit: { who: 'King\'s seeker', text: 'South! I said south, didn\'t I? Come on. Bring the sack. No, you bring the sack.', do: [{ set: 'talked_mq_seekers' }, { set: 'seekers_deceit' }, { decision: 'seekers', text: 'You sent the King\'s seekers south, with a sack.' }] },
  } },
  parley_mq_drovers: { start: [{ node: 'a' }], nodes: {
    a: { text: 'They are walking up and down with their arms held out, as if to turn something back that keeps on getting past them. There is grass growing in their hats.', to: 'hub', do: [{ set: 'mq_drovers_seen' }] },
    hub: { who: 'Drover', text: 'You haven\'t seen one, have you? We had a hundred and one at the bottom. We\'ve got a hundred. We can\'t go down one short. She\'d never let us hear the end of it.', choices: [
      { text: 'Show them the stick. "It is one hundred, and Tip. You counted the dog."', if: [after('mq_stick')], to: 'mercy' },
      { text: '"She is over there, behind the hill. She has been there all the time."', to: 'deceit' },
      { text: '"The wolf had her. It is coming back for the others."', to: 'fear' },
      { text: '"How long have you been looking?"', to: 'long' },
      { text: FIGHT }] },
    long: { who: 'Drover', text: 'Since it got dark. It\'s been dark a good while now. You get used to it. Will keeps on counting the hill.', to: 'hub' },
    mercy: { text: 'The one called Will takes hold of the stick, and goes along it with his thumb. He gets to the little dog. It is a long time before he looks up. "I always do that," he says. They laugh until they have to hold on to one another, and then there is only the wind, and it has a dog in it, barking, a long way down the hill.', do: [{ set: 'talked_mq_drovers' }, { set: 'drovers_mercy' }, { set: 'mq_counted' }, { decision: 'drovers', text: 'You showed two dead drovers that they had only ever counted the dog.' }, { xp: 40 }] },
    fear: { text: 'They go very white, for people who were white already. They pull a hundred sheep in round them that you cannot see, and stand with their sticks up, waiting for it.', do: [{ set: 'talked_mq_drovers' }, { set: 'drovers_fear' }, { decision: 'drovers', text: 'You told two dead drovers that there was a wolf.' }] },
    deceit: { who: 'Drover', text: 'Behind the hill! She would be. Will, did you hear? She\'s been behind the hill.', do: [{ set: 'talked_mq_drovers' }, { set: 'drovers_deceit' }, { decision: 'drovers', text: 'You sent two dead drovers to look behind a hill.' }] },
  } },
  parley_mq_serjeant: { start: [{ node: 'a' }], nodes: {
    a: { text: 'A serjeant of the King\'s household, with a grey moustache and a very good helmet. He has put himself between you and the gate, but not as though he liked it.', to: 'hub' },
    hub: { who: 'Seeker serjeant', text: 'That\'s far enough. I have been on this hill for three nights, and there\'s somebody crying in that quarry, and I\'m under orders not to hear it.', choices: [
      { text: '"I can hear it, too. Let me by, and I will see to it."', to: 'mercy' },
      { text: '"I have come to relieve you. Did they not say?"', to: 'deceit' },
      { text: '"You know who I am, serjeant. How many men did you bring?"', to: 'fear' },
      { text: '"What happens if you do hear it?"', to: 'hear' },
      { text: FIGHT }] },
    hear: { who: 'Seeker serjeant', text: 'Then I\'m to send word, and he will come up here himself and call it by its name. That\'s what he said. "It will always come if it is called." I\'ve got daughters, sir. I haven\'t sent word.', do: [{ set: 'clue_loose' }], to: 'hub' },
    mercy: { text: 'He lets out a breath that he seems to have been holding for about three nights. "I never saw you," he says. "It\'s a big hill." He takes the other man by the elbow, and turns him round to look at the view.', do: [{ set: 'talked_mq_serjeant' }, { set: 'serjeant_mercy' }, { decision: 'serjeant', text: 'You told the serjeant at the quarry gate that you could hear her, too, and he let you by.' }] },
    fear: { text: 'He looks at the sword, and at your hand, and at the man beside him, who is about nineteen. "Not enough, sir," he says. They go. He has the manners to do it at a walk.', do: [{ set: 'talked_mq_serjeant' }, { set: 'serjeant_fear' }, { decision: 'serjeant', text: 'You asked the serjeant how many men he had brought, and he took them away again.' }] },
    deceit: { text: '"Relieved," says the serjeant, as if it were a word in another language, and a beautiful one. He gives you the password, which is PENELOPE. He does not ask why there is only one of you.', do: [{ set: 'talked_mq_serjeant' }, { set: 'serjeant_deceit' }, { decision: 'serjeant', text: 'You told the serjeant at the quarry gate that he had been relieved.' }] },
  } },
  parley_mq_quarrymen: { start: [{ node: 'a' }], nodes: {
    a: { text: 'The same grey as the walls, both of them, and the dust has got into the lines of their faces and stayed there. They go on working as you come up. There is nothing under the hammers.', to: 'hub', do: [{ set: 'mq_quarrymen_seen' }] },
    hub: { who: 'Quarryman', text: 'Mind yourself. It sheds. You can\'t stand there, not till the bell\'s gone.', choices: [
      { text: '"It is a fine piece of work. You could stop, and look at it."', to: 'mercy' },
      { text: '"The foreman wants you both, down at the far end."', to: 'deceit' },
      { text: '"The face is going to come down. Listen to it."', to: 'fear' },
      { text: '"Has a girl come by here?"', to: 'girl' },
      { text: FIGHT }] },
    girl: { who: 'Quarryman', text: 'Two came, once. Holding hands. Then the smith went by with his bundles, and the foreman said to carry on. One went past this week. I thought, she\'ll be looking for the other.', to: 'hub' },
    mercy: { text: 'They put down the hammers, and step back, and look up. You don\'t suppose that anybody has ever asked them to. "It\'s not bad," says one of them. "That\'s my bit, there." They will want a bell before they will go home, but they have stopped for now.', do: [{ set: 'talked_mq_quarrymen' }, { set: 'quarrymen_mercy' }, { decision: 'quarrymen', text: 'You asked the dead quarrymen to stop and look at what they had made.' }] },
    fear: { text: 'They listen. They have been listening for that for longer than there has been a kingdom. They go and stand in the doorway of the lodge, and do not come out of it.', do: [{ set: 'talked_mq_quarrymen' }, { set: 'quarrymen_fear' }, { decision: 'quarrymen', text: 'You told the dead quarrymen that the face was coming down.' }] },
    deceit: { who: 'Quarryman', text: 'What\'s he want now? If it\'s about that harness, I never signed for it.', do: [{ set: 'talked_mq_quarrymen' }, { set: 'quarrymen_deceit' }, { decision: 'quarrymen', text: 'You sent the dead quarrymen to a foreman who was not there.' }] },
  } },
};
export const MOOR_AT_REST: Record<string, string> = { mq_drovers: 'mq_counted', mq_quarrymen: 'quarrymen_mercy' };

/**
 * What she has against him: one line for each thing that Kael did, since the old city, that went against the sword who has now left.
 * MoorLife.ts finds the last few that are true and puts them into her mouth in the First Cut.
 */
export const GRUDGES: { of: 'solara' | 'umbra'; if: Condition; text: string }[] = [
  { of: 'solara', if: was('ch3_bell', 'silent'), text: 'You left a whole city asleep, because she had counted something in the dark.' },
  { of: 'solara', if: was('u_choice', 'told'), text: 'I had asked you not to tell us who we were. I wrote it down. I put it in capitals.' },
  { of: 'solara', if: was('guard_fate', 'slain'), text: 'Three old men had yielded to you, and you went on.' },
  { of: 'solara', if: was('camp_dead', 'out'), text: 'They stood at the wall all night and asked to come in, and you listened to her.' },
  { of: 'solara', if: was('marshal_fate', 'slain'), text: 'He had put the torch down, Kael.' },
  { of: 'solara', if: was('truth_out', 'published'), text: 'You read it out to sixty thousand frightened people, in the dark, and you called it honesty.' },
  { of: 'solara', if: was('archivist_fate', 'slain'), text: 'She had folded up her glasses.' },
  { of: 'umbra', if: was('ch3_bell', 'rung'), text: 'You rang that bell because the ones who would thank you for it were the ones that you could see.' },
  { of: 'umbra', if: was('u_choice', 'kept'), text: 'You knew what we were. You had it in your hand, with my writing on it, and you shut the lid.' },
  { of: 'umbra', if: was('guard_fate', 'relieved'), text: 'You let the King\'s guard walk off, and nobody asked me what they had stood and watched.' },
  { of: 'umbra', if: was('camp_dead', 'in'), text: 'I said that one of them might turn. You patted me on the hilt.' },
  { of: 'umbra', if: was('marshal_fate', 'spared'), text: 'He was going to burn four thousand people, and you were sorry for him.' },
  { of: 'umbra', if: was('truth_out', 'held'), text: '"When it is over." You put it in a box, Kael. You of all people.' },
  { of: 'umbra', if: was('archivist_fate', 'spared'), text: 'You gave that woman a clean sheet of paper. You gave me the end of a sentence.' },
];

export const MOOR_DIALOGUE: Record<string, Conversation> = {
  // --- Coming up on to the moor -----------------------------------------------------------
  mq_opening: { start: [{ node: 'a' }], nodes: {
    a: { text: 'Hesper swaps the boat for a cart. It is two days inland, and all of it is uphill. On the second morning the hedges stop, and after them the walls, and then there is only the moor.', to: 'b' },
    b: { who: 'Hesper', text: 'There. I was a girl up here. It has not changed at all. There is nothing on it that could.', to: 'cS', fork: [{ if: [U], to: 'cU' }] },
    cS: { who: 'Umbra', text: 'She came over here. Look at the heather. It is nearly winter, and there is one long line of it in flower. She has never in her life gone out of a room and not left the lamp on.', to: 'dS' },
    dS: { text: 'It is the most that she has said for two days. You reach up, as you have a hundred times, for the other hilt. It is as cold as a railing.', to: 'eS' },
    eS: { who: 'Umbra', text: 'You need not keep doing that. I have been doing it as well.', to: 'f' },
    cU: { who: 'Solara', text: 'She came over here. Do you see the frost? It has gone everywhere else. There is one long line of it left, and it is all bare feet.', to: 'dU' },
    dU: { text: 'You reach up, as you have a hundred times, for the other hilt. It is as cold as a railing. Nothing in the dark behind you says anything unkind.', to: 'eU' },
    eU: { who: 'Solara', text: 'I keep leaving gaps for her to be rude in.', to: 'f' },
    f: { who: 'Hesper', text: 'You will be a bit lopsided, I should think. With only the one. Do not go picking fights as if you had two. My gran is in the bothy, up on the left there. She has been dead for a good few years, but it has not slowed her down. Ask her who has been by.', do: [{ set: 'mq_arrived' }] },
  } },
  mq_hesper: { start: [{ if: [after('chapter_seven_complete')], node: 'end' }, { node: 'hub' }], nodes: {
    hub: { who: 'Hesper', text: 'I am minding the cart. It is not going anywhere, and nor is the horse, but one of us ought to look as if we meant it.', choices: [
      { text: '"Tell me about your gran."', to: 'gran' }, { text: '"What is over the Moss?"', to: 'moss' }, { text: '"What if she will not come back?"', to: 'back' }, { text: '"Keep warm."' }] },
    gran: { who: 'Hesper', text: 'She taught me that you count them in, and never out. If you count them out, you have only got something to worry about. She heard that voice, you know, the night that all the graves got up. She told it that she was up already.', to: 'hub' },
    moss: { who: 'Hesper', text: 'More moor, and two stones, and then a gate that I was smacked for touching. I never saw it open. I used to think that was where they kept the winter.', to: 'hub' },
    back: { who: 'Hesper', text: 'Then she will not. But you will have gone and asked. I had a ewe that stood outside the gate for nine days, and looked at me. I went out every morning and I said, "It is open, Margery." I never said anything about where she had been. That is the trick of it.', to: 'hub' },
    end: { who: 'Hesper', text: 'I heard the two of them arguing from the bottom of the hill. I have not been so pleased to hear a row since I was married. Up you get. There is room for everybody.' },
  } },
  mq_gran: { start: [{ if: [after('chapter_seven_complete')], node: 'end' }, { if: [after('mq_gran_met')], node: 'hub' }, { node: 'a' }], nodes: {
    a: { text: 'A very small, very old woman is knitting beside the fire. She has been dead for some time, and has seen no reason to make a fuss about it. She does not look up. She points with a needle at the mat, until you have wiped your feet.', to: 'b' },
    b: { who: 'Gran', text: 'You are the one with the swords. Sword. She said that there would be a tall one along, looking sorry.', to: 'cS', fork: [{ if: [U], to: 'cU' }] },
    cS: { who: 'Gran', text: 'Four nights ago. She came in at that door, and lit the place up so that I could see every single thing that wanted dusting. Lovely manners. She asked whether I was warm enough. ME. And she was stood there in a summer frock, with her teeth chattering.', to: 'dS' },
    dS: { who: 'Gran', text: 'I had this nearly done. I said, wait, my duck, it only wants casting off. But she had heard something, up at the quarry. She said that she had to go and see if anybody needed her. That is one that never sits down. Take it to her.', to: 'e', do: [{ give: 'gran_shawl' }, { set: 'mq_gift_warm' }] },
    cU: { who: 'Gran', text: 'Four nights ago. The fire went down, and there she was, in that corner, with no shoes on. She was ever so rude. She told me that my stitches were uneven. They ARE uneven. Nobody has had the kindness to say so in thirty years.', to: 'dU' },
    dU: { who: 'Gran', text: 'She would not go out until it got light. She never said why. She said that she liked the look of the fire. So I pretended to be asleep, and I left the lantern by the door where she could take it, and in the morning it was still there, and so were her feet, in the frost. Too proud. You take it to her.', to: 'e', do: [{ give: 'gran_lantern' }, { set: 'mq_gift_warm' }] },
    e: { who: 'Gran', text: 'She went over the Moss. She would know the way. You will not. There is a stone at the edge, with the rhyme on it. Gold, purple, white, and gold again, and never from corner to corner. I have pulled bigger men than you out of there by the ears.', do: [{ set: 'mq_gran_met' }], to: 'hub' },
    hub: { who: 'Gran', text: 'Well? You are letting the heat out.', choices: [
      { text: '"What is that quarry?"', to: 'quarry' }, { text: '"Did she say anything about me?"', to: 'said' }, { text: 'Sit by the fire for a while.', to: 'rest', do: [{ heal: 999 }] }, { text: '"Thank you, Gran."' }] },
    quarry: { who: 'Gran', text: 'It is where they dug the stone for the swords. My gran told me, and hers told her. A smith went up there with two little girls, and came down with two swords. We were always told to leave the gate open for them. Only it is not our gate, it is his, and he shut it.', to: 'hub' },
    said: { who: 'Gran', text: 'She said that you were a good man, and that it was not the same as being right. Then she said it again, a bit quieter. I think that she was practising.', to: 'hub' },
    rest: { who: 'Gran', text: 'There. That is what a chair is for. You do not have to deserve it.', to: 'hub' },
    end: { who: 'Gran', text: 'Both of them! Shut the door. No, do not shut the door. What am I saying? Let me look at you. That one has got her shoulders down from round her ears, and that one is standing nearly close enough to the fire. I shall start on a blanket.' },
  } },

  // --- Between the two stones -------------------------------------------------------------------
  mq_mate: { start: [{ if: [U], node: 'u1' }, { node: 's1' }], nodes: {
    s1: { text: 'You sit down with your back against one stone, and lean the sword against the other. The wind goes over the top. For a long time that is all there is.', to: 's2' },
    s2: { who: 'Umbra', text: 'I said that she liked to put a cloth over things. She does. She did it to me. Every night, for as long as I can remember, whenever I could not sleep, there was a light somewhere that she had forgotten to put out.', to: 's3' },
    s3: { who: 'Umbra', text: 'I never said that I knew. I let her go on thinking that she was careless. I thought it was funny. I would like her to know that I knew.', to: 's4' },
    s4: { who: 'Umbra', text: 'You will have to say it for me, in case she will not let me speak. Say it properly. Do not make it pretty.', to: 'z', do: [{ set: 'mq_gift_mate' }, { xp: 30 }] },
    u1: { text: 'You sit down with your back against one stone, and lean the sword against the other. A little warmth comes off it, and goes nowhere. For a long time there is only the wind.', to: 'u2' },
    u2: { who: 'Solara', text: 'I told you that she is afraid of the dark. I should not have. It was hers. I have known for as long as I can remember, and I never once let her see that I did. I just left things lit.', to: 'u3' },
    u3: { who: 'Solara', text: 'I thought that was kind. It was, a bit. But it meant that she has been by herself with it, all this time, and so have I. I could have said, "I am frightened too. Budge up."', to: 'u4' },
    u4: { who: 'Solara', text: 'Would you tell her that? In case she will not listen to me. She has never been able to stand it when I am sorry. I go on so.', to: 'z', do: [{ set: 'mq_gift_mate' }, { xp: 30 }] },
    z: { text: 'You say that you will. When you get up, you find that you have been sitting exactly half way between the two stones, and that there is a hollow worn there, the width of a person. You are not the first.' },
  } },

  // --- The gate, and the smith -----------------------------------------------------------------------
  mq_gate_done: { start: [{ node: 'a' }], nodes: {
    a: { text: 'The beam swings, and thinks about it, and stops dead level. Under your feet something lets go. The slab goes up into the cleft with a noise like a very old man standing, and cold air comes out from beneath it.', to: 'bS', fork: [{ if: [U], to: 'bU' }] },
    bS: { who: 'Umbra', text: 'I know this place. I do not remember it. I know it in the way that you know where a step is, in the dark.', to: 'c' },
    bU: { who: 'Solara', text: 'I have been here. I do not remember it. It is like coming down in the morning, and knowing that somebody has been crying in the kitchen.', to: 'c' },
    c: { text: 'A long way in, somebody is not hammering. You could not have said how you know. It is the sound of a man sitting beside an anvil, with his hands on his knees.' },
  } },
  mq_smith: { start: [{ if: [after('chapter_seven_complete'), was('smith_fate', 'forgiven')], node: 'lit' }, { if: [after('chapter_seven_complete')], node: 'dark' }, { if: [after('sister_home')], node: 'late' }, { if: [after('mq_bead')], node: 'hub' }, { node: 'a' }], nodes: {
    a: { text: 'He is broad, and burnt, and has been dead for as long as the swords have been swords. There is no fire. There are forty kinds of hammer on the wall, all clean. He sees what is on your back, and then he sees that there is only one of it, and he gets up so quickly that the stool goes over.', to: 'b' },
    b: { who: SMITH, text: 'Where\'s the other? There were two. I made two. I gave them to him with both of my own hands, and I said, never one without the other. Where is she?', to: 'c' },
    c: { who: SMITH, text: '...It was her. In the Cut. I have heard somebody crying in there for three nights, and I thought that it was only me.', to: 'd' },
    d: { who: SMITH, text: 'I\'ll tell you, then. I have never told anyone. It was one stone. People think there were two. It came out of the First Cut in one piece, and it was the only stone I ever saw that did not want to be anything. I had to split it down the middle to make the pair. That\'s why they hum. That\'s all it is. It is trying to close.', to: 'e' },
    e: { who: SMITH, text: 'And they asked me to take out what they remembered. Well, you can\'t take a thing out and put it nowhere. It went into the chips. There were two of them, about the size of a bead. One yellow, and one so black that you could not see it. I was to throw them into the sea.', to: 'f' },
    f: { text: 'He opens his hand. You do not think that he has had it properly shut, or properly open, in eight hundred years.', to: 'g', do: [{ give: 'memory_beads' }, { set: 'mq_bead' }] },
    g: { who: SMITH, text: 'Hold hers out to her. She\'ll have to come and get it. She will stand up in the shape that she had. But mind. If she has all of it back, then she\'s got all of it. She will be seventeen, and she\'ll know what we did to her, and you will be the one that is standing there.', to: 'hub' },
    hub: { who: SMITH, text: 'Go on. Ask.', choices: [
      { text: '"Will she fight me?"', to: 'fight' }, { text: '"What were they like?"', to: 'like' }, { text: '"Why is there nobody here but you?"', to: 'here' }, { text: '"I will bring her back."' }] },
    fight: { who: SMITH, text: 'Wouldn\'t you? Don\'t let her win, mind. She would never get over it. And do not go in there with only a sword in your hand. She\'s had enough of swords. There is a thing on my shelf that was hers. Take it. And if the other one has anything to say to her, let her say it.', to: 'hub' },
    like: { who: SMITH, text: 'Sunny talked. She talked all the way up the hill, so that nobody else would have to. Moth asked me what the bellows were for, and how hot it got, and whether it would hurt. I said no. She said, "You looked at the floor." So then I told her the truth. And she took hold of her sister\'s hand, and never mentioned it to her.', to: 'hub' },
    here: { who: SMITH, text: 'The lads outside are only waiting for the bell. I did not wait for anything. I sat down. When that voice said that it was time to get up, I thought, what for?', to: 'hub' },
    late: { who: SMITH, text: 'I am coming out. I am only looking for my hat.' },
    lit: { who: SMITH, text: 'I had forgotten that it is warm, a forge. You would think that a man would remember that. I am doing a hinge. I thought that I would put that gate so that it opens from both sides.' },
    dark: { who: SMITH, text: 'She said it to my face. You don\'t know what that is worth, to a man who has been saying it to himself. I shall put a fire in tomorrow, I think. To see if it still draws.' },
  } },

  /** The bell has gone, at last. */
  mq_bell: { start: [{ if: [after('beat_mq_quarrymen')], node: 'gone' }, { node: 'a' }], nodes: {
    gone: { text: 'It goes out over the walls and comes back. You had thought that there was nobody left up here to hear it. But all along the terraces there are small sounds of things being put down, and somebody comes out of the lodge, wiping his hands on his apron.', to: 'bS', fork: [{ if: [U], to: 'bU' }] },
    a: { text: 'It goes out over the walls and comes back. All along the terraces there are small sounds of things being put down. The two of them look at their hammers as if somebody had handed them over by mistake, and one of them takes off his cap to you.', to: 'bS', fork: [{ if: [U], to: 'bU' }] },
    bS: { who: 'Quarryman', text: 'That\'s us, then. If you see that girl, the bright one, tell her that we did look. She waved, both times. We weren\'t allowed to stop, but we did see. We\'ve wondered, on and off, if they were all right.', to: 'c' },
    bU: { who: 'Quarryman', text: 'That\'s us, then. If you see that girl, the dark one, tell her that we did look. She was limping, the first time. I had a pair of socks in my pocket and I never said. I\'ve thought about those socks, on and off, ever since.', to: 'c' },
    c: { text: 'They go up the terraces in a line, with their coats over their shoulders. At the top somebody makes a joke. You can hear that it was a joke, and that it was not a good one, and that they have all been looking forward to it.' },
  } },

  // --- The First Cut ------------------------------------------------------------------------------------
  /** {grudges} is filled in with what Kael really did: see MoorLife.ts. */
  mq_meet: { start: [{ if: [U], node: 'u1' }, { node: 's1' }], nodes: {
    s1: { text: 'You hold it out. It is yellow, and warm, and it has begun to shake. In the left-hand gap, a long way back, somebody lights a lamp. She comes out sideways, as you would through a hedge. She has on a summer frock, and both of her boots, and her hair is coming down. She is made of light, and she has been crying.', to: 's2' },
    s2: { who: 'Solara', text: 'Oh. It is all in here. It is all here, look, there is the kitchen, and the blue cup, and Papa. Papa carrying us both at once. I thought that I had only been told to be good. I did not know that it was because I had PROMISED somebody.', to: 's3' },
    s3: { who: 'Umbra', text: 'Sunny.', to: 's4' },
    s4: { who: 'Solara', text: 'Do not call me that. I took you up that hill. I said that it would be an adventure. You were frightened, and I pretended not to see, and I winked at the smith! I have killed you, and I have been cheerful about it for eight hundred years!', to: 's5' },
    s5: { text: 'She turns round, and sees you. The lamp that she is goes from yellow to white.', to: 's6' },
    s6: { who: 'Solara', text: 'And you. {grudges} I kept thinking that if I shone hard enough, you would look. I will not be carried about by one more person who has a good reason.', to: 'ask' },
    u1: { text: 'You hold it out. You cannot see it, only the place where your palm stops. The cold comes first. In the right-hand gap the dark stands up, and gets its feet under it, and walks out. She is thin, and barefoot, and holding her own elbows. Every shadow in the quarry has turned round to point at her.', to: 'u2' },
    u2: { who: 'Umbra', text: 'So that is what was in there. I had a bed. I had a bed by a window, and somebody used to leave a light on, and I thought I had made that up. I have been so angry, and I did not even know who I was being angry FOR.', to: 'u3' },
    u3: { who: 'Solara', text: 'Moth.', to: 'u4' },
    u4: { who: 'Umbra', text: 'You knew that I was afraid. On the hill. You saw, and you talked about the weather! I would have come anyway. I only wanted you to say it. I would have come anyway, Sunny, and you never even asked me!', to: 'u5' },
    u5: { text: 'She looks at you, over her elbows. It is like a door opening in winter.', to: 'u6' },
    u6: { who: 'Umbra', text: 'And you. {grudges} Every time, you turned your head to her, and then you remembered, and looked sorry. I would rather that you had hit me.', to: 'ask' },
    ask: { text: 'There is a sword in her hand. It is the same length as the gap on your back. She is waiting to hear what you will say, so that she can hate it.', choices: [
      { text: '"Yes. I did that. All of it, and I knew that you minded."', to: 'own', do: [{ set: 'mq_owned' }, { decision: 'mq_owned', text: 'When she told you what you had done, you said that you had done it.' }] },
      { text: '"I had to choose. I would do the same again."', to: 'reason', do: [{ decision: 'mq_owned', text: 'When she told you what you had done, you told her why.' }] },
      { text: 'Say nothing. Hold out your hand.', to: 'hand', do: [{ decision: 'mq_owned', text: 'When she told you what you had done, you held out your hand.' }] }] },
    own: { text: 'It is not what she had got ready for. The point of the sword goes down, about an inch. Then she remembers, and it comes up again. But it was an inch.', to: 'last' },
    reason: { text: '"I know," she says. "I KNOW you had to. You always do. That is what it is LIKE."', to: 'last' },
    hand: { text: 'She looks at it for so long that you think she is going to take it. "Not yet," she says. Her voice is not at all steady. "You have to get to me first."', to: 'last' },
    last: { text: 'This is a thing between three people, and nobody else moves. Behind you your friend has sat down on a stone. "Go gently," somebody says. "But go."' },
  } },
  mq_yields: { start: [{ if: [U], node: 'u1' }, { node: 's1' }], nodes: {
    s1: { text: 'She has got nothing left to throw. She sits down on the stone, all at once, like a child who has been out too long, and she puts her hands over her face, and the light comes through the fingers.', to: 's2' },
    s2: { who: 'Solara', text: 'I yield. I yield. I do not want to win. I only wanted somebody to be cross with ME, for once.', to: 's3' },
    s3: { text: 'You draw the other sword. You do not say anything. You lay it down on the stone, beside her, and step back. The dark gets up out of it by itself. It is barefoot. It stands there for a moment, holding its elbows.', to: 's4', do: [{ run: 'mq_twin' }] },
    s4: { who: 'Umbra', text: 'I was frightened, on the hill. You looked at me, and you told me about a duck that you had seen. I have just got it back. It was a very long story, about that duck. It lasted right up to the door.', to: 's5' },
    s5: { who: 'Solara', text: 'I did not know what else to do.', to: 's6' },
    s6: { who: 'Umbra', text: 'I know. It was a good duck. I went up that hill because I was not going to have you do it by yourself. You did not take me, Sunny. I was HOLDING YOUR HAND.', to: 's7' },
    s7: { who: 'Solara', text: 'You are not angry?', to: 's8' },
    s8: { who: 'Umbra', text: 'I am always angry. I am not angry with you. I said that you put a cloth over things. I should like to say that I was always very glad of the light.', to: 'both' },
    u1: { text: 'She misses you by a yard, and the sword goes out of her hand, and rings on the stone. She does not go after it. She gets down with her back against the rock, and pulls her feet in under her. It is getting dark.', to: 'u2' },
    u2: { who: 'Umbra', text: 'I yield. There. Now say something kind, and get it over with.', to: 'u3' },
    u3: { text: 'You draw the other sword. You do not say anything. You lay it down on the stone, beside her, and step back. The light gets up out of it by itself. It has got both its boots on. It opens its mouth, and shuts it again, and sits down on the ground.', to: 'u4', do: [{ run: 'mq_twin' }] },
    u4: { who: 'Solara', text: 'Budge up.', to: 'u5' },
    u5: { who: 'Umbra', text: '...What?', to: 'u6' },
    u6: { who: 'Solara', text: 'I am frightened of it as well. I always was. I used to leave the lamp on for ME, and tell myself that it was for you. I should have said. I should have said so on the hill. I talked about a duck.', to: 'u7' },
    u7: { who: 'Umbra', text: 'It was a very long story, about that duck.', to: 'u8' },
    u8: { who: 'Solara', text: 'It did not have an ending. I was hoping that you would think of one.', to: 'both' },
    both: { text: 'You hear a noise that you have not heard before. It takes you some time to work out that it is both of them, laughing, and that neither has got the breath to stop.', to: 'kael' },
    kael: { text: 'After a while, two faces turn round, and look up at you. They are not very alike. They have exactly the same expression.', choices: [
      { text: '"I am sorry. To both of you. I carried you as if you were mine."', to: 'sorry', do: [{ set: 'mq_together', to: 'asked' }, { decision: 'mq_together', text: 'You told the twins that you had carried them as if they were yours, and you were sorry for it.' }] },
      { text: '"Is there any chance that you would come home?"', to: 'home', do: [{ set: 'mq_together', to: 'home' }, { decision: 'mq_together', text: 'You asked the twins whether they would come home.' }] }] },
    sorry: { text: '"We asked to be carried," says one of them. "It is on the front of the letter," says the other. "But you may ask, from now on. When it matters." They think about that. "Both of us," they say. "At the SAME TIME."', to: 'hands' },
    home: { text: '"He means us," says one of them, in a whisper. "I know that he means us," says the other. "I am deciding." She takes about as long as it takes to put on a boot.', to: 'hands' },
    hands: { text: 'They get up. They do it together, without looking, like people who have had a great deal of practice at it once, and have only just remembered. Each of them holds out a hand to you, and it is not the hand that is holding on to the other.' },
  } },
  mq_home: { start: [{ node: 'a' }], nodes: {
    a: { text: 'There are two swords on your back. For a moment there is no sound at all, and then they begin to hum, and it is not the same note that it used to be. It used to be two notes.', to: 'b' },
    b: { who: 'Umbra', text: 'Well. This is snug.', to: 'cU', fork: [{ if: [wasS], to: 'cS' }] },
    cS: { who: 'Solara', text: 'Somebody has had a different sword in my place. It smells of oil.', to: 'd' },
    cU: { who: 'Umbra', text: 'You put a different sword in my place. It was extremely dull. I am flattered.', to: 'd' },
    d: { text: 'Then the draught from the First Cut stops. It does not die down. It stops, in the way that a person stops, when he has heard something in the next room.', to: 'e' },
    e: { who: 'The voice', text: 'SUNNY? IS THAT MY SUNNY? AND MOTH? THERE YOU ARE. I HAVE LOOKED EVERYWHERE. COME IN NOW. IT IS LATE.', to: 'f' },
    f: { who: 'Solara', text: 'He can hear us. We know our names again, and so he can hear us. That is what it was for. That is why we asked not to be told.', to: 'g' },
    g: { text: 'All round the walls, the half-made people take their feet out of the rock.', to: 'h' },
    h: { who: 'Umbra', text: 'He has sent somebody to fetch us in. Sunny. I do not want to go in.', to: 'i' },
    i: { who: 'Solara', text: 'No. Nor do I. Kael? The smith said that it was only ever one stone. Hold us together. Not one and then the other. TOGETHER.' },
  } },

  // --- Afterwards ------------------------------------------------------------------------------------------
  mq_after: { start: [{ node: 'a' }], nodes: {
    a: { text: 'It was noon, and then for the space of a breath it was not. There is a ring on the floor of the quarry, thirty feet across, and inside it every stone is cut clean through. Your arms are shaking. Both of the swords are laughing again.', to: 'b' },
    b: { who: 'Umbra', text: 'Did you SEE that?', to: 'c' },
    c: { who: 'Solara', text: 'I did the light part.', to: 'd' },
    d: { who: 'Umbra', text: 'You did the light part. I did the part where there was not any.', do: [{ set: 'sister_home' }] },
  } },
  mq_last: { start: [{ node: 'a' }], nodes: {
    a: { text: 'He has put on a clean apron. He has got his hat in his hands, and has turned it all the way round twice. He is not looking at you. He is looking over your shoulder, at the two hilts, and one after the other they stop humming.', to: 'b' },
    b: { who: SMITH, text: 'I don\'t want anything. I only thought that I ought to come and stand where you could see me. You were seventeen. I was fifty. I could have said no. I could have said, "Come back tomorrow." I have made that sentence a good many times.', to: 'c' },
    c: { who: 'Solara', text: 'We asked you to.', to: 'd' },
    d: { who: 'Umbra', text: 'We did. We were seventeen, and we asked you to. I have got both of those, now, and they are both true, and I do not know which one to pick up. Kael. You say it.', choices: [
      { text: '"They asked you, and you told them the truth, and you stayed with them. Light your fire, smith."', to: 'forgive', tag: 'Let him off', do: [{ set: 'smith_fate', to: 'forgiven' }, { decision: 'smith', text: 'You told the man who made the swords that he had been asked, and had told the truth, and could light his fire again.' }] },
      { text: '"They were children. You were the only grown man in the room."', to: 'blame', tag: 'Say it to his face', do: [{ set: 'smith_fate', to: 'blamed' }, { decision: 'smith', text: 'You told the man who made the swords that he had been the only grown man in the room.' }] }] },
    forgive: { text: 'He nods for some time. Then he puts his hat on, and finds that it is back to front, and he starts to laugh, and it turns into the other thing half way through. "I kept the bellows oiled," he says. "I don\'t know why I did."', to: 'e' },
    blame: { text: '"Yes," says the smith. "Thank you." He says it as though you had taken something heavy off him, and put it down on the floor, where all of you could look at it.', to: 'e' },
    e: { who: SMITH, text: 'There\'s one more thing, and I would sooner tell you than have you find it. That stone. I said that it did not want to be anything. I went back in, afterwards, to see what it had been a part of.', to: 'f' },
    f: { who: SMITH, text: 'It was flat on the top, and it was worn. In the middle. The way that a step gets. It is not a quarry, that. We had dug down on to somebody\'s doorstep. There\'s a country on the other side of it. It is very quiet, and I could see the camp there, and the city, and a house that I knew, with nobody in it. I came straight out again and I built the gate.', to: 'g', do: [{ set: 'clue_doorstep' }] },
    g: { who: 'Umbra', text: 'He heard us through it. So now he knows where the door is, on our side.', to: 'h' },
    h: { who: 'Solara', text: 'Then so do we. And there are three of us.', to: 'i' },
    i: { text: 'You walk down through the heather in the last of the light. There are two lines across the moor, one in flower and one in frost, and somewhere about the Sisters they come together. They go on to the bottom of the hill, side by side, and you never do see where the one stops and the other starts.' },
  } },

  // --- Talking to them ---------------------------------------------------------------------------------------
  mq_idony: { start: [{ if: [after('chapter_seven_complete')], node: 'end' }, { if: [after('mq_bead')], node: 'bead' }, { node: 'hub' }], nodes: {
    hub: { who: 'Dame Idony', text: 'You are holding your left side open. No, do not tell me. I know why.', choices: [
      { text: '"Fight beside me."', if: [not('with_idony')], to: 'with', do: [{ set: 'with_corin', to: false }, { set: 'with_idony' }] }, { text: '"Wait for me here."', if: [after('with_idony')], to: 'wait', do: [{ set: 'with_idony', to: false }] },
      { text: '"How did you know what to say, when you came back?"', to: 'say' }, { text: '"Stay close."' }] },
    with: { who: 'Dame Idony', text: 'On the open side, then. Until you have somebody else to put there.' }, wait: { who: 'Dame Idony', text: 'With the horse. Very good. We were in the same Banner, he and I, by the look of him.' },
    say: { who: 'Dame Idony', text: 'I did not. I had a speech. It was four pages, and I lost it in a ditch. I think that if I had found it I should have read it out, and you would have been very polite, and I should have gone away again.', to: 'hub' },
    bead: { who: 'Dame Idony', text: 'I will come as far as the edge. This is between the three of you. If you want somebody to hold your coat, I am told that I am good at it.', to: 'hub' },
    end: { who: 'Dame Idony', text: 'I had something in my eye. We all did. It is a very dusty quarry.', to: 'hub' },
  } },
  mq_corin: { start: [{ if: [after('chapter_seven_complete')], node: 'end' }, { if: [after('mq_bead')], node: 'bead' }, { node: 'hub' }], nodes: {
    hub: { who: 'Corin', text: 'Not a tree on it. You could not make so much as a bucket up here.', choices: [
      { text: '"Fight beside me."', if: [not('with_corin')], to: 'with', do: [{ set: 'with_idony', to: false }, { set: 'with_corin' }] }, { text: '"Wait for me here."', if: [after('with_corin')], to: 'wait', do: [{ set: 'with_corin', to: false }] },
      { text: '"What do I say to her?"', to: 'say' }, { text: '"Stay close."' }] },
    with: { who: 'Corin', text: 'Right you are. I will be the other sword.' }, wait: { who: 'Corin', text: 'That wheel wants looking at. I would not have gone two miles on it.' },
    say: { who: 'Corin', text: 'You said that you had come too late, and that you were sorry, or something like it. I do not remember the words. I remember that you had put your sword away. I would do it like that.', to: 'hub' },
    bead: { who: 'Corin', text: 'I will stop at the edge of it, if it is all the same to you. I know what it is to be stood in front of you with a hammer, and not mean it. I would not have wanted anybody watching.', to: 'hub' },
    end: { who: 'Corin', text: 'I used to have to separate them, Wren and her mam. You stand there like a post, and then they turn round, and it is you that they are both cross with. That is how you know that it is mended.', to: 'hub' },
  } },
};
