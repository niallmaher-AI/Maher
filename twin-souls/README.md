# The Twin Souls

A playable first chapter of a medieval fantasy RPG that runs in the browser. It is built with Babylon.js, TypeScript and Vite.

![The village square](docs/images/village.jpg)

## Run it

You need [Node.js](https://nodejs.org) 22 or later.

```bash
cd twin-souls
npm install
npm run dev
```

Open **http://localhost:5173/** in Chrome, Edge or Firefox. If that port is busy, Vite prints a different address. Stop the game with `Ctrl+C` in the terminal.

| Command | What it does |
|---|---|
| `npm run dev` | Runs the game and reloads it whenever a file changes |
| `npm run build` | Checks the types, then writes the finished game to `dist/` |
| `npm run preview` | Serves `dist/` at http://localhost:4173/ |
| `npm test` | Runs 62 fast tests of the rules, building, the collision and the story data |
| `npm run test:e2e` | Plays the whole chapter twice in a real browser, and builds a house in a third run. Run `npm run build` first. It needs Playwright: `npm install --no-save playwright && npx playwright install chromium` |

## Controls

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look. Click the game first, or hold a button and drag |
| R | Sprint on or off. The button at the bottom right shows which |
| Shift | Sprint while held |
| Space | Jump |
| E | Interact, continue a conversation |
| Q | Dash, once Umbra allows it |
| B | Start or finish building |
| I / M / Esc | Inventory / map / pause |
| Backspace / X | In a conversation: read earlier lines again / skip to the next choice or the end |
| 1 to 9, Tab | Choose in fights and conversations / change target |

Every key above can be changed in **Controls**, on the main menu or the pause menu, except Esc and the number keys. The right and middle mouse buttons can be used too.

## Building

1. **Gather.** Walk up to a heap of timber or stone near a ruined house, or to any tree in or near the village, and press E. A tree takes three blows.
2. **Press B.** Choose a piece with 1 to 9. A see-through copy shows where it will go: gold means it fits, red means it does not, and the reason is shown.
3. **Look where you want it and click,** or press E. T or the mouse wheel turns it.
4. **Press 0 to take pieces down.** All the materials come back.

Pieces snap to a grid of 2 metre squares and can be up to four storeys high. Upper floors and roofs need walls beneath them. Prices and gathering amounts are in `src/data/buildables.ts`.

Some spots refuse building on purpose: hidden stairs, things you can use, and the paths people walk, so that the story can always be finished.

![A house built in Harrowmere](docs/images/building.jpg)

## What happens in the chapter

This section contains spoilers. The shortest route takes four steps.

1. Follow the road north into Harrowmere. Explore, or go straight on past the square.
2. Meet Corin, the Lost Villager, on the chapel road.
   - **To save him,** bring the curse's grip to zero before his health runs out. Speaking to him and using the two Whispers work; steel does not. Freeing Wren from the cooperage on the west street first gives you something he remembers. He then opens the tavern hatch and fights beside you for a while.
   - **If he falls,** the tavern hatch stays barred. The chapel altar hides a second stair. Its order is sun, moon, crossed blades, and the standing stones to the north-west show it.
3. Cross the Smugglers' Tunnels to the great door. Put each sword in the other's slot.
4. Read the altar in the Sanctuary, then complete the trials of Light (turn the mirrors), Shadow (break three obelisks in 22 seconds, with one jump that needs the dash) and Unity (the Guardian).

## What works

- One continuous world: 23 buildings, the tunnels beneath them and the Sanctuary beneath those, with no loading screens.
- Turn-based fights with attacks, defending, potions, sword abilities, enemy intentions, weaknesses and Spirit Energy.
- The Lost Villager encounter with both outcomes, and later events that change because of it.
- Three survivors, four patrols, hidden treasure, readable documents and more than a dozen things to find.
- Inventory and equipment, levels and attribute points, a map that uncovers as you explore, and quest objectives.
- Building: nine kinds of piece, made from timber and stone gathered in the village, kept in the saved game.
- Automatic saves, a manual save in the pause menu, and settings for music, sound, mouse and graphics.

## What is a placeholder or unfinished

| Item | State |
|---|---|
| **Spirit Energy recovery** | Provisional, awaiting a decision. Every number is in `SPIRIT_ENERGY` in `src/data/balance.ts`. Today it returns by hitting, blocking, exploiting a weakness, a little each turn, and slowly while exploring |
| **Characters** | Simple figures assembled in code. They should be replaced by properly modelled and animated characters |
| **Buildings, props and textures** | Generated in code. Consistent, but plain at close range |
| **Sound effects** | Synthesised tones and noise. There are no recordings and no voices |
| **Music** | Three short original pieces, played by synthesised lute, recorder, fiddle and drum. Settings has a music switch and a separate volume |
| **Eclipse, the combined ultimate** | Visible and deliberately locked. Its effect has not been written |
| **Names and story detail** | Harrowmere, Corin, Wren, Maren and Brannoc were invented to fill gaps in the brief. They can be changed in `src/data/` |
| **Saves** | One slot, kept in this browser only |
| **What building is for** | In this chapter, only itself. Chapter Two is planned to use it first for reaching hidden places (bridges, ladders, ramps), then for shelter, defending a camp and free building. Today fires do not heal, doorways have no door, enemies ignore buildings, and pieces stand only on the level ground of the village. Heaps and trees do not grow back |
| **Shops, crafting, side quests, other regions** | Not started. Gold is collected but cannot be spent |
| **Gamepad and touch** | Not supported |

There are no third-party art or sound assets. The two typefaces, Cinzel and EB Garamond, are free under the SIL Open Font License.

## Known limitations

- **Frame rate has not been measured on a real graphics card.** The game was tested with software rendering only. The village draws about 900 objects and more than a million triangles a frame at medium quality. If a computer cannot keep up, the game lowers its own graphics setting.
- The download is about 1.7 MB compressed, because all of Babylon.js is included.
- People and enemies walk in straight lines and slide along walls. They do not plan routes, so a patrol can be shaken off behind a building.
- Sound starts with the first click or key press, because browsers require one. **Settings > Test sound** checks it.
- Clearing the browser's site data deletes the save.
- Tested in Chromium. Firefox and Safari have not been tested.

## Where to go next

Decide how Spirit Energy is recovered, after playing the chapter a few times. Every fight is balanced around it, so it should be settled before more abilities or enemies are added. After that, replace Kael with a modelled, animated character: `src/player/CharacterModel.ts` is the only interface a replacement has to satisfy.

[docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md) explains the code for someone new to game development.
