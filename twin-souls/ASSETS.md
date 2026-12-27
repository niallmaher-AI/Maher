# Where the art comes from

Everything below is published under **CC0 1.0** (public domain dedication): it may be used, changed and sold without payment or credit. Credit is given here anyway. The licence pages were checked on 26 December 2026. Nothing comes from another game.

| Used for | Source | Licence page |
|---|---|---|
| Ground, rock, mossy rock, bark, planks, sandstone: `forrest_ground_03`, `rock_05`, `mossy_rock`, `bark_brown_02`, `aerial_grass_rock`, `brown_planks_04`, `sandstone_cracks` | [Poly Haven](https://polyhaven.com) (formerly Texture Haven) | https://polyhaven.com/license |
| Dusk sky: `the_sky_is_on_fire` | [Poly Haven](https://polyhaven.com) (formerly HDRI Haven) | https://polyhaven.com/license |
| Timber, burned timber and metal: `Wood027`, `WoodFloor041`, `Metal009` | [ambientCG](https://ambientcg.com) (formerly CC0 Textures) | https://docs.ambientcg.com/license/ |
| Bodies, skins, eyes, hair, brows, lashes, shoes and the movements of the face | [MakeHuman](https://static.makehumancommunity.org) core and CC0 community assets, by Data Collection AB, Joel Palmius, Jonas Hauquier and contributors | https://static.makehumancommunity.org/about/license.html |

The files were taken from two npm packages that carry them: `aframe-enviropacks` 0.10.0 (textures and sky) and `ara3d-data` 1.4.0 (MakeHuman data, declared CC0 1.0). Only the art was used, not their code.

## Made for this project

The cat: body, coat, eyes and movements. Clothes, armour, cloaks, beards, weapons, movements, buildings, trees, grass, flames, mist, and the plaster, stonework, thatch, cloth, leather, mail and ash surfaces. These were made by the programs in `tools/art` and the code in `src`, some of them using the scans above as raw material.

## Making it again

The programs need Python 3 with `numpy`, `scipy` and `pillow`. `sky` also needs Playwright.

| Program | Makes |
|---|---|
| `tools/art/materials.py` | `public/assets/materials` |
| `tools/art/faces.py` | `public/assets/people/faces.bin`, the movements of the face |
| `tools/art/levels.mjs` | the simpler versions inside each file in `public/assets/people` |
| `tools/art/sky.py`, `bake-sky.mjs` | `public/assets/sky` |
| `tools/art/people.py`, `wardrobe.py` | `public/assets/people` |
| `tools/art/cat.py`, then `squeeze.mjs animals` | `public/assets/animals` (also needs `xatlas` and `fast_simplification`) |

Each file begins with a note on how to run it.
