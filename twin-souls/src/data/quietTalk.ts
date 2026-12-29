/**
 * Everything that is said in Chapter Eight. The rules for conversations are in dialogue.ts.
 *
 * What was agreed in Chapter Two decides the middle of the chapter. Both sides of it are here: `rd_debt` for somebody who took the
 * army, and `rd_guest` for somebody who would not. Whichever it is, the player is told plainly which choice it comes from.
 */
import type { Condition } from '../story/Script';
import type { Conversation } from './dialogue';

const FIGHT = 'Draw your swords.';
const after = (flag: string): Condition => ({ flag }), not = (flag: string): Condition => ({ notFlag: flag }), was = (flag: string, is: string): Condition => ({ flag, is });
const ACCEPTED = was('m_choice', 'accept'), CAT = after('cat_with'), KERROW = 'Sergeant Kerrow', THRALE = 'General Thrale', PORTER = 'The Gatekeeper', KING = 'The voice';

// --- Talking past the patrols -------------------------------------------------------

export const QUIET_PARLEY: Record<string, Conversation> = {
  parley_rd_ushers: { start: [{ node: 'a' }], nodes: {
    a: { text: 'Two tall people in long grey coats, with white gloves. They do not look unkind. They look like people whose work is to stand at the back of a church, and see that nobody talks.', to: 'hub' },
    hub: { who: 'Usher', text: 'Excuse me, sir. You are walking about. You are warm. Have you been shown to your place?', choices: [
      { text: '"Not yet. I am looking for somebody first. You must get a good many like that."', to: 'mercy' },
      { text: '"I am an usher. Where are your gloves supposed to be kept?"', to: 'deceit' },
      { text: '"I have two swords, and no place. Which of you would like to show me to it?"', to: 'fear' },
      { text: '"What happens to people who are shown to their place?"', to: 'place' },
      { text: FIGHT }] },
    place: { who: 'Usher', text: 'They stand in it, sir. Then after a time nobody has to remind them. It is very restful. We are told that it is very restful.', to: 'hub' },
    mercy: { who: 'Usher', text: 'Everybody, sir. Every single one. We are supposed to say no. You will go quietly, won\'t you? They are all at home. They like it when somebody knocks.', do: [{ set: 'talked_rd_ushers' }, { set: 'ushers_mercy' }, { decision: 'ushers', text: 'You asked two ushers of the dead to let you look for somebody first, and they did.' }] },
    fear: { text: 'They look at the swords, and at one another, and take two steps back, in time. "We shall say that we did not see you," says the taller. "It will not be difficult. We do not see most people."', do: [{ set: 'talked_rd_ushers' }, { set: 'ushers_fear' }, { decision: 'ushers', text: 'You frightened two ushers of the dead.' }] },
    deceit: { text: 'They both look down at their hands. "In the left-hand pocket," says one. "The right," says the other. You walk on. They are still at it when you look back.', do: [{ set: 'talked_rd_ushers' }, { set: 'ushers_deceit' }, { decision: 'ushers', text: 'You told two ushers of the dead that you were one of them.' }] },
  } },
  parley_rd_collectors: { start: [{ node: 'a' }], nodes: {
    a: { text: 'A thin man is going from tree to tree with a small net on a stick. There is something in it that shines a little, and is trying to get out. It sounds like somebody saying "Margaret", a long way off.', to: 'hub' },
    hub: { who: 'Name-taker', text: 'Lovely ones today. They come off quite easily, once the person has stopped using them. He likes them kept nice. He goes through them, of an evening, and calls them out.', choices: [
      { text: '"She will be wanting that. Open the net."', to: 'mercy' },
      { text: '"He has sent me to fetch today\'s. I will take the net."', to: 'deceit' },
      { text: '"Would you like to try for mine?"', to: 'fear' },
      { text: '"What does he do with them?"', to: 'what' },
      { text: FIGHT }] },
    what: { who: 'Name-taker', text: 'Well, that is how he does it, isn\'t it? Nobody comes for "Hoy, you." If you call a person by the right name, they get up. They can\'t help it. It would be rude.', do: [{ set: 'clue_names' }], to: 'hub' },
    mercy: { text: 'He holds the net against his chest. He is quite an old man. "I only ever wanted to keep them from getting lost," he says. Then he undoes the string. It goes past your ear like a moth, and over the field, and somewhere in the third rank a woman puts her hand up to her mouth.', do: [{ set: 'talked_rd_collectors' }, { set: 'collectors_mercy' }, { decision: 'collectors', text: 'You had a stolen name let out of its net, and it went home.' }] },
    fear: { text: 'He looks at you, and he looks at the net, and puts it behind his back. "Oh, I don\'t think that it would fit," he says. They go away quickly, over the hill, leaving the string undone.', do: [{ set: 'talked_rd_collectors' }, { set: 'collectors_fear' }, { decision: 'collectors', text: 'You invited a taker of names to try for yours.' }] },
    deceit: { who: 'Name-taker', text: 'Mind the string, it is slippery. Tell him that there is a Bartholomew at the bottom. He has been wanting a Bartholomew.', do: [{ set: 'talked_rd_collectors' }, { set: 'collectors_deceit' }, { decision: 'collectors', text: 'You told a taker of names that you had been sent for the net.' }] },
  } },
  parley_rd_unrelieved: { start: [{ node: 'a' }], nodes: {
    a: { text: 'Two sentries, from some war before there was a Cairnhold. Their spears have worn two smooth holes in the ground. They have been waiting to go off duty since before your grandfather was born.', to: 'hub' },
    hub: { who: 'Sentry', text: 'Password?', choices: [
      { text: '"There is no password. I am the relief. Stand down, both of you, and well done."', to: 'mercy' },
      { text: '"Swordfish."', to: 'deceit' },
      { text: '"The password is that I am coming through."', to: 'fear' },
      { text: '"What was it, when you were posted?"', to: 'word' },
      { text: FIGHT }] },
    word: { who: 'Sentry', text: 'That\'s just it. We had it. It was a good one. Then he forgot it, and he asked me, and I had been relying on him.', to: 'hub' },
    mercy: { text: 'Neither of them moves for a moment. Then the one on the left puts his spear down on the grass, slowly, as you would put down a child that has gone to sleep. "Well done," says the other one. "Did you hear? He said well done."', do: [{ set: 'talked_rd_unrelieved' }, { set: 'unrelieved_mercy' }, { decision: 'unrelieved', text: 'You relieved two sentries who had been on duty since before there was a Cairnhold.' }] },
    fear: { who: 'Sentry', text: 'That\'s not it. But it has got the right number of words.', do: [{ set: 'talked_rd_unrelieved' }, { set: 'unrelieved_fear' }, { decision: 'unrelieved', text: 'You walked straight through two sentries who had forgotten their password.' }] },
    deceit: { text: '"Swordfish!" says the one on the left. "Swordfish. I said that it was a fish." They let you by, and shake hands with one another, for quite a long time.', do: [{ set: 'talked_rd_unrelieved' }, { set: 'unrelieved_deceit' }, { decision: 'unrelieved', text: 'You guessed at a password, and two very old sentries were so pleased that they let it be the right one.' }] },
  } },
  parley_rd_wardens: { start: [{ node: 'a' }], nodes: {
    a: { text: 'Somebody very large, all in white steel, with no face to speak of. Beside it stands another of the thin men with nets. He is reading out a list, and it is nodding at each name.', to: 'hub' },
    hub: { who: 'Name-taker', text: 'You are not on today\'s list. You are not on tomorrow\'s, either. There is a mark in the margin against you, and I cannot read what it says. I do not think that it is a word.', choices: [
      { text: '"Then it is nothing to do with you. You have a long list there. Let me not keep you from it."', to: 'mercy' },
      { text: '"It says VISITOR."', to: 'deceit' },
      { text: '"It says that I have already been through one gate. Do you want to be stood in front of the next?"', to: 'fear' },
      { text: '"Who writes the lists?"', to: 'who' },
      { text: FIGHT }] },
    who: { who: 'Name-taker', text: 'The porter writes them down when they come in. But he reads them. The one at the bottom. He reads every one, right the way through, and then he starts again. He has never been known to cross one out.', do: [{ set: 'clue_names' }], to: 'hub' },
    mercy: { text: 'He looks at the list, which reaches the ground, and goes some way along it. "It is rather long," he says. "Nobody has ever said so before." The large one stands aside for you, and does something that might be a bow.', do: [{ set: 'talked_rd_wardens' }, { set: 'wardens_mercy' }, { decision: 'wardens', text: 'You were civil to somebody with a very long list.' }] },
    fear: { text: 'The large one stops nodding. It takes one step to the left. It is a very long way for somebody of that size.', do: [{ set: 'talked_rd_wardens' }, { set: 'wardens_fear' }, { decision: 'wardens', text: 'You made a warden of the gate stand aside.' }] },
    deceit: { text: 'He holds it up to what there is of the light. "V," he says. "It could be a V." It is good enough for him. He writes it in, and blots it.', do: [{ set: 'talked_rd_wardens' }, { set: 'wardens_deceit' }, { decision: 'wardens', text: 'You told a clerk of the dead what his own list said.' }] },
  } },
};
/** Patrols who lie down where they are, instead of walking off, when this flag is set. */
export const QUIET_AT_REST: Record<string, string> = { rd_unrelieved: 'unrelieved_mercy' };

export const QUIET_DIALOGUE: Record<string, Conversation> = {
  // --- Coming here --------------------------------------------------------------------------------
  rd_fetch: { start: [{ node: 'a' }], nodes: {
    a: { text: 'It is the next morning. You have come back up to the quarry to look at the First Cut by daylight, and everybody has come with you. The smith has lit his fire, and is pretending that he has not.', to: 'b' },
    b: { who: 'Umbra', text: 'I do not like it any better with the sun on it.', to: 'c' },
    c: { who: KING, text: 'SUNNY. MOTH. IT HAS GONE COLD, AND YOU HAVE NOT GOT YOUR COATS.', to: 'd' },
    d: { who: 'Solara', text: 'Do not answer him. Kael, do not let us answer him.', to: 'e' },
    e: { text: 'He has stopped sending people. He reaches through himself. It is not a hand. It is more as if the whole hill were leaning in your direction. The two swords come up off your back, both together, and start to go.' },
  } },
  rd_held: { start: [{ node: 'a' }], nodes: {
    a: { text: 'You catch hold of them. You have got one in each hand, and your heels are cutting two lines in the floor of the quarry. Somebody is shouting at you to let go.', to: 'b' },
    b: { who: 'Solara', text: 'Let GO, Kael! It is only us that he wants!', to: 'c' },
    c: { text: 'You think about it. You do have time to think about it. There was a girl on this very spot who thought that nobody would mind if she went.', to: 'd' },
    d: { who: 'Kael', text: 'No.', to: 'e' },
    e: { text: 'You do not let go. So you go too.' },
  } },
  rd_over: { start: [{ if: [CAT], node: 'cat' }, { node: 'a' }], nodes: {
    cat: { text: 'It does not hurt. It is like missing the last step on a stair. Then there is grass under your face, and something small and warm is standing on your back, and treading.', to: 'cat2' },
    cat2: { text: '{cat} has come over the doorstep after you, on {cat}\'s own four feet, and does not appear to think that it was anything very much. Cats go in and out.', to: 'b' },
    a: { text: 'It does not hurt. It is like missing the last step on a stair. Then there is grass under your face, and it is quiet.', to: 'b' },
    b: { who: 'Umbra', text: 'Kael. Get up. Do it slowly. I want you to look behind you, and I want you not to be upset.', to: 'c' },
    c: { text: 'There are two gaps in a wall, with daylight in them. Through the daylight you can see the quarry floor. Hesper is there, and the smith, down on their knees, and there is a man lying between them on his back. He looks tired. It is a moment before you know him.', to: 'd' },
    d: { who: 'Solara', text: 'You are not hurt. There is not a mark on you. You have only stopped. People were not made to come through here, and you held on.', to: 'e' },
    e: { who: 'Kael', text: 'Am I dead?', to: 'f' },
    f: { who: 'Umbra', text: 'Yes.', to: 'g' },
    g: { who: 'Solara', text: 'For the moment! There is a gate here, and at the gate there is a man with a book, and until your name has been written in it you are only a visitor. We remember that much. We must get to him before he has got to you.', to: 'h' },
    h: { who: 'Kael', text: 'And did he get you?', to: 'i' },
    i: { who: 'Umbra', text: 'You are still holding us. You great fool. You have still got us, one in each hand.', do: [{ set: 'rd_arrived' }] },
  } },

  // --- Edda ---------------------------------------------------------------------------------------------
  rd_edda: { start: [{ if: [after('gate_fate')], node: 'end' }, { if: [after('rd_edda_met')], node: 'hub' }, { node: 'a' }], nodes: {
    a: { text: 'A woman of about forty, with her sleeves rolled up, and a pillow full of pins in front of her. She has the same chin as somebody whom you know. She does not get up.', to: 'b' },
    b: { who: 'Edda Marsh', text: 'Wipe your feet. Oh, you have not got any mud on them. That is how you can tell. Nobody here has any mud on them, and I would give a good deal for some.', to: 'c' },
    c: { who: 'Edda Marsh', text: 'You are Kael. You came down our lane on the night of the fire, and you were too late for me. No, do not make that face. I saw you. You were running. Hardly anybody ran.', to: 'd', do: [{ set: 'rd_edda_met' }, { set: 'rd_vouch_edda' }] },
    d: { who: 'Edda Marsh', text: 'There is a river, and a field on the other side of it, and past the field there is the gate. The porter will ask you who you are. It is a good thing to have somebody with you who can tell him. I can tell him.', to: 'hub' },
    hub: { who: 'Edda Marsh', text: 'Well?', choices: [
      { text: '"Come with me."', if: [not('with_edda')], to: 'with', do: [{ set: 'with_edda' }] }, { text: '"Wait for me here."', if: [after('with_edda')], to: 'wait', do: [{ set: 'with_edda', to: false }] },
      { text: '"Your sister is well. She is a captain."', if: [not('rd_told_idony')], to: 'idony' },
      { text: '"What is this place?"', to: 'place' }, { text: '"Not now."' }] },
    with: { text: 'She sticks the last pin in, and rolls her sleeves up one more turn. She takes a boathook down from behind the door. "I have been making the same piece of lace since I got here," she says. "It comes undone in the night. Come along."' },
    wait: { who: 'Edda Marsh', text: 'I am not going anywhere. That is more or less the trouble with it.' },
    idony: { text: 'She goes on looking at the lace. She has gone very still. "A captain," she says. "Is she warm enough? She never would do up the top button."', to: 'idony2', do: [{ set: 'rd_told_idony' }] },
    idony2: { who: 'Edda Marsh', text: 'She used to write that she was too busy to come home. I knew what it was. She had been told to do something, and she had done it, and she could not look at me. I would have liked her to know that I was not looking for it. I was only looking to see whether she had grown.', choices: [
      { text: '"I will tell her that."', to: 'word', do: [{ set: 'edda_word' }, { xp: 40 }] }, { text: '"She talks about you."', to: 'word', do: [{ set: 'edda_word' }, { xp: 40 }] }] },
    word: { who: 'Edda Marsh', text: 'And she is to do up the top button.', to: 'hub' },
    place: { who: 'Edda Marsh', text: 'It is what everybody can remember, all put together. That is why the roofs are so good, and why there is nothing behind them. Do not go round the back of the houses. There is not any back.', to: 'hub' },
    end: { who: 'Edda Marsh', text: 'So you are off. Good. I should be ashamed of you if you had stopped. Go on, before the kettle does not boil.' },
  } },

  // --- The others in the village ---------------------------------------------------------------------------
  rd_voss: { start: [{ if: [after('rd_vouch_voss')], node: 'done' }, { if: [after('rd_voss_met')], node: 'hub' }, { node: 'a' }], nodes: {
    a: { who: 'Anneke Voss', text: 'You are not him, are you? No. He would have knocked something over by now. I always have the table laid, in case.', to: 'b', do: [{ set: 'rd_voss_met' }] },
    b: { who: 'Anneke Voss', text: 'I took my ring off to do the washing, and that was the night that they came. It had something written in it. It made me laugh every time that I did the washing for nineteen years. And I can\'t think what it was. It\'s the only thing that I have lost, here. I keep looking at my hand.', to: 'hub' },
    hub: { who: 'Anneke Voss', text: 'I don\'t suppose that you ever saw it?', choices: [
      { text: '"J. to A., and no refunds."', if: [after('rd_receipt')], to: 'yes' }, { text: '"I found it. It said, J. to A., and no refunds."', if: [{ item: 'token_band' }, not('rd_receipt')], to: 'yes' },
      { text: '"With all my love, for ever."', to: 'no' }, { text: '"Not yet."' }] },
    no: { who: 'Anneke Voss', text: 'Oh, that is pretty. That is not him at all. Thank you for trying.', to: 'hub' },
    yes: { text: 'Nothing happens to her face at first. Then she sits down on the bench and puts her apron over her head, and you think that you have done something dreadful, until you hear her. She is laughing so much that the cups are rattling on the table. It is the first noise that anybody has made here.', to: 'yes2', do: [{ set: 'rd_vouch_voss' }, { set: 'ring_told' }, { xp: 50 }] },
    yes2: { who: 'Anneke Voss', text: 'The engraver asked him TWICE! Oh, you good boy. Whoever wants to know what sort of person you are, you send them to me.' },
    done: { who: 'Anneke Voss', text: 'No refunds! He will come in at that door, in about thirty years I hope, and he will say, "What are you laughing at?" And I shall be able to tell him.' },
  } },
  rd_annis: { start: [{ if: [after('gate_fate')], node: 'end' }, { if: [after('rd_vouch_annis')], node: 'done' }, { node: 'a' }], nodes: {
    a: { text: 'She is mending a net. She is younger than you are. You had not thought of that. She has a lamp at her elbow, and it is the only thing in this country that has a colour.', to: 'b', do: [{ set: 'rd_lamp_seen' }] },
    b: { who: 'Annis', text: 'Come in out of the... Well, there isn\'t any. But come in. It\'s a habit. You\'ll be going over, will you? I\'ll not keep you. I\'m only waiting for somebody.', choices: [
      { text: '"Who are you waiting for?"', to: 'who' }] },
    who: { who: 'Annis', text: 'My boy. They took him to be something grand. Nine, he was. He held on to the side of the boat, and he looked at me until it had gone round the bend, and he didn\'t cry, because I had told him not to. I shouldn\'t have told him not to. I put a light in the window, so that he\'ll know which one it is.', to: 'ask' },
    ask: { text: 'The needle goes in and out. She has not looked at you properly. She will have seen a tall man with grey in his beard, and two swords.', choices: [
      { text: '"It is me. I am late. I saw the light."', to: 'told', tag: 'Tell her', do: [{ set: 'annis_told', to: 'told' }, { decision: 'rd_annis', text: 'You told your mother that you had seen the light.' }] },
      { text: '"He is well. He is still looking at that bend in the river. He has a good many years to go yet."', to: 'kept', tag: 'Let her wait', do: [{ set: 'annis_told', to: 'kept' }, { decision: 'rd_annis', text: 'You did not tell your mother that you were dead. You told her that her son had a good many years to go yet.' }] }] },
    told: { text: 'She puts down the net. She gets up, and she has to reach up to do it, and takes hold of you by both ears, and turns your head to the lamp. "There," she says. "There they are. They\'re his father\'s. I said that you would grow into them."', to: 'told2' },
    told2: { who: 'Annis', text: 'You\'re not stopping. No. You\'re warm. You listen to me. If I find you in here one day before you\'ve got no teeth, I\'ll put you out again myself.', to: 'name' },
    kept: { text: 'She stops, with the needle half way. She does look at you, then, for quite some time, and mostly at your ears. "Has he," she says. Her voice is not altogether steady. "A good many. You\'re sure?" You say that you are sure. "Then I can take my time over this net."', to: 'name' },
    name: { who: 'Annis', text: 'They\'ll have him down as Kael, in that book of theirs. That\'s for best. It was never what he was called at home. I called him Minnow. I never told a soul. You might say it to him, if he should ever forget which one he is.', to: 'name2', do: [{ set: 'rd_minnow' }, { set: 'rd_vouch_annis' }, { xp: 60 }] },
    name2: { who: 'Umbra', text: 'Kael. That is a name that is not in the book. Do not say it out loud down here. Do not even say it to us.' },
    done: { who: 'Annis', text: 'Mind the river. It\'s deeper than it looks at the edge. It always was.' },
    end: { text: 'She does not say anything. She turns up the lamp, as far as it will go, and stands it on the very edge of the sill, so that it shines down the lane to the doorstep.' },
  } },
  rd_corin: { start: [{ node: 'a' }], nodes: {
    a: { who: 'Corin Hale', text: 'I wondered when you\'d be along. I\'m not angry. I was, but it wants a fire under it, anger, and there isn\'t one. You did stop it, you know. It was going round and round in my head, and you stopped it.', choices: [
      { text: '"I am sorry, Corin. I should have talked to you."', to: 'b' }, { text: '"Wren is alive."', to: 'c' }] },
    b: { who: 'Corin Hale', text: 'You\'re doing it now. That\'s a decent sort of thing, for a dead man. I\'d have mended your barrel for it.', to: 'c' },
    c: { who: 'Corin Hale', text: 'She does the hoops herself now, does she? No, don\'t tell me. I can hear her, sometimes. She has never once hit the third one straight.', do: [{ set: 'corin_answered' }] },
  } },
  rd_col: { start: [{ if: [after('gate_fate')], node: 'end' }, { if: [after('rd_vouch_col')], node: 'done' }, { if: [after('rd_crossed')], node: 'over' }, { node: 'a' }], nodes: {
    a: { who: 'Col Reeve', text: 'Not all three? Then what are you doing on this side?', to: 'b' },
    b: { who: 'Col Reeve', text: 'I came over first, to see what it was like. I thought that I would whistle for them. I have not got my whistle! Forty years in my mouth, and it fell out in the lane. They will not come for anything else.' },
    over: { text: 'The old man on the bank has both of his arms round the dog, and the sheep is standing on his foot. He was Harrowmere\'s shepherd. You walked past him every day for a year, and you do not think that you ever heard him say a word.', to: 'over2' },
    over2: { who: 'Col Reeve', text: 'I couldn\'t whistle. It fell out in the lane. I have been stood here calling "Fly", like anybody. She didn\'t think it was me.', choices: [
      { text: 'Give him the whistle.', if: [{ item: 'token_whistle' }], to: 'whistle' }, { text: '"She knew you when she saw you."', to: 'knew' }] },
    whistle: { text: 'He looks at it as though it might be a trick. He wipes it on his sleeve, and puts it in, and blows. It has only got one note. You would not have thought that one note could go so far. All along the ranks people turn their heads.', to: 'knew', do: [{ take: 'token_whistle' }, { set: 'whistle_home' }] },
    knew: { who: 'Col Reeve', text: 'I will tell him who you are, if he asks me. The porter. "That is the one who brought back the dog," I will say. I do not know what else he would need to hear.', do: [{ set: 'rd_vouch_col' }, { xp: 40 }] },
    done: { who: 'Col Reeve', text: 'That is Fly. She is not a good dog. She has never once done as she was told. I would not have had any other.' },
    end: { who: 'Col Reeve', text: 'If you lose the way back, watch the animals. They have not been told that you cannot go out by it.' },
  } },
  rd_boat_done: { start: [{ node: 'a' }], nodes: {
    a: { text: 'The boat bumps against the north bank for the last time, and all three of them are over. The dog goes up the landing in one jump. Somebody in the reeds says, "Oh, you bad girl. Oh, you bad, bad girl," in a voice that cannot be used very often.' },
  } },

  // --- The field ------------------------------------------------------------------------------------------------
  rd_kerrow: { start: [{ if: [after('gate_fate')], node: 'end' }, { if: [was('debt', 'stood')], node: 'stood' }, { if: [after('debt')], node: 'settled' }, { if: [after('rd_line_done'), ACCEPTED], node: 'owe' }, { if: [after('rd_line_done')], node: 'guest' }, { if: [after('rd_kerrow_met')], node: 'rank' }, { node: 'a' }], nodes: {
    a: { who: KERROW, text: 'Sir. You\'re early. By about forty years, I should have said.', to: 'b' },
    b: { who: KERROW, text: 'You\'ll be wondering. You left us standing in front of a city, and so we are. But we get tired, sir, and when we get tired this is where we do it. We\'ve all been standing in this field the whole time. The walking about is only what we do with our boots.', to: 'c', do: [{ set: 'rd_kerrow_met' }] },
    c: { who: KERROW, text: 'I\'ve got to call the roll before I can talk to you. It\'s the rule. And I can\'t call it, because that front rank is a disgrace. Somebody told them to stand easy, and they\'ve come back in any old how.', to: 'rank' },
    rank: { who: KERROW, text: 'It\'s in my book, sir, in the long house on the west side: who stands where. You ask one of them, and he\'ll change places with the next one along. They\'ll do it for you. They\'re sick of me.' },
    owe: { who: KERROW, text: 'All present, sir. And there\'s the other thing.', choices: [{ text: '"The space at the end."', to: 'owe2' }, { text: '"In a moment."' }] },
    owe2: { text: 'She shuts the book on her finger. She does not look at you. She looks at the General.', do: [{ set: 'rd_asked' }] },
    guest: { who: KERROW, text: 'All present, sir. Thank you. That\'s the first time that it has added up since we lost the General.', choices: [{ text: '"There is a space at the end."', to: 'guest2' }, { text: '"In a moment."' }] },
    guest2: { text: 'She looks along the rank to the end of it, where nobody is standing.', do: [{ set: 'rd_asked' }] },
    settled: { who: KERROW, text: 'You\'re square with us, sir. It\'s in the book. Mind yourself at that gate. He isn\'t a bad man. He\'s only never had anybody say no to him.' },
    stood: { text: 'She is standing on the white stone, at the end of the rank, with her heels together. She looks smaller there. "Go on, sir," she says, out of the side of her mouth. "I\'ve got a good view from here."' },
    end: { who: KERROW, text: 'He came down on you like a hill, and you\'re still standing there. I\'ll be seeing you, sir. On the other side, I mean. The proper side.' },
  } },
  /** When he had accepted the army. */
  rd_debt: { start: [{ node: 'a' }], nodes: {
    a: { who: THRALE, text: 'Good morning, Sir Kael. I had hoped that it would be a good deal later.', to: 'why' },
    why: { text: 'THIS IS WHERE YOUR CHOICE AT CAIRNHOLD HAS BROUGHT YOU. General Thrale offered you his army, in Chapter Two, and you accepted it. You asked whether there was a price, or you did not. Either way he let you go on thinking about it, and this is what it was: a place in the front rank, on the day that you died.', to: 'b', do: [{ set: 'rd_told_price' }] },
    b: { who: THRALE, text: 'I ought to have said so at the time. I told myself that you had not asked in quite the right words. I was so very glad to have somebody to march with. It was not honourable, and I have had to stand opposite that stone, and look at it, ever since.', to: 'c' },
    c: { who: THRALE, text: 'It is the width of one man. It must be filled, or paid for. I did not make that rule, and I have tried to break it. But I think that you may choose how.', to: 'choose' },
    choose: { who: 'Solara', text: 'Ask what each of them means, Kael. This time, ask.', choices: [
      { text: '"I took it. I will stand in it. What is the duty?"', to: 'serve', tag: 'Serve it out' },
      { text: '"You owe me a fair fight, General."', to: 'duel', tag: 'Win your release' },
      { text: '"Is there anybody who would stand there for me?"', to: 'stand', tag: 'Let another stand in' }] },
    serve: { who: THRALE, text: 'One night\'s watch, on that stone. It is the longest night that there is. Everything that has ever wanted a place in line will come and try to take yours. If you are still on it when I say "Stand down", then you have served, and nobody can ask you again.', choices: [
      { text: 'Step on to the stone.', to: 'serve2', tag: 'Fight', do: [{ set: 'rd_pick', to: 'served' }] }, { text: '"Let me think."', to: 'choose' }] },
    serve2: { text: 'The stone is cold through your boots. On your left Ansel, or whoever it is that is on your left, moves over by about an inch, to make room.' },
    duel: { who: THRALE, text: 'Yes. I believe that I do. If you win, you are released. And if I am fairly beaten, and I am willing, then so am I. I ought to warn you that I have had thirty years to think about what I should have done the last time that somebody raised a sword to me. And that I shall be trying.', choices: [
      { text: '"I should be insulted by anything less."', to: 'duel2', tag: 'Fight him, alone', do: [{ set: 'rd_pick', to: 'won' }] }, { text: '"Let me think."', to: 'choose' }] },
    duel2: { text: 'He takes off his gloves, one finger at a time, and gives them to the Sergeant.' },
    stand: { text: 'Nobody says anything at all. Then the Sergeant takes her pencil from behind her ear, and puts it in her pocket, and does up the pocket.', to: 'stand2' },
    stand2: { who: KERROW, text: 'I\'d do it, sir. I\'ve been on my feet for thirty years, I don\'t suppose I\'d notice. Only you ought to know what it is. Whoever goes on that stone for somebody else doesn\'t get called off it. Not by a duel. Not if the whole lot of them goes home. That\'s what it costs. I\'ll still do it.', choices: [
      { text: '"Thank you, Sergeant."', to: 'stand3', tag: 'She can never leave it', do: [{ set: 'rd_pick', to: 'stood' }] }, { text: '"No. Not that. Not you."', to: 'choose' }] },
    stand3: { text: 'She gives you the book to hold. She walks to the end of the rank, and squares her heels, and that is all.' },
  } },
  /** When he had refused it, and beaten the General. */
  rd_guest: { start: [{ node: 'a' }], nodes: {
    a: { who: KERROW, text: 'That\'s nothing to do with you, sir.', to: 'why' },
    why: { text: 'THIS IS WHERE YOUR CHOICE AT CAIRNHOLD HAS BROUGHT YOU. General Thrale offered you his army, in Chapter Two, and you refused it. There was a price on it that nobody mentioned: a place in the front rank, on the day that you died. You never took the one, and so you do not owe the other.', to: 'b', do: [{ set: 'rd_told_price' }] },
    b: { who: KERROW, text: 'It would have been yours. It was his before that, in a manner of speaking. But you beat him fairly, and he went, and I\'ve got you down in here as a visitor. I\'ll tell the porter so. He\'ll take it from me.', to: 'c' },
    c: { text: 'She is about to shut the book. At the other end of the rank the drummer has put up his hand. He looks about twelve.', to: 'd' },
    d: { who: 'Ansel', text: 'Sarge? Only, is it still my turn? Because I came in when it was Peter\'s turn. He had a cough. He said would I do it, only until he was better. And then I was the last one. So I don\'t know whose turn it is.', to: 'e' },
    e: { who: KERROW, text: 'He\'s been answering to another boy\'s name for thirty years, sir. He stood in for him, and so nobody can call him off it. Unless somebody were to stand his watch. One night. It\'s a long one. I\'m not asking.', choices: [
      { text: '"Go and sit down, Ansel. It is my turn."', to: 'yes', tag: 'Pay what he owes', do: [{ set: 'rd_pick', to: 'paid_other' }] },
      { text: '"I cannot stop, Sergeant. There is a gate that I have to get to."', to: 'no', tag: 'Go on as a guest', do: [{ set: 'rd_pick', to: 'guest' }] }] },
    yes: { text: 'He takes the drum off over his head, and looks for somewhere to put it. In the end he gives it to you. It is a good deal heavier than you would have thought.' },
    no: { who: KERROW, text: 'No, sir. No, of course not. All right, Ansel. Hands down.' },
  } },
  rd_watch_done: { start: [{ if: [was('rd_pick', 'served')], node: 'served' }, { node: 'other' }], nodes: {
    served: { who: THRALE, text: 'Stand down, Sir Kael.', to: 'served2' },
    served2: { text: 'You find that you cannot, at first. Your knees have forgotten how. The Sergeant writes something on the last line, and then she rules a line through it, very neatly, with the edge of her hand.', to: 'served3' },
    served3: { who: THRALE, text: 'You have done in one night what I asked of you for ever. I do not think that I should have dared. I am your servant, sir, and I am not saying it out of politeness.', do: [{ set: 'debt', to: 'served' }, { set: 'debt_met' }, { decision: 'debt', text: 'You had accepted the army of Cairnhold, and your place among the dead fell due. You served it out, in one night.' }, { xp: 120 }] },
    other: { who: KERROW, text: 'Stand down, sir. That\'s him square. That\'s the both of them square.', to: 'other2' },
    other2: { text: 'Ansel has gone to sleep. He is sitting against the wall of the long house, with his mouth open. None of the dead sleep. Four hundred people are standing as still as they possibly can, so as not to wake him.', to: 'other3' },
    other3: { who: KERROW, text: 'You didn\'t owe that. I want it understood that I know you didn\'t owe that.', do: [{ set: 'debt', to: 'paid_other' }, { set: 'debt_met' }, { set: 'ansel_relieved' }, { decision: 'debt', text: 'You had refused the army of Cairnhold, and you owed nothing. You stood a watch for Ansel the drummer, who did.' }, { xp: 120 }] },
  } },
  rd_duel_yields: { start: [{ node: 'a' }], nodes: {
    a: { who: THRALE, text: 'Ah. There it is. Do you know, I had wondered what it would be like.', to: 'b' },
    b: { who: THRALE, text: 'You are released, Sir Kael. I say so before the whole garrison. And I find that I am perfectly willing.', do: [{ set: 'debt', to: 'won' }, { set: 'debt_met' }, { set: 'thrale_freed' }, { decision: 'debt', text: 'You had accepted the army of Cairnhold, and your place among the dead fell due. You won your release from General Thrale in a fair fight, and he went free as well.' }, { xp: 120 }] },
  } },
  rd_duel_after: { start: [{ node: 'a' }], nodes: {
    a: { who: KERROW, text: 'That\'s him away, then. Garrison! I\'ve got the command. If anybody\'s got anything to say about it, he can say it to me on the march.', to: 'b' },
    b: { text: 'Nobody has. She puts the gloves into her belt, and then she takes them out again, and folds them.' },
  } },
  rd_stood_after: { start: [{ node: 'a' }], nodes: {
    a: { who: THRALE, text: 'You are paid for, Sir Kael. I hope that you will find it was worth the price. I hope that you will go on to do something quite extraordinary.', to: 'b', do: [{ set: 'debt', to: 'stood' }, { set: 'kerrow_bound' }, { decision: 'debt', text: 'You had accepted the army of Cairnhold, and your place among the dead fell due. Sergeant Kerrow stands in it for you, and she can never be called off.' }, { xp: 60 }] },
    b: { who: 'Umbra', text: 'He was not being rude. That is the worst of it.' },
  } },
  rd_guest_after: { start: [{ node: 'a' }], nodes: {
    a: { text: 'She writes one word beside your name, and turns the book round, so that you can see it. GUEST. She has underlined it.', do: [{ set: 'debt', to: 'guest' }, { set: 'debt_met' }, { decision: 'debt', text: 'You had refused the army of Cairnhold. You crossed the country of the dead as a guest, and owed nothing.' }, { xp: 80 }] },
  } },
  rd_thrale: { start: [{ if: [after('gate_fate')], node: 'end' }, { if: [was('debt', 'served')], node: 'served' }, { if: [was('debt', 'stood')], node: 'stood' }, { if: [after('rd_line_done')], node: 'soon' }, { node: 'a' }], nodes: {
    a: { who: THRALE, text: 'Sir Kael. Forgive me if I do not come to meet you. I should like the roll to be called first. Once it has been called, there is something that I have to tell you, and I have put it off for long enough.' },
    soon: { who: THRALE, text: 'Speak to the Sergeant. She will open the book, and then neither of us will be able to pretend.' },
    served: { who: THRALE, text: 'I have commanded some brave men. I do not remember any of them asking what the duty was first.' },
    stood: { text: 'He salutes you. It is perfectly correct. He does not say anything.' },
    end: { who: THRALE, text: 'You have been to the gate and come away from it. I must tell the others that it can be done.' },
  } },
  rd_soldier: { start: [{ if: [after('gate_fate')], node: 'end' }, { node: 'a' }], nodes: {
    a: { text: 'They look straight in front of them. One of the eyes on this side is very slightly closed. You think that it may be a wink.' }, end: { text: 'Nobody says anything. But as you go by, all the way along the rank, one after another, they stand up straight.' },
  } },
  rd_line_right: { start: [{ node: 'a' }], nodes: {
    a: { who: KERROW, text: 'Nell! Here. Hobb! Here. Hobb, stand still. Dunn! Here. Ferris! I said, FERRIS! Somebody poke him. Here. Ansel!', to: 'b' },
    b: { text: '"Here," says the drummer. And then there is one more beat, in which nobody says anything, and every head in the front rank turns a very little way towards the end of it.', do: [{ set: 'rd_line_done' }] },
  } },

  // --- The gate ------------------------------------------------------------------------------------------------------
  rd_gate: { start: [{ node: 'a' }], nodes: {
    a: { text: 'He is half as tall again as you are. His coat might have been blue. He has ink on all of his fingers, and he writes with his nose nearly on the page, like a boy.', to: 'b' },
    b: { who: PORTER, text: 'NAME?', to: 'c' },
    c: { who: 'Solara', text: 'Do not tell him. If you tell him, he will write it down. If he writes it down, then you live here.', to: 'd' },
    d: { who: PORTER, text: 'I MUST HAVE A NAME. EVERYBODY HAS GIVEN ME THEIR NAME. IT IS THE ONLY THING THAT I ASK FOR. THEN THEY ARE ON THE ROLL, AND NOBODY IS LEFT OUT IN THE COLD.', choices: [
      { text: '"I am not staying."', to: 'e' }, { text: '"What is yours?"', to: 'yours' }] },
    yours: { text: 'The pen stops. He goes back to the top of the page. He runs one great inky finger down the margin, and up again. "I HAD ONE," says the Gatekeeper. "IT WAS THE FIRST. I HAVE LOST THE PLACE."', to: 'e', do: [{ set: 'rd_porter_heard' }] },
    e: { who: PORTER, text: 'THEN I SHALL HAVE TO GET IT OUT OF YOU ONE LETTER AT A TIME.', to: 'f' },
    f: { who: 'Umbra', text: 'He writes one with every great stroke. Break the stroke, and he makes a blot instead. There are only four letters in you, Kael. Do not let him finish.' },
  } },
  rd_gate_yields: { start: [{ node: 'a' }], nodes: {
    a: { text: 'The pen has snapped. He gets down on to his knees to look for the other half of it, and does not get up again. He is looking at what he has written. There is a K, and a great deal of blot.', to: 'b' },
    b: { who: PORTER, text: 'I YIELD. NOBODY HAS EVER SAID NO. I DID NOT KNOW THAT THERE WAS ANYTHING ELSE TO WRITE.', to: 'c' },
    c: { text: 'The book has fallen open on the grass, at your feet.', choices: [
      { text: '"Your name is Tobit. You held the door."', if: [after('rd_porter_name')], to: 'named', tag: 'Give him his name' },
      { text: '"I do not know what you were called. But you can put down the pen."', if: [not('rd_porter_name')], to: 'left', tag: 'Let him rest' },
      { text: 'Finish it.', to: 'slain', tag: 'Strike', do: [{ set: 'gate_fate', to: 'slain' }, { decision: 'gatekeeper', text: 'The Gatekeeper of the dead yielded, and you struck him down. Nobody writes in the book now.' }] }] },
    named: { who: PORTER, text: 'TOBIT. Tobit. Oh! That is me. I came in all by myself, and it was dark, and I thought, "Well, the next one shan\'t have to." That was me.', do: [{ set: 'gate_fate', to: 'named' }, { decision: 'gatekeeper', text: 'You gave the Gatekeeper of the dead his own name back. It was Tobit. He held the door.' }, { xp: 100 }] },
    left: { text: 'He sits down with his back against the gate, and his big hands open on his knees. He looks at them. "It was the first," he says. "It will come back to me." It does not sound as though he minds very much whether it does or not.', do: [{ set: 'gate_fate', to: 'left' }, { decision: 'gatekeeper', text: 'You told the Gatekeeper of the dead that he could put down his pen.' }, { xp: 60 }] },
    slain: { text: 'He does not lift a hand. He only looks sorry, as though you had asked him for something, and he had run out of it.' },
  } },
  rd_out: { start: [{ if: [was('gate_fate', 'named')], node: 'named' }, { if: [was('gate_fate', 'slain')], node: 'slain' }, { node: 'left' }], nodes: {
    named: { text: 'He has left you the pen. That was the last thing that he did. He held it out to you, the right way round, with the handle first.', to: 'a' },
    slain: { text: 'It is very quiet. The pen is lying in the grass, and you have to wipe it before you can use it.', to: 'a' },
    left: { text: 'He turns the book towards you, and gives you what is left of the pen. "YOU DO IT," he says. "I HAVE ONLY EVER LEARNED TO PUT THEM IN."', to: 'a' },
    a: { text: 'One letter has dried. That is enough. It is on the roll, and anybody who is on the roll has to answer when it is called. You cannot scratch it out. You try. There is only one way to have a name taken off, and it is written inside the cover.', to: 'b' },
    b: { text: '"IT MUST BE GIVEN UP ALOUD BY THE ONE WHOSE IT IS."', to: 'c' },
    c: { who: 'Solara', text: 'He will hear it. He has never had it, Kael, not from you. He has only guessed. He called you by it once in your mother\'s voice, to see whether you would turn round. If you say it here, then he has got it for good.', to: 'd' },
    d: { who: 'Umbra', text: 'And if he does not say it, then he stops here. I have counted. There is not a third thing.', to: 'e' },
    e: { who: 'Kael', text: 'My name is Kael. I am not on this roll.', to: 'f' },
    f: { text: 'The K comes up off the paper like a dead leaf, and blows away. And a long way down, underneath the field, and the river, and all of the good roofs, somebody who has been talking stops.', to: 'g' },
    g: { who: KING, text: 'KAEL.', to: 'h' },
    h: { who: KING, text: 'THERE YOU ARE. YOU ARE THE ONE WHO HAS BEEN CARRYING THEM. THANK YOU. YOU MAY PUT THEM DOWN NOW, KAEL.', to: 'i', do: [{ set: 'king_knows' }] },
    i: { text: 'The light goes out of the sky, all at once, like a lamp being carried out of a room. You cannot see the river. You cannot see your own hands.', to: 'j' },
    j: { who: 'Umbra', text: 'Do not follow the voice. Whatever it says to you. Follow {guide}.' },
  } },
  rd_way: { start: [{ if: [CAT], node: 'cat' }, { node: 'dog' }], nodes: {
    cat: { text: 'You feel the end of a tail go past your hand. {cat} can see in the dark. {cat} has been waiting beside you through all of this with great patience, and would like it to be known that it is past time for supper.', to: 'z' },
    dog: { text: 'Something wet is pushed into your hand. It is a nose. Fly has come back over the river by herself, which she was told never to do, and she has made up her mind that you are a sheep.', to: 'z' },
    z: { text: 'There is one light. It is very small, and a long way off, on the west side of the lane. She has put it on the sill. You are on the south bank of the river, and the doorstep is straight ahead.' },
  } },
  rd_wakes: { start: [{ if: [CAT], node: 'cat' }, { node: 'dog' }], nodes: {
    cat: { text: '{cat} steps over the doorstep first, and looks back to see what is keeping you.', to: 'b' },
    dog: { text: 'Fly sits down at the doorstep. She will not go over it. She looks at the daylight, and at you, and then she puts her nose in the small of your knee and pushes, hard, as she has pushed every sheep in Harrowmere through a gate.', to: 'b' },
    b: { text: 'It is like finding one more step on the stair than you had thought.', to: 'c' },
    c: { text: 'There is a sky, with a lark in it. There is a stone sticking into your back. Everything smells: heather, and hot iron, and somebody\'s wet wool coat, and you lie there and breathe it in as if it were soup.', to: 'd' },
    d: { who: 'Hesper', text: 'He\'s... Get off his arm. GET OFF HIS ARM, he\'s breathing! Oh, you rotten, wicked man. I\'d started on the verse.', to: 'e' },
    e: { who: 'Umbra', text: 'You have still got hold of us.', to: 'f' },
    f: { who: 'Solara', text: 'He has. You can open your hands now, Kael. We are not going anywhere.' },
  } },
  rd_last: { start: [{ if: [after('edda_word'), after('with_idony')], node: 'idony' }, { node: 'g' }], nodes: {
    idony: { text: 'Dame Idony has got her back to everybody. You tell her about the top button. You had been going to lead up to it. She does it up, and it takes her four tries, and she says "Thank you" to the wall of the quarry.', to: 'g', do: [{ set: 'idony_heard_edda' }] },
    g: { text: 'You are on your feet by the evening. You are drinking tea out of a hammer-maker\'s mug, and Hesper is telling you again how long it was. It was a quarter of an hour. And then the smith\'s fire goes flat, as though somebody had put a hand on it.', to: 'h' },
    h: { who: KING, text: 'KAEL.', to: 'i' },
    i: { text: 'It is not in your mother\'s voice, this time. He does not need it any more. He says it as though he had known you all your life.', to: 'j' },
    j: { who: KING, text: 'KAEL. KAEL. KAEL.', to: 'k' },
    k: { text: 'You do not get up. It is a near thing. You find that you have stood your mug down, and that you have one hand flat on the ground, and that you are thinking, as hard as you can, of something that nobody else knows.', to: 'l' },
    l: { who: 'Umbra', text: 'Every time that you sleep, from now on. And he will only have to be lucky once.', to: 'm' },
    m: { who: 'Kael', text: 'Then we had better get to him first.' },
  } },
};
