# The Twin Souls

A playable medieval fantasy RPG that runs in the browser: the whole story, Chapters One to Ten, which play as one continuous game. It is built with Babylon.js, TypeScript and Vite.

![The village square](docs/images/village.jpg)

The same places before and after the graphics upgrade are in [before-after.jpg](docs/images/before-after.jpg).

## Run it

You need [Node.js](https://nodejs.org) 22 or later.

```bash
cd twin-souls
npm install
npm start
```

Open **http://localhost:5173/** in Chrome. The main menu offers both campaigns: **Single Player** and **Two-Player Co-op**. Stop the game with `Ctrl+C` in the terminal.

| Command | What it does |
|---|---|
| `npm start` | Builds the game, then serves both campaigns at http://localhost:5173/ and to the other Mac on the home network. See [Playing together](#playing-together) |
| `npm run dev` | Runs the game and reloads it whenever a file changes |
| `npm run build` | Checks the types, then writes the finished game to `dist/` |
| `npm run preview` | Serves `dist/` at http://localhost:4173/ |
| `npm test` | Runs 879 fast tests of the rules, the timing, building, the collision, the story data and the model files |
| `npm run fights` | Plays every fight with pretend players of three skills and prints how often each is won and what it costs. Run it after changing a number |
| `npm run test:coop` | Plays the Beacon Night from beginning to end in two real browsers. Run `npm run build:all` first |
| `npm run test:twins` | Plays the first chapter for two in two real browsers, with a refresh, a cut line and a restarted host. `TWINS=1 node tests/e2e/playthrough.mjs city`, or the name of any other run below, plays that run with two browsers. Run `npm run build:all` first |
| `npm run test:trouble` | Breaks the game on purpose in a real browser (a failed picture, a failed fight, a damaged save, lost graphics), visits every chapter twice, and checks that nothing is lost. Build first |
| `npm run test:monkey -- 2,5 60 1` | A machine presses what it likes in Chapters Two and Five, for 60 seconds each, and looks for a scene that never ends or a Kael who cannot be moved. The last number is the seed |
| `npm run test:e2e` | Plays the chapter in a real browser: once for each of Corin's fates, once for the side stories, once to gather materials and build a house, once to bridge a ravine and climb a ledge, and three times on the mountain: the pass, the fortress, and the vault with both endings. One more plays Chapter Three from its menu to its last scene (`-- city`), and two play Chapter Four in halves, with a journey back to every earlier place (`-- under` and `-- beneath`). Three play Chapter Five: the camp and its first two nights (`-- camp`), and its end, both ways (`-- dawn` and `-- ashes`). Four play Chapter Six: the island (`-- island`), the rooms and their puzzles (`-- archive`), and its end, both ways (`-- ink` and `-- wax`). Four play Chapter Seven: the moor and the quarry (`-- dark` and `-- bright`), and its end (`-- sunny` and `-- moth`), once for each sword. Seven play Chapter Eight: its first half, with a cat and without (`-- lamp` and `-- lace`), and its end, once for each way of meeting the main choice (`-- served`, `-- duel`, `-- stood`, `-- guest` and `-- relief`). Five play Chapter Nine: its first half, as somebody whom everybody owes a kindness and as a stranger (`-- home` and `-- stranger`), and its end, once for each main choice (`-- judged`, `-- spared` and `-- daughter`). Five play Chapter Ten: the way down, with everything still to put right and with nothing (`-- late` and `-- early`), and each of the three endings (`-- freed`, `-- held` and `-- crowned`). Another run sneaks past patrols and talks to them (`-- quiet`). One watches, skips and leaves the filmed conversations (`-- scenes`). Add `-- saved`, `-- defeated`, `-- side`, `-- building`, `-- crossing`, `-- mountain`, `-- fortress`, `-- finale` or `-- weather` to run one of them. Run `npm run build` first. It needs Playwright: `npm install --no-save playwright && npx playwright install chromium` |

## Controls

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look. Click the game first, or hold a button and drag |
| R | Sprint on or off. The button at the bottom right shows which |
| Shift | Sprint while held |
| Space | Jump. In a fight, time a hit or a block. Clicking works too |
| E | Interact, continue a conversation |
| Q | Dash, once Umbra allows it |
| C | Sneak, or stand up again |
| F | Listen to the swords: sparks drift towards the objective |
| N | Write a note about a bug, an idea or something confusing |
| B | Start or finish building |
| T / G | While building: turn the piece / show the next page of pieces |
| I / M / Esc | Inventory / map / pause |
| Backspace / X | In a conversation: read earlier lines again / skip to the next choice or the end |
| 1 to 9, Tab | Choose in fights and conversations / change target |

Every key above can be changed in **Controls**, on the main menu or the pause menu, except Esc and the number keys. The right and middle mouse buttons can be used too.

**A game controller** works as well. Connect it by cable or Bluetooth and press any button. The names on the screen change to match an Xbox, PlayStation or Nintendo controller. **Controls** lists what each button does. They cannot be changed yet.

**The yellow star** on the compass and the map shows where the story goes next. When it waits at one end of the compass, turn that way. Settings, under Reading and comfort, can hide it.

## Playing together

**All ten chapters can be played by two people on two Macs on the same home network**, in the same places and with the same story as the one-player game. One plays Kael, who carries Solara, the sword of light. The other plays Umbra, who can take a shape of her own while Kael carries her sword. The shared story has its own saved games. It has not been played on two real Macs yet.

1. On the **host** Mac, run `npm start` and leave the Terminal window open. Open http://localhost:5173 in Chrome and choose **Host game**.
2. On the **other** Mac, open Chrome and type the address that the host's screen shows, such as `192.168.1.20:5173`. Choose **Join game**. Nothing needs to be installed there.
3. macOS may ask on the host whether to accept incoming connections, and Chrome may ask on the other Mac about devices on the local network. Choose **Allow** both times.
4. Each player chooses a hero. Below that you can choose a chapter and a difficulty. Then both choose **Begin**.

Playing it:

- Each walks where they like. A conversation, a fight or a scene brings the two together. **Go to Kael**, or **Go to Umbra**, in the pause menu does the same when somebody is lost.
- Some puzzles answer only to one of the two, and some need both at once. The words on the screen say so.
- In a fight both choose an action, and then the enemies strike, sometimes one of you and sometimes the other. When one falls, the other can help them up. Fighting well fills a shared bar for a blow that both strike together.
- A line of a conversation goes on when both have read it. An answer that changes the story needs both to choose the same one.
- Kael and Umbra share one bag, one purse and one level. Each has their own health and Spirit Energy.

What to know:

- The internet is not needed once `npm install` has run, and there are no accounts. Only computers on the home network can reach the game.
- If a page is refreshed, a line drops or the host is restarted, the game waits and then goes on by itself. It goes on from the last saved moment, usually a few seconds or a scene ago.
- A pause stops both screens and says who paused.
- If the mouse does not turn the view, click the game once or press any key. A browser gives the mouse to a page only after that. A note on the screen says so.
- The shared story is saved on the host in `~/Twin Souls Saves`, together with the copy before it. The one-player saves are never touched.
- Both players have to agree on a decision. If they differ three times, a coin decides, and whoever loses it has the last word the next time.
- Always open the one-player game at `localhost:5173`. Its saves belong to that address and are not seen from another one.

**The Beacon Night, for two** is on the main menu as well. It is a separate story of about an hour, with its own two heroes, and was the first trial of playing together. There **F** points at something for the friend, and **N** gives a hint for the stones.

## If something goes wrong

- **Kael cannot move, or you cannot get out of somewhere:** press Esc and choose **I am stuck**. It puts Kael back where he last walked freely, or opens your last save, or an earlier one.
- **The game says "Something went wrong":** it has already gone back to your last save. Choose **Carry on**.
- **The picture is frozen or black:** reload the page and choose **Continue campaign**.
- What happened is written into **My notes** by itself. Save the notes to a file and pass it on: it says where in the game, and where in the code, the fault was.

The game saves every 30 seconds while you walk about, and just before each fight and conversation. It keeps three copies of each chapter: the newest, and two that are a few minutes older.

## Notes for testers

Press **N** at any time, even in a fight or a conversation. Choose bug, idea or confusing, write what happened and keep the note. It also records the chapter, the place, the objective and what Kael was doing. **My notes**, in the pause menu, puts them all in one file to send. The end of each chapter offers the same.

## Avoiding a fight

Most patrols can be avoided, for the same experience as fighting them. Their gold and belongings come only from a fight.

- **Sneak.** Press C, or press the right stick on a controller. Kael is noticed only by those who face him, and a sign under the compass says *Hidden*, *They have noticed something* or *Seen*. Come out on the far side of them and you have slipped past. Walls hide him. Night and weather make no difference.
- **Talk.** Let them reach you, or creep close and press E. Mercy, fear and a lie can each work, and some answers need something you have found or somebody you have met. The wrong words start the fight.

The nameless dead on the mountain cannot be talked to, only sneaked past. Ambushes, Corin and the great fights cannot be avoided.

**People hear about it.** After two deeds of one kind, and more than of any other, Kael is known for mercy, fear or deceit. It changes what Maren, Hesper, Tam, Brannoc, Pell and Lowrie say, what Maren and Pell charge, and who will help. What happened to Corin never counts.

## Fights: watch the ring

A white ring closes on a circle just before a blow lands. Press Space, or click, as the two meet.

| | Your own hit | An enemy's hit |
|---|---|---|
| **Perfect** | 1.4 times the damage, most Spirit Energy | Under half of the damage, most Spirit Energy |
| **Good** | 1.2 times the damage | About 70% of the damage |
| **Missed, or not pressed** | Normal damage, a little Spirit Energy | Full damage. Defend still stops 65% of it, and gives a little energy |

The first fight begins with three practice rings. **Story**, **Normal** and **Hard** change how exact the press must be, how hard enemies hit and how much they can take. Choose when a new game starts, and change it at any time in Settings.

**Read what is coming.** Above each enemy is what it will do next. A heavy attack can be broken by striking that enemy with a sword's power, which costs it the turn. A perfect ordinary strike halves the blow. Story bosses follow their own rules, and say so.

**Groups work together.** From the second round on, a group may do one of four things. The sign over the enemy says so, the enemy moves to where you can see it, and each has an answer. The villagers and soldiers of Chapter One's Forsaken do not know how, and most story bosses keep to their own rules.

| Sign | What it does | The answer |
|---|---|---|
| **To your side** | Goes round to where Defend stops only 40% of its blow | Hit it, and it is turned back |
| **On guard** | Covers a companion instead of attacking. Plain steel does half to both | A sword's power goes through and ends it, or fight somebody else |
| **Falling back** | Steps back, instead of attacking, to recover some health. Once in a fight | A sword's power, or a perfect strike |
| **As a pair** | Two strike together, and the second hits harder | Block the first blow well, and the second loses its force |

**On Normal and Hard, enemies fight back harder.**

- They learn. Each enemy's heavy attack can be broken only once. After that it is braced, and a sword's power only halves the blow.
- Timing alone hardly slows a heavy attack. Defend, raise the Dawn Shield, dash, or break it.
- When one of a group falls, the others hit about a quarter harder. Choose who falls first.

On **Story**, none of this applies.

**Armour helps but never makes Kael safe.** It takes its number off each blow, up to half of it.

**The two swords look and sound different.** Solara is gold: a rising ring, rays, and a bell. Umbra draws smoke and light inwards, and her stroke is torn at the edges. The Eclipse puts the day out for a moment, and then gives both back at once. Turning off **Settings > Camera shake** also makes the flashes weaker.

**After losing**, fight again at once with the health and potions you had, or step away. **Settings > Timing help** gives more time for each press, or does the timing for you, on any difficulty.

## Building

Building begins in Chapter Two, at the ravine on the mountain, and goes on in Lantern Street in Chapter Three. Chapter One has no gathering and no building. If you built something in Harrowmere with an earlier version, it still stands and your materials are still in your bag, but nothing can be added or taken down there.

1. **Gather.** Walk up to a heap of timber or stone and press E.
2. **Press B.** Choose a piece with 1 to 9. A see-through copy shows where it will go: gold means it fits, red means it does not, and the reason is shown.
3. **Look where you want it and click,** or press E. T or the mouse wheel turns it.
4. **Press 0 to take pieces down.** All the materials come back.

Kael gives advice at each of these steps the first time.

Pieces snap to a grid of 2 metre squares and can be up to four storeys high. Upper floors and roofs need walls beneath them. Prices and gathering amounts are in `src/data/buildables.ts`.

### Ways across and up

Press **G** while building for the second page of pieces.

| Piece | Cost | What it does |
|---|---|---|
| Bridge | 3 timber | 2 metres of deck. Up to five in a row can hang from one bank |
| Ramp | 3 timber | Rises 1 metre over 2 metres. Joins bridges, floors and other ramps |
| Ladder | 2 timber | 2.5 metres high, and can be stacked. Walk into it to climb, walk away from it to climb down, jump to let go |

Pieces also stand on sloping ground. A stone footing fills the gap beneath, up to one metre.

![Bridges, ramps and a ladder over a ravine dug for testing](docs/images/crossing.jpg)

The ravine in the picture was dug by a test. The real one is in Chapter Two.

Some spots refuse building on purpose: hidden stairs, things you can use, and the paths people walk, so that the story can always be finished.

![A house built by a test](docs/images/building.jpg)

## What happens in the chapter

This section contains spoilers. The shortest route takes four steps.

1. Follow the road north into Harrowmere. Explore, or go straight on past the square.
2. Meet Corin, the Lost Villager, on the chapel road.
   - **To save him,** bring the curse's grip to zero before his health runs out. Speaking to him and using the two Whispers work; steel does not. Freeing Wren from the cooperage on the west street first gives you something he remembers. He then opens the tavern hatch and fights beside you for a while.
   - **If he falls,** the tavern hatch stays barred. The chapel altar hides a second stair. Its order is sun, moon, crossed blades, and the standing stones to the north-west show it.
3. Cross the Smugglers' Tunnels to the great door. Put each sword in the other's slot.
4. Read the altar in the Sanctuary, then complete the trials of Light (turn the mirrors), Shadow (break three obelisks in 22 seconds, with one jump that needs the dash) and Unity (the Guardian).

### Side stories and hidden places

None of this is needed to finish. The inventory lists side stories once they have started.

- **Names for the graves.** Find a bobbin (ruined house, south-east of the square), a whistle (north-west of the square) and a ring (west street). Show them to Maren, then visit the fresh graves by the chapel.
- **The boy in the rafters.** Tam hides in a house on the west street. Meet Maren first, then tell him about her.
- **The smith's strongbox.** Take food to the dog in the smithy. The key is on her collar. She then follows Kael, warns of patrols and sits down beside hidden things.
- **Hesper's ewe.** Hesper sits at the standing stones. Her ewe is caught in a snare south-east of the village.
- **A letter for Brannoc.** It is in a satchel in a house at the east end.
- **Eight hidden places:** the dead tree south of the east street, a hearth at the south end, the end house of the west street, the mill race, the shrine beyond the west fields, the ground outside the graveyard fence, the wall of the Old Crossing in the tunnels, and the crypt.

## Chapter Two: What the Mountain Kept

![Cairn Pass, with a bridge built over the ravine](docs/images/mountain.jpg)

Finish Chapter One and choose **Follow the lights into Chapter Two**. Kael keeps his level, belongings and gold. To begin there directly with a ready-made Kael at level 4, choose **Load saved game** on the main menu, then **Chapter Two**. Chapter Two is saved separately, so nothing in it can change your Chapter One save.

This part contains spoilers.

1. Follow the marching lights up the pass. The bridge is down: gather timber, press B, and lay four bridge pieces. Falling costs a little health and puts Kael back on the side he came from.
2. A white cloak moves on a ledge to the west. Two ladders, one on top of the other, reach it.
3. Give your name to Sergeant Kerrow at the gate, wipe your boots, and go in.
4. In the ward, speak to Quartermaster Pell. Find out why the west watch has not answered, tell Kerrow, and sit down at the fire for the roll.
5. A black door opens behind the granary. Fight down through three halls to the First Rank. Break the two shieldbearers first: the ensign can hardly be touched while one of them stands.
6. Go to the General in the Hall of the Banner. The game says when the ending begins.
   - **Accept his army,** and hold the road against the King's vanguard. The fight ends when their captain falls.
   - **Refuse,** and fight General Thrale in the yard. He learns: the same attack twice running hardly touches him.
7. The army marches.

**Hidden gear:** six pieces: the ledge above the pass, the west wall, the broken east tower, the highest tower, between the two hall towers, and the gallery in the vault. **Side stories:** the scout Wick, the two towers, Pell's missing page, Ansel's letter and the west watch.

![The First Rank](docs/images/first-rank.jpg)

## Chapter Three: What the City Left Behind

![Bell Square in the empty city](docs/images/ostrey.jpg)

![The cat, beside Kael](docs/images/cat.jpg)

Finish Chapter Two and choose **Follow the King's road into Chapter Three**, or walk to the south end of the pass later. To begin there directly with a ready-made Kael at level 8, choose **Load saved game** on the main menu, then **Chapter Three**. It has its own save.

This part contains spoilers.

1. Follow the King's Way into Ostrey. Everybody has gone.
2. Kael's old lodging is at the far end of Lantern Street. Ten timber and five stone mend it, and then he can sleep there. This is optional.
3. The bridge over the canal is up. Read the lock-keeper's board and float the barge level with the quay.
4. **The cat** is in the old cistern beside the locks. Save it, or take the strongbox. If you save it, decide whether to keep it, and type its name. It finds hidden things and shortcuts, hides in fights and cannot be hurt. Everything can be done without it.
5. Somebody has stayed in the almshouse on the square. She sends you to the bell tower.
6. The two wardens of the tower are one thing in two halves. One that falls alone is rung up again.
7. Ring the four ropes in the order of the ringers' rhyme, climb to the great bell, and choose.
8. Turn the four statues of the kings to what each of them looked at. The palace opens.
9. The King's Herald calls one of the swords by name each round. Use the other.
10. Read the slab beside the throne. That begins the ending.

**Hints:** press **F** beside a puzzle. The first press gives a small hint, the second a plainer one, and the third the next step. With the cat, the second comes at once, and the cat walks to the place.

**Lost in a puzzle?** Stand beside it, press **Esc** and choose **Start this puzzle again**. It appears for a puzzle that you have changed and not solved: the mirrors in Chapter One, the canal locks and the four statues in Chapter Three, and the five lamps and the children's house in Chapter Four. Nothing else is lost. After twelve turns the game reminds you, and from then on **F** names the next step at once.

**Hidden places:** seven.

## Chapter Four: Beneath the Throne

![The Square of Lamps](docs/images/older-city.jpg)

It opens on the stair where Chapter Three stops. Finish Chapter Three and choose to go on, or choose **Load saved game** on the main menu, then **Chapter Four** to begin with a ready-made Kael at level 10. It has its own save.

This part contains spoilers.

1. Dame Idony follows Kael down. Take her along, or ask her to keep the stair. You can change your mind at any time by speaking to her.
2. The long street is dry, lit and full of people who believe that they are still waiting. The patrols can be talked to. The lamplighter's house, the House of Rolls and the garden can be entered.
3. Nan sits in her house on the east side of the square. Speak to her.
4. Light all five lamps. Each tap turns its own lamp, and the one on either side.
5. Lay the four things in the children's house on the right beds. The street holds the clues, and so does Nan.
6. Read the letter, and decide what to tell the swords.
7. The north gate leads down to the King's guard, who fight as one. Whoever you struck last is ready for you, so strike somebody else.
8. They yield. Decide what becomes of them, and then go on to the door.

**Hidden places:** eight. The bronze harness, the noon pommel and the moth crossguard can be seen on Kael.

### An ally who fights beside Kael

One ally at a time can come along. Allies act by themselves after Kael's turn: Idony strikes, steps in front of a heavy blow, and binds his wounds when he is badly hurt. She cannot be hurt. The cat never fights.

### Travelling back

The stair in the older city leads back to Harrowmere, Cairnhold and Ostrey, and each of those has a road that leads on again. The people there have something new to say, and it changes once Chapter Four has ended. What was built and found in a place is kept.

## Chapter Five: The Long Camp

![The camp on the south road](docs/images/long-camp.jpg)

It opens on the south road, at the edge of the camp. Finish Chapter Four and choose to go on, or choose **Load saved game** on the main menu, then **Chapter Five** to begin with a ready-made Kael at level 12. It has its own save.

This part contains spoilers.

1. Speak to Maren outside the healer's house, and then to Hesper at the old wall.
2. The wall has three gaps, and each is four squares wide. Gather timber and stone, press **B**, and press **G** until the page says *Defences*. Close every square. Stand in a gap and press **E** to see what it holds, how many are coming, and who could stand there.
3. Strike the iron beside the fire, and choose the gap that Kael will hold himself. There are three nights. Any other gap that does not hold is a second fight.
4. In the mornings, mend what was broken. People bring more timber and stone to the same heaps.
5. After the first night, Wren has something to ask. What she asks depends on what became of Corin.
6. Read the board, and carry each household's bundle to the right pitch. A camp that has slept stands better.
7. After the second night, go to the road gap, and decide.
8. After the third, go up to the north road. Watch the fire as well as the man.

**Hidden places:** eight. The harness, the lamp and the crossguard can be seen on Kael. One of them needs two ladders.

### What the defence counts

| | Worth |
|---|---|
| Fence, doorway | 1 for its square |
| Planks, window, barricade | 2 |
| Stone wall | 3 |
| A fire near the gap | 2 |
| Somebody who stands there | 3 to 5, and 1 more once the camp has slept |

Pieces count on the line of the wall, and one square before or behind it. Only the best two in each square count, and a square with nothing in it halves all the rest. Barricades also tire whoever climbs them, so that the fight begins with them hurt. Nothing is left to chance: the sign says beforehand what the night will bring. If Kael falls, he can try the fight again. If the game is closed during a night, that night begins again.

## Chapter Six: The Red Wax

![The landing stage on Greywater](docs/images/greywater.jpg)

It opens on the landing stage of an island. Finish Chapter Five and choose to go on, or choose **Load saved game** on the main menu, then **Chapter Six** to begin with a ready-made Kael at level 14. It has its own save.

This part contains spoilers.

1. Go ashore, and speak to the man at the gatehouse, on the north side.
2. In the wax house, on the west side, measure exactly four from a ladle of five and a ladle of three. The recipe is on the wall.
3. Put the request through the slot in the gatehouse door, and ring the bell on the long desk.
4. In the room of orders, on the east side, hang the five letters in the order in which they were sealed. The dates on them are not all true. Look at the seal. A book in the reading room says what happened to it.
5. Search the table in the room of corrections, in the north-east.
6. Set the three wheels beside the red door: where Kael was born, which Banner he served in, and what he did. The room of names, on the west side, has the first.
7. Behind the red door, do not do the same thing twice. The Archivist opens the page about whatever Kael did last, and stops most of it the next time. Below half her health she keeps two pages open. **Tell her something** costs a turn, and shuts every page. How often it can be done depends on what Kael has done before.
8. Read what is in the box, and decide.

Each puzzle can be begun again from the pause menu, and **Listen** gives three hints beside it.

**Hidden places:** nine. The harness, the lens and the crossguard can be seen on Kael.

**The sword that goes.** One of the two swords leaves Kael at the end, and takes her powers with her. It is the one that he has listened to least, by the choices in Chapters Three to Six. Her fitting stays, on a plain sword.

## Chapter Seven: One Sword

![The way up to the quarry](docs/images/high-moor.jpg)

It opens on a drove road, high up. Finish Chapter Six and choose to go on, or choose **Load saved game** on the main menu, then **Chapter Seven** to begin with a ready-made Kael at level 16. It has its own save.

This part contains spoilers.

1. Ask at the bothy, on the west side of the road, whether anybody has gone by.
2. Read the stone at the edge of the bog. Go over by the tussocks: gorse, heather, bog-cotton, and gorse again, straight on or to one side and never from corner to corner. A wrong one puts Kael back on the bank, wet to the knee.
3. Make the balance beside the quarry gate hang level. The plate on it says what everything weighs. A weight may go in either pan.
4. Speak to the man beside the cold forge, on the west side of the quarry.
5. Go to the First Cut, at the north end. Kael fights this one alone, with one sword and half his powers. **Answer her** costs a turn, stops her next blow, and takes some of the weight out of the rest. It can be done once, and once more for everything that Kael has found out for her on the way: up to five.
6. Speak to the man who has come out of his house.

It plays with either sword gone. What she holds against him comes from the choices in earlier chapters. If Kael falls, he can try the fight again.

Each puzzle can be begun again from the pause menu, and **Listen** gives three hints beside it.

**Hidden places:** eight. The harness, the amber pommel and the black crossguard can be seen on Kael.

**Eclipse.** Once both swords are his again, one attack uses both of them. It costs 90 Spirit Energy, needs nobody's guard to be down, and strikes every enemy in the fight.

## Chapter Eight: The Roll of the Dead

![A field, early in the morning](docs/images/quiet-country.jpg)

It begins on the morning after Chapter Seven, in the same quarry. Finish Chapter Seven and choose to go on, or choose **Load saved game** on the main menu, then **Chapter Eight** to begin with a ready-made Kael at level 18. It has its own save.

This part contains spoilers.

1. Kael dies, in a scene and never because of a lost fight. He comes to himself in a village that looks like Harrowmere.
2. Ask at the first house on the west side, at the end of the lane.
3. See a dog, a sheep and some barley over the river. The boat takes Kael and one more. Something that has gone over may come back.
4. Report to Sergeant Kerrow on the field, and put the front rank in the order that her book gives. Ask a soldier to change places with the one on the right.
5. Speak to her about the empty place. If Kael accepted the army in Chapter Two, the game says that this is the choice that brought him here, and he may serve the place out, fight for his release, or let somebody else stand in it. If he refused, he owes nothing, and may stand a night for somebody who does.
6. Go to the gate. Each great stroke that is not broken writes a letter of Kael's name, and every letter puts more weight behind the next blow. **Answered for** wipes a letter out and stops his blow: once for the swords, and once more for everybody on the way who came to know who Kael is, up to four.
7. Follow the cat home, or the dog if there is no cat.

If Kael falls, he can try each fight again. Both puzzles can be begun again from the pause menu, and **Listen** gives hints beside them.

**Hidden places:** eight. The breastplate, the lamp-glass pommel and the crossed keys can be seen on Kael.

## Chapter Nine: The Fallen King

![Bell Square, with people in it](docs/images/fallen-king.jpg)

It begins a few days after Chapter Eight, at the South Gate of Ostrey. Finish Chapter Eight and choose to go on, or choose **Load saved game** on the main menu, then **Chapter Nine** to begin with a ready-made Kael at level 20. It has its own save.

This part contains spoilers.

1. Go up King's Way and over the bridge, which somebody has let down, to the baker in Bell Square.
2. Ask each of the five companies what it wants. Then move the loaves on the baker's tables, one table for each street, until everybody is suited. The slate keeps a note of what Kael has been told.
3. Hear what Dame Idony has to say at the fountain.
4. Go home to Lantern Street, sit with whoever is there, and lie down by the fire. If Kael never mended the house, somebody else has.
5. At first light the streets are fought for. Each company holds by itself if Kael did right by it in an earlier chapter, or, for the bakers, if the five street lamps are lit. He has to go to those that cannot hold, two at the most.
6. Go up to the Court of Kings. The old King's guards stand in the way of some of every blow meant for him, and all of them stop when he does.
7. Find somebody three times. She says where she is, if the plinths have been read.
8. Go into the throne hall. Every great stroke that lands closes the crown another notch, and puts more weight behind the next blow. Breaking a great stroke loosens it. **Tell him** loosens it and stops his blow, once for each true thing that Kael has learned, up to six.

If Kael falls, he can try each fight again. Both puzzles can be begun again from the pause menu, and **Listen** gives hints beside them.

**Hidden places:** eight. The harness, the night-light pommel and the bell-metal guard can be seen on Kael.

## Chapter Ten: The Last Name

![The lamps](docs/images/last-name.jpg)

The last chapter. It begins on the day after Chapter Nine, at the foot of the stair behind the throne. Finish Chapter Nine and choose to go on, or choose **Load saved game** on the main menu, then **Chapter Ten** to begin with a ready-made Kael at level 22. It has its own save.

This part contains spoilers for the end of the whole story.

1. Kael is not as alone as he thought. Speak to the people who came down after him.
2. In the Long Room the dead stand in rows. Beyond it, to the west, four people have forgotten what they are called. Read the wall, look at what each of them is doing, and give each of them a name.
3. To the east there is a room with two beds. Find out what was done there on one particular evening, and do the same five things in the same order. The sampler on the wall is about every other evening.
4. The gate opens. At the last post stands the knight who was sent down before Kael. He gives ground when one of his great blows is broken, or met with a block or a shield.
5. Look at the mug in the very small house.
6. Walk between the sixteen lamps. Each stands for one choice in the whole game, and has a card on it. A dark one says what would have lit it.
7. Speak to the First King. Everybody who stands with him makes him stronger. Kael's friends take the dead away by the hand, one in each round, and there are more of them if there are more lamps. **Say a name** sends two away at once, and stops his blow, three times.
8. Choose. Then walk through Harrowmere on the morning after.

**The three endings** are Let them go, Hold the door, and Take the crown. The first is open only if ten of the sixteen lamps are burning. Three of them can still be lit in this chapter, by somebody who speaks to Nan, Quartermaster Pell and Dame Idony. The last page lists every lamp that stayed dark, and what would have lit it. From there Kael can stand before the First King again, as he was, and choose differently.

If Kael falls, he can try each fight again. Both puzzles can be begun again from the pause menu, and **Listen** gives hints beside them.

**Hidden places:** seven. The last harness, the candle pommel and the latch guard can be seen on Kael.

## What works

- One continuous world: 23 buildings, the tunnels beneath them and the Sanctuary beneath those, with no loading screens.
- Turn-based fights with attacks, defending, potions, sword abilities, enemy intentions, weaknesses, timed key presses and three difficulty settings.
- Fights that move to open ground before they start, so that none is fought in a doorway. In the tunnels, two of the dead wait in the dark and leap out once Kael is well inside the room.
- The Lost Villager encounter with both outcomes, and later events that change because of it.
- Five survivors who move about and speak as Kael passes, a dog, hens, crows, deer and a lost ewe, and distant sounds that answer what he has done.
- Ten side stories, fourteen hidden finds, eleven patrols, hidden treasure, readable documents and more than a dozen things to find.
- Inventory and equipment, levels and attribute points, a map that uncovers as you explore, and quest objectives.
- Bosses with rules of their own, and short films for the ends of most of them, which can be skipped.
- An ally who fights beside Kael, and journeys back to places that have changed.
- Building: thirteen kinds of piece, including bridges, ramps and ladders, made from gathered timber and stone, from Chapter Two on, kept in the saved game.
- All ten chapters for two players on two Macs, and a separate night for two: see [Playing together](#playing-together).
- Automatic saves, a manual save in the pause menu, and settings for music, nature sounds, sound effects, mouse and graphics.

## What is a placeholder or unfinished

| Item | State |
|---|---|
| **Characters** | About twenty realistic people made from free MakeHuman parts. There are no recorded voices: mouths follow the letters of the line on the screen, and expressions are chosen from its words. Teeth are not modelled. Movements are written in code, not recorded from actors |
| **Animals other than the cat, hidden finds and small props** | Simple placeholder shapes built in code |
| **Buildings** | Shapes generated in code, covered with scanned materials |
| **Sound effects** | Synthesised tones and noise. There are no recordings and no voices |
| **Music and background sounds** | Original calm music for each chapter, with synthesised harp, flute, voices and bell, over wind, water and fire. Settings has a music switch, and separate volumes for music and nature sounds. [docs/SOUND.md](docs/SOUND.md) explains the choices |
| **Eclipse, the combined attack** | Locked until the end of Chapter Seven, and then works in every fight. It has its own lights and sound, and uses the sword movements of Umbra's heavy blow |
| **Names and story detail** | Harrowmere, Corin, Wren, Maren, Brannoc, Tam, Hesper, Bramble, the names on the graves, Cairn Pass, Ostrey, Dame Idony Marsh, Sir Ambrose Quill, the scout Wick, Lowrie, Jem, Piers, Dunn, Ferris, Captain Verrin, the smith Garrick (called Oswin in earlier versions), Edda and Idony as sisters, Nan, Sunny, Moth, Sir Godfrey Stane, Dame Linnet Crewe, Sir Wystan Holt, Everard Coyle the Marshal, Greywater, the Half Loaf, the Shepherd's Stone, the five households, Constance Vellacott the Archivist, Low Ferry, Kael's mother Annis, the two Humphreys and Dora, Hesper's grandmother, the Moss, the Sisters and the First Cut were invented to fill gaps in the brief. They can be changed in `src/data/` |
| **Chapter Two** | Complete from the pass to the march. Rocks, trees, walls and the dead in the vault are simple shapes. The cold is scenery and does no harm |
| **Chapter Three** | Complete from the south gate to the last scene. The houses cannot be entered, apart from Kael's lodging, the almshouse, the tower and the palace. The statues and the sleepers are simple shapes. The debt taken on with the General's army is paid in Chapter Eight |
| **Chapter Four** | Complete from the stair to the last scene. The streets are simple shapes. The baker and the woman with the cart in Ostrey borrow the figures of Lowrie and Hesper. The choices that decide the later chapters are recorded, and have no effect yet |
| **Chapter Five** | Complete from the north road to the last scene. The four thousand are about thirty figures and many tents, and those who do not speak borrow the figures of others. The hills, trees and tents are simple shapes |
| **Chapter Six** | Complete from the landing stage to the last scene. The porters borrow Lowrie's figure, the copyists the nurse's, the drowned sailors a villager's, and the two shades Wren's. The books cannot be taken down, apart from the ones that offer to be read. The sword that leaves is won back in Chapter Seven |
| **Chapter Seven** | Complete from the drove road to the last scene. The two sisters are glowing figures that borrow Wren's shape, Gran borrows the nurse's, the smith Brannoc's, and the drovers and the quarrymen those of the dead in earlier chapters. The hills, rocks and half-made people are simple shapes |
| **Chapter Eight** | Complete from the quarry to the last scene. Everybody new in it borrows the figure of somebody from an earlier chapter, and the Gatekeeper is Lowrie's, half as large again. The soldiers behind the front rank, the trees, the hedges and the net are simple shapes. What the First King does with Kael's name waits for a later chapter |
| **Chapter Nine** | Complete from the South Gate to the last scene. It is played in the streets of Chapter Three. Everybody new in it borrows the figure of somebody from an earlier chapter: the King's daughter borrows Tam's, and the First King borrows the King's, more than four times as large. The barricades, the toys and the loaves are simple shapes. The companies stand in their streets, and do not fight there where Kael can see them |
| **Chapter Ten** | Complete from the stair to the last page. Everybody new in it borrows the figure of somebody from an earlier chapter. The hundreds who stand in rows are simple shapes and do not move. The breakfast, the lamps and the rooms are simple shapes. The sea at the end is the shore of Greywater |
| **The Broken Oath** | Only the first of four chapters. Its two heroes borrow the figures of people from the one-player game, and the colour of the cloak is the only choice of looks. Merrin and Rook are the chosen heroes; their words and choices are proposals. The hill, trees and graves are simple shapes. Controllers do not work in it |
| **Saves** | One slot for each chapter, kept in this browser only |
| **Shops, crafting, other regions** | Quartermaster Pell in Cairnhold sells supplies and rumours for gold, never weapons or armour. There is no crafting |
| **What building is for** | In Chapter One, only itself. In Chapter Two, a bridge opens the way and ladders reach a hidden place. In Chapter Three, timber and stone mend Kael's old lodging, and Lantern Street is free to build in. In Chapter Five it decides how each night goes. Fires do not heal, and doorways have no door. Enemies walk past buildings, except at the wall in Chapter Five. Heaps and trees do not grow back, except in the camp |
| **Controller** | Tested with a pretend one only, not yet with a real one. Notes need a keyboard |
| **Touch screens** | Not supported |

The people, surfaces and sky are made from CC0 (public domain) sources. [ASSETS.md](ASSETS.md) lists each source and its licence. There are no third-party sound assets. The two typefaces, Cinzel and EB Garamond, are free under the SIL Open Font License.

## Day, night and weather

![Dawn, day, sunset, night, rain and snow](docs/images/day-night-weather.jpg)

A day in the game lasts about 25 minutes: dawn, day, sunset and a moonlit night. Harrowmere has clear, cloudy, misty and rainy spells, and the mountain has snow. They change how the world looks and sounds, and nothing else. The hour and the weather are saved with the game. Older saves start in the late afternoon.

## Known limitations

- **Frame rate has not been measured on a real graphics card yet.** The game was tested with software rendering only. **Settings > Test this Mac**, on the main menu, measures it in about a minute and gives results to copy. **Graphics quality** is Automatic unless you choose otherwise: it gives up a little when the game runs slowly, and takes it back when it runs well.
- The download is about 50 MB. Nearly half of that is the people. The game shows a black screen for a moment while they load.
- People and enemies walk in straight lines and slide along walls. They do not plan routes, so a patrol can be shaken off behind a building.
- Sound starts with the first click or key press, because browsers require one. **Settings > Test sound** checks it.
- Clearing the browser's site data deletes the save, and Safari can delete it after seven days without a visit. **Back up my progress**, on the main menu, saves it to a file.
- Tested in Chromium. The same engine as Safari's was tried on Linux: both chapters start, draw, fight and save there. Safari itself, and Firefox, have not been tested.

## Where to go next

Play the chapter on each difficulty and note where the timing feels unfair: the numbers are `TIMING` and `DIFFICULTY` in `src/data/balance.ts`. Then play the village on the computer you use and note whether it stays smooth on High.

[docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md) explains the code for someone new to game development.
