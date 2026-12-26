/**
 * The contract between the game and any character model.
 *
 * Game code only ever talks to this interface. HumanoidModel.ts implements it with simple shapes built in code, which is a
 * PLACEHOLDER. To use a finished model later, write a class that implements CharacterModel by loading a .glb file and
 * playing its animation clips, then return it from createCharacter() in HumanoidModel.ts. Nothing else has to change.
 */
import type { TransformNode } from '@babylonjs/core';

export type ActionName = 'attack' | 'heavy' | 'cast' | 'dash' | 'defend' | 'hurt' | 'drink' | 'speak' | 'fall' | 'kneel' | 'jump' | 'reach';

export interface CharacterModel {
  /** Move and turn this to place the character. Its origin is on the ground between the feet, facing +z. */
  readonly root: TransformNode;
  /** Height in metres, used to place cameras and floating numbers. */
  readonly height: number;
  /** Ground speed in metres per second. Chooses between standing, walking and running. */
  speed: number;
  /** Holding a ladder. `speed` is then how fast the character climbs. */
  climbing: boolean;
  /** Stand ready to fight. */
  guard: boolean;
  /** Plays a one-off action. A held action (fall, kneel, defend) stays until clear() is called. */
  play(action: ActionName): void;
  clear(): void;
  /** Weapons in the hands or on the back. */
  drawWeapons(drawn: boolean): void;
  update(dt: number): void;
  setVisible(visible: boolean): void;
  dispose(): void;
}
