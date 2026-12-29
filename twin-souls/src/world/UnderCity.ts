/**
 * The older city beneath Ostrey: one great street with a stone roof over it, dry, and still lit. Built from the plan in
 * UnderShape.ts the first time it is needed. Its story is in data/under.ts.
 *
 * PLACEHOLDER MODELS, like the rest of the game: everything is simple shapes joined together by code.
 */
import { Color3, TransformNode, Vector3, type InstancedMesh, type Scene } from '@babylonjs/core';
import type { Atmosphere, LightSource } from './Atmosphere';
import { Builder } from './Builder';
import type { CollisionWorld } from './CollisionWorld';
import type { Materials } from './Materials';
import { Movable } from './Movable';
import { randomFrom } from './Noise';
import { barrel, bed, bench, brazier, chest, crate, table } from './Props';
import { BASIN, BEDS, HALLS_Y, LAMPS, LOWER_STAIR, OPEN, openPlace, STREET_Y, THE_DOOR, TOYS_AT, underHeight, UX, walls, type Place } from './UnderShape';
import type { Spot } from '../story/UnderPuzzles';

type Rgb = [number, number, number];
/** An older, yellower stone than the city above, worn smooth. */
const old = (k = 1): Rgb => [0.95 * k, 0.84 * k, 0.67 * k];
const OIL = new Color3(1, 0.66, 0.32), COLD = new Color3(0.5, 0.3, 1);
const bottom = (p: Place) => Math.min(underHeight(p.minZ), underHeight(p.maxZ)), top = (p: Place) => Math.max(underHeight(p.minZ), underHeight(p.maxZ)) + p.high;
const tintOf = (p: Place): number => ({ street: 0.62, house: 0.8, chapel: 0.85, hall: 0.55, way: 0.6, door: 0.42 })[p.style];

/** How much lamplight there is in a place, besides the four flames nearest to Kael. The square grows brighter with every lamp that is lit. */
export function lamplightAt(x: number, z: number, burning: number): number {
  const p = OPEN.find((o) => x >= o.minX && x <= o.maxX && z >= o.minZ && z <= o.maxZ); if (!p) return 0.3;
  return p.id === 'square' ? 0.12 + burning * 0.18 : { street: 0.36, house: 0.5, chapel: 0.5, hall: 0.5, way: 0.4, door: 0.34 }[p.style];
}

export interface UnderCityParts {
  root: TransformNode; movables: Movable[];
  /** The five lamps of the square: their flames and lights, put out and lit by the story. */
  lamps: { flame: InstancedMesh; light: LightSource | null }[];
  /** The four things in the children's house, in the order of TOYS, and where each stands on a shelf or a bed. */
  toys: { node: TransformNode; put(at: Spot): void }[];
  /** What comes through the gap when the door has been opened a hand's width. */
  gap: { node: TransformNode; light: LightSource };
}

export function buildUnderCity(scene: Scene, materials: Materials, collision: CollisionWorld, atmosphere: Atmosphere): UnderCityParts {
  const root = new TransformNode('under-city', scene), b = new Builder(scene, materials, collision, atmosphere, root); b.random = randomFrom(911);
  shells(b); street(b); court(b); houses(b); chapel(b); hallsBelow(b);
  const lamps = square(b), toys = childrensHouse(b, scene, materials, root), door = theDoor(b, scene, materials, root);
  return { root, movables: [...doors(b, scene, materials, root), ...door.leaves], lamps, toys, gap: door.gap };
}

/** Floors, roofs and walls of every open place, straight from the plan. */
function shells(b: Builder): void {
  OPEN.forEach((p) => {
    const w = p.maxX - p.minX, d = p.maxZ - p.minZ, x = (p.minX + p.maxX) / 2, z = (p.minZ + p.maxZ) / 2, y = bottom(p), k = tintOf(p), indoors = p.style === 'house';
    if (p.id === 'lower_stair') stairs(b, p);
    else for (let x0 = p.minX; x0 < p.maxX - 0.01; x0 += 10) for (let z0 = p.minZ; z0 < p.maxZ - 0.01; z0 += 10) { const x1 = Math.min(p.maxX, x0 + 10), z1 = Math.min(p.maxZ, z0 + 10); b.box(indoors ? 'planks' : 'flagstone', (x0 + x1) / 2, y - 0.5, (z0 + z1) / 2, x1 - x0, 0.5, z1 - z0, { tint: indoors ? 0.5 : old(k * 1.05), tile: 2.6 }); }
    if (p.style !== 'street' || p.id === 'alley') b.box(indoors ? 'planks' : 'ancient', x, top(p), z, w + 1, 0.4, d + 1, { tint: indoors ? 0.36 : k, tile: 3 });
    else b.box('ancient', x, top(p), z, w + 1, 0.5, d + 1, { tint: 0.3, tile: 6 });
    b.finish(`under-${p.id}`, true);
  });
  shellWalls(b, OPEN, bottom, top, skin); b.finish('under-walls', true);
}

/** What the walls of a place are made of. */
function skin(p: Place): Skin { return p.style === 'house' ? { material: 'plaster', tint: [0.6, 0.5, 0.38] } : p.style === 'street' || p.style === 'chapel' ? { material: 'masonry', tint: old(tintOf(p)) } : { material: 'ancient', tint: tintOf(p) * 1.5 }; }
export interface Skin { material: 'plaster' | 'masonry' | 'ancient' | 'siding'; tint: number | Rgb }
/** The walls of a plan, with an opening wherever two of its places touch. The archive on Greywater is built with this too. */
export function shellWalls(b: Builder, plan: Place[], bottom: (p: Place) => number, top: (p: Place) => number, skin: (p: Place) => Skin): void {
  for (const w of walls(plan)) {
    const p = w.of, along = w.side % 2 === 0, length = along ? w.x1 - w.x0 : w.z1 - w.z0, deep = along ? p.maxX - p.minX : p.maxZ - p.minZ;
    if (p.style === 'way' && deep < 1.2) continue; // A doorway is only as deep as the two walls it goes through.
    const trim = p.style === 'way' ? 1 : 0, out = 0.25, x = (w.x0 + w.x1) / 2 + (w.side === 1 ? out : w.side === 3 ? -out : 0), z = (w.z0 + w.z1) / 2 + (w.side === 0 ? out : w.side === 2 ? -out : 0), y = bottom(p) - 0.4, high = top(p) - y;
    const { material, tint } = skin(p);
    if (length - trim > 0.05) b.solid(material, x, y, z, along ? length - trim : 0.5, high, along ? 0.5 : length - trim, { tint, tile: 3, ground: 0.3 });
  }
  // Where a tall place meets a low one, the wall goes on above the opening.
  for (const p of plan) for (const q of plan) {
    if (p === q || top(q) >= top(p) - 0.01) continue;
    const x0 = Math.max(p.minX, q.minX), x1 = Math.min(p.maxX, q.maxX), z0 = Math.max(p.minZ, q.minZ), z1 = Math.min(p.maxZ, q.maxZ); if (x1 < x0 - 1e-6 || z1 < z0 - 1e-6) continue;
    const across = x1 - x0 > z1 - z0, out = across ? (q.minZ >= p.maxZ - 0.01 ? 0.25 : -0.25) : (q.minX >= p.maxX - 0.01 ? 0.25 : -0.25), long = across ? x1 - x0 : z1 - z0;
    if (long < 0.1) continue;
    const { material, tint } = skin(p);
    b.box(material, across ? (x0 + x1) / 2 : x0 + out, top(q), across ? z0 + out : (z0 + z1) / 2, across ? long : 0.5, top(p) - top(q), across ? 0.5 : long, { tint, tile: 3 });
    b.blocker(across ? (x0 + x1) / 2 : x0 + out, top(q), across ? z0 + out : (z0 + z1) / 2, across ? long : 0.5, top(p) - top(q), across ? 0.5 : long);
  }
}

function stairs(b: Builder, p: Place): void {
  const steps = 24, run = (LOWER_STAIR.to - LOWER_STAIR.from) / steps, rise = (STREET_Y - HALLS_Y) / steps, w = p.maxX - p.minX;
  b.box('flagstone', UX, STREET_Y - 0.5, (p.minZ + LOWER_STAIR.from) / 2, w, 0.5, LOWER_STAIR.from - p.minZ, { tint: old(0.6) }); b.box('flagstone', UX, HALLS_Y - 0.5, (LOWER_STAIR.to + p.maxZ) / 2, w, 0.5, p.maxZ - LOWER_STAIR.to, { tint: old(0.6) });
  for (let i = 0; i < steps; i++) b.box('ancient', UX, STREET_Y - rise * (i + 1) - 0.4, LOWER_STAIR.from + run * (i + 0.5), w, 0.4 + rise * 0.55, run + 0.02, { tint: 1.1, tile: 2 });
}

/** A bronze lamp on a chain from the roof. They have been burning a very long time, and nobody has filled them. */
export function hanging(b: Builder, x: number, y: number, z: number, roof: number, size = 0.5, light = true): void {
  b.box('metal', x, y + 0.55, z, 0.03, roof - y - 0.55, 0.03, { tint: 0.2 }); b.lathe('gold', x, y, z, [[0.02, -0.06], [0.2, 0], [0.26, 0.1], [0.24, 0.12], [0.08, 0.05]], 1, 1, { tint: 0.45 });
  for (let i = 0; i < 3; i++) { const a = i * 2.094; b.beam('metal', [x + Math.cos(a) * 0.24, y + 0.1, z + Math.sin(a) * 0.24], [x, y + 0.6, z], 0.015, { tint: 0.2 }); }
  b.flame(x, y + 0.06, z, size, false); if (light) b.atmosphere.addLight(x, y + 0.3, z, OIL, 9, 15);
}

/** A house front cut into the wall: a step, a door that has been closed, and windows. Some of them are lit. */
function front(b: Builder, side: number, z: number, wide: number, lit: number): void {
  const x = UX + side * 6, at = (out: number) => x - side * out, y = STREET_Y, tall = 5.6 + (lit % 3) * 0.7;
  for (const s of [-1, 1]) b.solid('masonry', at(0.18), y, z + s * (wide / 2 - 0.25), 0.36, tall, 0.5, { tint: old(0.85), tile: 2 });
  b.box('masonry', at(0.24), y + tall, z, 0.5, 0.34, wide + 0.2, { tint: old(0.95) }); b.box('masonry', at(0.14), y + 3.05, z, 0.28, 0.22, wide - 0.9, { tint: old(0.8) });
  b.box('wood', at(0.05), y, z - wide * 0.18, 0.1, 2.3, 1.15, { tint: 0.32 }); b.box('masonry', at(0.12), y + 2.3, z - wide * 0.18, 0.24, 0.25, 1.6, { tint: old(0.9) }); b.box('flagstone', at(0.3), y, z - wide * 0.18, 0.6, 0.14, 1.5, { tint: old(0.7) });
  for (const [wy, wz] of [[1.05, wide * 0.24], [3.7, -wide * 0.2], [3.7, wide * 0.22]]) {
    const glow = (lit + Math.round(wy)) % 3 === 0; b.box(glow ? 'gold' : 'black', at(0.03), y + wy, z + wz, 0.06, 1.15, 0.85, { tint: glow ? [1.3, 0.85, 0.35] : 1 }); b.box('wood', at(0.08), y + wy, z + wz, 0.05, 1.15, 0.06, { tint: 0.3 }); b.box('masonry', at(0.12), y + wy - 0.14, z + wz, 0.24, 0.14, 1.1, { tint: old(0.9) });
  }
}

/** The dead of the older city lie in the walls above the roofs of their own houses, in rows, wrapped. */
function niches(b: Builder, x: number, side: number, y: number, z: number, rows: number): void {
  for (let r = 0; r < rows; r++) { const ny = y + r * 1.15; b.box('black', x - side * 0.02, ny, z, 0.05, 0.75, 2.1); b.box('masonry', x - side * 0.12, ny - 0.12, z, 0.3, 0.12, 2.3, { tint: old(0.6) }); if (b.random() < 0.8) { b.ball('cloth', x - side * 0.1, ny + 0.02, z, 0.36, 0.34, 1.7, { tint: [0.42, 0.37, 0.29] }); b.ball('cloth', x - side * 0.1, ny + 0.06, z + 0.85, 0.26, 0.28, 0.32, { tint: [0.42, 0.37, 0.29] }); } }
}

function street(b: Builder): void {
  const p = openPlace('street'), roof = top(p);
  // The foot of the stair Kael came down by, and a grey light at the top of it.
  for (let i = 0; i < 14; i++) b.solid('ancient', UX, STREET_Y - 0.2, 2.9 - i * 0.24, 4.4, 0.2 + 0.18 * (i + 1), 0.26, { tint: 1.1 }); b.box('black', UX, STREET_Y + 2.7, -0.02, 4.4, 4.6, 0.1); for (const s of [-1, 1]) b.solid('masonry', UX + s * 2.55, STREET_Y, 1.6, 0.7, 6.8, 3.2, { tint: old(0.9), tile: 2 }); b.box('masonry', UX, STREET_Y + 6.8, 1.6, 5.8, 0.6, 3.2, { tint: old(0.95) });
  b.atmosphere.addLight(UX, STREET_Y + 4.4, 2.4, new Color3(0.55, 0.65, 0.85), 5, 11, false);
  // House fronts, leaving the ways into the lamplighter's house, the house of rolls and the alley clear.
  [[-1, 11.5, 7], [-1, 30.5, 8], [-1, 40, 8], [-1, 49.5, 8], [-1, 59.5, 8], [1, 9.5, 8], [1, 18.5, 7.5], [1, 27, 7.5], [1, 46.6, 7], [1, 61, 7]].forEach(([s, z, w], i) => front(b, s, z, w, i));
  for (const [s, z, name] of [[-1, 23, 1], [1, 38, 2]]) { const x = UX + s * 6; b.box('masonry', x - s * 0.15, STREET_Y + 2.6, z, 0.3, 0.3, 2.5, { tint: old(1) }); for (const k of [-1, 1]) b.solid('masonry', x - s * 0.15, STREET_Y, z + k * 1.1, 0.3, 2.6, 0.3, { tint: old(1) }); b.box('metal', x - s * 0.9, STREET_Y + 3.2, z, 1.5, 0.05, 0.05, { tint: 0.2 }); if (name === 1) { b.lathe('gold', x - s * 1.4, STREET_Y + 2.7, z, [[0.02, 0], [0.16, 0.06], [0.1, 0.3], [0.02, 0.42]], 1, 1, { tint: 0.6 }); } else b.cylinder('paper', x - s * 1.4, STREET_Y + 2.75, z - 0.25, 0.22, 0.5, { rx: Math.PI / 2, tint: 0.8 }); }
  for (let z = 6; z < 66; z += 5) for (const s of [-1, 1]) niches(b, UX + s * 6, s, STREET_Y + 8.4, z, 4);
  b.finish('under-fronts', true);
  for (let z = 9; z < 64; z += 9) { hanging(b, UX + (z % 2 ? 1.2 : -1.2), STREET_Y + 4.3, z, roof); for (const s of [-1, 1]) b.beam('masonry', [UX + s * 6, STREET_Y + 13, z + 3], [UX, roof + 0.1, z + 3], 0.7, { tint: old(0.4) }); }
  b.box('masonry', UX, STREET_Y - 0.1, 34, 0.5, 0.112, 60, { tint: 0.32, tile: 2 });
  for (const [x, z] of [[-4.6, 15], [-4.9, 15.9], [4.7, 22.6], [4.9, 51]]) barrel(b, UX + x, z, STREET_Y); crate(b, UX + 4.6, 31.5, 0.7, STREET_Y); crate(b, UX - 4.8, 45, 0.8, STREET_Y); b.setFrame(0, STREET_Y, 0); bench(b, UX + 5, 57.8, 1.8, Math.PI / 2); bench(b, UX - 5, 34.8, 1.8, Math.PI / 2); b.setFrame(0, 0, 0);
  // Washing, still on its line: it is quite dry.
  b.beam('wood', [UX - 6, STREET_Y + 5.2, 27.4], [UX + 6, STREET_Y + 5, 27.4], 0.02); for (let i = 0; i < 5; i++) b.box('cloth', UX - 3.6 + i * 1.7, STREET_Y + 4, 27.4, 0.75, 1.1, 0.03, { tint: [0.5 - i * 0.05, 0.43, 0.33], rough: 0.04 });
  b.finish('under-street', true);
}

function court(b: Builder): void {
  const y = STREET_Y; hanging(b, UX + 13, y + 3.4, 54, top(openPlace('alley')), 0.4); hanging(b, UX + 27, y + 4.2, 55, top(openPlace('court')));
  // A garden with nothing in it, and a well that still has.
  b.lathe('masonry', UX + 27, y, 55, [[1.1, 0], [1.1, 0.8], [0.8, 0.8], [0.8, 0.1]], 1, 1, { tint: old(0.9) }); b.cylinder('black', UX + 27, y + 0.3, 55, 1.6, 0.05); b.blocker(UX + 27, y, 55, 2, 0.9, 2);
  for (const [x, z] of [[22.5, 50], [31.5, 50], [31.5, 60]]) { b.box('dirt', UX + x, y - 0.1, z, 2.6, 0.24, 3.4, { tint: 0.4 }); for (let i = 0; i < 5; i++) { const tx = UX + x + b.between(-0.9, 0.9), tz = z + b.between(-1.3, 1.3); b.beam('wood', [tx, y, tz], [tx + b.between(-0.3, 0.3), y + b.between(0.5, 1.4), tz + b.between(-0.3, 0.3)], 0.04, { tint: 0.5 }); } }
  for (let z = 48; z < 64; z += 4.5) niches(b, UX + 34, 1, y + 3.5, z, 6); chest(b, UX + 33, y, 47.2, 0); crate(b, UX + 31.6, 47, 0.8, y, 0.2); crate(b, UX + 31.5, 47.1, 0.6, y + 0.8, 0.6); b.finish('under-court', true);
}

function houses(b: Builder): void {
  // The lamplighter's: ladders, wicks, jars, and a bed that is too short for a grown man.
  const y = STREET_Y; b.setFrame(0, y, 0);
  table(b, UX - 14.5, 20.2, 2.4, 0.9); for (let i = 0; i < 6; i++) b.lathe('gold', UX - 15.4 + i * 0.36, 0.79, 20.2, [[0.05, 0], [0.09, 0.05], [0.05, 0.16], [0.02, 0.2]], 1, 1, { tint: 0.5 }); bed(b, UX - 15.8, 25.6); chest(b, UX - 9, 0, 27.3, Math.PI);
  for (const s of [-0.25, 0.25]) b.beam('wood', [UX - 12 + s, 0, 26.8], [UX - 12 + s, 3.2, 27.8], 0.07, { tint: 0.5 }); for (let i = 0; i < 7; i++) b.box('wood', UX - 12, 0.35 + i * 0.42, 26.92 + i * 0.13, 0.5, 0.05, 0.05, { tint: 0.5 });
  for (let i = 0; i < 3; i++) barrel(b, UX - 8.1, 19 + i * 0.75); b.setFrame(0, 0, 0); hanging(b, UX - 12, y + 2.4, 23, y + 3.6, 0.35);
  // The house of rolls: every name the city ever had, in pigeon-holes, floor to roof.
  b.setFrame(0, y, 0); for (const z of [33.2, 42.8]) for (const x of [9.6, 13.4]) rolls(b, UX + x, z, 3.2, 0); rolls(b, UX + 17.4, 38, 0.6, Math.PI / 2); table(b, UX + 13, 38, 2.6, 1.1); b.box('paper', UX + 12.8, 0.8, 38, 1.4, 0.03, 0.7, { tint: 0.85 }); bench(b, UX + 13, 36.9, 1.8); chest(b, UX + 16.8, 0, 34.3, -Math.PI / 2); b.setFrame(0, 0, 0); hanging(b, UX + 12.5, y + 2.7, 38.4, y + 4.4, 0.4);
  b.finish('under-houses', true);
}
export function rolls(b: Builder, x: number, z: number, w: number, ry: number): void {
  const s = Math.sin(ry), c = Math.cos(ry); b.box('wood', x, 0, z, w, 3.4, 0.6, { ry, tint: 0.4 }); b.blocker(x, 0, z, w, 3.4, 0.6, ry);
  for (let i = 0; i < w * 4; i++) for (let r = 0; r < 7; r++) for (const face of [-1, 1]) { if (b.random() < 0.25) continue; const o = -w / 2 + 0.15 + i * 0.25, f = face * 0.31; b.cylinder('paper', x + o * c + f * s, 0.3 + r * 0.44, z - o * s + f * c, 0.17, 0.03, { rx: ry ? 0 : Math.PI / 2, rz: ry ? Math.PI / 2 : 0, sides: 8, tint: b.between(0.45, 0.85) }); }
}

function square(b: Builder): UnderCityParts['lamps'] {
  const y = STREET_Y, p = openPlace('square');
  b.lathe('masonry', BASIN.x, y, BASIN.z, [[BASIN.radius, 0], [BASIN.radius, 0.55], [BASIN.radius - 0.35, 0.55], [BASIN.radius - 0.35, 0.08], [0.01, 0.08]], 1, 1, { tint: old(0.95) }); b.blocker(BASIN.x, y, BASIN.z, BASIN.radius * 1.75, 0.6, BASIN.radius * 1.75);
  // A man in a long coat holding a child by each hand. Somebody has taken the faces off, carefully.
  b.solid('masonry', BASIN.x, y, BASIN.z, 1.5, 1.1, 1.1, { tint: old(1) }); figure(b, BASIN.x, y + 1.1, BASIN.z, 1.35); figure(b, BASIN.x - 0.62, y + 1.1, BASIN.z - 0.05, 0.72); figure(b, BASIN.x + 0.62, y + 1.1, BASIN.z - 0.05, 0.72); for (const s of [-1, 1]) b.beam('masonry', [BASIN.x + s * 0.34, y + 2.5, BASIN.z], [BASIN.x + s * 0.55, y + 1.85, BASIN.z - 0.05], 0.13, { tint: old(1) });
  const lamps = LAMPS.map(({ x, z }) => {
    b.lathe('masonry', x, y, z, [[0.5, 0], [0.5, 0.25], [0.28, 0.4], [0.22, 1.6], [0.34, 1.75]], 1, 1, { tint: old(0.95) }); b.lathe('gold', x, y + 1.75, z, [[0.05, 0], [0.38, 0.1], [0.44, 0.24], [0.4, 0.25], [0.1, 0.12]], 1, 1, { tint: 0.5 }); b.blocker(x, y, z, 0.8, 2, 0.8);
    const a = Math.atan2(x - BASIN.x, z - BASIN.z); b.cylinder('metal', x + Math.sin(a) * 0.32, y + 1.1, z + Math.cos(a) * 0.32, 0.28, 0.06, { rx: Math.PI / 2, ry: a, tint: 0.35 }); b.box('metal', BASIN.x + Math.sin(a) * 5.7, y, BASIN.z + Math.cos(a) * 5.7, 0.09, 0.05, 5.4, { ry: a, tint: 0.25 });
    const f = b.flame(x, y + 1.9, z, 0.95); if (f.light) { f.light.range = 21; f.light.intensity *= 2; } return { flame: f.mesh, light: f.light };
  });
  for (let i = 0; i < 5; i++) { const q = LAMPS[i], r = LAMPS[(i + 1) % 5]; b.beam('metal', [q.x, y + 0.05, q.z], [r.x, y + 0.05, r.z], 0.09, { tint: 0.25 }); }
  // Fronts and niches round the edge, and the great gate in the north wall.
  for (const s of [-1, 1]) for (const z of [69.5, 74.5, 87, 93]) { b.solid('masonry', UX + s * 21.8, y, z, 0.6, 7.4, 0.7, { tint: old(0.9), tile: 2 }); b.beam('masonry', [UX + s * 21.8, y + 7.3, z], [UX + s * 14, top(p), z], 0.7, { tint: old(0.4) }); }
  for (const s of [-1, 1]) { for (let z = 70; z < 98; z += 5) niches(b, UX + s * 22, s, y + 8.6, z, 4); for (const x of [8, 13, 18]) { b.solid('masonry', UX + s * x, y, 97.7, 0.8, 8, 0.7, { tint: old(0.9), tile: 2 }); b.box('black', UX + s * (x - 2.4), y + 1.4, 97.98, 1.3, 2.6, 0.06); } }
  for (const s of [-1, 1]) b.solid('masonry', UX + s * 3, y, 97.5, 1.4, 6, 1.1, { tint: old(1), tile: 2 }); b.box('masonry', UX, y + 4.6, 97.6, 7.6, 1.6, 0.9, { tint: old(1), tile: 2 }); b.cylinder('gold', UX - 1.2, y + 5.4, 97.14, 0.8, 0.06, { rx: Math.PI / 2, tint: 0.7 }); b.cylinder('metal', UX + 1.2, y + 5.4, 97.14, 0.8, 0.06, { rx: Math.PI / 2, tint: 0.9 }); b.cylinder('black', UX + 1.36, y + 5.46, 97.11, 0.62, 0.06, { rx: Math.PI / 2 });
  // Two doorframes: the children's, and the chapel's.
  for (const [s, z] of [[-1, 82], [1, 81]]) { const x = UX + s * 21.85; b.box('masonry', x, y + 2.9, z, 0.4, 0.35, 3, { tint: old(1) }); for (const k of [-1, 1]) b.solid('masonry', x, y, z + k * 1.25, 0.4, 2.9, 0.35, { tint: old(1) }); }
  b.setFrame(0, y, 0); bench(b, UX - 14, 72, 2.4); bench(b, UX + 14, 92, 2.4); b.setFrame(0, 0, 0); hanging(b, UX + 14, y + 4.4, 76, top(p)); hanging(b, UX - 14, y + 4.4, 90, top(p)); b.finish('under-square', true); return lamps;
}
function figure(b: Builder, x: number, y: number, z: number, h: number): void {
  b.lathe('masonry', x, y, z, [[0.24 * h, 0], [0.2 * h, 0.7 * h], [0.23 * h, 1.05 * h], [0.1 * h, 1.18 * h]], 1, 1, { tint: old(1.05) }); b.ball('masonry', x, y + 1.14 * h, z, 0.24 * h, 0.3 * h, 0.25 * h, { tint: old(1.1) }); b.box('masonry', x, y + 1.18 * h, z - 0.12 * h, 0.18 * h, 0.22 * h, 0.05 * h, { tint: old(0.7) });
}

/** One room, two beds, and a line down the middle of the floor in chalk. */
function childrensHouse(b: Builder, scene: Scene, materials: Materials, root: TransformNode): UnderCityParts['toys'] {
  const y = STREET_Y, p = openPlace('children_house'); b.setFrame(0, y, 0);
  for (const [child, at] of Object.entries(BEDS)) {
    const sun = child === 'sun'; b.box('wood', at.x, 0.2, at.z, 2, 0.16, 1.1, { tint: 0.5 }); b.box('cloth', at.x, 0.36, at.z, 1.9, 0.14, 1, { tint: sun ? [0.62, 0.4, 0.12] : [0.2, 0.17, 0.36], rough: 0.03 }); b.box('wood', at.x - 1, 0, at.z, 0.09, 1.1, 1.15, { tint: 0.45 }); b.cylinder(sun ? 'gold' : 'metal', at.x - 0.94, 0.78, at.z, 0.34, 0.03, { rz: Math.PI / 2, tint: sun ? 1 : 1.3 }); if (!sun) b.cylinder('wood', at.x - 0.92, 0.82, at.z + 0.08, 0.27, 0.03, { rz: Math.PI / 2, tint: 0.45 }); b.blocker(at.x, 0, at.z, 2, 0.55, 1.1);
  }
  for (let i = 0; i < 26; i++) b.box('paper', p.minX + 1 + i * 0.6, 0.004, 82 + Math.sin(i) * 0.05, 0.4, 0.006, 0.05, { tint: 0.9 });
  b.box('planks', UX - 31, 0.66, 82, 0.6, 0.06, 8.6, { tint: 0.65 }); for (const z of [78.2, 82, 85.8]) b.box('wood', UX - 31, 0, z, 0.5, 0.66, 0.08, { tint: 0.5 }); b.blocker(UX - 31, 0, 82, 0.6, 0.72, 8.6);
  // Marks on the doorpost, where two children were measured every year until they were seventeen.
  for (let i = 0; i < 14; i++) for (const s of [0, 1]) b.box('charred', p.maxX - 0.02, 0.8 + i * 0.065 + s * 0.02, 84 + s * 0.35, 0.03, 0.012, 0.24);
  b.box('masonry', UX - 32, 0, 90.4, 2.4, 1.3, 0.9, { tint: old(0.8) }); b.box('black', UX - 32, 0.1, 89.93, 1.3, 0.85, 0.05); b.blocker(UX - 32, 0, 90.4, 2.4, 1.3, 0.9); table(b, UX - 26, 88.6, 1.6, 1); bench(b, UX - 26, 87.7, 1.4); chest(b, UX - 24.2, 0, 74, Math.PI / 2); b.setFrame(0, 0, 0);
  hanging(b, UX - 31, y + 3, 80, y + 4.4, 0.4); hanging(b, UX - 38, y + 2.9, 82, y + 4.4, 0.35); b.finish('under-children', true);
  return TOYS_AT.map((at, i) => {
    const node = new TransformNode(`toy-${i}`, scene), t = new Builder(scene, materials, b.collision, b.atmosphere, node); node.parent = root;
    if (i === 0) { t.lathe('gold', 0, 0, 0, [[0.07, 0], [0.1, 0.05], [0.09, 0.18], [0.03, 0.24]], 1, 1, { tint: 0.7 }); t.box('metal', 0, 0.24, 0, 0.02, 0.09, 0.02); }
    if (i === 1) for (const s of [-0.08, 0.08]) { t.box('leather', s, 0, 0.03, 0.09, 0.07, 0.2, { tint: 0.5 }); t.cylinder('leather', s, 0.04, -0.03, 0.09, 0.16, { tint: 0.5 }); }
    if (i === 2) { t.lathe('plaster', 0, 0, 0, [[0.001, 0], [0.1, 0], [0.11, 0.18], [0.08, 0.22]], 1, 1, { tint: [0.45, 0.6, 0.55] }); t.cylinder('wood', 0, 0.22, 0, 0.17, 0.03, { tint: 0.6 }); }
    if (i === 3) { t.ball('cloth', 0, 0, 0, 0.17, 0.26, 0.15, { tint: [0.55, 0.47, 0.38] }); t.ball('cloth', 0, 0.22, 0, 0.13, 0.13, 0.13, { tint: [0.58, 0.5, 0.4] }); for (const s of [-1, 1]) t.beam('cloth', [s * 0.03, 0.32, 0], [s * 0.07, 0.5, -0.02], 0.04, { tint: [0.55, 0.47, 0.38] }); }
    t.build(`toy-${i}`, scene, materials, node, false);
    return { node, put(spot: Spot) { const bedAt = spot === 'shelf' ? null : BEDS[spot]; node.position.set(bedAt ? bedAt.x - 0.4 + (i % 2) * 0.7 : at.x, y + (bedAt ? 0.51 : 0.72), bedAt ? bedAt.z - 0.2 + (i >> 1) * 0.4 : at.z); } };
  });
}

function chapel(b: Builder): void {
  const y = STREET_Y, p = openPlace('nan_house'), roof = top(p); b.setFrame(0, y, 0);
  for (const z of [75, 81, 87]) for (const s of [-1, 1]) { const x = UX + 31.5 + s * 4.6; b.lathe('masonry', x, 0, z, [[0.5, 0], [0.5, 0.25], [0.32, 0.4], [0.3, 5], [0.55, 5.5], [0.55, 6.5]], 1, 1, { tint: old(0.95) }); b.blocker(x, 0, z, 0.8, 6, 0.8); }
  // She has lived here since. There is a hearth where the altar was, a cradle for two, and a chair on each side of the fire.
  b.solid('masonry', UX + 37.6, 0, 81, 1.6, 1, 3.6, { tint: old(0.9) }); b.box('cloth', UX + 29, 0.01, 81, 4, 0.02, 3, { tint: [0.28, 0.1, 0.08], rough: 0.01 }); bench(b, UX + 34.6, 84, 2, 0); bed(b, UX + 38, 89.6); bed(b, UX + 35.4, 89.6); table(b, UX + 27, 89.6, 2.2, 1); chest(b, UX + 24.2, 0, 73.4, Math.PI / 2);
  b.box('wood', UX + 34.8, 0.18, 77.8, 1.5, 0.12, 0.9, { tint: 0.5 }); for (const s of [-1, 1]) { b.box('wood', UX + 34.8, 0.2, 77.8 + s * 0.42, 1.5, 0.42, 0.06, { tint: 0.5, rx: s * 0.15 }); b.box('wood', UX + 34.8 + s * 0.74, 0.2, 77.8, 0.06, 0.6, 0.9, { tint: 0.5 }); } b.blocker(UX + 34.8, 0, 77.8, 1.5, 0.6, 0.9);
  b.setFrame(0, 0, 0); brazier(b, UX + 35.4, 81, y, 1); for (const z of [73, 89]) hanging(b, UX + 30, y + 3.2, z, roof, 0.4); b.finish('under-chapel', true);
}

function hallsBelow(b: Builder): void {
  const y = HALLS_Y;
  for (const [x, z] of [[-3.4, 101], [3.4, 108]]) b.atmosphere.addLight(UX + x, underHeight(z) + 2.2, z, OIL, 6, 10);
  // The servants' hall. They lay down here in rows, by household, when the city was told that nobody need ever leave.
  const s = openPlace('servants'); for (const side of [-1, 1]) { for (let z = 114.6; z < 126; z += 2.4) niches(b, UX + side * 12, side, y + 0.5, z, 4); for (const z of [116.5, 123.5]) { b.solid('ancient', UX + side * 6.5, y, z, 1, 6, 1, { tint: 1 }); } hanging(b, UX + side * 4, y + 3, 120, top(s), 0.4); }
  const g = openPlace('guard_hall'); for (const side of [-1, 1]) for (const z of [134, 140, 148, 154]) { b.lathe('ancient', UX + side * 12.6, y, z, [[0.9, 0], [0.9, 0.4], [0.6, 0.7], [0.55, 9.4], [1, 10.4], [1, 11]], 1, 1, { tint: 1.1 }); b.blocker(UX + side * 12.6, y, z, 1.3, 11, 1.3); b.box('cloth', UX + side * 16.9, y + 3, z + 3, 0.06, 6, 1.8, { tint: [0.32, 0.03, 0.04], rough: 0.04 }); }
  for (const side of [-1, 1]) for (const z of [132, 156]) brazier(b, UX + side * 9, z, y, 1.1); b.cylinder('gold', UX, y - 0.01, 144, 7, 0.02, { sides: 40, tint: 0.25 }); b.cylinder('flagstone', UX, y - 0.005, 144, 6.6, 0.02, { sides: 40, tint: old(0.5) }); void g;
  b.finish('under-halls', true);
}

/** The door. It has no handle, no lock and no keyhole, because it was never meant to be a door that anyone came through. */
function theDoor(b: Builder, scene: Scene, materials: Materials, root: TransformNode): { leaves: Movable[]; gap: UnderCityParts['gap'] } {
  const y = HALLS_Y, { x, z, width: w, high } = THE_DOOR, p = openPlace('door_hall');
  for (const s of [-1, 1]) { b.solid('ancient', x + s * (w / 2 + 1.1), y, z + 0.1, 2.2, high + 2, 1.6, { tint: 1.5, tile: 3 }); for (const pz of [170, 178, 186]) { b.lathe('ancient', x + s * 14, y, pz, [[1.3, 0], [1.3, 0.5], [0.9, 0.9], [0.8, 16], [1.5, 18]], 1, 1, { tint: 1 }); b.blocker(x + s * 14, y, pz, 1.9, 18, 1.9); } for (let nz = 168; nz < 193; nz += 4) niches(b, x + s * 20, s, y + 1, nz, 12); }
  b.box('ancient', x, y + high, z + 0.1, w + 4.4, 2, 1.6, { tint: 1.5, tile: 3 }); b.box('flagstone', x, y - 0.05, z - 2.6, w + 4, 0.2, 4.4, { tint: old(0.75) }); b.solid('black', x, y, z + 0.75, w, high, 0.3);
  // Two hollows in the floor before it, side by side, each the size of someone kneeling.
  for (const s of [-1, 1]) b.cylinder('black', x + s * 1.1, y + 0.145, z - 3, 0.9, 0.01, { sides: 20 }); for (const s of [-1, 1]) for (const pz of [167.5, 183]) brazier(b, x + s * 8, pz, y, 1.1); void p; b.finish('under-door-hall', true);
  const leaves = [-1, 1].map((s) => {
    const m = new Movable(scene, root, 'door_ajar', new Vector3(s * 0.11, 0, 0), 2.6), l = new Builder(scene, materials, b.collision, b.atmosphere, m.node); const cx = x + s * w / 4;
    l.box('ancient', cx, y, z, w / 2, high, 0.5, { tint: [1.15, 0.78, 0.45], tile: 3 }); for (let i = 0; i < 5; i++) l.box('metal', cx, y + 0.5 + i * 2.6, z - 0.28, w / 2 - 0.2, 0.3, 0.08, { tint: [0.55, 0.42, 0.24] }); l.box('metal', x + s * 0.12, y, z - 0.28, 0.18, high, 0.1, { tint: [0.55, 0.42, 0.24] });
    // On one leaf a sun, on the other a moon, and below each a figure with its back to the room, pushing.
    l.cylinder(s < 0 ? 'gold' : 'metal', cx, y + 8.2, z - 0.26, 1.7, 0.1, { rx: Math.PI / 2, sides: 32, tint: s < 0 ? 0.8 : 1.4 }); if (s > 0) l.cylinder('metal', cx + 0.3, y + 8.35, z - 0.31, 1.3, 0.1, { rx: Math.PI / 2, sides: 32, tint: [0.3, 0.24, 0.2] }); else for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; l.box('gold', cx + Math.cos(a) * 1.15, y + 8.2 + Math.sin(a) * 1.15 - 0.2, z - 0.26, 0.09, 0.4, 0.06, { rz: a - Math.PI / 2, tint: 0.8 }); }
    l.lathe('gold', cx, y + 3.4, z - 0.24, [[0.4, 0], [0.3, 1.1], [0.36, 1.7], [0.14, 1.9]], 1, 0.4, { tint: 0.45 }); l.ball('gold', cx, y + 5.25, z - 0.26, 0.4, 0.48, 0.2, { tint: 0.45 }); for (const a of [-1, 1]) l.beam('gold', [cx + a * 0.33, y + 4.95, z - 0.26], [cx + a * 0.5, y + 6, z - 0.26], 0.14, { tint: 0.45 });
    l.build(`door-leaf-${s}`, scene, materials, m.node, false); return m;
  });
  b.blocker(x, y, z, w, high, 0.5);
  const node = new TransformNode('door-gap', scene), g = new Builder(scene, materials, b.collision, b.atmosphere, node); node.parent = root; g.box('gold', x, y, z + 0.35, 0.22, high - 0.1, 0.04, { tint: [0.6, 0.4, 2.2] }); g.finish('door-gap', false); node.setEnabled(false);
  const light = b.atmosphere.addLight(x, y + 2.5, z - 1.4, COLD, 16, 20); light.enabled = false; for (const s of [-1, 1]) b.atmosphere.addLight(x + s * 5, y + 5, z - 5.5, OIL, 11, 24);
  return { leaves, gap: { node, light } };
}

/** Doors that the story opens: the children's door, once every lamp burns, and the north gate, once the letter is answered. */
function doors(b: Builder, scene: Scene, materials: Materials, root: TransformNode): Movable[] {
  const y = STREET_Y;
  const child = new Movable(scene, root, 'lamps_done', new Vector3(0, -3, 0), 3), c = new Builder(scene, materials, b.collision, b.atmosphere, child.node); c.box('masonry', UX - 22.5, y, 82, 0.5, 2.7, 2, { tint: old(0.8), tile: 2 }); c.cylinder('gold', UX - 22.23, y + 1.7, 81.6, 0.4, 0.05, { rz: Math.PI / 2, tint: 0.8 }); c.cylinder('metal', UX - 22.23, y + 1.7, 82.4, 0.4, 0.05, { rz: Math.PI / 2, tint: 1.3 }); c.build('children-door', scene, materials, child.node, false); child.closed.push(b.collision.addBox(UX - 22.5, 82, 0.5, 2, 0, y, y + 2.7));
  const gate = new Movable(scene, root, 'u_gate', new Vector3(0, 3.9, 0), 4), g = new Builder(scene, materials, b.collision, b.atmosphere, gate.node); for (let i = 0; i < 9; i++) g.box('metal', UX - 2 + i * 0.5, y, 98.4, 0.12, 4, 0.12, { tint: 0.3 }); for (let i = 0; i < 5; i++) g.box('metal', UX, y + 0.4 + i * 0.8, 98.4, 4.4, 0.1, 0.09, { tint: 0.3 }); g.build('under-gate', scene, materials, gate.node, false); gate.closed.push(b.collision.addBox(UX, 98.4, 4.4, 0.4, 0, y, y + 4));
  return [child, gate];
}
