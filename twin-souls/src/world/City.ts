/**
 * Ostrey, the King's city: the visible streets, built from the plan in CityShape.ts. Its story is in data/city.ts. It is
 * built the first time Chapter Three or Nine is opened, so the earlier chapters start as quickly as before.
 *
 * PLACEHOLDER MODELS, like the rest of the game: everything is simple shapes joined together by code.
 */
import { Color3, CreateGround, PBRMaterial, TransformNode, Vector3, type Mesh, type Scene } from '@babylonjs/core';
import type { Atmosphere } from './Atmosphere';
import { Builder } from './Builder';
import { ruin } from './Building';
import { ALMSHOUSE, BARGE, CANAL, CISTERN, CITY, COURT, CX, deckAt, LANE, LODGING, ROWS, SQUARE, STATUES, THRONE, THRONE_HALL, TOWER, waterAt, type Rect, type Row } from './CityShape';
import type { Box, CollisionWorld, Floor } from './CollisionWorld';
import type { Materials } from './Materials';
import { MAX_LIGHTS } from './Materials';
import { Movable } from './Movable';
import { randomFrom } from './Noise';
import { barrel, bench, brazier, cart, chest, crate, fence, grave, rubble, table, torch } from './Props';

type Rgb = [number, number, number];
/** The city is built of one pale stone. */
const stone = (k = 1): Rgb => [0.98 * k, 0.93 * k, 0.86 * k];
const RED: Rgb = [0.3, 0.03, 0.035], EMBER = new Color3(1, 0.62, 0.3), DEEP_LIGHT = new Color3(0.45, 0.25, 0.9);

export interface CityParts {
  root: TransformNode;
  movables: Movable[];
  /** Things that are there only while a story flag is set, such as Kael's mended roof. */
  shown: { flag: string; node: TransformNode }[];
  /** The three pounds of the canal, from east to west: upper, middle and lower. */
  pounds: Mesh[];
  barge: { node: TransformNode; deck: Floor };
  /** The King's bridge as it was left, wound up. Chapter Nine takes it away and puts a level one in its place. */
  raised: { node: TransformNode; box: Box };
  /** The crown on the seat of the throne. */
  crown: TransformNode;
  cistern: { water: Mesh; box: TransformNode };
  /** The people asleep in the almshouse, who may get up. */
  sleepers: TransformNode;
  /** The four ropes in the ringing hall, and the great bell above. */
  ropes: TransformNode[];
  greatBell: TransformNode;
}

export function buildCity(scene: Scene, materials: Materials, collision: CollisionWorld, atmosphere: Atmosphere): CityParts {
  const root = new TransformNode('city', scene), b = new Builder(scene, materials, collision, atmosphere, root); b.random = randomFrom(307);
  paving(b); for (const r of ROWS) terrace(b, r);
  walls(b); southGate(b); streets(b);
  const canal = locks(b, scene, materials, root), cistern = oldCistern(b, scene, materials, root);
  const home = lodging(b, scene, materials, root), house = almshouse(b, scene, materials, root);
  const tower = bellTower(b, scene, materials, root); square(b);
  const court = kingsCourt(b, scene, materials, root); const crown = throneHall(b, scene, materials, root); skyline(b);
  return { root, movables: [...house.movables, ...tower.movables, ...court], shown: home, pounds: canal.pounds, barge: canal.barge, raised: canal.raised, crown, cistern, sleepers: house.sleepers, ropes: tower.ropes, greatBell: tower.greatBell };
}

/** Still, dark water. The sky does most of the work. */
export function waterSurface(scene: Scene, root: TransformNode, area: Rect, name: string): Mesh {
  let m = scene.getMaterialByName('canal-water') as PBRMaterial | null;
  if (!m) { m = new PBRMaterial('canal-water', scene); m.albedoColor = new Color3(0.006, 0.011, 0.011); m.metallic = 0; m.roughness = 0.12; m.environmentIntensity = 0.55; m.maxSimultaneousLights = MAX_LIGHTS; m.alpha = 0.93; }
  const mesh = CreateGround(name, { width: area.maxX - area.minX, height: area.maxZ - area.minZ }, scene);
  mesh.material = m; mesh.receiveShadows = true; mesh.parent = root; mesh.position.set((area.minX + area.maxX) / 2, 0, (area.minZ + area.maxZ) / 2); mesh.isPickable = false; return mesh;
}

/** The ground: pale flags everywhere except where the canal and the cistern are cut into it. */
function paving(b: Builder): void {
  const { minX, maxX, minZ, maxZ } = CITY, top = COURT.maxZ + 2, pieces: [number, number, number, number][] = [
    [minX, maxX, minZ - 2, CISTERN.minZ], [minX, CISTERN.minX, CISTERN.minZ, CISTERN.maxZ], [CISTERN.maxX, maxX, CISTERN.minZ, CISTERN.maxZ], [minX, maxX, CISTERN.maxZ, CANAL.south], [minX, maxX, CANAL.north, top]];
  void maxZ;
  for (const [x0, x1, z0, z1] of pieces) for (let x = x0; x < x1 - 0.01;) { const nx = Math.min(x1, x + 12); for (let z = z0; z < z1 - 0.01;) { const nz = Math.min(z1, z + 12); b.box('flagstone', (x + nx) / 2, -0.5, (z + nz) / 2, nx - x, 0.5, nz - z, { tint: stone(0.72), tile: 3 }); z = nz; } x = nx; }
  // The gutter down the middle of the King's Way, and what has collected in it.
  for (const [z0, z1] of [[minZ, CANAL.south - 1.5], [CANAL.north + 4, 9]]) b.box('masonry', CX, -0.2, (z0 + z1) / 2, 0.5, 0.212, z1 - z0, { tint: 0.42, tile: 2 });
  for (let i = 0; i < 90; i++) {
    const z = b.between(minZ, 62), side = b.random() < 0.5 ? -1 : 1, x = CX + side * b.between(3.6, 4.7); if (z > CANAL.south - 1 && z < CANAL.north + 1) continue;
    b.ball(b.random() < 0.5 ? 'moss' : 'dirt', x, -0.02, z, b.between(0.5, 1.6), 0.07, b.between(0.5, 2.4), { tint: 0.6 });
  }
  // Papers that people let go of.
  for (let i = 0; i < 70; i++) { const z = b.between(-88, -26), x = CX + b.between(-4.4, 4.4); b.box('paper', x, 0.005, z, 0.24, 0.008, 0.32, { ry: b.random() * 6, rx: b.between(-0.1, 0.1), tint: b.between(0.5, 0.8) }); }
  b.finish('city-paving', false);
}

/** One tall house with its front to the street. The frame is already in the middle of the house, with the front on the +z side. */
function townhouse(b: Builder, w: number, d: number, storeys: number, plan: { plaster: Rgb; open: boolean; gable: boolean; shutters: Rgb }): number {
  const floor = 2.85, high = storeys * floor, f = d / 2, dark = 0.55;
  b.box('masonry', 0, -0.2, 0, w, floor + 0.2, d, { tint: stone(b.between(0.72, 0.9)), ground: 0.35, tile: 2.6 });
  for (let s = 1; s < storeys; s++) {
    const out = s * 0.28, y = s * floor;
    b.box('plaster', 0, y, out / 2, w, floor, d + out, { tint: plan.plaster, ground: 0.12, tile: 3 });
    for (const e of [-1, 1]) b.box('wood', e * (w / 2 - 0.09), y, f + out + 0.02, 0.18, floor, 0.09, { tint: dark });
    b.box('wood', 0, y - 0.1, f + out + 0.03, w, 0.22, 0.14, { tint: dark }); b.box('wood', 0, y + 1.0, f + out + 0.02, w, 0.12, 0.07, { tint: dark });
    const slant = w / 2 - 0.2; for (const e of [-1, 1]) b.beam('wood', [e * slant, y + 1.05, f + out + 0.03], [e * (slant - 0.75), y + floor - 0.1, f + out + 0.03], 0.13, { tint: dark });
  }
  // Windows with shutters. Most were closed with care, and a few in a hurry.
  const n = w > 6 ? 3 : 2;
  for (let s = 0; s < storeys; s++) for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * (w - 0.9), y = s * floor + 1.12, z = f + s * 0.28; if (s === 0 && i === 0) continue;
    b.box('black', x, y, z + 0.012, 0.74, 1.05, 0.05); b.box('wood', x, y - 0.08, z + 0.05, 0.98, 0.09, 0.16, { tint: dark });
    const shut = b.random() < 0.6;
    for (const e of [-1, 1]) if (shut) b.box('planks', x + e * 0.19, y, z + 0.06, 0.37, 1.05, 0.05, { tint: plan.shutters }); else if (b.random() < 0.85) b.box('planks', x + e * 0.57, y, z + 0.13, 0.37, 1.05, 0.05, { ry: e * 0.45, tint: plan.shutters });
  }
  // The door.
  const dx = (0.5 / n - 0.5) * (w - 0.9); b.box('masonry', dx, 0, f + 0.03, 1.35, 2.3, 0.12, { tint: stone(1.05) }); b.box('black', dx, 0, f + 0.075, 1.02, 2.08, 0.05);
  if (plan.open) b.box('planks', dx - 0.72, 0, f + 0.45, 0.07, 2.05, 0.95, { ry: 0.35, tint: 0.45 }); else b.box('planks', dx, 0, f + 0.09, 0.98, 2.05, 0.06, { tint: 0.5 });
  b.box('masonry', dx, -0.1, f + 0.32, 1.5, 0.22, 0.6, { tint: stone(0.8) });
  // The roof, with its ridge along the street, or its pointed end towards it.
  const out = (storeys - 1) * 0.28, along = plan.gable ? d + out + 0.5 : w + 0.16, span = (plan.gable ? w + 0.5 : d + out + 0.7) / 2, rise = span * (plan.gable ? 1.05 : 0.85), pitch = Math.atan2(rise, span), slope = Math.hypot(rise, span), slate: Rgb = [0.34 * b.between(0.85, 1.2), 0.35, 0.4];
  for (const e of [-1, 1]) for (let k = 0; k < 3; k++) {
    const t = (k + 0.5) / 3, across = e * span * (1 - t), y = high + rise * t, o = { tint: slate, tile: 1.6, rough: 0.03 };
    if (plan.gable) b.box('planks', across, y - 0.08, out / 2, slope / 3 + 0.1, 0.16, along, { ...o, rz: -e * pitch }); else b.box('planks', 0, y - 0.08, out / 2 + across, along, 0.16, slope / 3 + 0.1, { ...o, rx: e * pitch });
  }
  const steps = 7; for (let i = 0; i < steps; i++) {
    const a = ((i + 0.5) / steps * 2 - 1) * (span - 0.25), top = rise * (1 - Math.abs(a) / span) - 0.05; if (top < 0.1) continue;
    if (plan.gable) for (const e of [-1, 1]) b.box('plaster', a, high - 0.02, out / 2 + e * (along / 2 - 0.42), (span * 2 - 0.5) / steps + 0.01, top, 0.12, { tint: plan.plaster });
    else for (const e of [-1, 1]) b.box('plaster', e * (w / 2 - 0.08), high - 0.02, out / 2 + a, 0.14, top, (span * 2 - 0.5) / steps + 0.01, { tint: plan.plaster });
  }
  b.box('masonry', w * 0.28, high + rise * 0.4, -d * 0.18, 0.75, rise * 0.6 + 1.3, 0.75, { tint: stone(0.7), soot: 0.5 });
  return high;
}

const PLASTERS: Rgb[] = [[0.95, 0.88, 0.74], [0.86, 0.78, 0.68], [0.92, 0.8, 0.62], [0.8, 0.8, 0.76], [0.84, 0.68, 0.56]];
const SHUTTERS: Rgb[] = [[0.18, 0.28, 0.26], [0.32, 0.12, 0.09], [0.2, 0.22, 0.32], [0.36, 0.28, 0.14]];
/** A row of houses along one side of a street, with one long wall of collision behind their fronts. */
function terrace(b: Builder, r: Row): void {
  const length = Math.hypot(r.to[0] - r.from[0], r.to[1] - r.from[1]), n = Math.max(1, Math.round(length / 6.4)), turn = r.faces * Math.PI / 180;
  b.random = randomFrom(Math.round(length * 13 + r.from[0] + r.from[1] * 3)); let at = 0;
  const widths = Array.from({ length: n }, () => b.between(0.82, 1.2)), sum = widths.reduce((a, c) => a + c, 0);
  for (const part of widths) {
    const w = part / sum * length, k = (at + w / 2) / length, x = r.from[0] + (r.to[0] - r.from[0]) * k, z = r.from[1] + (r.to[1] - r.from[1]) * k; at += w;
    b.setFrame(x - Math.sin(turn) * r.deep / 2, 0, z - Math.cos(turn) * r.deep / 2, turn);
    townhouse(b, w - 0.06, r.deep, b.random() < 0.35 ? 3 : 2, { plaster: PLASTERS[Math.floor(b.random() * PLASTERS.length)], shutters: SHUTTERS[Math.floor(b.random() * SHUTTERS.length)], open: b.random() < 0.28, gable: b.random() < 0.35 });
  }
  const mx = (r.from[0] + r.to[0]) / 2, mz = (r.from[1] + r.to[1]) / 2; b.setFrame(mx - Math.sin(turn) * r.deep / 2, 0, mz - Math.cos(turn) * r.deep / 2, turn);
  b.blocker(0, -1, 0, length, 10, r.deep + 0.1); b.setFrame(0, 0, 0); b.finish(`row-${r.id}`, true);
}

/** A battlement along x (or z) at the top of a wall. */
function merlons(b: Builder, x0: number, x1: number, z: number, top: number, alongZ = false): void { for (let p = x0 + 0.6; p < x1; p += 1.8) b.box('masonry', alongZ ? z : p, top, alongZ ? p : z, alongZ ? 0.6 : 1, 0.95, alongZ ? 1 : 0.6, { tint: stone(0.9), rough: 0.02 }); }

/** The walls that close the ends of the streets. */
function walls(b: Builder): void {
  for (const s of [-1, 1]) {
    for (const [z0, z1] of [[-93, CANAL.south], [CANAL.north, 67]]) { b.solid('masonry', CX + s * 47, -0.5, (z0 + z1) / 2, 2, 7.5, z1 - z0, { tint: stone(0.82), ground: 0.25, tile: 3 }); merlons(b, z0, z1, CX + s * 46.4, 7, true); }
    // Where the canal leaves the city, under a barred arch.
    b.solid('masonry', CX + s * 47, 0.6, -8, 2, 6.4, 12, { tint: stone(0.82), tile: 3 }); b.box('black', CX + s * 46.2, -5, -8, 0.2, 5.6, 12); for (let i = 0; i < 9; i++) b.box('metal', CX + s * 45.9, -5, -13.3 + i * 1.32, 0.09, 5.8, 0.09, { tint: 0.2 }); b.blocker(CX + s * 46.4, -5, -8, 1, 6, 12);
  }
  // Behind Kael's lodging, and round its yard.
  b.solid('masonry', CX - 38, -0.4, -64.4, 17, 3.4, 0.7, { tint: stone(0.7), ground: 0.3, tile: 2.6 }); b.solid('masonry', CX - 30.6, -0.4, -62, 0.7, 3.4, 5, { tint: stone(0.7), ground: 0.3, tile: 2.6 });
  b.finish('city-walls', true);
}

/** The south gate, by which everybody left. */
function southGate(b: Builder): void {
  const z = -93.4;
  for (const s of [-1, 1]) {
    b.solid('masonry', CX + s * 25, -0.5, z, 42, 10, 2.4, { tint: stone(0.86), ground: 0.25, tile: 3 }); merlons(b, CX + s * 25 - 21, CX + s * 25 + 21, z + 0.8, 9.5);
    b.solid('masonry', CX + s * 5.4, -0.5, z + 0.4, 4.4, 15, 4.4, { tint: stone(0.92), ground: 0.25, tile: 3 }); merlons(b, CX + s * 5.4 - 2.2, CX + s * 5.4 + 2.2, z + 2.3, 14.5); torch(b, CX + s * 3.6, 2.7, z + 2.72);
    b.box('cloth', CX + s * 5.4, 5.4, z + 2.63, 1.5, 6, 0.05, { tint: RED, rough: 0.04 });
  }
  b.box('masonry', CX, 5.2, z, 6.6, 5, 2.4, { tint: stone(0.86), tile: 3 }); merlons(b, CX - 3.2, CX + 3.2, z + 0.8, 10.2); b.blocker(CX, 5.2, z, 6.6, 5, 2.4); b.blocker(CX, -0.5, z - 1.6, 8, 7, 0.6);
  for (let i = -4; i <= 4; i++) b.box('metal', CX + i * 0.7, 4.5, z + 0.3, 0.1, 1.2, 0.1, { tint: 0.25 });
  b.box('dirt', CX, -0.3, z - 6, 7, 0.3, 12, { tint: 0.5 });
  // Carts and baggage, every one of them pointing out.
  cart(b, CX - 3, -85.6, Math.PI + 0.12); cart(b, CX + 3.1, -80, Math.PI - 0.1); cart(b, CX + 2.7, -72.4, Math.PI + 0.5);
  crate(b, CX - 3.9, -82.7, 0.7); crate(b, CX - 3.2, -82.2, 0.5); barrel(b, CX + 4.1, -83.1); chest(b, CX - 3.9, 0, -76.6, 1.3); barrel(b, CX - 4.1, -70); crate(b, CX + 4.1, -68.4, 0.8);
  bench(b, CX - 4.1, -65.4, 1.4, Math.PI / 2); for (const [x, pz] of [[1.2, -83.2], [-1.4, -74.8], [2.2, -66.5], [-2.8, -59.4]]) { b.box('cloth', CX + x, 0, pz, 0.8, 0.12, 0.6, { ry: x, tint: [0.2, 0.18, 0.24], rough: 0.05 }); }
  // A child's bed, carried this far and no further.
  b.box('wood', CX + 3.6, 0.1, -61.5, 0.7, 0.12, 1.2, { ry: 0.3, tint: 0.7 }); b.box('wood', CX + 3.43, 0, -62.1, 0.72, 0.6, 0.07, { ry: 0.3, tint: 0.65 }); b.blocker(CX + 3.6, 0, -61.5, 0.8, 0.5, 1.3, 0.3);
  b.finish('south-gate', true);
}

/** A lantern on an iron arm. The frame must be the street's. */
function lantern(b: Builder, x: number, z: number, side: number, lit: boolean): void {
  b.box('metal', x, 3.3, z + side * 0.4, 0.05, 0.05, 0.9, { tint: 0.2 }); b.box('metal', x, 2.72, z + side * 0.75, 0.3, 0.05, 0.3, { tint: 0.2 }); b.box('metal', x, 3.16, z + side * 0.75, 0.32, 0.06, 0.32, { tint: 0.2 });
  for (const [ex, ez] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.box('metal', x + ex * 0.13, 2.75, z + side * 0.75 + ez * 0.13, 0.03, 0.44, 0.03, { tint: 0.2 }); if (lit) b.flame(x, 2.78, z + side * 0.75, 0.3);
}

function streets(b: Builder): void {
  // Lantern Street has more lanterns than anywhere else in the city. Two of them are still alight.
  for (let i = 0; i < 6; i++) { lantern(b, CX - 15 - i * 5, -44, -1, i === 5); lantern(b, CX - 16 - i * 3, -52, 1, i === 0); }
  barrel(b, CX - 20, -51.2); barrel(b, CX - 20.8, -51.3); crate(b, CX - 29.4, -44.9, 0.7); bench(b, CX - 24, -51.3, 1.6, 0);
  fence(b, CX - 45.6, -52.4, CX - 42.2, -52.4, 0.3); b.finish('lantern-street', true);
  // Rope Walk: posts and long ropes for twisting, and bales to crouch behind.
  for (const x of [14.6, 24, 33.4, 43]) for (const z of [-39.6, -33.4]) { b.solid('wood', CX + x, 0, z, 0.2, 1.5, 0.2, { tint: 0.6 }); }
  for (const z of [-39.6, -33.4]) for (let i = 0; i < 3; i++) for (const y of [0.9, 1.25]) { const x = 14.6 + i * 9.4; b.beam('thatch', [CX + x, y, z], [CX + x + 4.7, y - 0.13, z], 0.05, { tint: 0.8 }); b.beam('thatch', [CX + x + 4.7, y - 0.13, z], [CX + x + 9.4, y, z], 0.05, { tint: 0.8 }); }
  for (const [x, z] of [[19, -38], [30, -34.8], [37.4, -38.2]]) { b.solid('thatch', CX + x, 0, z, 1.6, 1.05, 1.2, { ry: 0.2, tint: 0.65, rough: 0.05 }); b.solid('thatch', CX + x + 0.2, 1.05, z, 1.2, 0.6, 1, { ry: 0.5, tint: 0.7, rough: 0.05 }); }
  for (const [x, z] of [[22, -35], [41.6, -36]]) for (let i = 0; i < 4; i++) b.lathe('thatch', CX + x, i * 0.14, z, [[0.28, 0], [0.55, 0.02], [0.6, 0.07], [0.55, 0.13], [0.28, 0.14]], 1, 1, { tint: 0.75 });
  chest(b, CX + 44, 0, -38.8, -1.2); torch(b, CX + 45.7, 2.4, -36.5); brazier(b, CX - 3.3, -31, 0, 0.8); b.finish('rope-walk', true);
}

/** The canal: its walls, the lock gates, the raised bridge, the water, and the grain barge that will be the way across. */
function locks(b: Builder, scene: Scene, materials: Materials, root: TransformNode) {
  const { south, north, bed, gates } = CANAL, mid = (south + north) / 2, wide = north - south;
  for (const [z, into] of [[south, 1], [north, -1]]) {
    b.box('masonry', CX, bed, z - into * 0.45, 92, -bed - 0.02, 0.9, { tint: stone(0.55), soot: 0, ground: 0.5, tile: 3 }); b.blocker(CX, bed, z - into * 0.6, 92, -bed - 0.05, 1.1);
    // Marks painted on the wall, by which the lock-keeper read the depth.
    for (const x of [CX + 20, CX + 1, CX - 14]) for (let m = 1; m <= 3; m++) b.box('paper', x, waterAt(m) - 0.05, z + into * 0.012, 0.9, 0.1, 0.03, { tint: m === 2 ? [1.6, 0.4, 0.3] : 1.4 });
    // A kerb along the edge, with a gap where the barge lies and another at the bridge.
    for (const [x0, x1] of [[-46, -3], [3, BARGE.minX - CX - 0.1], [BARGE.maxX - CX + 0.1, 46]]) b.solid('masonry', CX + (x0 + x1) / 2, 0, z - into * 0.3, x1 - x0, 0.42, 0.5, { tint: stone(0.85), rough: 0.02 });
    for (let x = -42; x < 46; x += 12) b.lathe('metal', CX + x, 0, z - into * 1.1, [[0.16, 0], [0.13, 0.2], [0.13, 0.42], [0.2, 0.5], [0.001, 0.56]], 1, 1, { tint: 0.22 });
  }
  b.box('dirt', CX, bed - 0.3, mid, 92, 0.32, wide, { tint: 0.25 });
  for (const x of gates) {
    for (const s of [-1, 1]) b.box('planks', x + s * 0.3, bed, mid + s * wide * 0.25, 0.3, -bed + 0.2, wide / 2 + 0.1, { ry: s * 0.04, tint: 0.4, tile: 2 }); b.box('wood', x, 0.05, mid, 0.5, 0.35, wide + 2.4, { tint: 0.5 });
    for (let i = 0; i < 11; i++) b.beam('metal', [x, 0.35, south + 0.8 + i * 1.05], [x + (i % 2 ? 0.2 : -0.2), 1.45, south + 0.8 + i * 1.05], 0.06, { tint: 0.2 }); b.blocker(x, bed, mid, 0.7, -bed + 4, wide + 0.4);
    b.box('wood', x, 0.4, south - 1.3, 0.3, 0.3, 2.6, { tint: 0.5 }); // The arm that would swing the gate
  }
  // The King's bridge, wound up from the north side on the last night.
  // It is a part of its own, because in Chapter Nine it has been let down (see Fallen.ts).
  const raised = new TransformNode('raised-bridge', scene); raised.parent = root; const up = new Builder(scene, materials, b.collision, b.atmosphere, raised), shut = up.solid('planks', CX, 0.1, north + 0.35, 5.2, 7.2, 0.35, { rx: 0.06, tint: 0.42, tile: 2 });
  for (let i = 0; i < 4; i++) up.box('wood', CX, 0.9 + i * 1.8, north + 0.12, 5.2, 0.22, 0.14, { tint: 0.4 }); up.finish('raised-bridge', true);
  for (const s of [-1, 1]) { b.solid('masonry', CX + s * 3.4, 0, north + 0.9, 1.5, 8.6, 1.8, { tint: stone(0.9), ground: 0.3, tile: 2.6 }); b.beam('metal', [CX + s * 2.4, 7, north + 0.4], [CX + s * 3.2, 8.2, north + 1], 0.09, { tint: 0.2 }); b.solid('masonry', CX + s * 3.4, 0, south - 0.9, 1.4, 1.3, 1.6, { tint: stone(0.9), ground: 0.3 }); }
  // The three wheels that move the water, each with a carved stone beside it.
  for (const [x, z] of WHEELS) wheel(b, x, z);
  // The lock-keeper's hut.
  b.solid('planks', CX + 18.4, 0, -21.6, 3, 2.5, 2.6, { tint: 0.6, tile: 2 }); for (const s of [-1, 1]) b.box('planks', CX + 18.4 + s * 0.85, 2.72, -21.6, 2.1, 0.12, 3.2, { rz: -s * 0.5, tint: 0.35 }); b.box('black', CX + 18.4, 0, -20.28, 0.95, 2, 0.05); b.box('planks', CX + 18.4, 1.0, -20.1, 0.02, 0.02, 0.02);
  b.box('wood', CX + 16, 0, -19.8, 0.12, 1.7, 0.12, { tint: 0.5 }); b.box('planks', CX + 16, 1.05, -19.72, 1.1, 0.75, 0.07, { tint: 0.75 }); b.blocker(CX + 16, 0, -19.8, 0.5, 1.6, 0.3);
  brazier(b, CX - 12, -20.6, 0, 0.8); barrel(b, CX - 20, -22.8); crate(b, CX - 21, -22.4, 0.8); crate(b, CX + 40, -21, 0.9); cart(b, CX - 33, -20, 0.4); b.finish('canal', true);

  const edges = [CX + 46, gates[1], gates[0], CX - 46], pounds = [0, 1, 2].map((i) => waterSurface(scene, root, { minX: edges[i + 1], maxX: edges[i], minZ: south, maxZ: north }, `pound-${i}`));
  const node = new TransformNode('barge', scene); node.parent = root;
  const g = new Builder(scene, materials, b.collision, b.atmosphere, node), bx = (BARGE.minX + BARGE.maxX) / 2, half = (BARGE.maxX - BARGE.minX) / 2; g.random = randomFrom(5);
  // Drawn with its deck at height 0, and moved up and down with the water.
  g.box('planks', bx, -0.12, mid, half * 2 - 0.1, 0.12, wide - 0.1, { tint: 0.7, tile: 2.2 }); for (const s of [-1, 1]) { g.box('planks', bx + s * (half - 0.05), -1.25, mid, 0.14, 1.45, wide - 0.3, { tint: 0.45 }); g.box('planks', bx, -1.25, mid + s * (wide / 2 - 0.12), half * 2 - 0.2, 1.2, 0.14, { tint: 0.45 }); }
  for (const z of [-3.6, 0.2, 3.4]) g.box('thatch', bx + 1.1, 0, mid + z, 0.7, 0.5, 1, { ry: z, tint: 0.7, rough: 0.05 }); 
  // A rail along each side, so that nobody steps off by cutting a corner.
  for (const s of [-1, 1]) { for (const z of [-5.4, -1.8, 1.8, 5.4]) g.beam('wood', [bx + s * (half - 0.08), 0, mid + z], [bx + s * (half - 0.08), 0.85, mid + z], 0.1, { tint: 0.5 }); g.beam('wood', [bx + s * (half - 0.08), 0.82, mid - 5.5], [bx + s * (half - 0.08), 0.82, mid + 5.5], 0.08, { tint: 0.5 }); b.blocker(bx + s * (half - 0.05), -0.3, mid, 0.14, 1.4, wide - 0.2); }
  g.build('barge', scene, materials, node, false);
  const deck = b.collision.addFloor(BARGE.minX, BARGE.maxX, BARGE.minZ, BARGE.maxZ, deckAt(1));
  return { pounds, barge: { node, deck }, raised: { node: raised, box: shut } };
}
/** Where the three sluice wheels stand: upper into middle, middle into lower, and the pump that lifts the lower into the upper. */
export const WHEELS: [number, number][] = [[CX + 14, -17], [CX - 8, -17], [CX + 11, -21]];
function wheel(b: Builder, x: number, z: number): void {
  b.solid('masonry', x, 0, z, 0.55, 0.85, 0.5, { tint: stone(0.85), ground: 0.3 });
  for (let i = 0; i < 12; i++) { const p = (k: number): [number, number, number] => [x + Math.cos(k * Math.PI / 6) * 0.48, 1.15 + Math.sin(k * Math.PI / 6) * 0.48, z - 0.32]; b.beam('metal', p(i), p(i + 1), 0.07, { tint: 0.32 }); if (i % 3 === 0) b.beam('metal', [x, 1.15, z - 0.32], p(i), 0.05, { tint: 0.32 }); }
  b.beam('metal', [x, 1.15, z - 0.36], [x, 1.15, z + 0.2], 0.12, { tint: 0.3 }); b.box('wood', x, 0.8, z, 0.2, 0.5, 0.2, { tint: 0.5 });
}

/** The old cistern, with a beam across it and a strongbox hanging on a chain. */
function oldCistern(b: Builder, scene: Scene, materials: Materials, root: TransformNode): { water: Mesh; box: TransformNode } {
  const { minX, maxX, minZ, maxZ, bed } = CISTERN, x = (minX + maxX) / 2, z = (minZ + maxZ) / 2, w = maxX - minX, d = maxZ - minZ;
  for (const s of [-1, 1]) {
    b.box('masonry', x + s * (w / 2 + 0.2), bed, z, 0.42, -bed + 0.62, d + 0.8, { tint: stone(0.6), ground: 0.5 }); b.box('masonry', x, bed, z + s * (d / 2 + 0.2), w, -bed + 0.62, 0.42, { tint: stone(0.6), ground: 0.5 });
    b.blocker(x + s * (w / 2 + 0.2), bed, z, 0.45, -bed + 0.95, d + 0.85); b.blocker(x, bed, z + s * (d / 2 + 0.2), w + 0.4, -bed + 0.95, 0.45);
  }
  b.box('rock', x, bed - 0.2, z, w, 0.25, d, { tint: 0.3 }); b.beam('wood', [minX + 0.1, -1.72, z + 1], [maxX - 0.1, -1.45, z + 0.7], 0.3, { tint: 0.55 });
  // The winch.
  for (const s of [-1, 1]) b.beam('wood', [x + 1.6 + s * 0.8, 0.6, minZ - 0.1], [x + 1.6, 2.7, z - 0.9], 0.14, { tint: 0.5 }); b.beam('wood', [x + 1.6, 0.6, z + 2.6], [x + 1.6, 2.7, z - 0.9], 0.14, { tint: 0.5 }); b.cylinder('metal', x + 1.6, 2.35, z - 0.9, 0.3, 0.12, { rx: Math.PI / 2, tint: 0.25 });
  wheel(b, x - 2, minZ - 1.1); brazier(b, x - 4.6, minZ - 1.6, 0, 0.8); b.finish('cistern', true);
  const box = new TransformNode('strongbox', scene); box.parent = root; const g = new Builder(scene, materials, b.collision, b.atmosphere, box);
  g.box('planks', x + 1.6, -2.3, z - 0.9, 0.95, 0.6, 0.65, { tint: 0.55 }); for (const s of [-0.3, 0.3]) g.box('metal', x + 1.6 + s, -2.32, z - 0.9, 0.08, 0.64, 0.69, { tint: 0.3 }); g.beam('metal', [x + 1.6, -1.7, z - 0.9], [x + 1.6, 2.35, z - 0.9], 0.05, { tint: 0.25 }); g.build('strongbox', scene, materials, box, false);
  return { water: waterSurface(scene, root, CISTERN, 'cistern-water'), box };
}

/** Kael's old lodging. The roof, the door and the hearth appear as he mends them. */
function lodging(b: Builder, scene: Scene, materials: Materials, root: TransformNode): CityParts['shown'] {
  const { x, z, width: w, depth: d } = LODGING;
  ruin(b, { id: 'lodging', x, z, faces: 0, width: w, depth: d, damage: 0.5, wall: 2.9, furniture: 'none' });
  // A bed, a table laid for one, and a shelf. Nobody has touched them.
  b.box('wood', w / 2 - 1, 0.1, -1.6, 1, 0.24, 2, { tint: 0.5 }); b.box('cloth', w / 2 - 1, 0.34, -1.6, 0.92, 0.14, 1.9, { tint: [0.2, 0.24, 0.22], rough: 0.03 }); b.blocker(w / 2 - 1, 0, -1.6, 1, 0.6, 2); table(b, 0.4, 1.2, 1.2, 0.8, 0.1); chest(b, w / 2 - 0.8, 0.06, 1.9, -Math.PI / 2);
  b.finish('lodging', true); b.setFrame(0, 0, 0);
  const part = (flag: string, draw: (g: Builder) => void): CityParts['shown'][number] => { const node = new TransformNode(`mended:${flag}`, scene); node.parent = root; const g = new Builder(scene, materials, b.collision, b.atmosphere, node); g.random = randomFrom(11); g.setFrame(x, 0, z, 0); draw(g); b.atmosphere.castShadow(g.build(flag, scene, materials, node)); return { flag, node }; };
  const fresh: Rgb = [1.05, 0.9, 0.7];
  return [
    part('home_roof', (g) => {
      const span = d / 2 + 0.45, rise = span * 0.62, pitch = Math.atan2(rise, span), slope = Math.hypot(span, rise);
      for (const s of [-1, 1]) for (let i = 0; i < 12; i++) for (let k = 0; k < 2; k++) g.box('planks', (i + 0.5) / 12 * (w + 0.8) - (w + 0.8) / 2, 2.98 + rise * (k + 0.5) / 2 - 0.05, s * span * (1 - (k + 0.5) / 2), (w + 0.8) / 12 - 0.02, 0.09, slope / 2 + 0.08, { rx: s * pitch, tint: [fresh[0] * g.between(0.8, 1.05), fresh[1] * 0.9, fresh[2] * 0.85] });
      // New boards where the tops of the walls were lost.
      for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) { g.box('planks', 0, 1.7 + i * 0.32, s * (d / 2), w + 0.1, 0.3, 0.12, { tint: g.between(0.75, 0.95) }); g.box('planks', s * (w / 2), 1.7 + i * 0.32, 0, 0.12, 0.3, d + 0.1, { tint: g.between(0.75, 0.95) }); } for (let i = 0; i < 9; i++) { const a = ((i + 0.5) / 9 * 2 - 1) * (span - 0.3); g.box('planks', s * (w / 2), 2.95, a, 0.1, rise * (1 - Math.abs(a) / span), d / 9, { tint: 0.85 }); } }
    }),
    part('home_door', (g) => { g.box('planks', -0.78, 0.06, d / 2 + 0.55, 0.08, 2.1, 1.05, { ry: -0.25, tint: fresh }); g.box('metal', -0.72, 1, d / 2 + 0.95, 0.1, 0.06, 0.12, { tint: 0.4 }); for (const s of [-1, 1]) g.box('wood', s * 0.86, 0, d / 2, 0.16, 2.3, 0.42, { tint: 0.95 }); g.box('wood', 0, 2.2, d / 2, 1.9, 0.18, 0.42, { tint: 0.95 }); }),
    part('home_hearth', (g) => {
      const hx = -w / 2 + 1.05; for (let i = 0; i < 6; i++) g.box('masonry', hx + 0.25, 0.06 + (i % 2) * 0.2, -d * 0.12 - 0.75 + Math.floor(i / 2) * 0.75, 0.3, 0.2, 0.7, { tint: stone(1), rough: 0.02 });
      for (let i = 0; i < 4; i++) g.beam('wood', [hx - 0.25, 0.2, -d * 0.12 - 0.3 + i * 0.2], [hx + 0.2, 0.32, -d * 0.12 + 0.3 - i * 0.2], 0.1, { tint: 0.6 });
    }),
  ];
}
/** Where the fire burns once the hearth has been mended. */
export const HEARTH: [number, number, number] = [LODGING.x - LODGING.width / 2 + 1.05, 0.35, LODGING.z - LODGING.depth * 0.12];

/** Four walls with openings in the west and east ones, for the almshouse and the tower. */
function shell(b: Builder, r: Rect, thick: number, high: number, doors: { west?: number; east?: number }, half: number, tint: Rgb, doorHigh = 2.9): void {
  const cx = (r.minX + r.maxX) / 2, cz = (r.minZ + r.maxZ) / 2, w = r.maxX - r.minX, d = r.maxZ - r.minZ, o = { tint, ground: 0.25, tile: 3 };
  for (const s of [-1, 1]) b.solid('masonry', cx, -0.4, cz + s * (d - thick) / 2, w, high + 0.4, thick, o);
  for (const [s, door] of [[-1, doors.west], [1, doors.east]] as const) {
    const x = cx + s * (w - thick) / 2; if (door === undefined) { b.solid('masonry', x, -0.4, cz, thick, high + 0.4, d - thick * 2, o); continue; }
    const a = r.minZ + thick, e = r.maxZ - thick; b.solid('masonry', x, -0.4, (a + door - half) / 2, thick, high + 0.4, door - half - a, o); b.solid('masonry', x, -0.4, (door + half + e) / 2, thick, high + 0.4, e - door - half, o);
    b.solid('masonry', x, doorHigh, door, thick, high - doorHigh, half * 2, o);
    for (const k of [-1, 1]) b.box('masonry', x, 0, door + k * (half + 0.08), thick + 0.16, doorHigh + 0.1, 0.26, { tint: stone(1.15) }); b.box('masonry', x, doorHigh - 0.05, door, thick + 0.18, 0.3, half * 2 + 0.5, { tint: stone(1.15) });
  }
}

/** Forty people asleep, and one awake. */
function almshouse(b: Builder, scene: Scene, materials: Materials, root: TransformNode): { movables: Movable[]; sleepers: TransformNode } {
  const { minX, maxX, minZ, maxZ, high, door } = ALMSHOUSE, x = (minX + maxX) / 2, z = (minZ + maxZ) / 2, w = maxX - minX, d = maxZ - minZ;
  shell(b, ALMSHOUSE, ALMSHOUSE.wall, high, { west: door, east: door }, 1.1, stone(0.95));
  b.box('planks', x, -0.45, z, w, 0.46, d, { tint: 0.5, tile: 2.6 });
  // Two pitches of dark slate on open beams.
  const span = d / 2 + 0.5, rise = span * 0.62, pitch = Math.atan2(rise, span), slope = Math.hypot(span, rise);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const t = (k + 0.5) / 3; b.box('planks', x, high + rise * t - 0.1, z + s * span * (1 - t), w + 0.8, 0.18, slope / 3 + 0.1, { rx: s * pitch, tint: [0.32, 0.33, 0.38], tile: 1.6 }); }
  for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { const a = ((i + 0.5) / 11 * 2 - 1) * (span - 0.4); b.box('masonry', x + s * (w / 2 - 0.3), high - 0.02, z + a, 0.5, rise * (1 - Math.abs(a) / span) - 0.08, d / 11, { tint: stone(0.95) }); }
  for (let i = 0; i < 5; i++) { const bx = minX + 2.4 + i * 3.8; b.box('wood', bx, high - 0.35, z, 0.3, 0.35, d - 1, { tint: 0.5 }); b.beam('wood', [bx, high, z - span + 0.6], [bx, high + rise - 0.2, z], 0.2, { tint: 0.5 }); b.beam('wood', [bx, high, z + span - 0.6], [bx, high + rise - 0.2, z], 0.2, { tint: 0.5 }); }
  b.collision.addBox(x, z, w, d, 0, high + 1, high + 1.2, true);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const wx = minX + 3 + i * 4.6, wz = z + s * (d / 2 - 0.02); b.box('black', wx, 1.9, wz, 0.7, 2.2, 0.08); b.box('masonry', wx, 1.72, wz, 1, 0.16, 0.3, { tint: stone(1.1) }); b.box('metal', wx, 1.9, wz + s * 0.03, 0.05, 2.2, 0.06, { tint: 0.2 }); }
  // Pallets in rows, with the way between the two doors left clear.
  const sleepers = new TransformNode('sleepers', scene), who = new Builder(scene, materials, b.collision, b.atmosphere, sleepers); sleepers.parent = root; who.random = randomFrom(40);
  SLEEPERS.forEach(([sx, sz], i) => {
    const small = i % 5 === 3; b.box('thatch', sx, 0, sz, 0.95, 0.2, 2, { tint: 0.8, rough: 0.04 }); b.box('cloth', sx, 0.19, sz, 0.98, 0.05, 1.9, { tint: [0.34, 0.31, 0.27], rough: 0.02 });
    const long = small ? 1 : 1.35; who.ball('cloth', sx, 0.27, sz + 0.2, 0.5, 0.26, 0.62, { tint: SHUTTERS[i % 4].map((c) => c * 1.1 + 0.04) as Rgb, rough: 0.02 }); who.ball('cloth', sx + 0.04, 0.26, sz - 0.3, 0.4, 0.21, long * 0.72, { tint: SHUTTERS[i % 4].map((c) => c * 1.1 + 0.04) as Rgb, rough: 0.02 }); b.ball('cloth', sx, 0.27, sz + 0.76, 0.52, 0.12, 0.34, { tint: [0.5, 0.47, 0.42] }); who.ball('skin', sx, 0.38, sz + 0.72, 0.2, 0.22, 0.24, { tint: [0.8, 0.62, 0.52] }); who.ball('hair', sx, 0.4, sz + 0.79, 0.23, 0.22, 0.22, { tint: i % 3 ? [0.1, 0.07, 0.05] : [0.4, 0.38, 0.35] });
    b.blocker(sx, 0, sz, 0.95, 0.75, 2);
  });
  b.atmosphere.castShadow(who.build('sleepers', scene, materials, sleepers));
  table(b, minX + 2.2, maxZ - 1.6, 1.6, 0.7); b.box('paper', minX + 2.1, 0.8, maxZ - 1.6, 0.5, 0.04, 0.34, { ry: 0.2 }); bench(b, minX + 4.6, maxZ - 1.2, 1.6);
  brazier(b, minX + 6.2, door + 1.7, 0, 0.8); brazier(b, minX + 13.8, door - 1.7, 0, 0.8); torch(b, minX + 0.75, 2.4, door + 2.3); torch(b, maxX - 0.75, 2.4, door - 2.3);
  b.finish('almshouse', true);
  // The lane behind it, and the grating that shuts it off from the quay.
  b.solid('masonry', LANE.maxX + 0.4, -0.4, (LANE.minZ + LANE.maxZ) / 2, 0.8, 4, LANE.maxZ - LANE.minZ, { tint: stone(0.75), ground: 0.3 }); b.solid('masonry', (LANE.minX + LANE.maxX) / 2 + 0.6, -0.4, LANE.maxZ + 0.4, LANE.maxX - LANE.minX + 1.4, 4, 0.8, { tint: stone(0.75), ground: 0.3 });
  crate(b, LANE.maxX - 0.8, 25.4, 0.8); barrel(b, LANE.maxX - 0.7, 26.6); chest(b, LANE.minX + 1.4, 0, 28.9, Math.PI); b.solid('masonry', LANE.maxX - 0.2, -0.4, LANE.minZ + 0.3, 1.6, 4, 0.7, { tint: stone(0.8) }); b.box('masonry', (LANE.minX + LANE.maxX) / 2, 2.6, LANE.minZ + 0.3, LANE.maxX - LANE.minX, 1, 0.7, { tint: stone(0.8) }); b.blocker((LANE.minX + LANE.maxX) / 2, 2.6, LANE.minZ + 0.3, 5, 1, 0.7);
  b.finish('lane', true);
  const grating = new Movable(scene, root, 'ch3_grating', new Vector3(0, 2.5, 0), 1.8), g = new Builder(scene, materials, b.collision, b.atmosphere, grating.node), mid = LANE.minX + 2; for (let i = 0; i < 9; i++) g.box('metal', LANE.minX + 0.1 + i * 0.48, 0.05, LANE.minZ + 0.3, 0.07, 2.55, 0.07, { tint: 0.3 }); for (const y of [0.45, 1.4, 2.3]) g.box('metal', mid, y, LANE.minZ + 0.3, 4.1, 0.08, 0.05, { tint: 0.3 });
  g.build('grating', scene, materials, grating.node, false); grating.closed.push(b.collision.addBox(mid + 0.05, LANE.minZ + 0.3, 4.2, 0.3, 0, -0.2, 3)); return { movables: [grating], sleepers };
}
/** The pallets: the middle of each, with the head to the north. */
export const SLEEPERS: [number, number][] = [14.4, 17.4, 25, 28].flatMap((z) => Array.from({ length: 8 }, (_, i): [number, number] => [ALMSHOUSE.minX + 5.4 + i * 1.75, z]));

/** The bell tower: the ringing hall, the belfry high above it, and the great bell. */
function bellTower(b: Builder, scene: Scene, materials: Materials, root: TransformNode) {
  const { minX, maxX, minZ, maxZ, wall, high, belfry, door } = TOWER, x = (minX + maxX) / 2, z = (minZ + maxZ) / 2, w = maxX - minX;
  shell(b, TOWER, wall, belfry - 1, { east: door }, 1.5, stone(0.92), 3.6);
  b.box('flagstone', x, -0.5, z, w, 0.53, w, { tint: stone(0.6), tile: 2.6 }); b.solid('planks', x, high, z, w - 1, 0.4, w - 1, { tint: 0.35, tile: 2.4 }); for (let i = 0; i < 4; i++) b.box('wood', x, high - 0.4, minZ + 3.6 + i * 3.6, w - 2, 0.4, 0.4, { tint: 0.4 });
  for (const s of [-1, 1]) for (const y of [11, 16]) { b.box('black', x, y, z + s * (w / 2 + 0.01), 0.8, 2.6, 0.06); b.box('black', x + s * (w / 2 + 0.01), y, z, 0.06, 2.6, 0.8); }
  for (const y of [9.6, belfry - 1.3]) b.box('masonry', x, y, z, w + 0.7, 0.4, w + 0.7, { tint: stone(1.05) });
  // The stair to the belfry, behind its door in the north-west corner.
  b.solid('masonry', minX + wall + 1.5, 0, maxZ - wall - 2.9, 3, 5, 0.4, { tint: stone(0.8) }); b.solid('masonry', minX + wall + 3.1, 0, maxZ - wall - 0.55, 0.4, 5, 1.1, { tint: stone(0.8) }); b.solid('masonry', minX + wall + 3.1, 0, maxZ - wall - 2.75, 0.4, 5, 0.6, { tint: stone(0.8) }); b.solid('masonry', minX + wall + 3.1, 2.4, maxZ - wall - 1.75, 0.4, 2.6, 1.5, { tint: stone(0.8) });
  for (let i = 0; i < 6; i++) b.box('masonry', minX + wall + 2.2 - i * 0.3, 0, maxZ - wall - 1.4, 0.32, 0.3 + i * 0.3, 2.4, { tint: stone(0.7) });
  // Benches, the ringers' board, and a clean circle where many feet have stood.
  bench(b, x + 3, minZ + wall + 0.6, 3, 0); bench(b, x - 2, minZ + wall + 0.6, 3, 0); b.box('planks', x + 2, 1.3, maxZ - wall - 0.06, 2.6, 1.6, 0.1, { tint: 0.8 }); b.box('wood', x + 2, 2.9, maxZ - wall - 0.08, 2.9, 0.14, 0.2, { tint: 0.5 });
  torch(b, maxX - wall - 0.15, 2.7, door - 3.2); torch(b, maxX - wall - 0.15, 2.7, door + 3.2); brazier(b, x + 5.6, maxZ - wall - 1.3, 0, 0.8); brazier(b, x + 5.6, minZ + wall + 1.8, 0, 0.8); torch(b, x - 3.2, 2.7, minZ + wall + 0.15);
  const ropes = ROPES.map(([rx, rz], i) => {
    b.solid('masonry', rx - 0.7, 0, rz, 0.5, 1.1, 0.9, { tint: stone(0.95) }); plate(b, rx - 0.44, 0.62, rz, i);
    const node = new TransformNode(`rope-${i}`, scene); node.parent = root; const g = new Builder(scene, materials, b.collision, b.atmosphere, node); g.beam('thatch', [rx, 0.9, rz], [rx, high, rz], 0.045, { tint: 0.9 }); g.cylinder('cloth', rx, 1.05, rz, 0.1, 0.9, { sides: 8, tint: [[0.5, 0.3, 0.1], [0.16, 0.24, 0.4], [0.5, 0.08, 0.06], [0.16, 0.3, 0.16]][i] as Rgb }); g.build(`rope-${i}`, scene, materials, node, false); return node;
  });
  b.finish('ringing-hall', true);

  // The belfry: open on all four sides, with a parapet.
  b.box('planks', x, belfry - 0.25, z, w, 0.25, w, { tint: 0.5, tile: 2.4 }); b.collision.addFloor(minX, maxX, minZ, maxZ, belfry); b.collision.addBox(x, z, w, w, 0, belfry - 1, belfry - 0.1, true);
  for (const s of [-1, 1]) {
    b.box('masonry', x, belfry - 1, z + s * (w / 2 - 0.35), w, 2, 0.7, { tint: stone(0.95), tile: 3 }); b.box('masonry', x + s * (w / 2 - 0.35), belfry - 1, z, 0.7, 2, w - 1.4, { tint: stone(0.95), tile: 3 }); b.blocker(x, belfry, z + s * (w / 2 - 0.35), w, 3, 0.7); b.blocker(x + s * (w / 2 - 0.35), belfry, z, 0.7, 3, w);
    for (const k of [-1, 0, 1]) { b.box('masonry', x + k * (w / 2 - 0.7), belfry, z + s * (w / 2 - 0.7), 1.3, 6, 1.3, { tint: stone(0.92), tile: 2.6 }); if (!k) b.box('masonry', x + s * (w / 2 - 0.7), belfry, z, 1.3, 6, 1.3, { tint: stone(0.92), tile: 2.6 }); }
  }
  for (const s of [-1, 1]) for (const k of [-1, 1]) b.blocker(x + s * (w / 2 - 0.7), belfry, z + k * (w / 2 - 0.7), 1.4, 6, 1.4);
  b.box('masonry', x, belfry + 5.8, z, w + 0.8, 0.8, w + 0.8, { tint: stone(1) }); for (let i = 0; i < 6; i++) b.box('planks', x, belfry + 6.6 + i * 1.5, z, (w + 0.6) * (1 - i / 6), 1.52, (w + 0.6) * (1 - i / 6), { tint: [0.28, 0.32, 0.34], tile: 1.8 }); b.box('gold', x, belfry + 15.4, z, 0.16, 2.2, 0.16);
  for (const s of [-1, 1]) b.box('wood', x + s * 2.3, belfry, z, 0.45, 4.9, 0.45, { tint: 0.5 }); b.box('wood', x, belfry + 4.6, z, 6, 0.6, 0.6, { tint: 0.5 }); for (const s of [-1, 1]) b.blocker(x + s * 2.3, belfry, z, 0.5, 5, 0.5); b.blocker(x, belfry, z, 2.6, 4.5, 2.6);
  b.box('black', minX + 3.4, belfry + 0.005, maxZ - 3.4, 1.6, 0.02, 1.6); brazier(b, x + 5.6, z + 5.4, belfry, 0.7); b.finish('belfry', true);
  const greatBell = new TransformNode('great-bell', scene); greatBell.parent = root; greatBell.setPivotPoint(new Vector3(x, belfry + 4.6, z)); const g = new Builder(scene, materials, b.collision, b.atmosphere, greatBell);
  g.lathe('gold', x, belfry + 1.5, z, [[1.36, 0], [1.42, 0.1], [1.2, 0.5], [0.98, 1.1], [0.86, 1.8], [0.74, 2.3], [0.4, 2.56], [0.001, 2.6]], 1, 1, { tint: [0.42, 0.36, 0.26] }); g.lathe('metal', x, belfry + 1.5, z, [[1.3, 0.02], [1.08, 0.5], [0.8, 1.4], [0.001, 2.2]], 1, 1, { tint: 0.12 }); g.cylinder('metal', x, belfry + 4, z, 0.4, 0.7, { tint: 0.3 }); g.beam('metal', [x, belfry + 3.4, z], [x, belfry + 1.45, z], 0.12, { tint: 0.25 }); g.ball('metal', x, belfry + 1.2, z, 0.36, 0.42, 0.36, { tint: 0.25 }); g.build('great-bell', scene, materials, greatBell, false);

  const stair = new Movable(scene, root, 'ch3_ropes', new Vector3(0, 2.6, 0), 2.2), q = new Builder(scene, materials, b.collision, b.atmosphere, stair.node), dx = minX + wall + 3.1, dz = maxZ - wall - 1.75;
  q.box('planks', dx, 0.02, dz, 0.16, 2.4, 1.46, { tint: 0.55 }); for (const y of [0.5, 1.7]) q.box('metal', dx + 0.1, y, dz, 0.04, 0.12, 1.4, { tint: 0.3 }); q.build('stair-door', scene, materials, stair.node, false); stair.closed.push(b.collision.addBox(dx, dz, 0.3, 1.6, 0, -0.2, 2.6));
  return { movables: [stair], ropes, greatBell };
}
/** The four ropes, from south to north: the wheatsheaf, the willow, the cockerel and the key. */
export const ROPES: [number, number][] = [[TOWER.minX + 3.6, 15], [TOWER.minX + 3.6, 17.4], [TOWER.minX + 3.6, 19.8], [TOWER.minX + 3.6, 22.2]];
/** A small raised sign on a stone, facing east. */
function plate(b: Builder, x: number, y: number, z: number, kind: number): void {
  const bit = (dz: number, dy: number, w: number, h: number, turn = 0) => b.box('gold', x, y + dy - h / 2, z + dz, 0.05, h, w, { rx: turn, tint: 0.9 });
  if (kind === 0) { bit(0, 0, 0.05, 0.6); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) bit(s * 0.08, 0.02 + i * 0.09, 0.05, 0.15, s * 0.6); }          // A wheatsheaf
  else if (kind === 1) { bit(0, -0.05, 0.07, 0.5); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) bit(s * (0.06 + i * 0.05), 0.14 - i * 0.03, 0.03, 0.3 + i * 0.02); } // A willow
  else if (kind === 2) { b.ball('gold', x, y - 0.03, z, 0.07, 0.24, 0.34); b.ball('gold', x, y + 0.19, z + 0.15, 0.07, 0.16, 0.14); bit(0.15, 0.31, 0.1, 0.07); bit(0.26, 0.19, 0.08, 0.05); for (let i = 0; i < 3; i++) bit(-0.2 - i * 0.03, 0.1 + i * 0.05, 0.05, 0.22, -0.5 - i * 0.25); bit(0.02, -0.22, 0.04, 0.16); } // A cockerel
  else { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; bit(Math.cos(a) * 0.11, 0.19 + Math.sin(a) * 0.11, 0.09, 0.05, -a - Math.PI / 2); } bit(0, -0.1, 0.06, 0.42); bit(0.08, -0.24, 0.14, 0.05); bit(0.07, -0.13, 0.11, 0.05); } // A key
}

function square(b: Builder): void {
  const cz = (SQUARE.minZ + SQUARE.maxZ) / 2;
  // The dry fountain.
  b.lathe('masonry', CX, 0, cz, [[2.3, 0], [2.4, 0.1], [2.4, 0.62], [2.05, 0.66], [2.0, 0.3], [0.001, 0.28]], 1, 1, { tint: stone(0.95), tile: 2 }); b.lathe('masonry', CX, 0.25, cz, [[0.42, 0], [0.3, 0.3], [0.24, 1.3], [0.9, 1.6], [0.95, 1.72], [0.2, 1.7], [0.14, 2.3], [0.001, 2.4]], 1, 1, { tint: stone(1) }); b.blocker(CX, 0, cz, 4.3, 1, 4.3);
  // Market stalls, with the goods still laid out on some of them.
  for (const [x, z, t, colour] of [[-15.4, 10.2, 0, [0.4, 0.1, 0.08]], [-10.4, 9.8, 0.12, [0.2, 0.26, 0.4]], [14.8, 10.4, -0.1, [0.42, 0.34, 0.12]], [-13, 31, Math.PI, [0.16, 0.3, 0.2]], [14, 31.2, Math.PI + 0.1, [0.4, 0.1, 0.08]]] as [number, number, number, Rgb][]) {
    const w = b.world(0, 0); void w; b.setFrame(CX + x, 0, z, t); table(b, 0, 0, 2.6, 1, 0); for (const [px, pz] of [[-1.3, -0.6], [1.3, -0.6], [-1.3, 0.7], [1.3, 0.7]]) b.box('wood', px, 0, pz, 0.09, pz > 0 ? 2.1 : 2.5, 0.09, { tint: 0.5 });
    for (let i = 0; i < 6; i++) b.box('cloth', (i - 2.5) * 0.47, 2.24, 0.05, 0.46, 0.04, 1.75, { rx: 0.24, tint: i % 2 ? colour : [0.6, 0.56, 0.48], rough: 0.03 }); for (let i = 0; i < 4; i++) b.cylinder('planks', (i - 1.5) * 0.55, 0.79, b.between(-0.2, 0.2), 0.34, 0.14, { top: 1.2, tint: 0.6 });
  }
  b.setFrame(0, 0, 0); barrel(b, CX + 17.6, 8.2); crate(b, CX + 18.4, 9.2, 0.8); crate(b, CX - 18.6, 31.6, 0.8); bench(b, CX - 6.4, 31.6, 1.8, 0); bench(b, CX + 6.8, 8.4, 1.8, 0);
  // A pyre of furniture that somebody meant to light as a signal.
  brazier(b, CX + 9.4, 27.4, 0, 0.9); brazier(b, CX - 9.4, 14.4, 0, 0.9);
  // The ringers' own graves, behind the tower.
  for (let i = 0; i < 7; i++) grave(b, CX - 43.6 + (i % 2) * 2.4, 14 + i * 2.4, i); for (const [x, z] of [[-41, 32.2], [-30, 32.4]]) { b.beam('bark', [CX + x, -0.2, z], [CX + x + 0.4, 3.4, z], 0.3); for (let i = 0; i < 6; i++) b.beam('bark', [CX + x + 0.3, 2 + i * 0.24, z], [CX + x + Math.cos(i * 1.3) * 1.8, 3.4 + i * 0.24, z + Math.sin(i * 1.3) * 1.5], 0.09); b.blocker(CX + x, 0, z, 0.5, 4, 0.5); }
  rubble(b, CX + 34, 32.4, 1.1, 2); crate(b, CX + 22, 31.4, 0.7); b.finish('bell-square', true);
}

/** The Court of Kings: arcades down both sides, four plinths, and the palace front. The statues themselves are figures (see CityLife.ts). */
function kingsCourt(b: Builder, scene: Scene, materials: Materials, root: TransformNode): Movable[] {
  const { minX, maxX, minZ, maxZ } = COURT, front = maxZ;
  for (const s of [-1, 1]) {
    b.solid('masonry', CX + s * 16.6, -0.4, (minZ + maxZ) / 2 + 3, 1.2, 7, maxZ - minZ - 6, { tint: stone(0.88), ground: 0.25, tile: 3 }); merlons(b, minZ + 6, maxZ, CX + s * 16.4, 6.6, true); b.solid('masonry', CX + s * 16.6, -0.4, minZ + 3, 1.2, 7, 6, { tint: stone(0.88) });
    for (let z = minZ + 8; z < maxZ - 1; z += 4.4) { b.lathe('masonry', CX + s * 13.6, 0, z, [[0.5, 0], [0.5, 0.25], [0.34, 0.4], [0.31, 3.6], [0.48, 3.9], [0.48, 4.1]], 1, 1, { tint: stone(1.02) }); b.blocker(CX + s * 13.6, 0, z, 0.8, 4, 0.8); }
    b.box('masonry', CX + s * 13.8, 4.1, (minZ + maxZ) / 2 + 3, 1.2, 0.6, maxZ - minZ - 6.4, { tint: stone(1.02) }); b.box('planks', CX + s * 14.9, 4.7, (minZ + maxZ) / 2 + 3, 3.6, 0.14, maxZ - minZ - 6, { rz: s * 0.16, tint: [0.32, 0.33, 0.38], tile: 1.6 });
  }
  void minX; void maxX;
  for (const s of STATUES) { b.solid('masonry', s.x, 0, s.z, 2.2, 0.35, 2.2, { tint: stone(0.95) }); b.lathe('masonry', s.x, 0.35, s.z, [[0.95, 0], [0.95, 0.14], [0.8, 0.22], [0.8, 0.82], [0.92, 0.95], [0.001, 0.96]], 1, 1, { tint: stone(1.05) }); b.blocker(s.x, 0, s.z, 1.7, 3.4, 1.7);
    for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) b.box('gold', s.x + dx * 1.0, 0.355, s.z + dz * 1.0, 0.12 + Math.abs(dz) * 0.0, 0.02, 0.12, { ry: Math.PI / 4 }); }
  for (const [x, z] of [[-4.4, 63], [4.4, 63], [-4.4, 38], [4.4, 38]]) brazier(b, CX + x, z, 0, 1);
  // A path of red, faded to brown, up to the gate.
  b.box('cloth', CX, 0.004, (minZ + maxZ) / 2 + 2, 2.8, 0.012, maxZ - minZ - 4, { tint: [0.2, 0.04, 0.035], rough: 0.004 });
  // The palace front.
  for (const s of [-1, 1]) {
    b.solid('masonry', CX + s * 9.6, -0.5, front + 1, 15, 15.5, 2, { tint: stone(0.98), ground: 0.2, tile: 3 }); merlons(b, CX + s * 9.6 - 7.5, CX + s * 9.6 + 7.5, front + 0.3, 15); b.solid('masonry', CX + s * 5, -0.4, front - 0.5, 2.2, 19, 2.6, { tint: stone(1.02), ground: 0.2, tile: 3 }); merlons(b, CX + s * 5 - 1.1, CX + s * 5 + 1.1, front - 1.5, 18.6);
    b.box('cloth', CX + s * 9.4, 5, front - 0.06, 1.8, 7, 0.05, { tint: RED, rough: 0.05 }); b.box('black', CX + s * 12.6, 6, front - 0.02, 0.8, 4, 0.05); torch(b, CX + s * 3.2, 3, front - 0.2);
  }
  b.box('masonry', CX, 4.7, front + 1, 4.4, 10.3, 2, { tint: stone(0.98), tile: 3 }); b.blocker(CX, 4.7, front + 1, 4.4, 10.3, 2); b.box('gold', CX, 6.4, front - 0.05, 1.7, 0.4, 0.1); for (let i = 0; i < 5; i++) b.box('gold', CX - 0.76 + i * 0.38, 6.8, front - 0.05, 0.16, i % 2 ? 0.4 : 0.7, 0.1); b.box('flagstone', CX, -0.5, front + 1, 5, 0.505, 2.6, { tint: stone(0.7) });
  b.finish('court-of-kings', true);
  const gate = new Movable(scene, root, 'ch3_kings', new Vector3(0, 4.6, 0), 4.2, 0.6), g = new Builder(scene, materials, b.collision, b.atmosphere, gate.node);
  for (const s of [-1, 1]) { g.box('planks', CX + s * 1.1, 0.02, front + 0.7, 2.16, 4.66, 0.2, { tint: 0.4 }); for (const y of [0.7, 2.3, 3.9]) g.box('metal', CX + s * 1.1, y, front + 0.58, 2.1, 0.16, 0.05, { tint: 0.32 }); g.box('gold', CX + s * 0.35, 2, front + 0.55, 0.14, 0.5, 0.08); }
  g.build('palace-gate', scene, materials, gate.node, false); gate.closed.push(b.collision.addBox(CX, front + 0.7, 4.5, 0.5, 0, -0.2, 4.8)); return [gate];
}

/** The throne hall. Everything is in its place except the King and the floor. */
function throneHall(b: Builder, scene: Scene, materials: Materials, root: TransformNode): TransformNode {
  const { minX, maxX, minZ, maxZ, high } = THRONE_HALL, x = CX, z = (minZ + maxZ) / 2, w = maxX - minX, d = maxZ - minZ, pit = PIT;
  // The floor is laid round the opening behind the throne.
  for (const [x0, x1, z0, z1] of [[minX, maxX, minZ, pit.minZ], [minX, pit.minX, pit.minZ, pit.maxZ], [pit.maxX, maxX, pit.minZ, pit.maxZ], [minX, maxX, pit.maxZ, maxZ]]) b.box('flagstone', (x0 + x1) / 2, -0.5, (z0 + z1) / 2, x1 - x0, 0.51, z1 - z0, { tint: [0.55, 0.53, 0.55], tile: 2.6 });
  for (const s of [-1, 1]) { b.solid('masonry', x + s * (w / 2 + 0.6), -0.5, z, 1.2, high + 0.5, d, { tint: stone(0.75), tile: 3 }); }
  b.solid('masonry', x, -0.5, maxZ + 0.6, w + 2.4, high + 0.5, 1.2, { tint: stone(0.75), tile: 3 }); b.solid('planks', x, high, z, w + 2.4, 0.4, d + 1.2, { tint: 0.28, tile: 3 });
  for (let pz = minZ + 5; pz < maxZ - 7; pz += 6) for (const s of [-1, 1]) {
    b.lathe('masonry', x + s * 8.4, 0, pz, [[0.95, 0], [0.95, 0.3], [0.66, 0.5], [0.6, 8.6], [0.95, 9.3], [0.95, 9.6]], 1, 1, { tint: stone(0.85) }); b.blocker(x + s * 8.4, 0, pz, 1.4, 9.6, 1.4); b.beam('masonry', [x + s * 8.4, 9.5, pz], [x + s * 3.4, high - 0.1, pz], 0.5, { tint: stone(0.8) }); b.beam('masonry', [x + s * 8.4, 9.5, pz], [x + s * 12.8, high - 1, pz], 0.5, { tint: stone(0.8) });
    b.box('cloth', x + s * 12.9, 3, pz + 3, 0.05, 7, 1.9, { tint: RED, rough: 0.04 });
  }
  for (const pz of [minZ + 5, minZ + 17]) for (const s of [-1, 1]) brazier(b, x + s * 6.6, pz, 0, 1.1); for (const s of [-1, 1]) brazier(b, x + s * 5.4, THRONE.z - 1.4, 0, 1.1);
  b.box('cloth', x, 0.012, (minZ + THRONE.z - 3) / 2, 3, 0.014, THRONE.z - 3 - minZ, { tint: [0.34, 0.03, 0.035], rough: 0.004 });
  // Two steps, the throne, and the crown on the seat of it.
  b.solid('masonry', x, -0.1, THRONE.z + 0.2, 8, 0.3, 5, { tint: stone(0.95) }); b.solid('masonry', x, 0.2, THRONE.z + 0.6, 6, 0.2, 3.8, { tint: stone(1.02) });
  const y = THRONE.step, tz = THRONE.z + 0.6; b.box('wood', x, y, tz, 1.5, 0.62, 1.1, { tint: 0.45 }); b.box('cloth', x, y + 0.62, tz - 0.05, 1.3, 0.12, 0.95, { tint: RED }); b.box('wood', x, y, tz + 0.55, 1.6, 3, 0.18, { tint: 0.45 }); for (const s of [-1, 1]) { b.box('wood', x + s * 0.72, y, tz, 0.16, 1.15, 1.1, { tint: 0.45 }); b.box('gold', x + s * 0.74, y + 3, tz + 0.55, 0.16, 0.5, 0.2); } b.box('gold', x, y + 3, tz + 0.55, 0.3, 0.8, 0.2); b.blocker(x, 0, tz + 0.1, 1.7, 3.4, 1.3);
  const crown = new TransformNode('crown', scene); crown.parent = root; const c = new Builder(scene, materials, b.collision, b.atmosphere, crown);
  c.lathe('gold', x + 0.05, y + 0.76, tz - 0.1, [[0.15, 0], [0.16, 0.01], [0.16, 0.08], [0.15, 0.08]], 1, 1, { rz: 0.1 }); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.box('gold', x + 0.05 + Math.cos(a) * 0.155, y + 0.83, tz - 0.1 + Math.sin(a) * 0.155, 0.04, i % 2 ? 0.07 : 0.12, 0.04, { ry: -a }); } c.finish('crown', true);
  // Where the floor has been opened, from beneath.
  b.box('black', x, -6, (pit.minZ + pit.maxZ) / 2, pit.maxX - pit.minX, 0.1, pit.maxZ - pit.minZ); for (const s of [-1, 1]) { b.box('ancient', x + s * (pit.maxX - pit.minX) / 2, -6, (pit.minZ + pit.maxZ) / 2, 0.3, 5.9, pit.maxZ - pit.minZ, { tint: 0.7 }); b.box('ancient', x, -6, s < 0 ? pit.minZ : pit.maxZ, pit.maxX - pit.minX, 5.9, 0.3, { tint: 0.7 }); }
  for (let i = 0; i < 9; i++) b.box('ancient', x - 1.6 + i * 0.42, -0.3 - i * 0.34, pit.minZ + 1, 0.44, 0.3, 1.6, { tint: 1 });
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; b.rock('flagstone', x + Math.cos(a) * 2.75, 0.06, (pit.minZ + pit.maxZ) / 2 + Math.sin(a) * 1.75, b.between(0.3, 0.7), 0.24, b.between(0.3, 0.6), { ry: a * 3, rz: 0.4, tint: [0.55, 0.53, 0.55] }); } b.blocker(x, -1, (pit.minZ + pit.maxZ) / 2, pit.maxX - pit.minX + 0.6, 2, pit.maxZ - pit.minZ + 0.5);
  b.atmosphere.addLight(x, 0.4, (pit.minZ + pit.maxZ) / 2, DEEP_LIGHT, 7, 9); for (const s of [-1, 1]) b.atmosphere.addLight(x + s * 4, 7, minZ + 14, EMBER, 5, 16);
  // The slab that was the floor, leaning where it fell, with writing on its underside.
  b.solid('ancient', x + 6.2, -0.2, 105.4, 3, 2.7, 0.4, { rx: 0.22, tint: 1.5 }); for (let i = 0; i < 4; i++) b.box('black', x + 6.2, 1.95 - i * 0.42, 105.0 + (1.95 - i * 0.42) * 0.22 - 0.18, 2.2 - (i === 3 ? 1 : 0), 0.1, 0.03, { rx: 0.22 });
  b.finish('throne-hall', true); return crown;
}
const PIT: Rect = { minX: CX - 2.2, maxX: CX + 2.2, minZ: 104.2, maxZ: 107 };

/** The rest of the city: roofs, towers and the outer wall, seen over the houses and from the belfry. Nobody can go there. */
function skyline(b: Builder): void {
  b.random = randomFrom(71); let n = 0;
  for (const [x, z, w, d] of [[CX - 110, -10, 126, 240], [CX + 110, -10, 126, 240], [CX, 150, 94, 80], [CX - 31, 88, 32, 44], [CX + 31, 88, 32, 44]]) b.box('dirt', x, -0.6, z, w, 0.5, d, { tint: 0.5, tile: 5 });
  for (let gx = -118; gx <= 118; gx += 13) for (let gz = -86; gz <= 150; gz += 14) {
    const inside = Math.abs(gx) < 54 && gz < 72 || Math.abs(gx) < 22 && gz < 120; if (inside || b.random() < 0.12) continue;
    const x = CX + gx + b.between(-2, 2), z = gz + b.between(-2, 2), w = b.between(7, 10), d = b.between(7, 11), h = b.between(4.5, 8.5), rise = w * 0.42, turn = b.random() < 0.5 ? 0 : Math.PI / 2;
    b.setFrame(x, 0, z, turn); b.box('plaster', 0, -0.5, 0, w, h + 0.5, d, { tint: PLASTERS[n % 5].map((c) => c * 0.8) as Rgb, ground: 0.3, tile: 3 });
    for (const s of [-1, 1]) b.box('planks', s * w * 0.27, h + rise / 2 - 0.1, 0, Math.hypot(w / 2, rise) + 0.3, 0.2, d + 0.5, { rz: -s * Math.atan2(rise, w / 2), tint: [0.33, 0.34, 0.39], tile: 1.8 });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.box('black', (i - 1) * w * 0.28, h * 0.62, s * (d / 2 + 0.02), 0.8, 1.1, 0.05); b.box('masonry', w * 0.2, h, -d * 0.2, 0.8, rise + 1.3, 0.8, { tint: stone(0.6) });
    b.setFrame(0, 0, 0); if (++n % 30 === 0) b.finish(`skyline-${n}`, false);
  }
  for (const s of [-1, 1]) { b.box('masonry', CX + s * 128, -0.5, 24, 3, 11, 240, { tint: stone(0.8), tile: 4 }); for (let z = -90; z < 150; z += 34) b.box('masonry', CX + s * 128, -0.5, z, 7, 16, 7, { tint: stone(0.85), tile: 3 }); b.box('masonry', CX + s * 88, -0.5, -94, 82, 10.5, 2.4, { tint: stone(0.85), tile: 4 }); }
  b.box('masonry', CX, -0.5, 148, 260, 11, 3, { tint: stone(0.8), tile: 4 });
  // The palace, rising behind the throne hall.
  for (const [x, z, w, h] of [[-11, 114, 9, 27], [11, 114, 9, 22], [0, 122, 16, 34], [-20, 104, 7, 18], [20, 100, 7, 20]]) { b.box('masonry', CX + x, -0.5, z, w, h, w, { tint: stone(0.95), tile: 4 }); for (let i = 0; i < 4; i++) b.box('planks', CX + x, h - 0.5 + i * w * 0.3, z, w * (1.06 - i / 4), w * 0.31, w * (1.06 - i / 4), { tint: [0.28, 0.32, 0.36] }); for (const y of [0.4, 0.65]) b.box('black', CX + x, h * y, z - w / 2 - 0.03, 0.7, 2.4, 0.05); }
  b.finish('skyline-last', false);
}
