/**
 * What lies below the door, in Chapter Ten: a hall as long as a street where the dead stand in rows, a wall with all of their names
 * on it, a children's room, a ford from before there was a city, sixteen lamps, and the great hall where the roll is called. Built
 * from the plan in LastShape.ts the first time it is needed. Its story is in data/last.ts.
 *
 * PLACEHOLDER MODELS, like the rest of the game: everything is simple shapes joined together by code.
 */
import { Color3, TransformNode, Vector3, type InstancedMesh, type Scene } from '@babylonjs/core';
import type { Atmosphere, LightSource } from './Atmosphere';
import { Builder } from './Builder';
import { waterSurface } from './City';
import type { CollisionWorld } from './CollisionWorld';
import { BEDTIME_AT, LAMPS_AT, LAST_DOOR, LAST_FLOOR, lastHeight, LOWER_Y as L, NAME_WALL, NAMELESS, NX, onLastFloor, POST_FLOOR, room, ROOMS, STEPS, UPPER_Y as U } from './LastShape';
import type { Materials } from './Materials';
import { Movable } from './Movable';
import { randomFrom } from './Noise';
import { barrel, bed, bench, brazier, chest, crate, table } from './Props';
import { hanging, shellWalls, type Skin } from './UnderCity';
import type { Place } from './UnderShape';

type Rgb = [number, number, number];
/** Below the door the stone is greyer and colder than in the older city, and nobody has ever worn it smooth. */
const grey = (k = 1): Rgb => [0.8 * k, 0.8 * k, 0.86 * k];
const OIL = new Color3(1, 0.7, 0.38), COLD = new Color3(0.55, 0.45, 1);
const bottom = (p: Place) => Math.min(lastHeight(p.minZ), lastHeight(p.maxZ)), top = (p: Place) => Math.max(lastHeight(p.minZ), lastHeight(p.maxZ)) + p.high;
const roofOf = (id: string) => top(room(id));
const skin = (p: Place): Skin => (p.style === 'house' ? { material: 'plaster', tint: p.id === 'room' ? [0.66, 0.56, 0.44] : [0.5, 0.42, 0.32] } : p.id === 'ford' ? { material: 'ancient', tint: [0.5, 0.56, 0.46] } : p.style === 'street' || p.style === 'chapel' ? { material: 'masonry', tint: grey(0.72) } : { material: 'ancient', tint: p.style === 'door' ? 0.62 : 0.85 });

interface Flame { flame: InstancedMesh; light: LightSource | null }
export interface LastParts {
  root: TransformNode; movables: Movable[];
  /** The candle in the children's room, and the sixteen lamps. */
  candle: Flame; lamps: Flame[];
  /** The dead, standing in their rows: in the Long Room, and in the great hall. */
  rows: TransformNode[];
}
export const light = (f: Flame, on: boolean): void => { f.flame.setEnabled(on); if (f.light) f.light.enabled = on; };

/** How much lamplight there is, besides the four flames nearest to Kael. In the hall of lamps it depends on how many are burning. */
export function lastLight(x: number, z: number, burning: number): number {
  const p = ROOMS.find((o) => x >= o.minX && x <= o.maxX && z >= o.minZ && z <= o.maxZ); if (!p) return 0.35;
  return p.id === 'lamps' ? 0.08 + burning * 0.045 : { stair: 0.6, long: 0.45, room: 0.7, cottage: 0.6, ford: 0.5, calling: 0.42 }[p.id] ?? 0.45;
}

export function buildLast(scene: Scene, materials: Materials, collision: CollisionWorld, atmosphere: Atmosphere): LastParts {
  const root = new TransformNode('last', scene), b = new Builder(scene, materials, collision, atmosphere, root); b.random = randomFrom(1010);
  shells(b); foot(b); longRoom(b); names(b); const candle = children(b); ford(b, scene, root); post(b); harness(b); cottage(b); const lamps = lampHall(b); calling(b);
  return { root, movables: [gate(b, scene, materials, root)], candle, lamps, rows: crowds(scene, materials, collision, atmosphere, root) };
}

/** Floors, roofs and walls of every open place, straight from the plan. */
function shells(b: Builder): void {
  for (const p of ROOMS) {
    const w = p.maxX - p.minX, d = p.maxZ - p.minZ, x = (p.minX + p.maxX) / 2, z = (p.minZ + p.maxZ) / 2, y = bottom(p), wooden = p.style === 'house';
    if (p.id === 'steps') stairs(b, p);
    else for (let x0 = p.minX; x0 < p.maxX - 0.01; x0 += 10) for (let z0 = p.minZ; z0 < p.maxZ - 0.01; z0 += 10) { const x1 = Math.min(p.maxX, x0 + 10), z1 = Math.min(p.maxZ, z0 + 10); b.box(wooden ? 'planks' : p.id === 'ford' ? 'moss' : 'flagstone', (x0 + x1) / 2, y - 0.5, (z0 + z1) / 2, x1 - x0, 0.5, z1 - z0, { tint: wooden ? 0.55 : p.id === 'ford' ? [0.55, 0.7, 0.42] : grey(p.style === 'door' ? 0.62 : 0.8), tile: 2.6 }); }
    b.box(wooden ? 'planks' : p.id === 'ford' ? 'rock' : 'ancient', x, top(p), z, w + 1, 0.5, d + 1, { tint: wooden ? 0.4 : 0.36, tile: 5 }); b.finish(`last-${p.id}`, true);
  }
  shellWalls(b, ROOMS, bottom, top, skin); b.finish('last-walls', true);
}
function stairs(b: Builder, p: Place): void {
  const n = 22, run = (STEPS.to - STEPS.from) / n, rise = (U - L) / n, w = p.maxX - p.minX;
  b.box('flagstone', NX, U - 0.5, (p.minZ + STEPS.from) / 2, w, 0.5, STEPS.from - p.minZ, { tint: grey(0.8) }); b.box('flagstone', NX, L - 0.5, (STEPS.to + p.maxZ) / 2, w, 0.5, p.maxZ - STEPS.to, { tint: grey(0.8) });
  for (let i = 0; i < n; i++) b.box('ancient', NX, U - rise * (i + 1) - 0.4, STEPS.from + run * (i + 0.5), w, 0.4 + rise * 0.55, run + 0.02, { tint: 1.1, tile: 2 });
  for (const [s, z] of [[-1, 66], [1, 75]]) b.atmosphere.addLight(NX + s * 3, lastHeight(z) + 2.4, z, OIL, 7, 11);
}
function pillar(b: Builder, x: number, y: number, z: number, high: number, r = 0.6): void {
  b.lathe('ancient', x, y, z, [[r * 1.5, 0], [r * 1.5, 0.4], [r, 0.8], [r * 0.9, high - 1], [r * 1.6, high]], 1, 1, { tint: 0.95 }); b.blocker(x, y, z, r * 2.1, high, r * 2.1);
}

function foot(b: Builder): void {
  // The stair that Kael came down by, and everything that eleven people thought might be wanted.
  for (let i = 0; i < 14; i++) b.solid('ancient', NX, U - 0.2, 2.9 - i * 0.24, 4.4, 0.2 + 0.18 * (i + 1), 0.26, { tint: 1.1 }); b.box('black', NX, U + 2.7, -0.02, 4.4, 4.6, 0.1); for (const s of [-1, 1]) b.solid('masonry', NX + s * 2.55, U, 1.6, 0.7, 6.8, 3.2, { tint: grey(0.9), tile: 2 }); b.box('masonry', NX, U + 6.8, 1.6, 5.8, 0.6, 3.2, { tint: grey(0.95) });
  for (const [x, z] of [[-7, 8], [7, 8], [-7, 16], [7, 16]]) hanging(b, NX + x, U + 3.6, z, roofOf('stair'), 0.45, x * (z - 12) > 0);
  // A basket, blankets, lanterns, a pot of soup on three stones.
  b.box('wood', NX - 9.6, U, 4.4, 0.9, 0.42, 0.6, { tint: 0.75 }); b.box('cloth', NX - 9.6, U + 0.42, 4.4, 0.96, 0.05, 0.66, { tint: [0.7, 0.2, 0.18] }); b.blocker(NX - 9.6, U, 4.4, 0.9, 0.5, 0.6);
  for (const [x, z, t] of [[5.6, 12.4, 0], [8.6, 16.6, 1], [-6.2, 12.4, 2]] as const) b.box('cloth', NX + x, U + 0.01, z, 1.7, 0.05, 1, { ry: x, tint: ([[0.3, 0.36, 0.5], [0.5, 0.36, 0.2], [0.32, 0.42, 0.3]] as Rgb[])[t], rough: 0.02 });
  b.lathe('metal', NX + 7.6, U + 0.2, 11.6, [[0.12, 0], [0.32, 0.1], [0.34, 0.4], [0.3, 0.42], [0.26, 0.12]], 1, 1, { tint: 0.3 }); b.flame(NX + 7.6, U, 11.6, 0.35); b.blocker(NX + 7.6, U, 11.6, 0.7, 0.6, 0.7); for (const [x, z] of [[-3.4, 8.2], [3.6, 6.4], [-4.2, 17.6]]) { b.box('metal', NX + x, U, z, 0.24, 0.05, 0.24, { tint: 0.3 }); b.flame(NX + x, U + 0.08, z, 0.22, false); }
  crate(b, NX + 9.8, 4.2, 0.8, U, 0.2); barrel(b, NX + 9.6, 20.4, U); b.finish('last-foot', true);
}

function longRoom(b: Builder): void {
  const roof = roofOf('long');
  for (const s of [-1, 1]) for (const z of [25.4, 33, 45.4, 58.8]) { pillar(b, NX + s * 6.4, U, z, 12, 0.5); b.beam('masonry', [NX + s * 6.4, roof - 1, z], [NX, roof - 0.1, z], 0.6, { tint: grey(0.5) }); }
  for (let z = 29; z < 62; z += 7.6) hanging(b, NX, U + 5.2, z, roof, 0.6);
  // Pell has a desk, a blotter, and a queue of nobody.
  b.setFrame(0, U, 0); table(b, NX + 8.4, 26, 1.7, 0.8); b.box('paper', NX + 8.2, 0.8, 26, 0.5, 0.02, 0.36, { tint: 1.1 }); b.cylinder('black', NX + 8.9, 0.8, 26.1, 0.08, 0.1); b.setFrame(0, 0, 0);
  crate(b, NX - 14.4, 60, 0.9, U, 0.1); for (let i = 0; i < 5; i++) b.box(i % 2 ? 'cloth' : 'leather', NX - 14.7 + i * 0.16, U + 0.9, 60 + (i % 3) * 0.12 - 0.1, 0.14, 0.1, 0.2, { ry: i, tint: 0.6 + i * 0.1 });
  for (const s of [-1, 1]) b.solid('masonry', NX + s * 3, U, 61.6, 1.5, 6, 0.8, { tint: grey(1), tile: 2 }); b.box('masonry', NX, U + 4.4, 61.6, 7.4, 1.4, 0.8, { tint: grey(1), tile: 2 });
  b.box('masonry', NX, U - 0.1, 43, 0.4, 0.112, 34, { tint: 0.35, tile: 2 }); b.finish('last-long', true);
}

function names(b: Builder): void {
  const { x, z } = NAME_WALL, p = room('names');
  // Line upon line, cut by hand. Near the floor they are fresh, and higher up they are nearly worn away.
  for (let r = 0; r < 20; r++) for (let at = p.minZ + 0.9; at < p.maxZ - 1;) { const w = b.between(0.35, 1.05); if (r > 17 && Math.abs(at - z) < 1.3) { at += 0.4; continue; } b.box('black', p.minX + 0.012, U + 0.7 + r * 0.29, at + w / 2, 0.02, 0.085, w, { tint: 1 }); at += w + 0.22; }
  b.box('masonry', p.minX + 0.03, U + 5.9, z, 0.06, 0.5, 2.4, { tint: grey(1.25), rough: 0.015 }); b.solid('ancient', x, U, z, 0.5, 0.35, 7, { tint: 1 }); for (const s of [-1, 1]) brazier(b, x + 1, z + s * 4.4, U, 0.8);
  // A mason's ladder and his bag, benches, and in one corner a flagstone that somebody has propped open.
  for (const s of [-0.26, 0.26]) b.beam('wood', [p.minX + 1.5, U, 46 + s], [p.minX + 0.2, U + 5.4, 46 + s], 0.07, { tint: 0.5 }); for (let i = 1; i < 13; i++) b.box('wood', p.minX + 1.5 - i * 0.1, U + i * 0.41, 46, 0.05, 0.05, 0.56, { tint: 0.5 });
  b.box('leather', NX - 36.6, U, 50.4, 0.7, 0.36, 0.4, { tint: 0.5, rough: 0.02 }); for (let i = 0; i < 4; i++) b.beam('metal', [NX - 36.8 + i * 0.13, U + 0.3, 50.4], [NX - 36.85 + i * 0.15, U + 0.55, 50.36], 0.03, { tint: 0.5 });
  b.setFrame(0, U, 0); bench(b, NX - 27, 34, 2.6); bench(b, NX - 27, 48.6, 2.6); b.setFrame(0, 0, 0);
  const thin = NAMELESS[2]; b.box('black', thin.x + 0.1, U + 0.004, thin.z - 0.8, 0.8, 0.012, 0.8); b.box('flagstone', thin.x + 0.1, U + 0.02, thin.z - 0.5, 0.8, 0.08, 0.8, { rx: -0.7, tint: grey(1) });
  const goose = NAMELESS[1]; for (let i = 0; i < 26; i++) b.box('paper', goose.x + b.between(-1.7, 1.7), U + 0.01, goose.z + b.between(-1.2, 1.4), 0.13, 0.012, 0.045, { ry: b.random() * 6, tint: 1.5 });
  for (const s of [-1, 1]) pillar(b, NX - 27, U, 41 + s * 5, 7, 0.45); hanging(b, NX - 24, U + 3.4, 41, roofOf('names'), 0.45); b.finish('last-names', true);
}

/** The children's house of the older city, made again from memory. It is a good likeness. */
function children(b: Builder): Flame {
  const p = room('room'), at = BEDTIME_AT; b.setFrame(0, U, 0);
  for (const [x, sun] of [[NX + 21.2, true], [NX + 28.8, false]] as const) {
    const z = 42.4; b.box('wood', x, 0.2, z, 1.1, 0.16, 2, { tint: 0.5 }); b.box('cloth', x, 0.36, z, 1, 0.14, 1.9, { tint: sun ? [0.66, 0.44, 0.14] : [0.22, 0.19, 0.4], rough: 0.03 }); b.ball('cloth', x, 0.56, z + 0.7, 0.62, 0.2, 0.36, { tint: 1.1 }); b.box('wood', x, 0, z + 1, 1.15, 1.1, 0.09, { tint: 0.45 }); b.cylinder(sun ? 'gold' : 'metal', x, 0.85, z + 0.93, 0.34, 0.03, { rx: Math.PI / 2, tint: sun ? 1 : 1.3 }); if (!sun) b.cylinder('wood', x + 0.08, 0.89, z + 0.91, 0.27, 0.03, { rx: Math.PI / 2, tint: 0.45 }); b.blocker(x, 0, z, 1.1, 0.55, 2);
  }
  // Between the beds the candle, by the first of them the story book, then the boots, the wash-stand, and two cups on a small table.
  b.solid('wood', at.candle.x, 0, at.candle.z + 0.8, 0.6, 0.72, 0.5, { tint: 0.55 }); b.cylinder('plaster', at.candle.x, 0.72, at.candle.z + 0.8, 0.07, 0.16, { tint: 1.3 }); b.cylinder('gold', at.candle.x, 0.72, at.candle.z + 0.8, 0.2, 0.025, { tint: 0.7 });
  b.solid('wood', at.book.x - 0.4, 0, at.book.z + 0.5, 0.5, 0.6, 0.5, { tint: 0.5 }); b.box('leather', at.book.x - 0.4, 0.6, at.book.z + 0.5, 0.36, 0.07, 0.28, { ry: 0.3, tint: [0.7, 0.3, 0.2] });
  b.solid('wood', p.maxX - 0.7, 0, at.basin.z, 0.7, 0.82, 1.2, { tint: 0.55 }); b.lathe('plaster', p.maxX - 0.7, 0.82, at.basin.z, [[0.12, 0], [0.26, 0.12], [0.28, 0.16], [0.22, 0.08], [0.01, 0.05]], 1, 1, { tint: 1.2 });
  b.solid('wood', at.milk.x, 0, at.milk.z, 0.9, 0.62, 0.7, { tint: 0.6 }); for (const s of [-1, 1]) { b.cylinder('plaster', at.milk.x + s * 0.18, 0.62, at.milk.z, 0.12, 0.13, { tint: s < 0 ? [1.2, 0.95, 0.5] : [0.8, 0.85, 1.2] }); b.solid('wood', at.milk.x + s * 0.9, 0, at.milk.z, 0.36, 0.34, 0.36, { tint: 0.55 }); }
  for (let i = 0; i < 2; i++) for (const s of [-0.09, 0.09]) { const x = p.minX + 1.2 + i * 0.55 + s, z = at.boots.z; b.box('leather', x, 0, z + 0.05, 0.1, 0.09, 0.26, { tint: 0.5 }); b.cylinder('leather', x, 0.05, z - 0.04, 0.12, 0.24, { tint: 0.5 }); }
  // The sampler, a wardrobe with something on top of it, a hearth, a rug, and the line down the middle in chalk.
  b.box('wood', NX + 25, 1.35, p.minZ + 0.06, 1.3, 1, 0.06, { tint: 0.4 }); b.box('paper', NX + 25, 1.42, p.minZ + 0.1, 1.14, 0.84, 0.03, { tint: 1.3 }); for (let i = 0; i < 5; i++) b.box('cloth', NX + 25 - (i % 2) * 0.1, 2.05 - i * 0.13, p.minZ + 0.12, 0.8 - (i % 3) * 0.14, 0.05, 0.012, { tint: [0.7, 0.2, 0.2] });
  b.solid('wood', NX + 31.9, 0, 30, 1.5, 2.1, 0.9, { tint: 0.42 }); b.box('wood', NX + 31.9, 0.1, 30.47, 0.03, 1.9, 0.03, { tint: 0.2 }); b.box('gold', NX + 31.5, 2.1, 30.1, 0.24, 0.16, 0.24, { tint: 0.7 });
  b.solid('masonry', NX + 19.6, 0, 30, 2.4, 1.4, 1, { tint: grey(0.9) }); b.box('black', NX + 19.6, 0.1, 30.51, 1.3, 0.9, 0.04); b.flame(NX + 19.6, 0.12, 30.62, 0.5); b.box('cloth', NX + 25, 0.01, 39.4, 3.4, 0.02, 2.2, { tint: [0.4, 0.16, 0.14], rough: 0.01 }); for (let i = 0; i < 14; i++) b.box('paper', NX + 25 + Math.sin(i) * 0.05, 0.004, 30 + i * 0.95, 0.05, 0.006, 0.5, { tint: 0.9 });
  // Nan's chair, which rocks.
  b.box('wood', NX + 30.6, 0.42, 42.4, 0.6, 0.06, 0.56, { tint: 0.5 }); for (const s of [-1, 1]) { b.beam('wood', [NX + 30.6 + s * 0.27, 0.45, 42.66], [NX + 30.6 + s * 0.27, 1.35, 42.86], 0.06, { tint: 0.5 }); b.box('wood', NX + 30.6 + s * 0.27, 0.03, 42.4, 0.05, 0.05, 0.95, { tint: 0.45 }); b.box('wood', NX + 30.6 + s * 0.27, 0.06, 42.2, 0.05, 0.38, 0.05, { tint: 0.5 }); } b.box('wood', NX + 30.6, 1, 42.78, 0.56, 0.3, 0.05, { tint: 0.5 }); b.blocker(NX + 30.6, 0, 42.5, 0.6, 1.2, 0.7); b.setFrame(0, 0, 0);
  hanging(b, NX + 29, U + 2.9, 36, roofOf('room'), 0.35); b.finish('last-children', true);
  const f = b.flame(at.candle.x, U + 0.88, at.candle.z + 0.8, 0.16); return { flame: f.mesh, light: f.light };
}

/** What there was before there was a city. */
function ford(b: Builder, scene: Scene, root: TransformNode): void {
  const p = room('ford'); waterSurface(scene, root, { minX: p.minX + 0.2, maxX: p.maxX - 0.2, minZ: 55.9, maxZ: 58.3 }, 'last-ford').position.y = U + 0.035;
  for (let i = 0; i < 5; i++) b.rock('rock', NX + 27.4 + (i % 2) * 0.3, U + 0.03, 56 + i * 0.55, 0.8, 0.14, 0.5, { tint: 0.8 }); for (let i = 0; i < 26; i++) b.rock('rock', p.minX + 0.6 + i * 0.76, U + 0.04, (i % 2 ? 55.8 : 58.4) + b.between(-0.12, 0.12), b.between(0.3, 0.6), 0.2, 0.35, { tint: b.between(0.5, 0.8) });
  // A hawthorn hedge along two sides, with may on it.
  const hedge = (x: number, z: number) => { b.rock('moss', x, U + 0.7, z, b.between(1.3, 1.7), b.between(1.5, 1.9), b.between(1.1, 1.4), { tint: [0.34, 0.5, 0.24], rough: 0.16 }); for (let k = 0; k < 7; k++) b.ball('paper', x + b.between(-0.7, 0.7), U + b.between(0.5, 1.6), z + b.between(-0.65, 0.65), 0.09, 0.09, 0.09, { tint: 1.6 }); };
  for (let x = p.minX + 2.4; x < p.maxX; x += 1.2) hedge(x, p.minZ + 0.8); for (let z = p.minZ + 2; z < 55; z += 1.2) hedge(p.maxX - 0.9, z); b.blocker(NX + 28, U, p.minZ + 0.7, 18, 1.6, 1.2); b.blocker(p.maxX - 0.8, U, 51.6, 1.2, 1.6, 7);
  b.rock('rock', NX + 21, U + 0.5, 60, 0.7, 1.3, 0.4, { tint: 0.9 }); b.ball('moss', NX + 21, U + 1.1, 60, 0.6, 0.24, 0.36, { tint: [0.5, 0.7, 0.35] }); b.blocker(NX + 21, U, 60, 0.7, 1.2, 0.4); b.rock('rock', NX + 35.4, U + 0.16, 60.6, 0.9, 0.4, 0.7, { tint: 0.75 });
  for (let i = 0; i < 40; i++) { const x = b.between(p.minX + 0.6, p.maxX - 1), z = b.random() < 0.5 ? b.between(58.8, 61.6) : b.between(50.4, 55.4); b.beam('moss', [x, U, z], [x + b.between(-0.1, 0.1), U + b.between(0.16, 0.34), z + b.between(-0.1, 0.1)], 0.02, { tint: [0.5, 0.75, 0.35] }); }
  b.atmosphere.addLight(NX + 26, U + 6, 55, new Color3(0.75, 0.88, 1), 16, 20, false); b.finish('last-ford', true);
}

function post(b: Builder): void {
  for (const s of [-1, 1]) { for (const z of [82, 98]) pillar(b, NX + s * 11.6, L, z, 10, 0.7); for (const z of [80, 102]) brazier(b, NX + s * 6, z, L, 1); }
  b.cylinder('metal', NX, L - 0.012, POST_FLOOR.z, 9, 0.02, { sides: 40, tint: 0.35 }); b.cylinder('flagstone', NX, L - 0.006, POST_FLOOR.z, 8.5, 0.02, { sides: 40, tint: grey(0.66) });
  // A stool, a cup and a blanket, exactly where a man would want them who had been told not to leave.
  b.solid('wood', NX + 3.4, L, 102.6, 0.4, 0.44, 0.4, { tint: 0.5 }); b.cylinder('wood', NX + 3.4, L + 0.44, 102.6, 0.1, 0.12, { tint: 0.6 }); b.box('cloth', NX + 4.4, L, 102.8, 0.9, 0.12, 0.5, { tint: [0.4, 0.1, 0.1] });
  // The wall that is never finished: stone, sand, a line on two pegs.
  for (let i = 0; i < 9; i++) b.solid('masonry', NX - 13.6 + (i % 3) * 0.72, L + Math.floor(i / 3) * 0.34, 86.4, 0.7, 0.33, 0.5, { tint: grey(b.between(0.8, 1.05)) }); b.beam('paper', [NX - 14.6, L + 1.2, 87.2], [NX - 14.6, L + 1.2, 101], 0.015);
  for (const s of [-1, 1]) b.solid('masonry', NX + s * 3, L, 103.6, 1.5, 6, 0.8, { tint: grey(1), tile: 2 }); b.box('masonry', NX, L + 4.4, 103.6, 7.4, 1.4, 0.8, { tint: grey(1), tile: 2 }); b.finish('last-post', true);
}
function harness(b: Builder): void {
  const p = room('arms');
  for (let i = 0; i < 9; i++) {
    const x = p.minX + 1.8 + i * 1.45, z = p.maxZ - 0.12, dark = 0.4 + (i % 3) * 0.2; b.beam('wood', [x, L + 2.2, z], [x, L + 2.26, z - 0.3], 0.06, { tint: 0.4 }); b.box('paper', x, L + 2.5, z, 0.7, 0.18, 0.03, { tint: i === 8 ? 1.5 : 0.8 }); if (i > 5) continue;
    b.lathe('metal', x, L + 1.15, z - 0.3, [[0.2, 0], [0.24, 0.4], [0.27, 0.72], [0.12, 0.86]], 1, 0.6, { tint: dark }); b.ball('metal', x, L + 2.12, z - 0.3, 0.24, 0.3, 0.26, { tint: dark * 1.2 }); for (const s of [-1, 1]) b.ball('metal', x + s * 0.27, L + 1.86, z - 0.3, 0.2, 0.18, 0.2, { tint: dark * 1.1 });
    b.beam('metal', [x + 0.42, L + 0.05, z - 0.3], [x + 0.42, L + 1.15, z - 0.12], 0.05, { tint: 0.9 }); b.beam('gold', [x + 0.3, L + 1.02, z - 0.13], [x + 0.54, L + 1.02, z - 0.13], 0.04, { tint: 0.6 });
  }
  b.setFrame(0, L, 0); bench(b, NX - 23.5, 95.4, 3); table(b, NX - 19, 85, 2, 1); b.setFrame(0, 0, 0); chest(b, NX - 29.4, L, 84.2, 0.5); barrel(b, NX - 17.2, 97.8, L); hanging(b, NX - 23.5, L + 3, 92, roofOf('arms'), 0.5); hanging(b, NX - 27, L + 3, 87, roofOf('arms'), 0.4); b.finish('last-harness', true);
}
/** One room and a goat. The goat has not been called: nobody ever wrote down what it was called. */
function cottage(b: Builder): void {
  const p = room('cottage'); b.setFrame(0, L, 0);
  b.solid('rock', NX + 21.6, 0, p.maxZ - 0.5, 2.4, 1.2, 0.9, { tint: 0.7 }); b.box('black', NX + 21.6, 0.08, p.maxZ - 0.97, 1.3, 0.8, 0.04); b.flame(NX + 21.6, 0.1, p.maxZ - 1.1, 0.55); bed(b, NX + 18, 95.4); table(b, NX + 21.4, 90.6, 1.3, 0.8); bench(b, NX + 21.4, 89.7, 1.2);
  // A shelf, and a mug on it. A hook, and a cloak. A post, with marks on it.
  b.box('wood', NX + 24.6, 1.15, p.maxZ - 0.16, 1.7, 0.05, 0.3, { tint: 0.55 }); b.cylinder('wood', NX + 24.6, 1.2, p.maxZ - 0.2, 0.13, 0.15, { tint: 1.1 }); for (const s of [-0.5, 0.45]) b.lathe('plaster', NX + 24.6 + s, 1.2, p.maxZ - 0.18, [[0.06, 0], [0.09, 0.1], [0.05, 0.2]], 1, 1, { tint: 0.7 });
  b.solid('wood', NX + 17, 0, 87.4, 0.2, 3.3, 0.2, { tint: 0.5 }); for (let i = 0; i < 12; i++) b.box('charred', NX + 17, 0.7 + i * 0.085, 87.51, 0.16, 0.014, 0.012); b.box('cloth', p.maxX - 0.1, 0.8, 92, 0.08, 1.1, 0.7, { tint: [0.3, 0.32, 0.2], rough: 0.03 });
  for (let i = 0; i < 30; i++) b.box('thatch', NX + b.between(23.4, 26.4), 0.01, b.between(85.6, 87.8), 0.5, 0.02, 0.05, { ry: b.random() * 6, tint: 1.1 }); b.box('metal', NX + 25.4, 0.02, 86.4, 0.3, 0.1, 0.12, { tint: 0.35 }); b.setFrame(0, 0, 0); hanging(b, NX + 22, L + 2.2, 91.6, roofOf('cottage'), 0.3); b.finish('last-cottage', true);
}

function lampHall(b: Builder): Flame[] {
  const lamps = LAMPS_AT.map(({ x, z }) => {
    b.lathe('masonry', x, L, z, [[0.42, 0], [0.42, 0.2], [0.2, 0.36], [0.16, 1.3], [0.28, 1.44]], 1, 1, { tint: grey(1) }); b.lathe('gold', x, L + 1.44, z, [[0.05, 0], [0.3, 0.08], [0.34, 0.2], [0.3, 0.21], [0.08, 0.1]], 1, 1, { tint: 0.55 }); b.box('paper', x + (x < NX ? 0.2 : -0.2), L + 0.95, z, 0.02, 0.26, 0.36, { tint: 1.3 }); b.blocker(x, L, z, 0.7, 1.7, 0.7);
    const f = b.flame(x, L + 1.56, z, 0.7); return { flame: f.mesh, light: f.light };
  });
  b.box('cloth', NX, L + 0.005, 123, 2.6, 0.02, 35, { tint: [0.24, 0.1, 0.16], rough: 0.004 }); for (const s of [-1, 1]) for (let z = 107; z < 141; z += 4.1) b.box('ancient', NX + s * 4.85, L, z, 0.3, 8, 0.7, { tint: 1 }); b.finish('last-lamps', true); return lamps;
}

/** The other side of the door. From here it has a handle: it was never locked from within. */
function calling(b: Builder): void {
  const { x, z, width: w, high } = LAST_DOOR;
  for (const s of [-1, 1]) { for (const pz of [147, 157, 167, 177, 187]) pillar(b, x + s * 13.6, L, pz, 22, 1); b.solid('ancient', x + s * (w / 2 + 1.1), L, z, 2.2, high + 2, 1.4, { tint: 1.4, tile: 3 }); for (const pz of [150, 182]) brazier(b, x + s * 9.6, pz, L, 1.3); b.atmosphere.addLight(x + s * 5, L + 6, 185, OIL, 14, 26); }
  b.box('ancient', x, L + high, z, w + 4.4, 2, 1.4, { tint: 1.4, tile: 3 });
  for (const s of [-1, 1]) { const cx = x + s * w / 4; b.box('ancient', cx, L, z + 0.2, w / 2 - 0.04, high, 0.5, { tint: [1.15, 0.78, 0.45], tile: 3 }); for (let i = 0; i < 5; i++) b.box('metal', cx, L + 0.5 + i * 2.6, z - 0.08, w / 2 - 0.2, 0.3, 0.08, { tint: [0.55, 0.42, 0.24] }); b.cylinder(s < 0 ? 'gold' : 'metal', cx, L + 8.2, z - 0.08, 1.7, 0.1, { rx: Math.PI / 2, sides: 32, tint: s < 0 ? 0.9 : 1.4 }); if (s > 0) b.cylinder('metal', cx + 0.3, L + 8.35, z - 0.13, 1.3, 0.1, { rx: Math.PI / 2, sides: 32, tint: [0.3, 0.24, 0.2] }); b.lathe('gold', cx - s * 0.2, L + 1.5, z - 0.16, [[0.02, 0], [0.12, 0.06], [0.12, 0.3], [0.02, 0.36]], 1, 1, { tint: 1.1 }); }
  b.blocker(x, L, z, w, high, 0.6); b.box('flagstone', x, L - 0.05, z - 2.4, w + 4, 0.2, 4, { tint: grey(1) });
  // A worn track in front of the rows, as wide as he is. He has walked it every night.
  b.cylinder('flagstone', LAST_FLOOR.x, L - 0.012, LAST_FLOOR.z, 21, 0.02, { sides: 48, tint: grey(0.95) }); b.cylinder('flagstone', LAST_FLOOR.x, L - 0.006, LAST_FLOOR.z, 17, 0.02, { sides: 48, tint: grey(0.5) }); b.atmosphere.addLight(x, L + 7, 162, COLD, 12, 30, false); b.finish('last-calling', true);
}

/** Everybody who was ever buried in the kingdom, or as many of them as there is room to draw. They are joined together, row by row. */
function crowds(scene: Scene, materials: Materials, collision: CollisionWorld, atmosphere: Atmosphere, root: TransformNode): TransformNode[] {
  const make = (name: string, y: number, yaw: number, blocks: [number, number, number, number][]): TransformNode => {
    const node = new TransformNode(name, scene); node.parent = root; const b = new Builder(scene, materials, collision, atmosphere, node); b.random = randomFrom(name.length * 7);
    blocks.forEach(([x0, x1, z0, z1], i) => { for (let x = x0; x <= x1 + 0.01; x += 1.55) for (let z = z0; z <= z1 + 0.01; z += 1.9) if (onLastFloor(NX + x, z, 0.3)) standing(b, NX + x + b.between(-0.08, 0.08), y, z + b.between(-0.08, 0.08), yaw + b.between(-0.07, 0.07)); b.build(`${name}-${i}`, scene, materials, node); collision.addBox(NX + (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0 + 0.7, z1 - z0 + 0.7, 0, y, y + 1.7); });
    return node;
  };
  const both = (blocks: [number, number, number, number][]) => blocks.flatMap(([a, c, z0, z1]): [number, number, number, number][] => [[a, c, z0, z1], [-c, -a, z0, z1]]);
  return [make('last-rows-long', U, 0, [[-15.2, -9, 27, 38.4], [-15.2, -9, 44, 57.3], [9, 15.2, 30, 34.4], [9, 15.2, 39.8, 51.2], [9, 15.2, 57, 60.8]]), make('last-rows-calling', L, Math.PI, both([[16.6, 24.4, 146, 186], [5.6, 13.4, 187.4, 189.4]]))];
}
const COATS: Rgb[] = [[0.34, 0.3, 0.26], [0.26, 0.3, 0.36], [0.4, 0.3, 0.22], [0.3, 0.34, 0.27], [0.42, 0.4, 0.38], [0.3, 0.22, 0.28]];
/** Old cloth, by lamplight. */
const WORN = [0.55, 0.7, 0.85];
function standing(b: Builder, x: number, y: number, z: number, ry: number): void {
  b.setFrame(x, y, z, ry); const h = b.between(0.84, 1.08), kind = Math.floor(b.random() * 6), worn = WORN[Math.floor(b.random() * 3)], t = COATS[kind].map((v) => v * worn) as Rgb, pale: Rgb = [0.5, 0.5, 0.58];
  b.lathe('cloth', 0, 0, 0, [[0.3, 0], [0.25, 0.55 * h], [0.2, 0.98 * h], [0.26, 1.34 * h], [0.1, 1.47 * h], [0.001, 1.49 * h]], 1, 0.78, { tint: t, tile: 1, sides: 8 }); b.lathe('skin', 0, 1.45 * h, 0.02, [[0.05, 0], [0.1, 0.08], [0.11, 0.17], [0.07, 0.26], [0.001, 0.28]], 1, 1.1, { tint: pale, sides: 7 });
  for (const s of [-1, 1]) b.beam('cloth', [s * 0.25, 1.3 * h, 0], [s * 0.29, 0.72 * h, 0.05], 0.09, { tint: t });
  if (kind < 2) b.lathe('metal', 0, 1.56 * h, 0, [[0.14, 0], [0.13, 0.1], [0.05, 0.19], [0.001, 0.2]], 1, 1, { tint: 0.5, sides: 7 }); else if (kind === 2) b.lathe('cloth', 0, 1.42 * h, -0.01, [[0.17, 0], [0.15, 0.16], [0.13, 0.28], [0.001, 0.36]], 1, 1, { tint: t, sides: 7 }); else if (kind === 3) b.beam('wood', [0.33, 0, 0.12], [0.33, 1.7, 0.12], 0.035, { tint: 0.6 });
  b.setFrame(0, 0, 0);
}

/** Two bolts, on the other side, and a hatch at the height of a child. */
function gate(b: Builder, scene: Scene, materials: Materials, root: TransformNode): Movable {
  const m = new Movable(scene, root, 'ln_way_open', new Vector3(0, 3.95, 0), 4), g = new Builder(scene, materials, b.collision, b.atmosphere, m.node);
  g.box('wood', NX, U, 62.4, 4.4, 4, 0.22, { tint: 0.4 }); for (let i = 0; i < 4; i++) g.box('metal', NX, U + 0.4 + i, 62.26, 4.3, 0.14, 0.06, { tint: 0.35 }); g.box('wood', NX, U + 0.75, 62.25, 0.5, 0.4, 0.08, { tint: 0.65 }); g.cylinder('gold', NX - 0.5, U + 2.7, 62.22, 0.44, 0.05, { rx: Math.PI / 2, tint: 0.9 }); g.cylinder('metal', NX + 0.5, U + 2.7, 62.22, 0.44, 0.05, { rx: Math.PI / 2, tint: 1.4 });
  g.build('last-gate', scene, materials, m.node, false); m.closed.push(b.collision.addBox(NX, 62.4, 4.4, 0.5, 0, U, U + 4)); return m;
}
