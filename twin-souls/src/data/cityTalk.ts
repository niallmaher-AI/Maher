/**
 * Every conversation in Chapter Three. All of it is invented for this chapter. {cat} is replaced by the name that the
 * player typed. The places and the quest are in city.ts, and the order of the great scenes is in story/CityFinale.ts.
 */
import type { Conversation } from './dialogue';

const FIGHT = 'Draw both swords.';

export const CITY_PARLEY: Record<string, Conversation> = {
  parley_c_gate: {
    start: [{ node: 'a' }],
    nodes: {
      a: { who: 'Deserter', text: 'Stop there. This street\'s taken. We\'ve done all the houses down that side, and we\'re doing these next, and there\'s nothing in any of them, so you needn\'t think there is.', to: 'hub' },
      hub: { text: 'Two of the King\'s soldiers, in other people\'s coats. Neither of them has slept for days. One has a silver candlestick pushed through his belt, like a sword.',
        choices: [
          { text: '"When did you last sleep? Go out by the gate, both of you, and lie down in a field."', to: 'mercy' },
          { text: '"The army of the dead is a day behind me, and it is counting heads."', to: 'fear' },
          { text: '"There is gold in the customs house on the east road. Nobody is guarding it."', to: 'deceit' },
          { text: '"Whose candlestick is that?"', to: 'whose' },
          { text: FIGHT },
        ] },
      whose: { who: 'Deserter', text: 'Nobody\'s. That\'s the whole trouble with it. You pick it up and it\'s nobody\'s, and then you\'ve got to carry it about.', to: 'hub' },
      mercy: { who: 'Deserter', text: 'You can\'t. That\'s what they said. You lie down in here and you don\'t get up. But out there you could. You could, couldn\'t you? Out there.', to: 'mercy2' },
      mercy2: { text: 'He puts the candlestick down in the middle of the road, quite gently, and squares it with his foot. Then they walk to the gate, and through it, holding each other up.',
        do: [{ set: 'talked_c_gate' }, { set: 'looters_mercy' }, { decision: 'looters', text: 'You sent two deserters out of Ostrey to find somewhere safe to sleep.' }] },
      fear: { text: 'They look past you, down the long road to the south, where the dust is. The candlestick rings on the stones for some time after they have gone.',
        do: [{ set: 'talked_c_gate' }, { set: 'looters_fear' }, { decision: 'looters', text: 'You told two deserters what was coming up the road, and they ran.' }] },
      deceit: { who: 'Deserter', text: 'The customs house! I said, didn\'t I? I said nobody ever thinks of the customs house. No offence, friend, but we never saw you, and it\'s ours.',
        do: [{ set: 'talked_c_gate' }, { set: 'looters_deceit' }, { decision: 'looters', text: 'You sent two deserters after gold that was not there.' }] },
    },
  },
  parley_c_lantern: {
    start: [{ node: 'a' }],
    nodes: {
      a: { who: 'Risen Citizen', text: 'So sorry to trouble you. Is this number nine? We were asked for, and we came as quick as we could, and nobody will tell us which house.', to: 'hub' },
      hub: { text: 'Two of the dead, in their burying clothes. They have wiped the churchyard off their shoes before knocking.',
        choices: [
          { text: '"You have the wrong night. Nobody needs you. You can go back to bed."', to: 'mercy' },
          { text: '"Number nine is on the far side of the river."', to: 'deceit' },
          { text: 'Let Solara\'s light come up, slowly, until they have to look away.', to: 'fear' },
          { text: '"Who was it that asked for you?"', to: 'who' },
          { text: FIGHT },
        ] },
      who: { who: 'Risen Citizen', text: 'Now, that is the thing. It knew my name. It knew what my mother used to call me. One doesn\'t like to keep somebody like that waiting.', to: 'hub' },
      mercy: { who: 'Risen Citizen', text: 'The wrong night! Oh, thank goodness. Edwin, it\'s the wrong night. I did think it was very dark for a party.', to: 'mercy2' },
      mercy2: { text: 'They sit down together on somebody\'s doorstep. She puts her head on his shoulder. After a little while there is no need to say anything else.',
        do: [{ set: 'talked_c_lantern' }, { set: 'lantern_mercy' }, { decision: 'lantern', text: 'You told two of the dead that it was the wrong night, and they went back to sleep.' }] },
      deceit: { who: 'Risen Citizen', text: 'Across the river! In these shoes! You are very kind. We should have knocked on doors all night.',
        do: [{ set: 'talked_c_lantern' }, { set: 'lantern_deceit' }, { decision: 'lantern', text: 'You sent two of the dead to look for a house that does not exist.' }] },
      fear: { text: 'They back away with their hands up before their faces, apologising. They are still apologising when they reach the corner.',
        do: [{ set: 'talked_c_lantern' }, { set: 'lantern_fear' }, { decision: 'lantern', text: 'You drove two of the dead out of Lantern Street with Solara\'s light.' }] },
    },
  },
  parley_c_quay: {
    start: [{ node: 'a' }],
    nodes: {
      a: { who: 'Deserter Sergeant', text: 'That\'s my canal you\'ve just come over. There\'s a toll on it, as of now. Swords will do. Two, is it? Two will do nicely.', to: 'hub' },
      hub: { text: 'A sergeant in a red cloak that was cut for a bigger man. The soldier behind him is looking at your swords, and then at the sergeant, and shaking his head very slightly.',
        choices: [
          { text: '"You wound the bridge up, sergeant. How many were still on the other side?"', to: 'mercy' },
          { text: '"The King is coming back tonight. He will want to know who has been wearing his cloak."', to: 'deceit' },
          { text: 'Draw Umbra, and let the light go out of the nearest lantern.', to: 'fear' },
          { text: '"I have no quarrel with you."', to: 'quarrel' },
          { text: FIGHT },
        ] },
      quarrel: { who: 'Deserter Sergeant', text: 'No. Nobody has. It\'s been days. I shouted at a cat yesterday, just to have somebody to shout at, and it went and got itself shut in a drain.', to: 'hub' },
      mercy: { who: 'Deserter Sergeant', text: 'Eleven. I counted them. I had an order, and I had a lamp, and I could see their faces. They\'d have got out by the south gate. They\'d have had time. Wouldn\'t they?', to: 'mercy2' },
      mercy2: { text: 'You tell him that you have just walked the whole of the King\'s Way, and that there was nobody lying in it. He asks you to say it again. Then he takes off the cloak, folds it, and leaves it on the wall.',
        do: [{ set: 'talked_c_quay' }, { set: 'quay_mercy' }, { decision: 'quay', text: 'You told the sergeant who raised the bridge that the people he left behind had got away.' }] },
      deceit: { who: 'Deserter Sergeant', text: 'Tonight? He\'s never. He went down, everybody knows he, tonight? Get it off me. Get this thing off me. It was on the ground. You saw it was on the ground.',
        do: [{ set: 'talked_c_quay' }, { set: 'quay_deceit' }, { decision: 'quay', text: 'You told a deserter that the King was coming home.' }] },
      fear: { text: 'The lantern goes out, and then the one behind it. In the dark there is a small sound, which is a sergeant taking off his boots so as to run more quietly.',
        do: [{ set: 'talked_c_quay' }, { set: 'quay_fear' }, { decision: 'quay', text: 'You put out the lanterns on the north quay, and the deserters fled.' }] },
    },
  },
  parley_c_square: {
    start: [{ node: 'a' }],
    nodes: {
      a: { who: 'Risen Watchman', text: 'Curfew, sir. Past the hour. Everybody\'s to be asleep, and you\'re up.', to: 'hub' },
      hub: { text: 'The city watch, long dead, on a beat that they know better than their own names. They have closed in on either side of you, as they would with any drunk.',
        choices: [
          { text: '"All quiet on this side, constable. Your relief is here. Go home."', to: 'mercy' },
          { text: '"I am the lamplighter. Would you have the square dark?"', to: 'deceit' },
          { text: '"Lay a hand on me and I will put you back where you came from."', to: 'fear' },
          { text: '"Who set the curfew?"', to: 'curfew' },
          { text: FIGHT },
        ] },
      curfew: { who: 'Risen Watchman', text: 'Him downstairs. He says it goes easier if they\'re asleep. He says they come up lovely if they\'re asleep.', to: 'hub' },
      mercy: { who: 'Risen Watchman', text: 'Relief. Is it that time? All quiet, then. All quiet on the square, and the lamps lit, and, and. That\'s the end of the report, sir.', to: 'mercy2' },
      mercy2: { text: 'They hand you a bunch of keys that turns to rust as you take it. They sit down against the fountain, side by side, with their boots stretched out in front of them.',
        do: [{ set: 'talked_c_square' }, { set: 'square_mercy' }, { decision: 'square', text: 'You relieved the dead watch of Bell Square, and they went off duty.' }] },
      deceit: { who: 'Risen Watchman', text: 'Beg pardon, lamplighter. Didn\'t see the ladder. We\'ll be round by the river, then, if you want us.',
        do: [{ set: 'talked_c_square' }, { set: 'square_deceit' }, { decision: 'square', text: 'You told the dead watch that you had come about the lamps.' }] },
      fear: { text: 'They have been threatened by a great many people in this square. It takes them a moment to understand that this time it is true.',
        do: [{ set: 'talked_c_square' }, { set: 'square_fear' }, { decision: 'square', text: 'You frightened the dead watch out of Bell Square.' }] },
    },
  },
};

export const CITY_DIALOGUE: Record<string, Conversation> = {
  // --- Arriving -----------------------------------------------------------------
  gate_chalk: {
    start: [{ if: [{ flag: 'vanguard_fate', is: 'freed' }], node: 'freed' }, { if: [{ flag: 'vanguard_fate', is: 'held' }], node: 'held' }, { node: 'plain' }],
    nodes: {
      freed: { text: 'Among the names and directions there is one in soldier\'s capitals: "THE VANGUARD. ALL HOME. HE LET US GO. THE DEAD ARE COMING BY THE MOUNTAIN ROAD, TELL EVERYBODY." Somebody has underlined "everybody", and somebody else has written beneath it: "Thank you. We have."', to: 'end' },
      held: { text: 'Among the names and directions there is a neat column headed WAITING FOR THE VANGUARD. It lists wives, mothers and one dog. Beside each there is a mark for every day. The marks stop on the same night.', to: 'end' },
      plain: { text: 'The gate is covered in chalk as high as a person can reach. "Bess, we have gone to your aunt." "Tomas, east road, I waited till dark." "Whoever finds this, the oven is still in."', to: 'end' },
      end: { text: 'Lower down, at the height of a child, it says only: "WE WILL COME BACK WHEN THE BELL GOES."' },
    },
  },

  // --- The cat --------------------------------------------------------------------
  cat_meet: {
    start: [{ if: [{ flag: 'cat_pressed' }], node: 'last' }, { node: 'a' }],
    nodes: {
      a: { text: 'The cistern is filling. It makes no noise about it. Halfway down, on the one beam that is still above the water, there is a cat: black, with a white face and four white feet, and soaked to the skin.', to: 'b' },
      last: { text: 'You have one foot on the barge when it cries again. It is a much smaller noise than before. The water in the old cistern has come up to the beam, and there will not be another chance to go back.', to: 'b' },
      b: { text: 'Beside it, on a chain, hangs a strongbox with the city\'s arms on the lid. One wheel works both. Turned one way it opens the drain, and the water will go out, and so will anything that is hanging in it. Turned the other way it winds up the chain. There is not time to do both.', to: 'c' },
      c: { who: 'Umbra', text: 'That is a great deal of gold. That is a very small cat. I only mention it.', to: 'd' },
      d: { who: 'Solara', text: 'It is looking at you, Kael. It has stopped crying. I think it wants to see what you will do.',
        choices: [
          { text: 'Open the drain, and save the cat.', to: 'save', tag: 'The strongbox will be lost' },
          { text: 'Wind up the strongbox.', to: 'box', tag: 'The cat will drown' },
          { text: 'Step back. You need a moment.', if: [{ notFlag: 'cat_pressed' }], to: 'wait' },
          { text: 'Leave them both, and cross the canal.', if: [{ flag: 'cat_pressed' }], to: 'leave', tag: 'The cat will drown' },
        ] },
      wait: { text: 'You step back. Behind you the water goes on rising, a finger\'s width at a time.' },
      save: { text: 'The wheel fights you, and then it does not. Far below, something opens. The water goes round, and down, and the chain runs out after it with a noise like a dropped tray. You do not see where the strongbox goes. Neither, now, will anybody else.', to: 'save2', do: [{ set: 'cat_fate', to: 'saved' }, { xp: 40 }, { decision: 'cat', text: 'You let a strongbox of gold go down the drain to save a cat.' }] },
      save2: { text: 'You climb down for it. It allows this. It digs every claw it has into your shoulder, and does not make another sound until you are both back in the air.' },
      box: { text: 'The chain comes up a link at a time. You keep your eyes on the wheel. It is heavy work, and somewhere in the middle of it the crying stops.', to: 'box2', do: [{ set: 'cat_fate', to: 'lost' }, { gold: 180 }, { decision: 'cat', text: 'You wound up a strongbox of gold, and let a cat drown.' }] },
      box2: { who: 'Umbra', text: 'One hundred and eighty. There. I thought that I would enjoy that more.' },
      leave: { text: 'You step on to the barge. You do not look round. It is only a few paces, and by the last of them there is nothing left to hear.', do: [{ set: 'cat_fate', to: 'lost' }, { decision: 'cat', text: 'You left a cat to drown, and crossed the canal.' }] },
    },
  },
  cat_keep: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'It sits down on the quay, turns its back on you, and washes one white foot, as though the last quarter of an hour had been somebody else\'s idea. Then it looks over its shoulder.',
        choices: [
          { text: '"You had better come with me."', to: 'keep', tag: 'The cat will go with you' },
          { text: '"Go on. You are free. There is a house in Lantern Street with a hole in the roof."', to: 'free', tag: 'The cat will live at your lodging' },
        ] },
      keep: { who: 'Solara', text: 'Then it will want something to be called.', do: [{ set: 'cat_with' }, { decision: 'cat_keep', text: 'You kept the cat.' }] },
      free: { text: 'It considers this. It walks off along the quay with its tail up, not hurrying, in exactly the direction of Lantern Street.', do: [{ decision: 'cat_keep', text: 'You let the cat go free, and it went to live in your house.' }] },
    },
  },
  cat_named: { start: [{ node: 'a' }], nodes: { a: { text: '"{cat}," you say. The cat goes on washing. But one ear has turned round.' } } },
  cat_home: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'The cat is asleep on the only cushion in the house. It opens one eye.',
        choices: [
          { text: '"I could use the company."', to: 'come', tag: 'The cat will go with you' },
          { text: 'Stroke it, and let it sleep.', to: 'stay' },
        ] },
      come: { text: 'It gets up, stretches the front half, and then the back half, and goes to wait by the door.', do: [{ set: 'cat_with' }, { decision: 'cat_keep', text: 'You kept the cat.' }] },
      stay: { text: 'It is warm all the way through. It shuts the eye again.', do: [{ run: 'cat_purr' }] },
    },
  },
  cat_wait: {
    start: [{ node: 'a' }],
    nodes: { a: { text: '{cat} has jumped up on to the bed, and is treading it into shape.',
      choices: [{ text: '"Stay here where it is warm. I will come back."', to: 'stay', tag: 'The cat will wait at home' }, { text: '"I have thought of a better name for you."', to: 'name' }, { text: '"Come along, {cat}."' }] },
    name: { text: 'It looks up, with an expression of great patience.', do: [{ run: 'cat_rename' }] },
    stay: { text: '{cat} turns round three times, lies down, and is asleep before you reach the door.', do: [{ set: 'cat_with', to: false }] } },
  },
  cistern_after: {
    start: [{ if: [{ flag: 'cat_fate', is: 'saved' }], node: 'saved' }, { node: 'lost' }],
    nodes: {
      saved: { text: 'The cistern is empty, all but a hand\'s depth of black water. There are claw marks along the whole length of the beam.' },
      lost: { text: 'The water is level with the brim, and perfectly still.' },
    },
  },

  // --- The lodging --------------------------------------------------------------------
  home_done: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'The roof is on. The door shuts. The fire catches at the second try, as it always did. For the first time since you came in at the gate there is a window in Ostrey with somebody behind it.', to: 'b' },
      b: { who: 'Solara', text: 'It is a very small house.', to: 'c' },
      c: { who: 'Umbra', text: 'It has a door that shuts. Do you know how long it is since I was behind a door that somebody had shut on purpose, to keep me in the warm?',
        do: [{ set: 'home_done' }, { xp: 40 }, { decision: 'home', text: 'You mended your old house in Lantern Street, in a city with nobody in it.' }] },
    },
  },

  // --- Dame Idony Marsh --------------------------------------------------------------------
  idony: {
    start: [
      { if: [{ notFlag: 'idony_met' }], node: 'a' }, { if: [{ flag: 'ch3_herald' }], node: 'end' }, { if: [{ flag: 'ch3_bell', is: 'rung' }], node: 'rung' }, { if: [{ flag: 'ch3_bell', is: 'silent' }], node: 'silent' },
      { if: [{ flag: 'ch3_wardens' }], node: 'ropes' }, { node: 'hub' },
    ],
    nodes: {
      a: { text: 'The room is full of people, lying in rows, breathing all together. A woman in a grey cloak is going from one to the next with a jug. She does not turn round.', to: 'a2' },
      a2: { who: 'Dame Idony', text: 'If you have come to rob us, there is soup. If you have come to lie down, not in here. I know that step. No. Say something.', to: 'a3' },
      a3: { text: '"Idony," you say. The jug stops.', to: 'a4' },
      a4: { who: 'Dame Idony', text: 'You did look at me. When I read it. I never got to tell you. I got to the end because you looked at me, and I have wished ever since that I had not got to the end.',
        choices: [
          { text: '"It had to be somebody. I was glad that it was you."', to: 'kind', do: [{ set: 'idony_told', to: 'forgiven' }, { decision: 'idony', text: 'You told Idony Marsh that you were glad it was she who read the charge.' }] },
          { text: '"You could have put it down, and walked out."', to: 'hard', do: [{ set: 'idony_told', to: 'blamed' }, { decision: 'idony', text: 'You told Idony Marsh that she could have refused.' }] },
          { text: '"I kept the copy. I read what you wrote in the margin."', if: [{ item: 'charge_sheet' }], to: 'copy', tag: 'The Charge against Sir Kael', do: [{ set: 'idony_told', to: 'forgiven' }, { decision: 'idony', text: 'You told Idony Marsh that you had kept her note.' }] },
        ] },
      kind: { who: 'Dame Idony', text: 'That is a dreadful thing to say to a person who has been awake for six days. Sit down. Hold this.', to: 'known' },
      hard: { who: 'Dame Idony', text: 'Yes. You did, and look, here you are. I have thought about that rather a lot, in here, at night. Hold this.', to: 'known' },
      copy: { who: 'Dame Idony', text: 'You kept it. Of all the things to carry about. I thought that they would have you out of that court before I could blink. Hold this. My hands are wet.', to: 'known' },
      known: { text: 'She gives you the jug. She looks at you properly for the first time, and then at the swords.', choices: [
        { text: 'Let her look.', to: 'talk' },
        { text: '"You have heard what they say about me."', if: [{ known: 'mercy' }], to: 'talkMercy', tag: 'Known for mercy' },
        { text: '"You have heard what they say about me."', if: [{ known: 'fear' }], to: 'talkFear', tag: 'Known for fear' },
        { text: '"You have heard what they say about me."', if: [{ known: 'deceit' }], to: 'talkDeceit', tag: 'Known for lies' },
      ] },
      talkMercy: { who: 'Dame Idony', text: 'They say that the dead lie down when you ask them nicely. I said that it sounded like you. I have been hoping very hard that it was true.', to: 'talk' },
      talkFear: { who: 'Dame Idony', text: 'They say that people run. You used to carry the new boys\' packs when you thought that nobody was looking. I should like to know where that went. Not now.', to: 'talk' },
      talkDeceit: { who: 'Dame Idony', text: 'They say you will tell anybody anything. So I am going to ask you to do some things, and I am going to look at your face while you say yes.', to: 'talk' },
      talk: { who: 'Dame Idony', text: 'There are forty of them. They lay down to rest for an hour on the last night, and they have not woken. Something under the palace has been calling people. The dead get up when it calls. The living go to sleep first, and it takes longer.', to: 'talk2' },
      talk2: { who: 'Dame Idony', text: 'The King heard it before anybody. He sent the whole city away, which I will give him, and then he went down to it by himself. I stayed because somebody had to turn them over.', to: 'talk3', do: [{ set: 'idony_met' }] },
      talk3: { who: 'Dame Idony', text: 'I want you to go up the tower. Every night two of them stand in the ringing hall with their hands on the ropes, and every night the great bell moves, and makes no sound. I want to know what happens if somebody rings it properly. Or if nobody ever does.', to: 'hub' },
      hub: { who: 'Dame Idony', text: 'The bell tower, across the square. I would come with you, but if I stop walking about I shall lie down.',
        choices: [
          { text: '"What will the bell do?"', to: 'bell' },
          { text: '"There is a rhyme that the ringers have."', if: [{ flag: 'rhyme_read' }], to: 'rhyme' },
          { text: '"How do I get into the palace?"', to: 'palace' },
          { text: '"Do you remember being a squire?"', to: 'squire' },
          { text: '"Your sister lived at Harrowmere."', to: 'sister' },
          { text: '"There is a cat."', if: [{ flag: 'cat_with' }], to: 'cat' },
          { text: '"Keep walking about."' },
        ] },
      bell: { who: 'Dame Idony', text: 'It is the biggest thing in the city, and it was made to be louder than anything. I think that if it rang, they would not be able to hear the other voice. But sixty thousand people have been told that when the bell rings it is safe to come home. And you have seen what is coming up the south road.', to: 'hub' },
      rhyme: { who: 'Dame Idony', text: 'Everybody has that. We used to skip to it. "First he that gets the town from bed, then that which gives the town its bread, then what the watchman turns at night, last she that weeps by water bright." And then you fall over. The falling over is not part of the ringing.', to: 'hub', do: [{ set: 'rhyme_whole' }] },
      palace: { who: 'Dame Idony', text: 'There is no lock. Old Aldren built it so that it would open only to somebody who knew the kings. There is a statue of each of them in the court, on a turning plinth. They are all looking the wrong way. I expect the King did that on his way in, so that nobody would follow him.', to: 'hub' },
      squire: { who: 'Dame Idony', text: 'I remember that you fell off the same horse three times in a morning, and apologised to it. I remember the two tin badges. Mine is on my coat. Do not look at it.', to: 'hub' },
      sister: { who: 'Dame Idony', text: 'Edda. Yes. She made lace, at the end of the lane. You need not find a way to say it, I have seen the lists. I will talk about her, Kael. I would like to. But not in here, where I have to keep my hands steady.', to: 'hub' },
      cat: { who: 'Dame Idony', text: 'So there is. {cat}? Good evening, {cat}. You are the first person to walk in here all week who has not lain down.', to: 'hub' },
      ropes: { who: 'Dame Idony', text: 'You have blood on your sleeve, and it is not a colour that I like. Is it done? Then the stair to the bell is behind the little door, and the little door opens when the four small bells are rung in order. The ringers were a suspicious lot.', to: 'hub' },
      rung: { who: 'Dame Idony', text: 'They turned over. All of them, at once, when it rang, like people who have been told that there is another hour. Do you see? That is only sleep. That is only ordinary sleep. But they will have heard it on the east road, too. They will be putting the children back on the carts.', to: 'after' },
      silent: { who: 'Dame Idony', text: 'Look at the beds. They got up. I was holding a boy by the hand, and he stood up and walked, and he was so much stronger than I am. All forty of them, out of that door, in their stockings. I know why you left it. I would have left it. Go after them, Kael.', to: 'after' },
      after: { who: 'Dame Idony', text: 'The palace. Four statues, and each of them knew where to look. Go carefully. I have already lost you once by reading something out.',
        choices: [{ text: '"What did the kings look at?"', to: 'kings' }, { text: '"Stay awake. I will come back."' }] },
      kings: { who: 'Dame Idony', text: 'What each of them cared for. It is on the plinths. Aldren had his bridge, and the other three you can work out from the hour of the day and the size of the man.', to: 'after' },
      end: { text: 'She has sat down at last, on an upturned bucket, with her back very straight. She looks at your face and does not ask.', to: 'end2' },
      end2: { who: 'Dame Idony', text: 'You are going down there. No, I can see that you are. Then I shall say it now, so that it has been said. I was proud of you, when they took you out. I was so proud that I could not see.' },
    },
  },
  sleepers: {
    start: [{ if: [{ flag: 'ch3_bell', is: 'silent' }], node: 'gone' }, { if: [{ flag: 'ch3_bell', is: 'rung' }], node: 'easy' }, { node: 'a' }],
    nodes: {
      a: { text: 'A baker, with flour in his eyebrows. Two sisters, holding hands. A boy with a wooden sword. They all breathe in together, and they all breathe out together. If you listen for long enough, so do you.' },
      easy: { text: 'They are out of step with one another. Somebody is snoring. It is the best noise in Ostrey.' },
      gone: { text: 'Forty beds, and every blanket has been turned back neatly, as if by people who expected to be some time.' },
    },
  },

  // --- The bell tower ---------------------------------------------------------------------
  wardens: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'Two of them, in ringers\' leather, with a hand each on the ropes. Their heads come up together. The one on the left opens its mouth, and the one on the right speaks.', to: 'b' },
      b: { who: 'The Wardens', text: 'NOT YET. NOT YET. HE WILL SAY WHEN.', to: 'c' },
      c: { who: 'Solara', text: 'They are one thing, in two halves. If one of them falls, the other will ring it up again. They must go down close together.' },
    },
  },
  wardens_done: { start: [{ node: 'a' }], nodes: { a: { text: 'Overhead, very high up, something enormous stops swaying. You had not known that you could hear it until it stopped.' } } },
  bell_choice: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'The great bell of Ostrey. It is taller than you are, and older than the wall. To the south there is a smear of dust along the mountain road, and it does not stop at night. To the east, very small, there are cooking fires: thousands of them.', to: 'b' },
      b: { who: 'Solara', text: 'Ring it. There are forty people in that house who are being pulled out of the world by a thread, and this would cut it. You cannot weigh them against something that has not happened yet.', to: 'c' },
      c: { who: 'Umbra', text: 'And the ones round those fires? They will hear it and think that it is over. They will come home, with their children, along the only road there is, and they will arrive at the same time as the dead. You can count, Solara. I know you can. You are choosing not to.', to: 'd' },
      d: { who: 'Solara', text: 'I am choosing the ones that I can see.', to: 'e' },
      e: { who: 'Umbra', text: 'Yes. You always did. That is how we came to be swords.', to: 'f' },
      f: { text: 'Neither of them says anything more. The rope is in front of you. It is quite an ordinary rope.',
        choices: [
          { text: 'Ring the bell.', to: 'ring', tag: 'The sleepers are safe. The people on the road will come home.' },
          { text: 'Let go of the rope.', to: 'silent', tag: 'The people on the road stay away. The sleepers will answer.' },
          { text: 'Not yet.' },
        ] },
      ring: { text: 'It takes your whole weight, and then it takes you with it.', do: [{ set: 'ch3_bell', to: 'rung' }, { run: 'bell_rings' }, { decision: 'bell', text: 'You rang the great bell. The sleepers were safe, and the people of Ostrey turned for home.' }], to: 'ring2' },
      ring2: { text: 'Down in the almshouse forty people sigh, and turn over. Out on the eastern road the fires begin to go out, one after another. They are being put out by people who are smiling.', to: 'ring3' },
      ring3: { who: 'Umbra', text: 'Listen to them. They are singing. I am not going to say anything else.' },
      silent: { text: 'You take your hand away. It is a very quiet thing to do.', do: [{ set: 'ch3_bell', to: 'silent' }, { decision: 'bell', text: 'You left the great bell silent. The people of Ostrey stayed away, and the sleepers got up and walked.' }], to: 'silent2' },
      silent2: { text: 'Far out in the east the fires burn on, and nobody there has to know that there was anything to decide. Beneath you a door opens. Forty people cross the square in their stockings, in step, with their eyes shut.', to: 'silent3' },
      silent3: { who: 'Solara', text: 'There is a boy down there with a wooden sword. I would like you to know that I can see him.' },
    },
  },
  belfry_view: {
    start: [{ if: [{ flag: 'ch3_bell', is: 'rung' }], node: 'rung' }, { node: 'a' }],
    nodes: {
      a: { text: 'The whole of Ostrey, roof after roof, and not one thread of smoke. The King\'s Way runs down to the south gate as straight as a ruled line. Beyond the gate there is dust.', to: 'b' },
      rung: { text: 'There are lights on the eastern road, a long chain of them, swinging a little. They are coming this way. To the south there is the dust, and it is nearer.' },
      b: { text: 'It is a good city to look at. It must have been a good one to live in, when you were allowed to.' },
    },
  },

  // --- The palace ------------------------------------------------------------------------------
  herald: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'The hall is as long as a street. There is a crown on the seat of the throne, and nobody under it. In front of the steps a man in a gold cloak is reading aloud from a scroll that has nothing written on it.', to: 'b' },
      b: { who: 'The Herald', text: 'Sir Kael, late of the Ninth. You are expected. You are, forgive me, you are a little behind your time. I am Ambrose Quill, and I have the honour to be whoever is speaking.', to: 'walk' },
      walk: { text: 'He says this in a pleasant, carrying voice. Then his mouth goes on moving, and the voice is somebody else\'s.', choices: [
        { text: '"Where are the people who walked in here?"', if: [{ flag: 'ch3_bell', is: 'silent' }], to: 'forty' },
        { text: '"Where is the King?"', to: 'king' },
        { text: '"Whose voice is that?"', to: 'voice' },
      ] },
      forty: { who: 'The Herald', text: 'Lying down again, on the stairs behind the throne, most comfortably. They will be sent for. It does not like to be brought more than it can eat.', to: 'voice' },
      king: { who: 'The Herald', text: 'Downstairs. He was called, you see. He held out for a year, and he sent everybody away so that nobody should have to watch, and then one evening it used the name his nurse had for him. He took off the crown before he went. I thought that rather fine.', to: 'voice' },
      voice: { who: 'The Herald', text: '"I got to the end because you looked at me." That is hers. "Stand easy, soldier." That is yours. I have all of them. I had a very good voice of my own once, and I gave it up the first time I was asked. Shall I call your swords, Sir Kael? I know what they were christened.', to: 'umbra' },
      umbra: { who: 'Umbra', text: 'Do not let him say it. When he calls one of us, we cannot help but listen. Use the other.' },
    },
  },
  herald_done: {
    start: [{ if: [{ flag: 'ch3_bell', is: 'silent' }], node: 'silent' }, { node: 'rung' }],
    nodes: {
      silent: { text: 'From the stairs behind the throne there is a cough. Then a great many. Forty people are sitting up in the dark and asking each other, in ordinary voices, where they are, and who has their shoes.', to: 'silent2' },
      silent2: { text: 'Thirty-nine of them walk back across the square on their own feet. The boy with the wooden sword is not on the stairs. He was the first in the line, and the stairs go down.', do: [{ set: 'boy_below' }] },
      rung: { text: 'It is very quiet. Through the open gate, a long way off, you can hear people singing on the eastern road. They are much closer than they were.' },
    },
  },
  crown: { start: [{ node: 'a' }], nodes: { a: { text: 'It is smaller than it looks on the coins. There is a line worn on the inside of it, where it has rubbed. Beside it on the cushion he has left a folded note, addressed to nobody: "I did hear them knocking. I thought that if I dug, I could reach it before it reached you."' } } },
  city_slab: {
    start: [{ node: 'a' }],
    nodes: {
      a: { text: 'It was the floor. Something has pushed it up from beneath and leaned it against the wall, quite carefully, with the writing outwards. You have read the beginning twice before.', to: 'b' },
      b: { who: 'Inscription', text: 'IT WILL CALL THE DEAD FIRST, FOR THEY ARE NEAREST.\nTHEN IT WILL CALL THE LIVING, BY THE NAMES THEY WERE LOVED BY.\nTHEN IT WILL CALL THE TWO WHO SHUT THE DOOR ON IT, FOR ONLY THEY CAN OPEN IT.', to: 'c' },
      c: { text: 'There is one more line. It is cut deeper than the rest, by somebody who wanted to be sure.', to: 'd' },
      d: { who: 'Inscription', text: 'THEIR NAMES ARE SOLARA AND UMBRA. DO NOT BRING THEM HERE.', to: 'e', do: [{ set: 'ch3_slab' }] },
      e: { who: 'Umbra', text: 'Ah.', to: 'f' },
      f: { who: 'Solara', text: 'Kael. We did not know. I need you to believe that we did not know.' },
    },
  },
  city_army: {
    start: [{ if: [{ flag: 'm_choice', is: 'accept' }], node: 'thrale' }, { node: 'kerrow' }],
    nodes: {
      thrale: { text: 'At the south gate a drum stops. General Thrale stands beneath the arch with four hundred of the dead at his back, and reads the chalk on the wall from the top to the bottom.', to: 'thrale2' },
      thrale2: { who: 'General Thrale', text: 'He has sent them all away. He has emptied his whole city, sooner than let us find a living soul in it to be angry with. Well. We shall keep the place we promised you, Sir Kael. Forward.', to: 'on' },
      kerrow: { text: 'At the south gate a drum stops. Sergeant Kerrow stands beneath the arch with four hundred of the dead at her back. She takes out the book, and looks at the chalk on the wall, and begins to copy down the names.', to: 'kerrow2' },
      kerrow2: { who: 'Sergeant Kerrow', text: 'Sixty thousand absent. That\'ll want another book. Wipe your boots, all of you. We\'re in somebody\'s house.', to: 'on' },
      on: { text: 'The drum begins again. It is a slow beat, and very steady. After a while you notice that it is not the only one, and that the other is coming from under the throne.' },
    },
  },
  city_call: {
    start: [{ if: [{ flag: 'cat_with' }], node: 'cat' }, { if: [{ flag: 'boy_below' }], node: 'boy' }, { node: 'kael' }],
    nodes: {
      cat: { text: '{cat} has gone to the edge of the hole, and is looking down into it. Every hair along its back is standing up.', to: 'cat2' },
      cat2: { text: 'You have told that name to nobody but the people in this city whom you trust. You have hardly said it above a whisper. And now, a very long way down, in a voice that is trying hard to be kind, something says it back.', to: 'cat3' },
      cat3: { who: 'Something below', text: '{cat}.', to: 'cat4' },
      cat4: { who: 'Something below', text: 'Good cat. Bring him down.' },
      boy: { text: 'On the third step down there is a wooden sword. You are reaching for it when somebody speaks, a very long way below, in the voice of a small boy who is trying to be brave.', to: 'boy2' },
      boy2: { who: 'Something below', text: 'Sir Kael? It says that you will come if I ask you. It says to say please.' },
      kael: { text: 'You go to the edge of the hole and look down. There is a stair, and it is worn in the middle, as if by a great many feet, all of them going the same way.', to: 'kael2' },
      kael2: { who: 'Something below', text: 'Kael.', to: 'kael3' },
      kael3: { text: 'It is your mother\'s voice. She has been dead for twenty years. She sounds exactly as she did when supper was ready.' },
    },
  },
};
