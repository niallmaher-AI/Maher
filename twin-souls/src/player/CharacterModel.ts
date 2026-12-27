/**
 * The contract between the game and any character model.
 *
 * Game code only ever talks to this interface. PersonModel.ts implements it with the skinned figures in public/assets/people.
 * To use a different kind of model, write a class that implements CharacterModel and return it from createCharacter() in
 * PersonModel.ts. Nothing else has to change.
 */
import type { Look } from './Appearance';
import type { Gesture, Mood } from './Expression';
import type { TransformNode } from '@babylonjs/core';

export type ActionName = 'attack' | 'heavy' | 'cast' | 'dash' | 'defend' | 'hurt' | 'drink' | 'speak' | 'fall' | 'kneel' | 'jump' | 'reach' | 'stagger' | 'gaze' | 'stroke' | Gesture;

export interface CharacterModel {
  /** Move and turn this to place the character. Its origin is on the ground between the feet, facing +z. */
  readonly root: TransformNode;
  /** Height in metres, used to place cameras and floating numbers. */
  readonly height: number;
  /** Where the eyes are now, in the world. They come down when somebody kneels. */
  readonly head: { x: number; y: number; z: number };
  /** Ground speed in metres per second. Chooses between standing, walking and running. */
  speed: number;
  /** Holding a ladder. `speed` is then how fast the character climbs. */
  climbing: boolean;
  /** Crouched, whether moving or still. */
  sneaking: boolean;
  /** Stand ready to fight. */
  guard: boolean;
  /** Plays a one-off action. A held action (fall, kneel, defend) stays until clear() is called. */
  play(action: ActionName): void;
  clear(): void;
  /** Speaks a line: the mouth follows the words, and the face and hands go with them. An empty text ends it. */
  say(text: string, mood?: Mood): void;
  /** Looks at somebody, with the eyes and then the head. Null looks ahead again. */
  watch(other: CharacterModel | null): void;
  /** Weapons in the hands or on the back. */
  drawWeapons(drawn: boolean): void;
  update(dt: number): void;
  /** Changes clothes: only the parts of the look that are given. The meshes are new afterwards. */
  change(part: Partial<Look>): void;
  setVisible(visible: boolean): void;
  dispose(): void;
}
