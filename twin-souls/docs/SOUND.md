# Music and background sound

Each chapter has its own original medieval-style music and its own background sounds, written to be calm. Everything is generated in code. There are no recordings and nothing is downloaded.

**This is not a treatment, and the game does not claim that its sound helps ADHD.** The evidence below guided the design. Nobody has tested this music with players.

## What the evidence says (checked 26 December 2026)

| Finding | Source | What the game does with it |
|---|---|---|
| White and pink noise gave a small benefit on attention tasks for people with ADHD (g = 0.25, 13 studies, 335 people). People without ADHD did slightly worse with it (g = -0.21). No study of brown noise was found. | [Nigg and others, 2024](https://ohsu.elsevierpure.com/en/publications/systematic-review-and-meta-analysis-do-white-noise-or-pink-noise-) | Wind, leaves and water are soft, pink-type noise. They have their own volume, down to silent, because the same sound can help one player and hinder another. |
| Most of 20 studies suggest that listening to music can help people with ADHD, and one found calm music the most effective. The studies are small and varied, and responses differ from person to person. | [Review in Behavioral Sciences, 2025](https://mdpi.com/2076-328X/15/1/65) | The music is calm, and it can be switched off on its own. |
| Natural sounds are linked with lower stress. In one analysis, water did best for mood and health, and birdsong for stress. The estimates are wide. | [Buxton and others, 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8040792) | Running water in the Sanctuary, the tunnels and on the mountain. Birds in Harrowmere, but only after Chapter One ends, because the story depends on their absence. |
| Music helped only slightly, and not significantly, with recovery from stress in healthy adults (g = 0.15). No tempo was shown to be better than another. | [Adiasto and others, 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9205498) | The slow tempo is a choice of style. It is not a proven setting. |

## The rules the music follows

These are design choices, not findings.

- Music for exploring stays at or below 70 beats a minute and has no drum. A fight has a steady, soft pulse.
- Every note swells or is plucked softly. High, sharp tones are filtered out.
- Tunes are short, repeat in a predictable order and stay in the middle of the range. Verses without a tune leave room for the background sounds.
- Places change by fading. Each piece remembers where it had got to.

`tests/unit/music.test.ts` checks the tempo, the drum, the range, and that no two chapters share a tune.

## What plays where

| Place | Music | Background |
|---|---|---|
| Harrowmere | G Mixolydian, about 65 beats a minute. Harp, wooden flute, humming voices | Wind, leaves, fires. Birds after the chapter ends |
| Tunnels | Slow harp and voices on D | Dripping water, a low hum |
| Sanctuary | Voices and a small bell on G | Running water, drips, a low hum |
| The mountain | A Dorian, about 56 beats a minute. Voices, flute, harp | Wind, a far-off stream, a distant chime |
| Ostrey, the King's city | E Aeolian, about 54 beats a minute, with long pauses. Harp, flute, voices and a small bell | Water in the canal, a slow wind, a distant chime. No birds |
| The palace | Very slow voices and bell on E | A low hum, a little wind, drips |
| The older city | D Dorian, about 52 beats a minute. A lullaby for bell, harp, flute and voices | Lamps burning, a low hum, a thread of water |
| The door | The beginning of the same lullaby, over and over, very slowly | A deep hum, a little wind, drips |
| The camp | G Mixolydian, about 66 beats a minute. A plain song for harp, flute and humming voices | Many small fires, wind over an open field, a few birds |
| Greywater, the island | E Aeolian, about 52 beats a minute. A rowing song for flute, harp and humming voices | The sea on every side, wind, very few birds |
| The archive | The same mode and speed, one note at a time, with rests. Harp, flute and voices | Lamps burning, a low hum, one slow drip |
| The high moor | D Dorian, about 50 beats a minute. A tune for two voices, with one of them missing at first. Flute, harp and voices | A great deal of wind, and a few birds |
| The quarry | The same mode, a note at a time. Harp, bell, flute and voices | Wind over the top, a low hum, drips |
| Fights | A piece for each chapter, in the same mode as the rest of it | The same sounds, at half their level |

## What the weather and the night do

In the open air, the weather changes the background sounds. It never changes the music, and it is not heard in the tunnels or the Sanctuary.

- **Rain** adds its own layer of soft pink-type noise, and quietens fires and birds.
- **Snow and mist** make everything slightly quieter. **Wind** in the weather raises wind and leaves a little.
- **Night** replaces birdsong with a rare, low owl. Harrowmere has neither until Chapter One ends, because the story depends on that silence.
- There is no thunder, so that nothing is sudden.

`weathered()` in `src/audio/Soundscape.ts` holds these rules. "Nature sounds" in Settings turns all of it down together.

## Adding a chapter's music

1. Copy `src/audio/scores/chapterTwo.ts` to a new file and write the tunes. `'G4 3 D4 3'` is one bar: the note G for three eighths, then D for three. Each bar must add up to six.
2. Mix the background sounds in `scenes`. The number is how loud each one is.
3. Add the chapter to `SCORES` in `src/audio/scores/index.ts`. Until then, a new chapter borrows the music of the last one.
4. If the chapter has a new kind of place, add its name to `Place` in `types.ts` and choose it where `Game.ts` calls `setPlace`.
