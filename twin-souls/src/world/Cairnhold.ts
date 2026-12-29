/**
 * Cairnhold inside its inner door: the ward, the walks along its walls, and its towers. The plan is in CairnholdShape.ts and
 * the story in data/cairnhold.ts.
 *
 * PLACEHOLDER MODELS: simple shapes joined together by code, like the rest of the game.
 */
import { TransformNode, Vector3, type Scene } from '@babylonjs/core';
import type { Atmosphere } from './Atmosphere';
import { Builder } from './Builder';
import { CAIRNHOLD as C, INNER_DOOR, STAIR, WARD, type Block } from './CairnholdShape';
import type { CollisionWorld } from './CollisionWorld';
import type { Materials } from './Materials';
import { Movable } from './Movable';
import { GALLERY } from './VaultShape';
import { barrel, bed, bench, brazier, crate, rubble, table, torch } from './Props';

type Rgb = [number, number, number];
const COLD: Rgb = [0.62, 0.68, 0.78], SNOW: Rgb = [0.62, 0.67, 0.75];
const cold = (k: number): Rgb => [COLD[0] * k, COLD[1] * k, COLD[2] * k];
const WOOL: Rgb = [0.2, 0.22, 0.27];

export function buildCairnhold(scene: Scene, materials: Materials, collision: CollisionWorld, atmosphere: Atmosphere, root: TransformNode): Movable[] {
  const b = new Builder(scene, materials, collision, atmosphere, root);
  walls(b); towers(b); keep(b); ward(b); heights(b);
  const things = new Things(scene, materials, collision, atmosphere, root);
  return [innerDoor(things), ...finds(things)];
}

/** A solid block of masonry, from below the ground to its top. */
function mass(b: Builder, p: Block, tint = 1.05): void {
  b.solid('masonry', (p.minX + p.maxX) / 2, WARD.y - 2, (p.minZ + p.maxZ) / 2, p.maxX - p.minX, p.top - WARD.y + 2, p.maxZ - p.minZ, { tint: cold(tint), ground: 0.25, tile: 3 });
  b.box('flagstone', (p.minX + p.maxX) / 2, p.top - 0.02, (p.minZ + p.maxZ) / 2, p.maxX - p.minX - 0.1, 0.03, p.maxZ - p.minZ - 0.1, { tint: cold(1.05), tile: 2.4 });
}
/** Battlements along an outer edge. The blocker is taller than Kael can jump, so nobody leaves the fortress over the side. */
function parapet(b: Builder, x0: number, z0: number, x1: number, z1: number, y: number): void {
  const along = Math.hypot(x1 - x0, z1 - z0), flat = x0 !== x1, n = Math.floor(along / 1.7);
  const place = (t: number, length: number, high: number) => b.box('masonry', x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t, flat ? length : 0.5, high, flat ? 0.5 : length, { tint: cold(1.12), rough: 0.03, tile: 2 });
  place(0.5, along, 0.62); for (let i = 0; i < n; i++) place((i + 0.5) / n, 0.95, b.between(1.05, 1.5));
  b.box('snow', (x0 + x1) / 2, y + 0.62, (z0 + z1) / 2, flat ? along : 0.4, 0.07, flat ? 0.4 : along, { tint: SNOW, rough: 0.03 });
  b.blocker((x0 + x1) / 2, y, (z0 + z1) / 2, flat ? along : 0.5, 1.9, flat ? 0.5 : along);
}
/** Snow left in patches where nobody walks. */
function snow(b: Builder, x: number, y: number, z: number, wide: number, deep: number): void { b.ball('snow', x, y - 0.05, z, wide, 0.26, deep, { tint: SNOW, rough: 0.04 }); }

function walls(b: Builder): void {
  b.random = (() => { let n = 7; return () => { n = (n * 16807) % 2147483647; return n / 2147483647; }; })();
  // The south wall stands in two halves with the door between them, and a floor joins them overhead.
  const s = C.southWall, { x: dx, half } = INNER_DOOR;
  mass(b, { ...s, maxX: dx - half }); mass(b, { ...s, minX: dx + half });
  b.solid('masonry', dx, WARD.y + 4, (s.minZ + s.maxZ) / 2, half * 2, 1, 4, { tint: cold(1.05), tile: 3 }); b.box('flagstone', dx, s.top - 0.02, 84, half * 2, 0.03, 3.9, { tint: cold(1.05) });
  for (const z of [s.minZ - 0.06, s.maxZ + 0.06]) { b.box('ancient', dx, WARD.y + 3.95, z, 4.7, 0.42, 0.3, { tint: 1.9 }); for (const k of [-1, 1]) b.box('ancient', dx + k * 2.1, WARD.y - 0.1, z, 0.42, 4.1, 0.3, { tint: 1.9 }); }
  b.box('flagstone', dx, WARD.y - 0.26, 84, 4, 0.3, 5, { tint: cold(1.1) });
  parapet(b, s.minX, s.minZ + 0.25, s.maxX, s.minZ + 0.25, s.top);
  mass(b, C.westWall); parapet(b, 976.25, 82, 976.25, 122, 59);
  mass(b, C.bastion, 1); parapet(b, 972.25, 122, 972.25, 136, 59); parapet(b, 972, 135.75, 988, 135.75, 59); parapet(b, 972, 122.25, 976, 122.25, 59);
  mass(b, C.eastWall); parapet(b, 1025.75, 82, 1025.75, 104, 59);
  // Where the east wall fell: a slope of its own stones, and an outer face that still stands.
  for (const [x, z, r] of [[1024.5, 106, 1.5], [1023.6, 108.4, 1.2], [1024.5, 120, 1.4]] as const) { b.setFrame(0, WARD.y, 0); rubble(b, x, z, r, 1); b.setFrame(0, 0, 0); }
  for (const [z0, z1, h] of [[104, 110, 3.4], [118, 122, 3]] as const) { b.solid('masonry', 1027, WARD.y - 1, (z0 + z1) / 2, 1.6, h + 1, z1 - z0, { tint: cold(1), rough: 0.05, slope: 0.4, tile: 3 }); b.blocker(1027, WARD.y, (z0 + z1) / 2, 1.6, 12, z1 - z0); }
  // The north side of the ward, on either side of the hall.
  for (const [x0, x1, z] of [[1012, 1022, 134]] as const) b.solid('masonry', (x0 + x1) / 2, WARD.y - 1, z + 1, x1 - x0, 9, 2, { tint: cold(0.98), ground: 0.25, tile: 3 });
  // The frame of the way down, older than the wall that was built around it.
  b.box('black', 1017, WARD.y, 133.96, 2.4, 3, 0.1); for (const k of [-1, 1]) b.box('ancient', 1017 + k * 1.45, WARD.y, 133.8, 0.5, 3.4, 0.5, { tint: cold(1.7) }); b.box('ancient', 1017, WARD.y + 3, 133.8, 3.6, 0.6, 0.55, { tint: cold(1.7) });
  b.finish('cairnhold-walls', true);

  // The stair. Every step can be seen, and a smooth slope over them keeps the walk even.
  const { minX, maxX, from, to, landing } = STAIR, steps = 20, rise = (WARD.walk - WARD.y) / steps, deep = (to - from) / steps;
  for (let i = 0; i < steps; i++) { const z = from + (i + 0.5) * deep; b.box('masonry', (minX + maxX) / 2, WARD.y, z, maxX - minX, rise * (i + 1), deep, { tint: cold(1.2), tile: 1.6 }); if (i > 0) b.blocker((minX + maxX) / 2, WARD.y, z, maxX - minX, rise * i, deep); }
  b.collision.addFloor(minX, maxX, from, to, WARD.y, WARD.walk, 'z');
  b.solid('masonry', (minX + maxX) / 2, WARD.y, (to + landing) / 2, maxX - minX, WARD.walk - WARD.y, landing - to, { tint: cold(1.15), tile: 2 });
  b.finish('cairnhold-stair', true);
}

function towers(b: Builder): void {
  for (const p of [C.eastTower, C.shelf, C.highTower, C.westTwin, C.eastTwin, C.granary]) mass(b, p, p === C.granary ? 0.85 : 1.02);
  const slit = (x: number, y: number, z: number, across: boolean) => b.box('black', x, y, z, across ? 0.2 : 0.05, 1.1, across ? 0.05 : 0.2);
  // Outer edges only: a side that Kael may bridge to, or climb, stays open.
  const { eastTower: e, highTower: h, westTwin: w, eastTwin: t, granary: g } = C;
  parapet(b, e.maxX - 0.25, e.minZ, e.maxX - 0.25, e.maxZ, e.top); parapet(b, C.shelf.maxX - 0.25, 122, C.shelf.maxX - 0.25, 126, C.shelf.top);
  parapet(b, h.maxX - 0.25, h.minZ, h.maxX - 0.25, h.maxZ, h.top); parapet(b, h.minX, h.maxZ - 0.25, h.maxX, h.maxZ - 0.25, h.top); parapet(b, h.minX + 0.25, h.minZ, h.minX + 0.25, h.maxZ, h.top);
  for (const p of [w, t]) { parapet(b, p.minX, p.maxZ - 0.25, p.maxX, p.maxZ - 0.25, p.top); parapet(b, p.minX + 2, p.minZ + 0.25, p.maxX, p.minZ + 0.25, p.top); slit((p.minX + p.maxX) / 2, 57, p.minZ - 0.03, true); slit((p.minX + p.maxX) / 2, 61, p.minZ - 0.03, true); }
  for (const y of [56, 62.5, 66]) slit(h.minX - 0.03, y, 130, false); slit(e.minX - 0.03, 57, 114, false);
  // Stubs of the stairs that used to climb the towers, sheared off flush with the wall.
  for (const [x, y, z] of [[1021.8, 56.2, 111.5], [1021.8, 57, 113], [987.8, 60.4, 134], [987.8, 61.4, 133], [1012.2, 56.5, 134], [1012.2, 57.6, 133]]) b.box('masonry', x, y, z, 0.5, 0.2, 0.9, { tint: cold(1.3), rough: 0.05 });
  // The granary: a door bricked up from outside, and what is left of its roof.
  b.box('ancient', 1018, WARD.y, g.minZ - 0.05, 2.2, 2.1, 0.12, { tint: 1.5 }); b.box('masonry', 1018, WARD.y, g.minZ - 0.1, 1.8, 1.9, 0.12, { tint: cold(1.6), rough: 0.03, tile: 1 });
  for (const x of [1014.6, 1018, 1021.4]) { b.beam('charred', [x, g.top, g.maxZ - 0.3], [x, g.top + 2.9, g.maxZ - 0.3], 0.18); b.beam('charred', [x, g.top + 2.9, g.maxZ - 0.3], [x + 0.2, g.top + 1.5, g.minZ + 2.6], 0.14); }
  b.solid('masonry', 1018, g.top, g.maxZ - 0.15, 8, 1.6, 0.3, { tint: cold(0.9), rough: 0.04, slope: 0.5 });
  b.finish('cairnhold-towers', true);
}

/** The hall front between the twins, and the keep behind it. Closed until the next part of the chapter. */
function keep(b: Builder): void {
  b.solid('masonry', 1000, WARD.y - 1, 134.5, 8, 14, 3, { tint: cold(0.92), ground: 0.25, tile: 3 }); b.solid('masonry', 1000, WARD.y - 1, 146, 44, 8.6, 20, { tint: cold(0.82), tile: 3.4 });
  // The great tower stands behind, higher than anything else, with a few lamps in its windows.
  b.solid('masonry', 1000, WARD.y - 1, 152, 13, 31, 12, { tint: cold(0.95), tile: 3.4 }); for (const s of [-1, 1]) b.box('masonry', 1000 + s * 6.6, WARD.y - 1, 146.2, 2, 27, 1.6, { tint: cold(1.05), tile: 3 });
  for (let i = 0; i < 7; i++) b.box('masonry', 994.6 + i * 1.8, WARD.y + 30, 146.4, 1.05, b.between(0.9, 1.7), 0.7, { tint: cold(1.05), rough: 0.05 }); b.box('snow', 1000, WARD.y + 30, 152, 12.6, 0.16, 11.6, { tint: SNOW, rough: 0.05 });
  for (const [x, y] of [[997.4, 13], [1002.6, 18.5], [997.4, 24], [1002.6, 11.5]]) { b.box('ancient', x, WARD.y + y - 0.3, 145.95, 1.15, 0.3, 0.3, { tint: 1.8 }); b.box('ancient', x, WARD.y + y + 1.7, 145.95, 1.15, 0.3, 0.3, { tint: 1.8 }); b.box('black', x, WARD.y + y, 145.96, 0.8, 1.7, 0.08); b.flame(x, WARD.y + y + 0.3, 145.8, 0.55, false); }
  for (let x = 979; x < 1022; x += 2.2) b.box('masonry', x, WARD.y + 7.6, 136.4, 1.2, b.between(0.8, 1.6), 0.7, { tint: cold(1), rough: 0.04 }); b.box('snow', 1000, WARD.y + 7.6, 146, 43, 0.14, 19, { tint: SNOW, rough: 0.05 });
  // The hall door, and the King's banner with the crest cut out of it.
  b.box('planks', 1000, WARD.y, 132.94, 3.4, 4.2, 0.12, { tint: 0.42 }); for (const h of [0.7, 2, 3.3]) b.box('metal', 1000, WARD.y + h, 132.86, 3.45, 0.17, 0.06, { tint: 0.3 });
  for (const s of [-1, 1]) b.box('ancient', 1000 + s * 1.95, WARD.y, 132.8, 0.46, 4.4, 0.4, { tint: 1.9 }); b.box('ancient', 1000, WARD.y + 4.3, 132.8, 4.5, 0.55, 0.4, { tint: 1.9 });
  for (const s of [-1, 1]) b.box('cloth', 1000 + s * 2.7, WARD.y + 1.6, 132.9, 1.3, 5.6, 0.05, { tint: [0.2, 0.03, 0.035], rough: 0.05 });
  b.box('flagstone', 1000, WARD.y - 0.2, 130.5, 8, 0.28, 5, { tint: cold(1.15) });
  // The nail where the roll-keeper's ring hangs, high between the towers.
  b.box('metal', 1000, 65.02, 132.94, 0.05, 0.05, 0.16, { tint: 0.5 }); b.box('ancient', 1000, 64.35, 132.97, 0.7, 0.5, 0.08, { tint: 2.1 });
  b.finish('cairnhold-keep', true);
}

/** Life in the ward: the cooking fire, the stores, the bunks. All of it kept in good order by people with no use for it. */
function ward(b: Builder): void {
  b.setFrame(0, WARD.y, 0);
  for (let z = 87; z < 128; z += 2) for (const x of [999.6, 1002.4]) b.box('flagstone', x + b.between(-0.15, 0.15), -0.22, z, 2.6, 0.25, 1.85, { tint: cold(b.between(1, 1.25)), rough: 0.03 });
  // The cooking fire and its empty pot.
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; b.rock('rock', 1001 + Math.cos(a) * 1.15, 0.1, 106 + Math.sin(a) * 1.15, 0.5, 0.4, 0.45, { ry: a, tint: cold(1.3) }); }
  for (let i = 0; i < 6; i++) { const a = i * 1.05; b.beam('charred', [1001 + Math.cos(a) * 0.8, 0.06, 106 + Math.sin(a) * 0.8], [1001, 0.5, 106], 0.13); } b.flame(1001, 0.35, 106, 1.25); b.blocker(1001, 0, 106, 2.2, 1.2, 2.2);
  for (const s of [-1, 1]) b.beam('metal', [1001 + s * 1.35, 0, 106], [1001, 2.2, 106], 0.05, { tint: 0.3 }); b.lathe('metal', 1001, 1.05, 106, [[0.001, 0], [0.3, 0.05], [0.4, 0.28], [0.36, 0.5], [0.4, 0.54], [0.34, 0.5], [0.3, 0.2], [0.001, 0.12]], 1, 1, { tint: 0.2 });
  bench(b, 1001, 109.2, 3, 0); bench(b, 997.4, 106, 3, Math.PI / 2); bench(b, 1004.6, 106, 3, Math.PI / 2);
  // The Quartermaster's stores, under a lean-to against the south wall.
  for (const x of [1008.5, 1013, 1017.5]) b.beam('wood', [x, 0, 91], [x, 2.7, 91], 0.16, { tint: 0.5 }); b.box('planks', 1013, 2.9, 88.4, 10, 0.1, 5.4, { rx: 0.12, tint: 0.45 }); b.box('snow', 1013, 3.02, 88.4, 9.8, 0.12, 5.2, { rx: 0.12, tint: SNOW, rough: 0.04 });
  b.solid('planks', 1013, 0, 90.6, 4.2, 0.95, 0.75, { tint: 0.62 }); b.box('paper', 1012.2, 0.95, 90.6, 0.5, 0.05, 0.36, { ry: 0.2 }); for (let i = 0; i < 4; i++) b.box('metal', 1013.6 + i * 0.22, 0.95, 90.55, 0.12, 0.05 + i * 0.03, 0.12, { tint: 0.6 });
  for (const [y, x0] of [[0.5, 1009.5], [1.2, 1009.5], [1.9, 1009.5]] as const) { b.box('planks', 1013, y, 86.5, 8.4, 0.06, 0.7, { tint: 0.5 }); for (let i = 0; i < 9; i++) if (b.random() < 0.8) b.box(b.random() < 0.5 ? 'wood' : 'leather', x0 + i * 0.86, y + 0.06, 86.5, b.between(0.3, 0.6), b.between(0.2, 0.42), 0.45, { tint: b.between(0.4, 0.9) }); }
  b.blocker(1013, 0, 86.5, 8.4, 2.4, 0.8); barrel(b, 1009, 89.4); barrel(b, 1009.5, 88.4); crate(b, 1017.2, 89, 0.9); crate(b, 1016.6, 88, 0.6); crate(b, 1017.2, 89, 0.55, 0.9);
  // Bunks along the east wall. The blankets have been folded every morning since the pass was sealed.
  for (const z of [96, 98.2, 100.4]) { bed(b, 1020, z, Math.PI / 2); b.box('cloth', 1020.6, 0.48, z, 0.5, 0.12, 0.7, { tint: WOOL }); }
  for (const z of [95, 101.6]) b.beam('wood', [1018.6, 0, z], [1018.6, 2.4, z], 0.14, { tint: 0.5 }); b.box('planks', 1020.2, 2.45, 98.3, 3.8, 0.09, 7.6, { rz: -0.1, tint: 0.45 }); b.box('snow', 1020.2, 2.55, 98.3, 3.7, 0.1, 7.4, { rz: -0.1, tint: SNOW, rough: 0.03 });
  // Ansel's drum, and a rack of spears nobody has let rust.
  b.cylinder('leather', 994.2, 0, 110.4, 0.62, 0.62, { sides: 18, tint: 0.55 }); b.cylinder('paper', 994.2, 0.62, 110.4, 0.6, 0.03, { sides: 18, tint: 0.9 }); for (const y of [0.04, 0.55]) b.cylinder('gold', 994.2, y, 110.4, 0.65, 0.06, { sides: 18, tint: 0.5 }); b.blocker(994.2, 0, 110.4, 0.6, 0.7, 0.6);
  for (const x of [986, 990]) b.beam('wood', [x, 0, 126.6], [x, 1.5, 126.6], 0.1, { tint: 0.5 }); b.beam('wood', [985.8, 1.4, 126.6], [990.2, 1.4, 126.6], 0.08, { tint: 0.5 }); for (let i = 0; i < 7; i++) { b.beam('wood', [986.4 + i * 0.55, 0, 126.1], [986.4 + i * 0.55, 2.4, 126.8], 0.04, { tint: 0.5 }); b.beam('metal', [986.4 + i * 0.55, 2.4, 126.8], [986.4 + i * 0.55, 2.7, 126.88], 0.03, { tint: 0.6 }); } b.blocker(988, 0, 126.5, 4.4, 1.6, 0.8);
  table(b, 989, 97, 2.6, 1.1, 0.1); bench(b, 989, 98.4, 2.4, 0.1); for (let i = 0; i < 5; i++) b.cylinder('metal', 988 + i * 0.5, 0.78, 97 + (i % 2) * 0.3, 0.2, 0.03, { sides: 12, tint: 0.4 });
  brazier(b, 995.6, 126.6, 0, 1); brazier(b, 1004.4, 126.6, 0, 1); brazier(b, 984.6, 113, 0, 0.7); torch(b, 998.4, 2.6, 86.4); torch(b, 1003.6, 2.6, 86.4);
  b.setFrame(0, 0, 0); for (let z = 88; z < 121; z += 4.3) for (const x of [980.3, 1021.7]) if (x > 1000 || z < 88.5 || z > 105) snow(b, x, WARD.y, z, 1.7, 4.8);
  for (let x = 983; x < 1022; x += 4.6) if (Math.abs(x - 1001) > 3.5 && (x < 1007 || x > 1018)) snow(b, x, WARD.y, 86.4, 4.8, 1.5);
  for (const [x, z, w, d] of [[985, 105, 3, 5], [1010, 126, 5, 2.4], [1011, 113, 4, 3], [992, 121, 5, 3], [1019, 125.4, 4, 3], [985, 87.5, 4, 2]]) snow(b, x, WARD.y, z, w, d);
  b.finish('cairnhold-ward', true);
}

/** What stands on the walls and towers. */
function heights(b: Builder): void {
  b.setFrame(0, WARD.walk, 0); torch(b, 977, 1.5, 104); brazier(b, 978, 118.4, 0, 0.7); brazier(b, 974, 129, 0, 0.7);
  // The broken stair on the bastion: a square hole with an iron grating bent upwards, from beneath.
  b.box('black', 980, 0.02, 133.6, 2.2, 0.02, 2.2); for (const s of [-1, 1]) { b.solid('ancient', 980 + s * 1.3, 0, 133.6, 0.4, 0.45, 3, { tint: 1.6, rough: 0.03 }); } b.solid('ancient', 980, 0, 134.9, 2.6, 0.45, 0.4, { tint: 1.6 });
  for (let i = -2; i <= 2; i++) b.beam('metal', [980 + i * 0.42, 0.1, 134.7], [980 + i * 0.5, 1.1 + (i % 2) * 0.25, 133.7 + Math.abs(i) * 0.12], 0.05, { tint: 0.3 }); b.blocker(980, 0, 133.7, 2.2, 0.6, 2);
  for (const x of [978.2, 978.65]) { b.ball('metal', x, 0.14, 132.2, 0.27, 0.27, 0.3, { tint: 0.6 }); b.cylinder('metal', x, 0, 132.2, 0.32, 0.03, { sides: 14, tint: 0.5 }); } b.flame(979.3, 0.15, 132.1, 0.14);
  // An awning over the armourer's stand on the west walk.
  for (const z of [109, 113]) b.beam('wood', [976.8, 0, z], [976.8, 2.5, z], 0.12, { tint: 0.5 }); b.box('planks', 977.3, 2.5, 111, 1.7, 0.08, 4.6, { rz: -0.14, tint: 0.45 });
  b.beam('wood', [977.1, 0, 111], [977.1, 1.5, 111], 0.09, { tint: 0.6 }); b.beam('wood', [977.1, 1.4, 110.65], [977.1, 1.4, 111.35], 0.09, { tint: 0.6 });
  b.setFrame(0, 60, 0); for (const [x, z] of [[1024.4, 112.4], [1027.6, 112.4], [1024.4, 115.6], [1027.6, 115.6]]) b.beam('metal', [x, 0, z], [x * 0.5 + 513, 2.6, z * 0.5 + 57], 0.05, { tint: 0.3 }); b.solid('ancient', 1026, 0, 114, 0.9, 0.95, 0.9, { tint: 1.7 });
  b.setFrame(0, 70, 0); b.solid('ancient', 1026, 0, 131, 1.5, 0.35, 1.2, { tint: 1.6 }); b.beam('wood', [1026, 0.35, 131], [1026, 1.75, 131], 0.09, { tint: 0.6 }); b.beam('wood', [1025.6, 1.62, 131], [1026.4, 1.62, 131], 0.09, { tint: 0.6 }); snow(b, 1024, 0, 128.4, 2.4, 2);
  b.setFrame(0, 64, 0); for (const [x, z] of [[989.6, 134.6], [1010.4, 134.6]]) { crate(b, x, z, 0.6); } b.flame(990.6, 0.2, 134.4, 0.35); b.flame(1009.4, 0.2, 134.4, 0.35);
  b.setFrame(0, 56.5, 0); crate(b, 1020.8, 120.8, 0.7); barrel(b, 1015.2, 121); for (let i = 0; i < 6; i++) b.box('cloth', 1016.4 + i * 0.55, 0, 121.1 - (i % 2) * 0.35, 0.5, 0.22, 0.4, { ry: i, tint: [0.4, 0.36, 0.28], rough: 0.05 });
  b.setFrame(0, 0, 0); b.finish('cairnhold-heights', true);
}

/** Things that disappear or move when a flag is set. */
class Things {
  constructor(readonly scene: Scene, readonly materials: Materials, readonly collision: CollisionWorld, readonly atmosphere: Atmosphere, readonly root: TransformNode) {}
  /** Shown until the flag is set. */
  until(flag: string, build: (b: Builder) => void): Movable { const m = new Movable(this.scene, this.root, flag, Vector3.Zero(), 0.1, 0, true); this.fill(m, flag, build); return m; }
  fill(m: Movable, name: string, build: (b: Builder) => void): void { const b = new Builder(this.scene, this.materials, this.collision, this.atmosphere, m.node); build(b); b.build(name, this.scene, this.materials, m.node, false); }
}

/** The inner door rises into the wall once Kael has been counted. */
function innerDoor(t: Things): Movable {
  const door = new Movable(t.scene, t.root, 'm_arrived', new Vector3(0, 3.8, 0), 3, 0, true), { x, z } = INNER_DOOR;
  t.fill(door, 'inner-door', (b) => { b.box('planks', x, WARD.y, z + 0.7, 4, 3.98, 0.14, { tint: 0.5 }); for (const h of [0.6, 1.9, 3.2]) b.box('metal', x, WARD.y + h, z + 0.6, 4, 0.16, 0.06, { tint: 0.3 }); });
  door.closed.push(t.collision.addBox(x, z + 0.7, 4.1, 0.3, 0, WARD.y, WARD.y + 4)); return door;
}

/** The gear, in place until it is taken. */
/** The way down, in the corner behind the granary: a slab of black stone. It is found standing open after the roll. */
function vaultDoor(t: Things): Movable {
  const m = new Movable(t.scene, t.root, 'm_roll_called', new Vector3(0, -3.2, 0), 0.1); t.fill(m, 'vault-door', (b) => b.box('ancient', 1017, WARD.y, 133.93, 2.4, 3, 0.16, { tint: 1.1, tile: 1.4 })); return m;
}
function finds(t: Things): Movable[] {
  const suit = (b: Builder, x: number, y: number, z: number, kind: 'mail' | 'metal', tint: number) => {
    b.cylinder(kind, x, y + 0.78, z, 0.46, 0.62, { sides: 14, top: 1.15, tint }); b.cylinder(kind, x, y + 0.42, z, 0.56, 0.4, { sides: 14, top: 0.8, tint: tint * 0.9 }); for (const s of [-1, 1]) b.ball(kind, x, y + 1.36, z + s * 0.27, 0.26, 0.2, 0.26, { tint });
  };
  return [
    t.until('used_mail_stand', (b) => suit(b, 977.1, WARD.walk, 111, 'mail', 0.85)),
    t.until('used_old_plate', (b) => { suit(b, 1026, 70.35, 131, 'metal', 1.05); b.box('gold', 1026, 71.35, 130.72, 0.1, 0.24, 0.02); }),
    t.until('used_dawnglass', (b) => { b.ball('paper', 1026, 61.1, 114, 0.17, 0.17, 0.17, { tint: [2.6, 2.1, 1.2] }); b.cylinder('gold', 1026, 60.95, 114, 0.2, 0.05, { sides: 14, tint: 1 }); }),
    t.until('used_nightiron', (b) => { b.box('black', 1089.6, GALLERY.top + 1.02, 49, 0.1, 0.05, 0.42, { ry: 0.3 }); b.box('metal', 1089.6, GALLERY.top + 1.0, 49, 0.14, 0.04, 0.16, { ry: 0.3, tint: 0.25 }); }),
    vaultDoor(t),
    t.until('used_roll_ring', (b) => b.cylinder('gold', 1000, 64.96, 132.84, 0.09, 0.03, { rx: Math.PI / 2, sides: 14, tint: 1.3 })),
    t.until('used_ledger_page', (b) => b.box('paper', 1017.4, 56.52, 119, 0.24, 0.015, 0.32, { ry: 0.4 })),
    t.until('used_ansel_letter', (b) => b.box('paper', 1019.2, WARD.y + 0.02, 98.9, 0.2, 0.012, 0.13, { ry: 0.6, tint: 1.2 })),
  ];
}
