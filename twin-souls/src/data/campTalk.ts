/** Everything that is said in Chapter Five. The rules for conversations are in dialogue.ts. */
import type { Condition, Effect } from '../story/Script';
import { GAPS, type GapId } from '../world/CampShape';
import type { HelperId } from '../story/CampDefence';
import type { Conversation } from './dialogue';

const FIGHT = 'Draw both swords.';
/** Kael has at least done what is asked before this can be said. */
const after = (flag: string): Condition => ({ flag }), not = (flag: string): Condition => ({ notFlag: flag });

export const CAMP_PARLEY: Record<string, Conversation> = {
  parley_c_orchard: { start: [{ node: 'a' }], nodes: {
    a: { text: 'Two of them, going from tree to tree with their arms out, like people looking for a chair in the dark.', to: 'hub' },
    hub: { who: 'One of the risen', text: 'Is this the place? They said that there would be a place.', choices: [
      { text: '"Yes. This is the place. You can sit down now."', to: 'mercy' },
      { text: 'Strike the two swords together. "Go back to where you came from."', to: 'fear' },
      { text: '"It is further on. Everybody is waiting for you there."', to: 'deceit' },
      { text: FIGHT }] },
    mercy: { text: 'They sit, one on each side of an apple tree, and lean back against it. After a while neither of them is doing anything except being there.', do: [{ set: 'talked_c_orchard' }, { set: 'orchard_mercy' }, { set: 'c_orchard_rest' }, { decision: 'orchard', text: 'You told two of the dead that they had found the place, and they sat down.' }] },
    fear: { text: 'They put their hands over their ears, and go away across the field, holding on to each other. They do not know what they have done.', do: [{ set: 'talked_c_orchard' }, { set: 'orchard_fear' }, { decision: 'orchard', text: 'You frightened two of the dead out of the orchard.' }] },
    deceit: { who: 'One of the risen', text: 'Further on. Well. We have come this far.', do: [{ set: 'talked_c_orchard' }, { set: 'orchard_deceit' }, { decision: 'orchard', text: 'You told two of the dead that somebody was waiting for them, further on.' }] },
  } },
  parley_c_riders: { start: [{ node: 'a' }], nodes: {
    a: { who: 'King\'s man', text: 'We\'re only counting. There\'s no law against counting. He said to count the tents, and see which way the wind sits, and come back.', to: 'hub' },
    hub: { text: 'There is a little jar on his belt, stopped with a rag. It smells of pitch.', choices: [
      { text: '"There are children in those tents. Go and count them."', to: 'mercy' },
      { text: '"I can see which way the wind sits. It is behind me."', to: 'fear' },
      { text: '"I have come from him. He wants you back at once."', to: 'deceit' },
      { text: '"Who wants to know about the wind?"', to: 'who' },
      { text: FIGHT }] },
    who: { who: 'King\'s man', text: 'The Marshal. He never says what for. He\'s not a talker. He\'s got a great many torches, though, for somebody who goes to bed at nine.', do: [{ set: 'clue_wind' }], to: 'hub' },
    mercy: { text: 'He looks at the tents for some time. A very small boy is trying to put a hat on a goat. "I make that none," says the King\'s man, and he tears out the page. "I make that no tents at all."', do: [{ set: 'talked_c_riders' }, { set: 'riders_mercy' }, { set: 'c_riders_gone' }, { decision: 'riders', text: 'You asked two of the Marshal\'s men to count the children. They went home instead.' }] },
    fear: { text: 'They run very well, for men in boots. The jar is left rolling about in the stubble.', do: [{ set: 'talked_c_riders' }, { set: 'riders_fear' }, { set: 'c_riders_gone' }, { decision: 'riders', text: 'You chased two of the Marshal\'s men out of the field.' }] },
    deceit: { who: 'King\'s man', text: 'Back? Now? Without the wind? He\'ll have our ears. Right you are, sir. North, was it?', do: [{ set: 'talked_c_riders' }, { set: 'riders_deceit' }, { set: 'c_riders_gone' }, { decision: 'riders', text: 'You sent two of the Marshal\'s men back to him with nothing in their book.' }] },
  } },
};
export const CAMP_AT_REST: Record<string, string> = { c_orchard: 'c_orchard_rest' };

// --- The gaps -------------------------------------------------------------------------------------------------

const HELPER_LINES: { id: HelperId; name: string; if: Condition[]; yes: string }[] = [
  { id: 'idony', name: 'Idony', if: [after('u_opened')], yes: 'Idony walks the gap from one end to the other, and puts her shield down in the middle of it. "Yes," she says. "I can be a wall."' },
  { id: 'corin', name: 'Corin', if: [after('corin_saved'), after('c_corin_met')], yes: 'Corin tries each post with his shoulder, and mends one. "I will be here," he says. "Tell Wren that I ate something."' },
  { id: 'brannoc', name: 'Brannoc', if: [after('c_brannoc_met')], yes: '"South road again," says Brannoc. "I held one of these before, with a good deal less wall." He sounds nearly cheerful.' },
  { id: 'hesper', name: 'Hesper', if: [after('c_hesper_met')], yes: 'Hesper gives her crook a turn in the air. "I have kept worse than them out of a field," she says. "Rams."' },
  { id: 'baker', name: 'the baker', if: [{ flag: 'ch3_bell', is: 'silent' }, after('c_baker_met')], yes: '"I have my peel," says the baker, and shows you. It is eight feet long. "I can put a loaf at the back of the oven with this. I can certainly put one of them back over a wall."' },
  { id: 'townswoman', name: 'the woman with the cart', if: [{ flag: 'ch3_bell', is: 'rung' }, after('c_baker_met')], yes: 'She tips the cart on its side in the gap, takes off one wheel, and rolls up her sleeves. "That was all I had," she says. "They are not getting past it."' },
];
/** The sign at a gap. {west}, {road} and {east} are filled in with what it holds and what Tam counts. */
const gapTalk = (id: GapId, name: string): Conversation => ({
  start: [{ node: 'a' }],
  nodes: {
    a: { text: `This is ${name}. {${id}}`, choices: [
      ...HELPER_LINES.map((h) => ({ text: `Ask ${h.name} to stand here.`, if: h.if, to: h.id, do: [{ set: `post_${h.id}`, to: id }, ...(h.id === 'idony' || h.id === 'corin' ? [{ set: `with_${h.id}`, to: false }] : []), { run: 'posts' }] as Effect[] })),
      { text: 'What stops them best?', to: 'help' }, { text: 'Leave it as it is.' }] },
    help: { who: 'Hesper', text: 'It is four squares wide. Put something in every square, or they come round the end and you have wasted your nails. Two rows are better than one. Stone is best, and then planks. A barricade is no higher than your chest, but it tires them. And light a fire. They do not mind it, but we do better if we can see.', to: 'a' },
    ...Object.fromEntries(HELPER_LINES.map((h) => [h.id, { text: h.yes, to: 'a' }])),
  },
});

export const CAMP_DIALOGUE: Record<string, Conversation> = {
  // --- Coming in --------------------------------------------------------------------------------------------------
  camp_opening: { start: [{ node: 'a' }], nodes: {
    a: { text: 'You smell it before you see it: wood smoke, wet wool, onions, and a great many people being brave. The camp begins at the toll house and goes on over the hill.', to: 'b' },
    b: { text: 'He sent them all to one place. You had thought of it as a number. It has washing lines.', to: 'c' },
    c: { who: 'Solara', text: 'Kael, there are children here. There are hundreds.', to: 'd' },
    d: { who: 'Umbra', text: 'And one road in from the south, and one road out to the north, and flat ground between. I should like to know who chose it.', to: 'e' },
    e: { text: 'A woman with her sleeves rolled up is coming down the road towards you, drying her hands on her apron. She stops. Then she comes on rather faster.', to: 'f' },
    f: { who: 'Maren', text: 'You are thinner. Never mind that now. I am at the house with the green door. Come and see me when you have looked at the wall, and do not tell me that it is a good wall.', do: [{ set: 'c_arrived' }] },
  } },
  camp_maren: { start: [{ if: [after('chapter_five_complete')], node: 'end' }, { if: [after('camp_dead'), not('c_wave3')], node: 'dead' }, { if: [after('camp_settled')], node: 'slept' }, { if: [after('c_wave1')], node: 'tired' }, { if: [after('c_maren_met')], node: 'hub' }, { node: 'a' }], nodes: {
    a: { who: 'Maren', text: 'We had six graves at Harrowmere. I dug two of them. On the night that it called, I was sitting up with the kettle, and old Aldous came to the door and asked if I had seen his spectacles.', to: 'b' },
    b: { who: 'Maren', text: 'He was very polite about it. I found them for him, too. They were on his head. Then I woke everybody, and we walked. Eleven of us and a dog, and by the second day there were four thousand, and all of them going the same way.', to: 'c' },
    c: { text: '"The dead?" you ask. "Behind us," says Maren. "They are not chasing us. That is what nobody will understand. They are going to Ostrey, because he is calling them there. We are only in the road."', to: 'd' },
    d: { who: 'Maren', text: 'They come when it gets dark, and they walk through whatever is in front of them. Hesper says that there is a wall. She is out there, looking at it as if it owed her money.', to: 'hub', do: [{ set: 'c_maren_met' }] },
    hub: { who: 'Maren', text: 'What do you need?', choices: [
      { text: '"See to these cuts, if you would."', to: 'heal', do: [{ heal: 999 }] },
      { text: '"Have you any potions to spare?"', if: [not('c_maren_potions')], to: 'potions', do: [{ set: 'c_maren_potions' }, { give: 'potion', count: 2 }] },
      { text: '"Who else came from Harrowmere?"', to: 'who' },
      { text: '"I shall go and look at the wall."' }] },
    heal: { who: 'Maren', text: 'Sit. Not there, that is somebody\'s. There. You used to come to me with one of these a month. Now it is one an hour.', to: 'hub' },
    potions: { who: 'Maren', text: 'Two. Do not be noble about them. I am tired of finding full bottles on people.', to: 'hub' },
    who: { who: 'Maren', text: 'All of us who were left. Tam is up on the wall, counting things, because he is good at it and nobody can make him stop. Brannoc is by the fire. Wren is at the well. She has been asking for you, and she would not say why.', to: 'hub' },
    tired: { who: 'Maren', text: 'We are all still here. I have counted twice. But nobody has slept, Kael. There are five families in the row behind the fire who are ready to murder one another. A man who has slept is worth two who have not.', to: 'hub' },
    slept: { who: 'Maren', text: 'Listen to that. That is snoring. That is the best thing that I have heard since the spring.', to: 'hub' },
    dead: { who: 'Maren', text: 'I am not going to tell you whether you were right. I have been wrong in both directions. Come back in the morning, that is all.', to: 'hub' },
    end: { who: 'Maren', text: 'I read it. All of it. They had measured the ground for us, and dug the wells, before there was anybody to put here. I should like to be angry, and I find that I have to change some dressings first.', to: 'hub' },
  } },
  camp_hesper: { start: [{ if: [after('chapter_five_complete')], node: 'end' }, { if: [after('c_wave2')], node: 'two' }, { if: [after('c_wave1')], node: 'one' }, { if: [after('c_hesper_met')], node: 'hub' }, { node: 'a' }], nodes: {
    a: { who: 'Hesper', text: 'Sheep wall. My mother\'s mother\'s people built it. It is a good wall, and it has three holes in it. That is the mill gap on your right, as you look at the field, and the orchard gap on your left, and the road goes through the middle.', to: 'b' },
    b: { who: 'Hesper', text: 'They will not climb it. They walk, that is all, and if there is a way through, they walk through it. So we want there not to be a way through. Every gap is eight paces. Four squares. Something in every square.', to: 'c' },
    c: { who: 'Hesper', text: 'There is timber and stone lying all over the place, and more in the field. Fences are quick. Planks are better. Stone is best. I have put a new thing on your list: a barricade, sharp at the front. It is cheap, and it wears them out.', to: 'd', do: [{ set: 'c_hesper_met' }, { give: 'timber', count: 12 }, { give: 'stone', count: 8 }] },
    d: { who: 'Hesper', text: 'Tam will count them for you. Go and stand in a gap, and you will see how it does against what he counts. When you are ready, hit that bit of iron beside the fire. Nobody will start without you. They never do.', to: 'e' },
    e: { who: 'Hesper', text: 'You can only stand in one gap yourself. If one of the others will not hold, you will have to go there as well, and you will be tired. So mind all three.', to: 'hub' },
    hub: { who: 'Hesper', text: 'Well?', choices: [
      { text: '"Tell me again about the wall."', to: 'again' }, { text: '"Could somebody stand in a gap?"', to: 'people' }, { text: '"How is the ewe?"', if: [after('ewe_freed')], to: 'ewe' }, { text: '"I had better get on."' }] },
    again: { who: 'Hesper', text: 'Four squares to a gap, on the line of the wall, or one step in front of it or behind. Something in every square. Two deep, if you can. A square with nothing in it halves all the rest, because they come round the end.', to: 'hub' },
    people: { who: 'Hesper', text: 'Anybody who has said more than good morning to you. Go to the gap, and call them over. I will do it myself, if I am asked nicely. And they stand better if they have slept.', to: 'hub' },
    ewe: { who: 'Hesper', text: 'She walked the whole way in front. She thinks that she is leading us somewhere.', to: 'hub' },
    one: { who: 'Hesper', text: 'It held. More or less. They have broken some of it, and they will be back, and Tam says that the most of them are coming by the mill, next time. People have brought more timber. It is where it was before.', to: 'hub' },
    two: { who: 'Hesper', text: 'One more like that, I think. One more, and it will be all of them. I would rather be bored.', to: 'hub' },
    end: { who: 'Hesper', text: 'It is still standing. You have put a deal of rubbish in it, but it is still standing. I shall leave your bits where they are. Somebody will want to know that we were here.' },
  } },
  camp_tam: { start: [{ if: [after('chapter_five_complete')], node: 'end' }, { if: [after('c_wave3')], node: 'dawn' }, { if: [after('camp_dead')], node: 'three' }, { if: [after('c_wave2')], node: 'drum' }, { if: [after('c_wave1')], node: 'two' }, { node: 'a' }], nodes: {
    a: { who: 'Tam', text: 'Kael! I\'m lookout. I\'m official. I\'ve got a whistle. There\'s three for the mill, eight for the road and two for the orchard, and one\'s got no hat, and that\'s only tonight.', to: 'hub', do: [{ set: 'c_tam_met' }] },
    hub: { who: 'Tam', text: 'You have to have more wall than they have people. That\'s all it is. It\'s just sums.', choices: [{ text: '"How do you count them, in the dark?"', to: 'how' }, { text: '"Could I borrow the whistle?"', if: [after('c_wave1'), not('c_whistle')], to: 'whistle', do: [{ set: 'c_whistle' }, { give: 'lookout_whistle' }] }, { text: '"Good man. Keep counting."' }] },
    whistle: { who: 'Tam', text: 'It\'s my official whistle. All right. But it\'s only lent. I want it back when you\'ve finished saving everybody.', to: 'hub' },
    how: { who: 'Tam', text: 'You don\'t look at them. You look at the stars low down, and count the ones that go out.', to: 'hub' },
    two: { who: 'Tam', text: 'It\'s the mill side tonight. Eleven. They\'ve found out that it\'s flatter. And eight on the road and seven for the orchard. I did it three times.', to: 'hub' },
    drum: { who: 'Tam', text: 'There\'s a drum. Can you hear it? It isn\'t like the others. The others don\'t keep in step.', to: 'hub' },
    three: { who: 'Tam', text: 'It\'s everybody. I ran out of stars. I\'m not frightened, I\'m just telling you what I saw.', to: 'hub' },
    dawn: { who: 'Tam', text: 'They\'ve stopped! They\'ve all just stopped. But, Kael, there\'s lights on the other side. On the north road. And they\'re torches. The dead don\'t carry torches.', to: 'hub' },
    end: { who: 'Tam', text: 'I was going to be a knight. I think I might be a person who counts. Somebody ought to have counted us before.', to: 'hub' },
  } },
  camp_brannoc: { start: [{ if: [after('chapter_five_complete')], node: 'end' }, { if: [after('c_brannoc_met')], node: 'hub' }, { if: [after('brannoc_helped')], node: 'friend' }, { node: 'a' }], nodes: {
    a: { who: 'Brannoc', text: 'Sergeant Brannoc. I was on the south road at Harrowmere, on the wrong side of it. The healer found me under a hedge, and has been rude to me ever since. I heard that you were a good man to stand behind.', to: 'b' },
    friend: { who: 'Brannoc', text: 'There you are, sir. You bound this leg up for me, and I have walked sixty miles on it. I thought that you would like to know. I had hoped to have it up on a stool by now, with my brother\'s bees.', to: 'b' },
    b: { who: 'Brannoc', text: 'I will take a gap, if you will have me. I cannot run about. But I have never had to run in order to stand still.', to: 'hub', do: [{ set: 'c_brannoc_met' }] },
    hub: { who: 'Brannoc', text: 'Call me when you want me.', choices: [{ text: '"What do you know of the Marshal?"', to: 'marshal' }, { text: '"Rest the leg."' }] },
    marshal: { who: 'Brannoc', text: 'Everard Coyle. He is not a cruel man. I wish that he were, it would be easier to explain. He writes a thing down, and then he does it. If it were written down to walk into the sea, he would want to know what time.', to: 'hub' },
    end: { who: 'Brannoc', text: 'So it was written before we ever marched. I have been lying awake over that night for a year, thinking that if I had been quicker, or slower. And it was in a drawer all the time, with a seal on it.' },
  } },
  camp_wren: { start: [{ if: [after('chapter_five_complete')], node: 'end' }, { if: [after('c_wren_told'), after('corin_saved')], node: 'glad' }, { if: [after('c_wren_told')], node: 'later' }, { if: [not('c_wave1')], node: 'wait' }, { if: [after('corin_saved')], node: 'saved' }, { if: [after('corin_lost')], node: 'lost' }, { node: 'asked' }], nodes: {
    wait: { who: 'Wren', text: 'There is something that I have to ask you, and I have practised it, and it takes longer than you have got before dark. Come back when they have gone.' },
    saved: { who: 'Wren', text: 'You brought him back. I do not mean that you brought him home. He was gone, and you brought him back. He will not talk about it, so I thought that I had better.', to: 'saved2' },
    saved2: { who: 'Wren', text: 'He is by the barn. He has been making something, and he keeps hiding it under his coat. He wants to stand on the wall. I said that I would ask you to look after him, and he said that he would ask you to let him look after you. So there it is.', to: 'thanks', do: [{ set: 'c_wren_told' }] },
    thanks: { who: 'Solara', text: 'That was one thing. Whatever else there is, there was that one thing.' },
    lost: { who: 'Wren', text: 'You were at the chapel when my father died. Everybody goes quiet when I come up, so I know that there is something. You were there. I want to know what happened.', choices: [
      { text: '"He was gone before I came. I fought what was left. He said your name at the end."', to: 'truth', tag: 'The truth', do: [{ set: 'wren_told', to: 'truth' }, { decision: 'wren', text: 'You told Wren how her father died.' }] },
      { text: '"It was quick. He did not know anything about it."', to: 'lie', tag: 'A kindness that is not true', do: [{ set: 'wren_told', to: 'lie' }, { decision: 'wren', text: 'You told Wren that her father had felt nothing.' }] },
      { text: '"I killed him, Wren. I could not find another way."', to: 'plain', tag: 'All of it', do: [{ set: 'wren_told', to: 'truth' }, { decision: 'wren', text: 'You told Wren that you had killed her father.' }] }] },
    truth: { who: 'Wren', text: 'He did? Out loud? He never used it. It was always "you", or "trouble". Thank you. I would rather have it than not. It is mine, now.', to: 'done' },
    plain: { text: 'She does not say anything for a long time. Then she picks up the bucket, and fills it, and holds it out to you, because your hands are shaking.', to: 'plain2' },
    plain2: { who: 'Wren', text: 'You could have said that it was quick. I should have known, though. I should have looked at you, and known. Drink that.', to: 'done' },
    lie: { text: '"Oh. Good. That is good, then." She looks at you for rather too long. "Everybody says that," says Wren.', to: 'done' },
    done: { who: 'Wren', text: 'I am going to carry water to the gaps tonight. Somebody has to. He would have.', do: [{ set: 'c_wren_told' }] },
    asked: { who: 'Wren', text: 'They say that you were in Harrowmere, afterwards. My father is a cooper. Corin Hale. A big man, with a hammer. He went back for people, and I have not seen him since. Did you?', choices: [
      { text: '"Yes. He walked out of there on his own feet."', to: 'found', do: [{ set: 'corin_saved' }, { set: 'corin_fate', to: 'saved' }, { decision: 'wren', text: 'You told Wren that her father was alive, and he was.' }] },
      { text: '"Yes. I am sorry, Wren. He did not come out."', to: 'gone', do: [{ set: 'corin_lost' }, { set: 'corin_fate', to: 'lost' }, { set: 'wren_told', to: 'truth' }, { decision: 'wren', text: 'You told Wren that her father was dead.' }] }] },
    found: { text: 'She puts down both buckets. Behind you, somebody large has just come round the corner of the barn with an armful of planks, and has stopped, and has let go of all of them.', to: 'found2', do: [{ run: 'corin_comes' }] },
    found2: { who: 'Wren', text: 'Da?', do: [{ set: 'c_wren_told' }] },
    gone: { who: 'Wren', text: 'I thought so. I have thought so for months. It is only that nobody had said it, and it was very loud, not being said.', to: 'done' },
    glad: { who: 'Wren', text: 'He mended the handle on this bucket. It was not broken. He says that it was about to be.' },
    later: { who: 'Wren', text: 'Water? There is plenty. It is a very good well. Somebody dug it this spring, and lined it, and went away again. I keep wondering who does that.', do: [{ set: 'clue_well' }] },
    end: { who: 'Wren', text: 'The well. They dug it for us before we had anything to run away from. I have been drinking it for a fortnight. I am going to go on drinking it, too. It is only water. It did not know.' },
  } },
  camp_corin: { start: [{ if: [after('chapter_five_complete')], node: 'end' }, { if: [after('c_corin_met')], node: 'hub' }, { node: 'a' }], nodes: {
    a: { who: 'Corin', text: 'I have thought a good deal about what I should say to you, and it all comes out as barrels. I am a cooper. I know how to make a thing that holds, if the pressure is on the outside. That wall is a barrel lying down.', to: 'b' },
    b: { who: 'Corin', text: 'I know what they are, out there. I was one, for a night. It is not like being angry. It is like being late. If you see me go quiet, say my name.', to: 'hub', do: [{ set: 'c_corin_met' }] },
    hub: { who: 'Corin', text: 'Where do you want me?', choices: [
      { text: '"Beside me."', if: [not('with_corin')], to: 'with', do: [{ set: 'post_corin', to: '' }, { set: 'with_idony', to: false }, { set: 'with_corin' }, { run: 'posts' }] },
      { text: '"Stay here, for now."', if: [after('with_corin')], to: 'stay', do: [{ set: 'with_corin', to: false }, { run: 'posts' }] },
      { text: '"At one of the gaps. I will show you which."', to: 'gap' }, { text: '"Rest, while you can."' }] },
    with: { who: 'Corin', text: 'Right. I will do the ones on the left. I have always been better on the left.' },
    stay: { who: 'Corin', text: 'I will be by the barn. There is always something that wants hitting with a hammer.' },
    gap: { who: 'Corin', text: 'Go and stand in it, and shout. I will bring my own nails.' },
    end: { who: 'Corin', text: 'Wren read it to me. So nobody was careless. All that time I have been going over it, wondering who was careless. I think I liked it better when somebody was careless.', to: 'hub' },
  } },
  idony_camp: { start: [{ if: [after('chapter_five_complete')], node: 'end' }, { if: [after('camp_dead'), not('c_wave3')], node: 'dead' }, { node: 'hub' }], nodes: {
    hub: { who: 'Dame Idony', text: 'Four thousand people, and one of them has given me a turnip. What do you want me to do?', choices: [
      { text: '"Fight beside me."', if: [not('with_idony')], to: 'with', do: [{ set: 'post_idony', to: '' }, { set: 'with_corin', to: false }, { set: 'with_idony' }, { run: 'posts' }] },
      { text: '"Wait by the fire."', if: [after('with_idony')], to: 'wait', do: [{ set: 'with_idony', to: false }, { run: 'posts' }] },
      { text: '"What do you make of this place?"', to: 'place' }, { text: '"Eat the turnip."' }] },
    with: { who: 'Dame Idony', text: 'Good. I am no use at standing about. I start tidying things.' },
    wait: { who: 'Dame Idony', text: 'By the fire. Very well. You know where I am. If you want me at one of the gaps, stand in it and call.' },
    place: { who: 'Dame Idony', text: 'I read the order that sent them here. I thought, how well he has planned it. Water, and flat ground, and a wall. I actually thought, how kind. You do not find a place like this in one night, Kael. Somebody went out and looked for it.', to: 'hub', do: [{ set: 'clue_idony' }] },
    dead: { who: 'Dame Idony', text: 'I have fought beside worse than the dead. I have fought beside the Fourth Banner. Tell me where to stand.', to: 'hub' },
    end: { who: 'Dame Idony', text: 'That date. I read out your charge eleven days after that date. I stood in front of you and read it, and the thing that you had refused to do was already in a drawer, done. I am going to be angry about this for a very long time, and I wanted you to know that it is not at you.', to: 'hub' },
  } },
  camp_baker: { start: [{ if: [after('chapter_five_complete')], node: 'end' }, { if: [after('c_baker_met')], node: 'hub' }, { node: 'a' }], nodes: {
    a: { who: 'The baker', text: 'You are the one with the swords. We woke up on a staircase, thirty-nine of us, with no shoes on, and a lady told us who had seen to it. I have been wanting to give you something, and all that I have is bread.', to: 'b' },
    b: { who: 'The baker', text: 'There is a woman who should be here. She has a cart, and three children. She went out by the east road with the rest, and none of the east road people have come. They never heard any bell, you see. They are still sitting out there, waiting for it. I hope that is what it is.', to: 'hub', do: [{ set: 'c_baker_met' }, { give: 'ration', count: 3 }] },
    hub: { who: 'The baker', text: 'I have got the inn oven going. You would be surprised how much less frightened people are when something is rising.', choices: [{ text: '"Could you hold a gap?"', to: 'gap' }, { text: '"Keep it going."' }] },
    gap: { who: 'The baker', text: 'I have been hitting dough for thirty years. Stand where you want me, and call.', to: 'hub' },
    end: { who: 'The baker', text: 'Four thousand. He knew how many loaves it would be, before I did. That is what I cannot get over.' },
  } },
  camp_townswoman: { start: [{ if: [after('chapter_five_complete')], node: 'end' }, { if: [after('c_baker_met')], node: 'hub' }, { node: 'a' }], nodes: {
    a: { who: 'A woman with a cart', text: 'It is you. We heard your bell, and we went home, and we had one night in our own beds. Then they got up out of the churchyard. So we came out again. It is quicker the second time. You know what to leave behind.', to: 'b' },
    b: { who: 'A woman with a cart', text: 'The baker would not come. He had only just woken up. He had forty of them walking round and round the square, and he said that he had lit the oven, and he was not leaving it. That is his place, there, by the fire. We are keeping it for him.', to: 'c' },
    c: { text: 'There is a gap in the ring of people round the fire, about as wide as a baker. Somebody has put a loaf on it, on a clean cloth. It is quite stale. Nobody has touched it.', to: 'hub', do: [{ set: 'c_baker_met' }] },
    hub: { who: 'A woman with a cart', text: 'I am not saying that you should not have rung it. I am saying that I should like you to look at that loaf.', choices: [{ text: '"Could you hold a gap?"', to: 'gap' }, { text: 'Look at it.' }] },
    gap: { who: 'A woman with a cart', text: 'I have three children under seven. I can hold anything. Stand where you want me, and call.', to: 'hub' },
    end: { who: 'A woman with a cart', text: 'So it was never going to matter which road we took. I do not know if that makes it better. The little one has eaten the baker\'s loaf. I think that he would have been pleased.' },
  } },
  camp_boy: { start: [{ if: [after('chapter_five_complete')], node: 'end' }, { node: 'a' }], nodes: {
    a: { who: 'The boy', text: 'I\'m Tam\'s deputy. He has the whistle and I have the sword. If the whistle breaks, I\'m to shout "Whistle".' },
    end: { who: 'The boy', text: 'I guarded the goat all night. Nobody took it. It took my hat.' },
  } },
  gap_west: gapTalk('west', GAPS[0].name), gap_road: gapTalk('road', 'the road gap'), gap_east: gapTalk('east', GAPS[2].name),

  // --- The nights ---------------------------------------------------------------------------------------------------
  strike_iron: { start: [{ node: 'a' }], nodes: {
    a: { text: 'The iron will bring everybody inside, and after that it will be dark. Where will you make your stand?\n\nThe mill gap: {west}\nThe road gap: {road}\nThe orchard gap: {east}', choices: [
      { text: 'The mill gap.', do: [{ set: 'c_stand', to: 'west' }] }, { text: 'The road gap.', do: [{ set: 'c_stand', to: 'road' }] }, { text: 'The orchard gap.', do: [{ set: 'c_stand', to: 'east' }] },
      { text: 'Not yet. There is more to build.', do: [{ set: 'c_stand', to: '' }] }] } } },
  night_1: { start: [{ node: 'a' }], nodes: {
    a: { text: 'The last light goes off the hill. One after another people stop talking. Then, out in the stubble, somebody coughs, who has not needed to cough for a hundred years.', to: 'b' },
    b: { who: 'Tam', text: 'There! There they are! It\'s what I said! It\'s exactly what I said!', to: 'c' },
    c: { text: 'They come on without hurrying, in their good clothes. A man is carrying his boots, so as not to wake anybody.' } } },
  night_2: { start: [{ node: 'a' }], nodes: {
    a: { text: 'Tonight there are soldiers among them. They have been under a field forty miles south since some war that nobody won. They have found their places in the line, and they are keeping them.', to: 'b' },
    b: { who: 'Umbra', text: 'He has been calling further. He is getting better at it.' } } },
  night_3: { start: [{ if: [{ flag: 'camp_dead', is: 'in' }], node: 'in' }, { node: 'out' }], nodes: {
    in: { text: 'It is very strange, to stand at a wall with the dead on both sides of it. The ones in the gaps have dressed their line. The people behind them have stopped screaming, and somebody has handed one of them a mug of tea, from habit. He is holding it carefully.', to: 'last' },
    out: { text: 'The drum is out in the field, in the dark, a long way in front of the wall. For a time it is all that you can hear. Then there is something else, under it, like the sea.', to: 'last' },
    last: { who: 'Tam', text: 'It\'s all of them. Kael, it\'s all of them.' } } },
  called: { start: [{ node: 'a' }], nodes: {
    a: { text: 'It is a little after midnight when the voice speaks to the ones inside. It does it kindly. "You are facing the wrong way," it says. Most of them do not move. Two of them turn round.', to: 'b' },
    b: { who: 'Solara', text: 'They held as long as they could. Do it quickly, Kael, before they hurt somebody and have to know it.' } } },
  morning_1: { start: [{ node: 'a' }], nodes: {
    a: { text: 'When it begins to get light they stop. They look about them, like people who have come into a room and forgotten what for. Then they lie down where they are.', to: 'b' },
    b: { who: 'Hesper', text: 'That was the first night, and that was a small one. Mend it. Make it better. I am going to have a sit-down.' } } },
  morning_2: { start: [{ node: 'a' }], nodes: {
    a: { text: 'It is over. Along the wall people are laughing much too loudly. Then it stops, all at once, from one end to the other. They are listening.', to: 'b' },
    b: { text: 'There is a drum on the south road. It is broad daylight, and somebody is marching.' } } },
  morning_3: { start: [{ if: [{ flag: 'camp_dead', is: 'in' }], node: 'in' }, { node: 'out' }], nodes: {
    in: { text: 'It gets light. All along the wall the dead are standing where they were put, and behind them four thousand people are alive. A small girl walks up to one of them, and gives him back his button.', to: 'last' },
    out: { text: 'It gets light. There were four hundred of them out there, last night. The drum begins again, by itself. There are perhaps a hundred and fifty. They dress their line, and leave the gaps in it.', to: 'last' },
    last: { who: 'Tam', text: 'Kael. There\'s lights on the north road. Torches. The dead don\'t carry torches.' } } },
  settled_done: { start: [{ node: 'a' }], nodes: {
    a: { text: 'The last peg goes in. There is a pause. One of the babies thinks about it, and does not cry. From under the inn wall comes the sound of a goat, lying down.', to: 'b' },
    b: { who: 'Maren', text: 'Do not move. Do not anybody move. I think that they have gone off. Oh, well done.', do: [{ decision: 'settled', text: 'You found five households the right place to sleep, and they slept.' }] } } },

  // --- The army --------------------------------------------------------------------------------------------------------
  camp_army: { start: [{ if: [{ flag: 'm_choice', is: 'accept' }], node: 'thrale' }, { node: 'kerrow' }], nodes: {
    kerrow: { text: 'Four hundred of the dead come up the road in step, with snow still on their shoulders, and halt a hundred paces off. One of them walks forward by herself, with a book under her arm. Behind you somebody has begun to scream.', to: 'kerrow2' },
    kerrow2: { who: 'Sergeant Kerrow', text: 'Beg pardon, sir. We were at the city gate, and it kept on calling us. I read them the roll, and they stood. But I can\'t read it for ever. I thought, if we had something to do. They were always better with something to do.', to: 'kerrow3' },
    kerrow3: { who: 'Sergeant Kerrow', text: 'You\'ve a wall there, sir, and not many to stand on it. We\'ve four hundred and twelve, and nobody to stand in front of. Let us in, and we\'ll stand in your gaps.', to: 'ask' },
    thrale: { text: 'Four hundred of the dead come up the road in step, with snow still on their shoulders, and halt a hundred paces off. General Thrale walks forward by himself, and takes off his helmet to the wall. Behind you somebody has begun to scream.', to: 'thrale2' },
    thrale2: { who: 'General Thrale', text: 'Sir Kael. We went to a city to be revenged on a King, and he was out. I find that I am standing outside a wall, with hungry people inside it, and the King\'s men have sealed neither end yet. I have seen how that finishes. I should not care to see it twice.', to: 'thrale3' },
    thrale3: { who: 'General Thrale', text: 'You are short of a garrison, and I have one. Open your gaps, and we shall stand in them.', to: 'ask' },
    ask: { text: 'Everybody who can walk has come down to the wall. They look at the dead, and then they look at you.', to: 'maren' },
    maren: { who: 'Maren', text: 'There are people here who buried their husbands in the spring, and met them on the road in the autumn. You cannot ask them to sleep next to that. And if he calls, and those turn round, they will be inside.', to: 'brannoc' },
    brannoc: { who: 'Brannoc', text: 'There are eighteen coming for this gap tonight, sir, and it is made out of a cart. If those stand out in that field in the dark, by themselves, there will be a good many fewer of them in the morning. They know it, too. They have still asked.', to: 'swords' },
    swords: { who: 'Umbra', text: 'She is right, and he is right. I am sorry, Kael. It is one of those.', to: 'choose' },
    choose: { text: 'The drum has stopped. They are waiting to be told.', choices: [
      { text: '"Open the gaps. Let them in."', to: 'in', tag: 'They will stand in every gap. When he calls, some may turn.', do: [{ set: 'camp_dead', to: 'in' }, { decision: 'dead', text: 'You let the dead of Cairnhold inside the walls, to stand beside the living.' }] },
      { text: '"Not inside. Will you hold the field?"', to: 'out', tag: 'Fewer will reach the wall. Many of them will be lost.', do: [{ set: 'camp_dead', to: 'out' }, { decision: 'dead', text: 'You kept the dead of Cairnhold outside, and they held the field for you.' }] }] },
    in: { text: 'They come in through the road gap in twos, very quietly, keeping to the edges, like people who are late for church. Nobody speaks. Then old Pardoe moves his blanket along the wall, about a foot, to make room.' },
    out: { text: 'Nobody argues. An order is given, and four hundred of the dead turn about, and walk out into the stubble, and stand in it, facing south. After a time somebody on the wall begins to clap, and is ashamed, and stops.' } } },
  camp_marshal: { start: [{ node: 'a' }], nodes: {
    a: { who: 'Everard Coyle', text: 'Eleven buckets. I have been asked for eleven more. Nobody has given me a reason, and I find that I have not needed one.', to: 'hub' },
    hub: { text: 'He has taken his gloves off. He does not seem to know where to put them.', choices: [{ text: '"Did you never ask what it was for?"', to: 'ask' }, { text: '"What is on Greywater?"', to: 'grey' }, { text: '"Carry on."' }] },
    ask: { who: 'Everard Coyle', text: 'It said that I need not be told. I was rather grateful. I thought that it was a kindness.', to: 'hub' },
    grey: { who: 'Everard Coyle', text: 'An island. It is mostly shelves. Every order that has ever been sealed in red has a copy there, and one woman keeps it. She was very civil to me. She asked whether I had read what I was signing for, and I said no, and she wrote that down.', to: 'hub' } } },
  camp_leader: { start: [{ if: [{ flag: 'm_choice', is: 'accept' }, after('chapter_five_complete')], node: 'thraleEnd' }, { if: [after('chapter_five_complete')], node: 'kerrowEnd' }, { if: [{ flag: 'm_choice', is: 'accept' }], node: 'thrale' }, { node: 'kerrow' }], nodes: {
    kerrow: { who: 'Sergeant Kerrow', text: 'All present, sir. I shall read it through again at midnight. That\'s when it tries hardest.' },
    thrale: { who: 'General Thrale', text: 'I held a pass for eleven years and lost nobody. I intend to be very annoying to whoever comes up that road.' },
    kerrowEnd: { who: 'Sergeant Kerrow', text: 'I\'ve started a new page, sir. "Held the south road." Nobody ever let me write down something we\'d held.' },
    thraleEnd: { who: 'General Thrale', text: 'So there was a list, and we were on it, and so were you, and so was a village. He is a thorough man, your King. I had always thought that it was only me.' } } },

  // --- The Marshal --------------------------------------------------------------------------------------------------------
  marshal: { start: [{ node: 'a' }], nodes: {
    a: { text: 'Sixty men, with a torch each, are standing across the north road in a very straight line. In front of them is a tall man in a grey cloak. He is reading from a folded paper. He finishes the page before he looks up.', to: 'b' },
    b: { who: 'The Marshal', text: 'Sir Kael. Everard Coyle, Marshal of the Kingdom. I had you down for Tuesday. You will be good enough to stand to one side.', to: 'hub' },
    hub: { text: 'Behind him, one of the sixty is crying, without moving his face.', choices: [
      { text: '"What are the torches for?"', to: 'why' }, { text: '"There are four thousand people in there."', to: 'four' }, { text: '"You had men counting the tents."', if: [after('c_riders_seen')], to: 'men' }, { text: '"You are not coming past me."', to: 'no' }] },
    why: { who: 'The Marshal', text: 'Whoever dies in that camp gets up again, and walks to Ostrey. So do those who come after them. There are sixty thousand people east of here. Fire is the only thing that leaves nobody to get up. I have done the sum many times. I had hoped to find a mistake in it.', to: 'hub' },
    four: { who: 'The Marshal', text: 'Four thousand and eleven. There were two births. I do not do this because I cannot count, Sir Kael.', to: 'hub' },
    men: { who: 'The Marshal', text: 'I like to know which way the wind is. If it is done badly, it takes longer.', to: 'hub' },
    no: { who: 'The Marshal', text: 'We held that wall for three nights, you will say, and nobody got up. Yes. I watched it. It was very fine. It is not in my orders.', to: 'dead' },
    dead: { text: 'He gives his paper to the man behind him, to hold, and takes the man\'s torch. Then he walks past you to the nearest tent, and touches it, quite gently, as one might light a candle for somebody else.', to: 'fire', do: [{ run: 'marshal_lights' }] },
    fire: { who: 'Solara', text: 'The tents, Kael! If it gets hold, it will go right through them. Beat it out! Never mind him, beat it out!' } } },
  marshal_yields: { start: [{ node: 'a' }], nodes: {
    a: { text: 'He goes down on one knee, and finds that he cannot get up from it. All along the row people are beating at the last of the fire with blankets, and buckets, and their hats. Nobody has run away.', to: 'b' },
    b: { who: 'The Marshal', text: 'They ought to have run. It says that they would run. It says it here.', to: 'c' },
    c: { text: 'Behind him, sixty men are looking at sixty torches as if they had never seen them before.', to: 'choose' },
    choose: { who: 'The Marshal', text: 'I yield. You will want to finish it. I should, in your place. I believe that it is even allowed.', choices: [
      { text: '"Get up. You are going to carry water."', to: 'spare', tag: 'Let him live with it', do: [{ set: 'marshal_fate', to: 'spared' }, { decision: 'marshal', text: 'You let the Marshal live, and gave him a bucket.' }] },
      { text: '"There were children in those tents."', to: 'slay', tag: 'Finish it', do: [{ set: 'marshal_fate', to: 'slain' }, { decision: 'marshal', text: 'You killed the King\'s Marshal on the north road.' }] }] },
    spare: { text: 'He looks at you as if you had spoken to him in a foreign language, of which he had once known a few words.' },
    slay: { text: 'He nods. He straightens his collar first.' } } },
  marshal_orders: { start: [{ node: 'a' }], nodes: {
    a: { text: 'The man who was holding the Marshal\'s paper is still holding it. He looks about for somebody to give it to. Then he gives it to you.', to: 'b' },
    b: { text: 'It is in a fair, round hand, on good paper, and it has been folded and unfolded so often that it is coming apart. At the bottom there is a seal, in red wax.' } } },
  camp_end: { start: [{ node: 'a' }], nodes: {
    a: { text: 'You read the date again. Then you count back, on your fingers, like a child.', to: 'b' },
    b: { who: 'Umbra', text: 'That is before.', to: 'c' },
    c: { who: 'Solara', text: 'Before what?', to: 'd' },
    d: { who: 'Umbra', text: 'Before Harrowmere. Three weeks before. He had written down where they would put the people who ran away, and there was nobody yet who had anything to run from.', to: 'e' },
    e: { text: 'You think of a wall with three holes in it, just the right distance apart. A well, newly dug. Six men with poles, measuring. "Four thousand," they had said.', to: 'f' },
    f: { who: 'Umbra', text: 'So it did not go wrong, that night. Whatever we thought that we were in the middle of. It went exactly as it was meant to.', to: 'g' },
    g: { text: 'Under the seal there is one more line, very small. "The fair copy is with the Archivist, on Greywater, where the red wax is kept."', to: 'h' },
    h: { text: 'In the camp behind you somebody has begun to fry onions.', do: [{ set: 'clue_greywater' }] } } },
};
