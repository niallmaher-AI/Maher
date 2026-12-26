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
│   ├── audio/       sound effects and music
│   └── ui/          everything drawn over the 3D picture
├── tests/unit/      fast tests of the rules
├── tests/e2e/       a robot player that finishes the chapter in a real browser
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

This is the most useful separation in the project. Because the rules can run without a picture, the tests play hundreds of fights in under a second. That is how the balance was set: a sensible player nearly always wins, and one who only presses Attack loses the trials.

### Special fights are add-on rules

Saving Corin, surviving until dawn and breaking the Guardian's wards are not ordinary fights. Each is a small set of extra rules in `EncounterRules.ts` that plugs into the same combat system, so the basic system stays simple.

### Collision uses simple shapes

A detailed building is expensive to test for contact. The game uses invisible boxes instead, and treats Kael as a circle seen from above. `CollisionWorld.ts` answers three questions: how high is the floor here, is this spot inside a wall, and what does this line hit? A full physics engine would also work, but it is much larger and harder to control for a walking character.

### Many things are drawn as few

Asking the graphics card to draw is slow each time, whatever the size of the object. `MeshBatch.ts` joins everything in a building that shares a material into one object, so that a wall of a hundred stones is a single request.

### Building has rules, and a picture of the rules

`BuildPlan.ts` knows what stands where and what holds it up. It contains no 3D, so it can be tested in milliseconds. `BuildManager.ts` shows the plan: the see-through preview, the finished pieces and their collision.

Pieces snap to a **grid**, which turns a hard question ("do these walls meet?") into an easy one ("is this square taken?"). To choose a spot, the game lists every free position within reach and takes the one closest to where the player is looking.

Finished pieces are joined into one object for each 12 metre square, for the reason given above. Placing a wall redraws only the squares it touches. The save stores five small values for each piece, never the shapes.

### Code asks about actions, not keys

The movement code asks "is sprint held?", never "is Shift held?". `Controls.ts` alone knows which key means sprint. That is why the player can change every key without any other file changing.

### Waiting uses game time

`Clock.ts` provides `wait(0.3)`. It pauses when the game pauses, unlike the browser's own timer. It also lets the robot player run faster than real time.

## Where to change things

| To change | Open |
|---|---|
| Spirit Energy, health, speed, experience | `src/data/balance.ts` |
| An ability's cost, strength or wording | `src/data/abilities.ts` |
| Enemies, patrol routes and loot | `src/data/enemies.ts` |
| What people say | `src/data/dialogue.ts` |
| Things to find, and thoughts on entering a place | `src/data/interactions.ts` |
| What can be built, its price, and what trees and heaps give | `src/data/buildables.ts` |
| The tunes and their speed | `src/audio/Music.ts` |
| Objectives | `src/data/quests.ts` |
| Where buildings and roads stand | `src/data/village.ts` |
| Colours, armour and hair of a character | `src/player/Appearance.ts` |

**A first exercise.** Run `npm run dev`, open `src/data/balance.ts`, change `hit: 10` to `hit: 30` and save. The game reloads. Fight a patrol and notice how much more often you can use the swords. Then change it back.

## Looking inside while it runs

Open http://localhost:5173/?debug, press F12 and choose Console. Try `game.state.data` to see everything that would be saved, or `game.player.place(0, 0, 30)` to move Kael.

## Automated tests

`npm test` checks the rules. `npm run test:e2e` starts the finished game in a browser and plays the chapter twice, once saving Corin and once not. A third run gathers materials and builds a house. It holds down keys, clicks buttons and walks every route on foot, then reports against the acceptance tests in the original brief. It speeds up the clock. Kael is moved directly only for the collision check, and turned to face whatever he is about to use.
