# How the game works

This guide is for someone new to game development. It explains the main ideas, why each was chosen, and where to look in the code.

## The loop

A game is a program that repeats three steps about sixty times a second: read the input, move everything forward by a tiny amount of time, draw the picture. The loop is `start()` in `src/game/Game.ts`, and each step forward is `update(dt)`.

`dt` is the time since the last picture, in seconds. Movement is always *speed × dt*, so Kael walks at the same speed on a slow computer as on a fast one.

## The folders

```text
twin-souls/
├── src/
│   ├── main.ts      starts the game
│   ├── data/        the content: items, enemies, dialogue, quests, places, balance numbers
│   ├── game/        the loop, saved state, saving, input, camera, clock
│   ├── player/      movement, health and levels, and the character models
│   ├── combat/      the rules of a fight, enemy choices, and how a fight is shown
│   ├── magic/       Spirit Energy, Solara, Umbra, and which abilities are unlocked
│   ├── inventory/   what Kael carries and wears
│   ├── story/       flags, consequences, conversations, quests, the trial
│   ├── building/    placing pieces, the rules for them, and gathering materials
│   ├── world/       terrain, buildings, tunnels, light, collision
│   ├── audio/       sound effects, music and background sounds
│   └── ui/          everything drawn over the 3D picture
├── tests/unit/      fast tests of the rules
├── tests/tools/     pretend players who measure how hard each fight is
├── tests/e2e/       a robot player that finishes the chapter in a real browser
├── public/assets/   the people, surfaces and sky (sources in ASSETS.md)
├── tools/art/       the programs that made them
└── docs/
```

## The main decisions

### Content is separate from code

Everything in `src/data/` is a description, not a program. To change a line of dialogue, a price or an enemy's health, edit it there. For example, an interaction is written like this:

```ts
{ id: 'barn_sacks', at: [-42, 0, 30], prompt: 'Search the grain sacks',
  do: [{ gold: 18 }, { give: 'potion' }] }
```

The code that carries out `gold` and `give` exists once, in `ConsequenceManager.ts`. A test checks that every name used in the data really exists.

### The story is a set of flags

A **flag** is a named fact, such as `corin_saved`. Choices set flags. Doors, conversations, objectives and people read them. Nothing else keeps its own copy, so a loaded save cannot disagree with itself. The state that gets saved is in `GameState.ts`.

### One mode at a time

The game is always in one **mode**: menu, exploring, dialogue, combat, panel or paused. Each system checks it before acting. This prevents a common fault, where walking keys still work while a menu is open.

### The rules of combat know nothing about 3D

`CombatManager.ts` takes an action and returns a list of events: *Kael attacked, the enemy lost 16 health, the enemy hit back*. `CombatStage.ts` then plays that list with models, camera and sound.

Timing needs one more step, because the damage depends on a key press that has not happened yet. So the rules hand over the events one at a time. When they reach a timed blow they stop and wait for an answer: *ordinary*, *good* or *perfect*. In TypeScript, a function that can stop and wait like this is called a **generator**. The stage shows the closing ring, `gradePress()` in `Timing.ts` turns the moment of the press into a grade, and the rules carry on. In the tests, the answer comes straight away, with no ring and no picture.

This is the most useful separation in the project. Because the rules can run without a picture, the tests play hundreds of fights in under a second. That is how the balance was set: a sensible player nearly always wins, and one who only presses Attack loses the trials.

### A fight looks for open ground

A fight can start in a doorway, where the camera has nowhere to go. Before each one, `Staging.ts` tries several hundred arrangements near Kael. Each is given a **cost**: a little for every step he has to move, more if the camera is squeezed, more if an enemy is hidden behind his back. The cheapest one wins. This idea, scoring many options and taking the best, is useful all over game development.

### What a blow looks like cannot change when it lands

`Effects.ts` and `Trail.ts` make everything in a fight that is only there to be seen: sword arcs, sparks, the light of each soul, and the short stop when a blow lands. They are kept apart from the timing on purpose.

- **The stop.** Many games hold the picture for a moment as a sword strikes, because it makes the blow feel heavy. Here only the *figures* stop, for 0.05 to 0.14 seconds. The clock behind the ring goes on, so nothing arrives later. `tests/unit/effects.test.ts` runs the real `CombatStage` with a clock that moves in thousandths of a second, and compares every blow with what was measured before the effects existed.
- **The arc.** `Trail.ts` remembers where the blade was in the last moments and draws a smooth ribbon through those places. A slow blade draws nothing, so no animation has to say when its swing begins.
- **One lamp.** The graphics card can only use a few real lights at once. A fight has a single lamp of its own. It hangs over the camera's shoulder, flies to wherever there is a flash, and comes back.
- **Less movement.** When Camera shake is off in Settings, or the computer asks for reduced motion, flashes are weaker and nothing rushes outwards.

The effects need only a scene and places in it, not the whole game, so the campaign for two can use the same files.

### Village life is separate from the story

`VillageLife.ts` moves the animals and the people, and plays distant sounds. It reads story flags but the main story never depends on it, so a mistake there cannot stop anyone finishing the chapter.

## Faces and movement

Four small files share the work, and only the first knows about 3D.

- **`src/player/Face.ts` moves the points of a face.** One file for everybody, `public/assets/people/faces.bin`, says how far each point moves when an eye closes, the mouth opens, a brow lifts, and so on: 15 movements in all. A face at any moment is its resting shape plus a share of each. This is called *blend shapes*. Everybody was made from one body, so the same movements fit them all, once they are made larger or smaller to suit the face.
- **`src/player/Expression.ts` decides what the face does.** `speech()` turns a line into mouth shapes with times, from its letters: there are no recorded voices. `moodOf()` picks one of six expressions from the words. Most lines stay calm, on purpose: showing too little is better than smiling at a grave. `gestureOf()` picks a movement of the hands or head, or none.
- **`src/story/Speaker.ts` finds who is speaking,** by name. The swords, and voices behind doors, have no face, so nobody's mouth moves.
- **`src/player/PersonModel.ts` puts it together:** blinking, eyes that turn quickly and a head that follows slowly, leaning into a bend, and small steps when turning on the spot. Faces move only for people near enough to be drawn in full detail (`Detail.ts`).

To make somebody speak from your own code: `model.watch(other)`, then `model.say('The line.')`, or `model.say('The line.', 'sad')` to choose the expression yourself. `model.say('')` ends it. This needs no conversation box, so the two-player game can use it as well.

Each kind of fighter has a way of striking, in `STYLES` in `Poses.ts`: a cut and a lunge for sword and shield, a thrust for a spear, a level sweep for a greatsword, and an overhead blow for a hammer. The first two times in each list must not change, because the player's timing depends on them. A test checks this.

### Being noticed is arithmetic

`Watch.ts` answers one question: given a guard's distance, the way he faces, and whether a wall is between them, how fast does he become sure that he has seen Kael? Suspicion fills like a glass from 0 to 1 and slowly drains again. That is kinder than a simple yes or no, because the player gets a warning and time to step back. The distances and times are `SNEAK` in `balance.ts`.

### Reputation is worked out, not stored

`data/reputation.ts` lists which story flags count as mercy, fear or deceit. `Reputation.ts` counts them whenever somebody asks. There is no separate score to save, so it can never disagree with the story, and older saves already have one. A line of conversation asks for it with `{ known: 'mercy' }`.

### Special fights are add-on rules

Saving Corin, surviving until dawn and breaking the Guardian's wards are not ordinary fights. Each is a small set of extra rules in `EncounterRules.ts` that plugs into the same combat system, so the basic system stays simple.

### Films are drawn by the game

When a boss dies, a short film plays. It is not a video file: the game moves its own camera around its own figures, so it always matches the place, Kael's cloak and the graphics quality, and adds nothing to the download.

| File | What it does |
|---|---|
| `src/cinema/films.ts` | The films, as lists: which shot, caption and event happens at which second. Change a scene here |
| `src/cinema/bossDeaths.ts` | Which boss has which film |
| `src/cinema/Film.ts` | What a film is made of. Places are measured from the dying one's feet, so a film works anywhere with about six metres clear around it |
| `src/cinema/Cinema.ts` | Plays a film: camera, black bars, captions, the skip key, and handing control back |
| `src/cinema/FilmSet.ts` | What a film can do: poses, cracks, a soul leaving, a sword left standing |
| `src/cinema/Breaking.ts` | Cuts a figure's own surface into pieces that fall as stone or lift off as ash |

Two rules keep films safe. A film can be skipped, so it never holds something the player must know. And its `end` step always runs, so the world is the same whether it was watched or skipped. The rubble and the sword stay until another game is loaded; they are not saved.

To use one in the story: `await playBossDeath(g, 'thrale', actor)` after the fight is won, then remove the figure. If others fought beside the boss, pass them too: `await playBossDeath(g, 'first_rank', ensign, [left, right])`. The film places them, and can let them go as well. `src/cinema/bossDeaths.ts` lists which boss has which film; one without a film is simply left as it is.

### The great conversations are directed

About eighty conversations, some in every chapter, are filmed like scenes in a film. The camera cuts between faces as people speak, creeps closer while the player reads, and has its own light and music. Nothing is timed: the player still turns the pages, or skips.

| File | What it does |
|---|---|
| `src/data/scenes.ts` | Which conversations are directed, with what music and mood, and the first picture of each chapter. Change a scene here |
| `src/cinema/Shots.ts` | Where a camera can stand: a face, two people from the side, over a shoulder. Only geometry, so it needs neither the game nor a screen |
| `src/cinema/Director.ts` | Chooses the picture for each line and moves the camera, the light on a face and the black bars |
| `src/world/Mood.ts` | Six moods: how light, how colourful and how dark at the corners the picture is |
| `src/audio/scores/moments.ts` | Five pieces of music that come back from the first chapter to the last |

To direct another conversation, add one line: `brannoc: { music: 'mercy', mood: 'warm' }`. That is enough, because the camera follows a few rules by itself: whoever speaks is shown; when Kael speaks, or a voice that nobody can see, Kael is shown; and when nobody speaks, the picture that the story has set up is shown. `lines` changes the picture for one line.

Three rules keep these scenes safe. The Director only moves the camera and the light, so the story is the same whether a scene is watched or skipped, and a test plays all of them both ways. The camera never stands inside a wall or behind a bystander. And it keeps still for players who have asked their computer for less movement. Chapters One to Three begin with the player free to walk, so their first picture disappears at the first key or click.

### Chapter Two is another place in the same world

The mountain stands a kilometre east of Harrowmere, in the same 3D space. The code asks one question, "is x greater than 500?", to know which place something is in. That is simpler than loading a second world, and the same collision, building and fights work in both. The mountain is built only when Chapter Two is first opened, so Chapter One starts as fast as before.

| File | What it decides |
|---|---|
| `src/world/MountainShape.ts` | The shape of the ground, as plain arithmetic. The picture, the collision, the map and the tests all ask it, so they always agree |
| `src/world/Mountain.ts` | What stands on that ground: rocks, road, gorge, ledge, gate |
| `src/data/mountain.ts` | The story: places, objectives, things to find, enemies and Kerrow's conversation |
| `src/story/MountainLife.ts` | What moves: the marching lights, the wind, and helping Kael out of the gorge |
| `src/game/Chapters.ts` | What Kael brings with him from one chapter to the next |

Each chapter has its own save under its own name. Beginning Chapter Two copies the first save and never writes to it.

**The fortress, the vault and the endings.** Each place has a file of plain numbers and a file that builds what you see from them: `CairnholdShape.ts` and `Cairnhold.ts`, `VaultShape.ts` and `Vault.ts`. The map, the building rules and the tests read the numbers, so they always agree. The vault and the General's hall stand east of the pass and far below it. Kael is moved there behind a short fade.

The words are in `data/cairnhold.ts` and `data/finale.ts`. `story/Finale.ts` runs the scenes after the roll. Each part sets a flag when it is won, so if the page is closed, the ending carries on from the last part that was won.

**Chapter Three works in the same way.** The city stands two kilometres east. `src/data/chapters.ts` lists what each chapter is made of (its objectives, patrols and things to find), and the rest of the game asks that table.

| File | What it decides |
|---|---|
| `src/world/CityShape.ts`, `src/world/City.ts` | Where the streets, canal, tower and palace are, and what is built there |
| `src/data/city.ts`, `src/data/cityTalk.ts` | The story: objectives, things to find, hints and every conversation |
| `src/story/CityPuzzles.ts` | The locks, the ropes and the kings as plain rules. A test solves the locks from every state that a player can reach |
| `src/story/CityLife.ts` | The cat, the water, the statues and the hints |
| `src/story/StartAgain.ts` | Puts the puzzle beside Kael back to its start, from the pause menu. A new puzzle needs a `restart` and a call to `turned()` |
| `src/story/CityFinale.ts` | The great scenes |

The cat follows a trail of points that Kael has walked through. If it falls too far behind, it appears beside him again, so it can never be lost. Its name is kept in the save, and `{cat}` in any sentence is replaced by it, in the same way that `{jump}` is replaced by the player's key.

### Chapter Four, allies and journeys

The older city stands three kilometres east, and is made in the same way: `src/world/UnderShape.ts` is the plan, `UnderCity.ts` builds it, `src/data/under.ts` and `underTalk.ts` are the story, `src/story/UnderPuzzles.ts` holds the rules of the two puzzles, and `UnderFinale.ts` the great scenes.

**Place and story are two things.** `state.data.chapter` is how far the story has come. `game.chapter` is where Kael is standing. They differ only while he is travelling. `src/game/Travel.ts` puts away what belongs to a place (what was built, gathered and seen) when he leaves, and brings it out again when he returns. `src/data/visits.ts` lists who is there and what they say, before and after a turning point in the story. To add another turning point, put a condition on a person or on a line there.

**Allies** are in `src/data/allies.ts`. An ally is a few numbers: how hard they strike, when they bind a wound, how much of a heavy blow they take. The fight itself decides which of those is needed. An ally cannot be hurt, so nobody has to be looked after. Fights where an ally would make things too easy hold back a little: see `company` in `BossRules.ts`.

**Choices that matter later** are in `src/data/legacy.ts`. Nothing extra is saved: the list is worked out from the story flags, as reputation is, so old saves count too. Each hope carries the sentence that tells a player what would have changed the ending.

**Light underground.** Only four lamps can be real lights at one time, because each one costs the graphics card a great deal. `lamplightAt` in `UnderCity.ts` adds a soft general light to make up for the rest, and the square grows brighter with every lamp that is lit.

**Working together.** Each enemy chooses a move of its own in `combat/EnemyAI.ts`. Then `planRound()` in `combat/Tactics.ts` looks at the whole group and may give one or two of them something better to do. It is a plain function: a list of enemies, a list of heroes they can attack and some chance go in, and orders come out. The one-player game always passes one hero; the list is there so that a game for two can pass two. `CombatManager` applies the orders, `CombatStage.regroup()` moves everybody to where the tactic can be seen, and `CombatUI` writes the sign. Who knows which tactic is the `DRILL` list in `data/enemies.ts`. A fight with its own rule has no tactics unless the rule says `tactics: true`, as the nights at the wall do. All chance in the rules comes from the `random` given to `CombatManager`, never from `Math.random`, so the same seed always gives the same fight. After changing any of this, run `npm run fights`.

**Bosses.** What makes a boss different is a rule, not a bigger number. The rules are in `combat/BossRules.ts`, with their settings at the top. Health and blows are in `data/enemies.ts`. After changing either, run `npm run fights`. On Normal, a skilled player should beat each boss more than eight times in ten, one with good timing more than half the time, and one with ordinary timing now and then. On Story, everybody should get through. What enemies do on each difficulty is in `DIFFICULTY` in `data/balance.ts`. A unit test fails if this stops being true.

### Chapter Five: the walls count

The camp stands four kilometres east. `src/world/CampShape.ts` is the plan, `Camp.ts` builds it, `src/data/camp.ts` and `campTalk.ts` are the story, and `src/story/CampFinale.ts` has the great scenes.

**The defence is arithmetic.** `src/story/CampDefence.ts` knows nothing about 3D. It takes a list of what has been built, who stands where, and which night it is, and answers three questions: what does each gap hold, who gets through, and what is broken in the morning. The sign at a gap, the night itself and the tests all ask the same functions, so what the player is told is always what happens. The numbers are `WORTH`, `HELPERS`, `DEFENCE` and `LOADS`, at the top of that file. Who comes is `FOES` in `src/data/camp.ts`.

**Nothing is saved between dusk and morning.** A night is worked out, shown and written down in one go. If the game is closed half way, the night begins again.

**The fire in the last fight** is an add-on rule, like those of the other bosses: `marshalRule` in `BossRules.ts`, with its numbers in `BOSS.fire`.

### Chapter Six: what the Archivist knows

The island and the archive stand five kilometres east, and the archive is fourteen metres down. `src/world/ArchiveShape.ts` is the plan, `Archive.ts` builds it, `src/data/archive.ts` and `archiveTalk.ts` are the story, and `src/story/ArchiveFinale.ts` has the great scenes.

**The puzzles are kept apart from the scenery.** `src/story/ArchivePuzzles.ts` holds the rules of the wax, the letters and the wheels, and knows nothing about 3D. That lets a test try all twenty-four states of the ladles and prove that each of them can still be solved. The hint for the wax is worked out too: `waxSteps` tries every pour from where the ladles are now, one step deeper each time, until it finds four. This is called a breadth-first search, and it always finds the shortest way.

**The Archivist** is an add-on rule: `archivistRule` in `BossRules.ts`, with its numbers in `BOSS.read`. Every action belongs to one of four pages (steel, shadow, light, guard). She keeps the last page open, and an action on an open page does less.

**The sword that goes** is worked out by `whoLeaves` in `src/story/Legacy.ts`, from the leanings in `src/data/legacy.ts`. It is written down once, in the flag `sword_left`. `TwinSouls.ts` asks that flag before it allows a power, so no other part of the game needs to know.

### Chapter Seven: one chapter for two swords

The moor and the quarry stand six kilometres east. `src/world/MoorShape.ts` is the plan, `Moor.ts` builds it, `src/data/moor.ts` and `moorTalk.ts` are the story, `src/story/MoorLife.ts` works the puzzles, and `src/story/MoorFinale.ts` has the great scenes.

**Either sword may be the one that left,** so every scene has to work both ways. Writing the chapter twice would mean mending every mistake twice. Instead, a part of a conversation may have a `fork`: the same conversation goes one way or the other, by a condition, and comes together again afterwards. The words `{mate}` and `{grudges}` are filled in by `MoorLife.words()` just before they are spoken: the name of the sword who stayed, and what the other one has against Kael.

**The way over the bog is found, not written down.** `src/story/MoorPuzzles.ts` holds the plants and the rule. `waysOver` walks every path that the rule allows, and a test proves that there is exactly one. The hints read the same answer, so they cannot be wrong.

**The sister's fight** is an add-on rule: `sisterRule` in `BossRules.ts`, with its numbers in `BOSS.sister`. How many times she can be answered depends on `REASONS` in `src/data/moor.ts`.

### Chapter Eight: a choice from Chapter Two comes back

The quiet country stands seven kilometres east. `src/world/QuietShape.ts` is the plan, `Quiet.ts` builds it, `src/data/quiet.ts` and `quietTalk.ts` are the story, `src/story/QuietLife.ts` works the puzzles, and `src/story/QuietFinale.ts` has the great scenes.

**One flag from long ago decides the middle of the chapter.** `m_choice` was set in Chapter Two. `QuietFinale.debt()` reads it, and plays one conversation or the other. How the debt was met is written down in the flag `debt`, and `debt_met` says whether nobody was left standing in Kael's place. A later chapter needs only those two.

**Two scenes are played in another chapter's place.** `World.enter(7)` shows the quarry while the story stays in Chapter Eight. The save at the end is written as if Kael were already back on the doorstep, so that a reload never leaves him in the wrong place.

**The puzzles are proved, not only tried.** `src/story/QuietPuzzles.ts` holds the rules with no 3D in them. The unit tests visit every position that the boat can be in, and all 120 orders of the front rank, and check that there is one answer and that the hints lead to it from everywhere.

**The three fights** are add-on rules in `BossRules.ts`: `watchRule`, where Kael only has to last for six rounds, `thraleRule` again, and `gatekeeperRule`, whose numbers are in `BOSS.gate`. Those who can speak for Kael are listed in `VOUCHERS` in `src/data/quiet.ts`.

**Eclipse** is in `src/magic/Eclipse.ts`. `TwinSouls.together` says whether it may be used: Kael must have learned it, and neither sword may be gone.

### Chapter Nine: a place from Chapter Three, with people in it

Ostrey is not built a second time. `World.ts` shows the city for Chapter Three and for Chapter Nine, and adds `src/world/Fallen.ts` on top of it: the lowered bridge, the barricades, the baker's tables and the toys. `FallenShape.ts` is the plan, `src/data/fallen.ts` and `fallenTalk.ts` are the story, `src/story/FallenLife.ts` works the puzzles, and `src/story/FallenFinale.ts` has the great scenes.

**What Kael did long ago decides the morning.** `STRENGTH` in `src/story/FallenPuzzles.ts` has one line for each of the five companies, and says which earlier choice makes it strong. `calls()` lists the streets that cannot hold, two at the most. A player who is never called gets the same experience points as one who is, so nobody is weaker for having been kind.

**The loaves are proved, not only tried.** The unit tests go through all 120 orders, and check that one is right, that every one of the five wishes is needed, and that the hints lead there from everywhere.

**The two fights** are `oldKingRule` and `fallenKingRule` in `BossRules.ts`, with their numbers in `BOSS.father` and `BOSS.crown`. What Kael can tell the King is listed in `truths()` in `FallenFinale.ts`.

**A word that changes with the story** can be written in braces. `{leader}` is General Thrale or Sergeant Kerrow, and `{sixty}` is whoever speaks for the marshal's men. `FallenLife.reset()` sets both.

**Coming home** clears `sword_left` and writes `sword_was`. Anything later that needs to know which of them once went should ask the second.

### Chapter Ten: how it all comes together

`src/world/LastShape.ts` is the plan and `Last.ts` builds it. `src/data/last.ts` and `lastTalk.ts` are the story, `src/story/LastPuzzles.ts` holds the rules of the puzzles, `LastLife.ts` works them, and `LastFinale.ts` has the great scenes.

**The sixteen lamps are the sixteen lines of `HOPES`** in `src/data/legacy.ts`. Nothing about them is saved: they are worked out from the story flags whenever they are needed, so an old save counts in full. A line may have an `or`, which is a second way of meeting it. Chapter Ten uses that for the three that can still be put right. `LAMPS_NEEDED` says how many it takes, and `helpers()` how many friends there is time for in the last fight.

**The two fights** are `knightRule` and `firstKingRule` in `BossRules.ts`, with their numbers in `BOSS.post` and `BOSS.roll`.

**The morning after is a visit.** Kael is in Harrowmere, so `visiting` is 1, while the story is still in Chapter Ten. The flag `ln_home` tells the two apart from an ordinary journey back. `last_end` is `free`, `hold` or `crown`, and everything that is different about that morning follows from it: who is up, what they say, who the player is, and where the last walk goes.

**Choosing again.** Just before the First King speaks, the whole game is copied into `lastStand` inside the save. **Stand before him again** puts that copy back, and keeps only the list of endings that have been seen.

### The ten chapters for two: both Macs tell the same story

The page is `twins.html`, and its code is in `src/coop/twin/`. Both browsers run the whole one-player game. `TwinGame` *extends* `Game`: it is the same class with a few parts exchanged, so a change to the one-player story is a change to both. The one-player page loads none of it.

- **Walking is free, and everything else is a deed.** Each player's position goes to the other twenty times a second. Anything that changes the story, such as opening a door, starting a fight or using a potion, is a *deed*. It goes to the server on the host Mac first, which gives it a number and sends it to both. Both carry out the same deeds in the same order, so both arrive at the same story.
- **They check each other.** Before each deed both work out a short number from everything they know, a *hash*. If the two numbers differ, Kael's copy counts, and the other browser takes it over. The tests expect that never to happen.
- **Conversations are votes.** `Agreement.ts` gives every question a number. A line goes on when both have read it. A choice that changes something needs the same answer from both, and after three disagreements a coin decides, so nobody can be stuck.
- **Fights use the same dice.** `TwinCombat` extends `CombatManager`. Both browsers play the same fight from the same random numbers, so only two things have to travel: what each player chose, and how well they pressed.
- **Two heroes, one bag.** The rules of the one-player game know one player. Before anything happens, whoever does it is put in that place. The programmers' word here is *wearing* a hero. `SecondHero.ts` gives Umbra her own health and energy on top of the shared bag and level.
- **Puzzles for both are a list.** `Gates.ts` says which stones, ropes and wheels answer to one hero only, need both close by, or need somebody on a plate. No puzzle of the one-player game was changed for it.
- **The server keeps the save.** `src/coop/server/TwinSession.ts` writes it to `~/Twin Souls Saves`, first under another name and then in place of the old one, so that a power cut cannot leave half a file.

### The Beacon Night: one truth, two pictures

The Beacon Night is another page, `coop.html`, with its code in `src/coop/`. The one-player game never loads any of it, and a test makes sure of that. It borrows the engine, the camera, building, sound and timing from the one-player game, but none of its story.

- **The server decides.** `npm start` runs a small program on the host Mac (`src/coop/server/`). It keeps one *record* of everything that is true: what was gathered, built and decided. When a player does something, the browser only *asks*. The server checks the request (is it in reach, is there enough timber, has it been asked before), changes the record and sends it to both. Two pictures of one record cannot drift apart.
- **The rules know nothing of networks.** They are in `src/coop/rules/`, with no 3D and no messages, so that tests can play thousands of nights in a second. `Session.ts` is one step above: who is here, who is ready, whose turn it is. Only `HillRoom.ts` on the server and `Line.ts` in the browser know Colyseus, the library that carries the messages.
- **There is one way back.** A refresh, a lost line and a restarted host are all mended in the same way: the browser joins again, says which tab it is, and is told how things stand.
- **Fights go in step.** The server hands out one event at a time. Both browsers play it and say that they are done, and only then comes the next. A timed press is judged where it was made and only the result travels, so a slow network can make a fight wait but can never spoil somebody's timing.
- **The friend is shown a tenth of a second late.** Positions arrive about twenty times a second and never quite evenly. Gliding between two known positions looks smooth, and guessing the next one would not.

### Collision uses simple shapes

A detailed building is expensive to test for contact. The game uses invisible boxes instead, and treats Kael as a circle seen from above. `CollisionWorld.ts` answers three questions: how high is the floor here, is this spot inside a wall, and what does this line hit? A full physics engine would also work, but it is much larger and harder to control for a walking character.

### Many things are drawn as few

Asking the graphics card to draw is slow each time, whatever the size of the object. `MeshBatch.ts` joins everything in a building that shares a material into one object, so that a wall of a hundred stones is a single request.

### Detail on the ground

Three things make Chapters Five to Seven look lived in (Two and Eight have the first of them, and Eight has the second), and each is a list or a rule and not a drawing by hand.

- **The ground** is one large painted picture, which is a blur when you stand on it. `GrainPlugin` in `world/Shaders.ts` lays the fine grain of two real scanned surfaces over the paint, turf in one part and earth in another, and keeps the painted colours.
- **What grows** comes from `world/Growth.ts`. `Meadow.grow()` is given a kind of plant and a rule that answers one question: how likely is a plant to grow at this point? The rule uses the same figures as the paint (`campCover`, `islandCover`, `moorCover`), so grass stops exactly where the trodden mud begins. There are about 35,000 tufts in a chapter, but they are copies of one shape, so they cost very little.
- **What people have left about** is in `data/dressing.ts`. One line is one thing: what it is, where, and which way it faces. The drawings are in `world/Things.ts`. To add a washing line to the camp, add one line. `tests/unit/dressing.test.ts` then checks that it is not in the way of a person, a path, a patrol or a puzzle.

Interactions with `_look_` in their id are only for looking at. They give nothing and ask for nothing, so a player who walks past has missed no part of the story.

### How the picture is made

A 3D picture is triangles (the shape), materials (what the surface is like) and light. Most of the realism comes from the last two.

- **Materials.** Each surface in `public/assets/materials` has three pictures. One holds the colour. The *normal map* says which way each point faces, so a flat wall catches light as if every stone stood out. The third holds roughness and the shade inside cracks. `Materials.ts` loads them.
- **Light.** The sunset sky is a photograph that also lights the scene. It is turned to follow the sun, and tinted to suit the hour. `Atmosphere.ts` sets the sun or moon, shadows, fog, fires and colour grading. `DEEP` in that file holds one setting each for the tunnels and the Sanctuary. The open air comes from the time of day, described next.
- **Shaders.** A shader is a small program that runs on the graphics card for every point or pixel. `Shaders.ts` has seven: mist, wind in the leaves, blending of the ground, wet and snowy surfaces, moonlight on people, the sky and the flames. `Precipitation.ts` has one more, for rain and snow.
- **People.** A body is one skin of triangles stretched over 25 invisible *joints*. Moving a joint pulls the skin with it, which is called skinning. `Poses.ts` says how the joints turn in a walk or a sword blow, `PersonModel.ts` blends between those poses, and `Gear.ts` adds swords and cloaks. `Appearance.ts` says who wears what.
- **The cat.** `tools/art/cat.py` models her from about sixty soft shapes that melt together, like clay, and paints her coat. Her fur is the same skin drawn sixteen more times, each a little larger, and only where the hairs are long enough to reach (`world/Cat.ts`). She moves from the paws up: `world/CatMoves.ts` says where each paw should be, and the leg is bent to meet it. That is called *inverse kinematics*, and it is why her paws stay put on the ground while her body passes over them. To use her elsewhere, create a `Cat`, call `update()` every frame, and tell her where to go with `walk()`.

- **Detail.** A person close to the camera has up to 100,000 triangles, and somebody across a square needs fewer than 5,000. So each figure has three lists of triangles over the same points, and `world/Detail.ts` chooses one by distance. This is called *level of detail*. Shadows always use a simpler list, and leave out whatever cannot throw a shadow where it is being drawn. In Chapter Five this removed 85% of the work.
- **Quality.** `game/AutoQuality.ts` watches how many pictures a second the computer draws. It has eight steps, and gives up sharpness first, then shadows, then detail in the distance. After 40 smooth seconds it tries one step better, and waits twice as long each time that fails. It is only arithmetic, so the tests try it on pretend computers. `game/SpeedTest.ts` is the button in Settings.

The models and pictures are made ahead of time by the programs in `tools/art`. You need those only to change a face, a garment or a surface.

### The time of day and the weather

They are for atmosphere only. No fight, patrol or conversation reads them, and a test checks that this stays true.

| File | What it does |
|---|---|
| `src/world/DayNight.ts` | A clock of 24 hours that lasts about 25 real minutes. It holds a list of *looks*, one for each part of the day, and blends each into the next |
| `src/world/Weather.ts` | Chooses clear, cloud, mist, and rain in the village or snow on the mountain. Each lasts two to four minutes and eases into the next |
| `src/world/Precipitation.ts` | Draws the rain and snow as one object, moved entirely by the graphics card. A small picture of the roofs, seen from above, stops the rain indoors |
| `src/world/Atmosphere.ts` | Turns all of this into light, fog and sky |

The first two are plain arithmetic, so they are tested without a picture. The hour and the weather are saved with the game.

**One light does two jobs.** Lights that cast shadows are the most expensive kind, so the same light is the sun by day and the moon by night. It fades out before it changes over.

**Night has to look dark without being hard to see in.** People more than about five metres away get a thin edge of moonlight (`MoonEdgePlugin`), and moonlight is never lost altogether, even in rain. `npm run test:e2e -- weather` takes pictures of a patrol 16 metres away at the darkest hour and fails if it does not stand out, or if its front cannot be told from its back.

To look at any hour, open the game with `?debug` at the end of its address and type this in the browser's console: `Object.assign(game.world.atmosphere.weather.sky, { hour: 23, weather: 'clear', left: 300 })`.

### Building has rules, and a picture of the rules

`BuildPlan.ts` knows what stands where and what holds it up. It contains no 3D, so it can be tested in milliseconds. `BuildManager.ts` shows the plan: the see-through preview, the finished pieces and their collision.

Two ideas are worth knowing:

- **What holds a piece up is worked out each time, not stored.** A bridge asks whether one of its ends touches a bank. If not, it asks its neighbour, then its neighbour's neighbour, up to five pieces away. This is a *breadth-first search*, a common way to answer "how far is the nearest?" in games.
- **Each building remembers the height of its ground.** Every piece has a `base` (the ground, in half-metre steps) and a `level` (the storey above it). Level ground at height 0 is simply the easiest case, so the same rules work in the village and on a mountain.

Where building is allowed is a list in `src/data/buildAreas.ts`. A new part of the world adds one entry, and the building code stays the same.

### Ladders

A ladder is an invisible zone in front of the rungs. While Kael is inside it, gravity is switched off, and walking towards the wall moves him up instead of forwards. See `climb()` in `PlayerController.ts`.

Pieces snap to a **grid**, which turns a hard question ("do these walls meet?") into an easy one ("is this square taken?"). To choose a spot, the game lists every free position within reach and takes the one closest to where the player is looking.

Finished pieces are joined into one object for each 12 metre square, for the reason given above. Placing a wall redraws only the squares it touches. The save stores five small values for each piece, never the shapes.

### Code asks about actions, not keys

The movement code asks "is sprint held?", never "is Shift held?". `Controls.ts` alone knows which key means sprint. That is why the player can change every key without any other file changing.

### A fault must never cost the player anything

Babylon draws the next picture only after the last one has succeeded, so a single error used to freeze the game for good. An error inside a scene used to leave the game in the mode for conversations, in which Kael cannot be moved. `Game.frame` and `Game.runScene` now catch both, and `Trouble.ts` decides what to do: carry on, go back to the last save, or, if the same thing happens again and again, stop at the main menu. A scene that waits for nothing at all for five seconds counts as a fault too (`Game.idle`). Anything new that a scene can wait for must therefore be added to `idle`.

Every fault is written among the player's own notes. `Steps.ts` remembers where Kael has walked, as a way out of a corner. `tests/e2e/trouble.mjs` causes each of these faults and checks what follows.

### Places are taken down again

Each place away from Harrowmere is built when it is first needed (`World.raise`) and taken down when a game is begun or loaded somewhere else (`World.tidy`). So nothing outside `World` may keep hold of a wall, a light or a mesh of a place from one visit to the next. Look it up again in `reset()`.

### Waiting uses game time

`Clock.ts` provides `wait(0.3)`. It pauses when the game pauses, unlike the browser's own timer. It also lets the robot player run faster than real time.

## Where to change things

| To change | Open |
|---|---|
| Spirit Energy, health, speed, experience | `src/data/balance.ts` |
| An ability's cost, strength or wording | `src/data/abilities.ts` |
| Enemies, patrol routes and loot | `src/data/enemies.ts` |
| What can be said to a patrol | `src/data/parley.ts` |
| Which deeds people hear about | `src/data/reputation.ts` |
| How far patrols see, and how quickly | `SNEAK` in `src/data/balance.ts` |
| What people say | `src/data/dialogue.ts` |
| How exact a key press must be, and the difficulty settings | `TIMING` and `DIFFICULTY` in `src/data/balance.ts` |
| Things to find, and thoughts on entering a place | `src/data/interactions.ts` |
| Hidden places and side stories | `src/data/finds.ts`, `src/data/sideDialogue.ts` and `SIDE_STORIES` in `src/data/quests.ts` |
| Where people walk, what they say in passing, animals, distant sounds | `src/data/life.ts` |
| What can be built, its price, and what trees and heaps give | `src/data/buildables.ts` |
| Where building is allowed, and which spots stay clear | `src/data/buildAreas.ts` |
| The tunes, their speed and the background sounds of each chapter | `src/audio/scores/` (see [SOUND.md](SOUND.md)) |
| What "The story so far" says | `src/data/recap.ts`: one line for each story flag |
| What each controller button does | `src/game/Gamepad.ts`, and its name on the screen in `src/game/Controls.ts` |
| Objectives, and where the yellow star points | `target` in `src/data/quests.ts` and `src/data/mountain.ts` |
| Anything said or found in Chapter Two | `src/data/mountain.ts` |
| Anything said or found in Chapter Three | `src/data/city.ts` and `src/data/cityTalk.ts` |
| Anything said or found in Chapter Four | `src/data/under.ts` and `src/data/underTalk.ts` |
| Anything said or found in Chapter Five | `src/data/camp.ts` and `src/data/campTalk.ts` |
| Anything said or found in Chapter Six | `src/data/archive.ts` and `src/data/archiveTalk.ts` |
| Anything said or found in Chapter Seven | `src/data/moor.ts` and `src/data/moorTalk.ts` |
| Anything said or found in Chapter Eight | `src/data/quiet.ts` and `src/data/quietTalk.ts` |
| Anything said or found in Chapter Nine | `src/data/fallen.ts` and `src/data/fallenTalk.ts` |
| Anything said or found in Chapter Ten | `src/data/last.ts` and `src/data/lastTalk.ts` |
| How strong walls and barricades are, and how many come each night | `src/story/CampDefence.ts` |
| Who is in an earlier place when Kael goes back | `src/data/visits.ts` |
| Who can fight beside Kael | `src/data/allies.ts` |
| Which choices open the hopeful ending | `src/data/legacy.ts` |
| Where buildings and roads stand | `src/data/village.ts` |
| Which model, weapon and cloak a character has | `src/player/Appearance.ts` |
| Clothes, faces and hair | `tools/art/wardrobe.py`, then run it again, then `node tools/art/squeeze.mjs` to make the files small, then `node tools/art/levels.mjs` for the simpler versions |
| How strong each group tactic is, and how often it is used | `TACTICS` in `src/combat/Tactics.ts` |
| Which enemies know which tactic | `DRILL` in `src/data/enemies.ts` |
| Where the small objects stand in Chapters Five to Seven | `src/data/dressing.ts` |
| What grows, how thickly, and its colours | `LOOKS` in `src/world/Growth.ts`, and the `grow()` calls in `Camp.ts`, `Archive.ts`, `Moor.ts` |
| How close the camera stands in a fight | `LENS` and the first line of `chooseGround` in `src/combat/Staging.ts` |
| How strongly each expression shows, and which words bring it out | `MOODS` and the lists of words in `src/player/Expression.ts` |
| How people strike and gesture | `STYLES` and `ACTIONS` in `src/player/Poses.ts` |
| The movements that a face can make | `UNITS` in `tools/art/faces.py` and in `src/player/Face.ts`, then run `faces.py` again |
| Colours, length and raggedness of the sword arcs | `STEEL`, `GOLD`, `DARK` and `VIOLET` in `src/combat/Effects.ts` |
| How long figures stop when a blow lands | `HOLD` in `src/combat/Effects.ts` |
| When a blow lands. This changes how fights play | `CONTACT` in `src/combat/CombatStage.ts` |
| How far away people become simpler | `REACH` in `src/world/Detail.ts` |
| What automatic quality gives up, and in which order | `STEPS` in `src/game/AutoQuality.ts` |
| Light, fog and sky at each hour, and how long a day lasts | `src/world/DayNight.ts` |
| Which weather comes, how often, and how thick it is | `src/world/Weather.ts` |
| Light in the tunnels and the Sanctuary | `DEEP` in `src/world/Atmosphere.ts` |

**A first exercise.** Run `npm run dev`, open `src/data/balance.ts`, find `DIFFICULTY`, change `perfect: 0.06` on the `normal` line to `perfect: 0.3` and save. The game reloads. Fight a patrol and notice how easy a perfect hit has become. Then change it back.

## Looking inside while it runs

Open http://localhost:5173/?debug, press F12 and choose Console. Try `game.state.data` to see everything that would be saved, or `game.player.place(0, 0, 30)` to move Kael.

## Automated tests

`npm test` checks the rules. `npm run test:e2e` starts the finished game in a browser and plays it six times: saving Corin, cutting him down, doing the side stories, building a house, crossing a ravine, and playing the first part of Chapter Two. It holds down keys, clicks buttons and walks every route on foot, then reports against the acceptance tests in the original brief. It speeds up the clock. Kael is moved directly only for the collision check and to reach the tunnels early in the side-story run, and turned to face whatever he is about to use.
