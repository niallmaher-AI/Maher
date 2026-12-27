/** Builds Harrowmere: the houses from data/village.ts, plus the special buildings and landmarks. */
import { Color3, CreatePlane, Mesh, type PBRMaterial, TransformNode, Vector3, type Scene } from '@babylonjs/core';
import { CHAPEL, CHAPEL_STAIR, HOUSES, HUNTERS_CAMP, SMITHY, STANDING_STONES, TAVERN, TAVERN_HATCH } from '../data/village';
import type { Atmosphere } from './Atmosphere';
import { Builder } from './Builder';
import { ruin } from './Building';
import type { CollisionWorld } from './CollisionWorld';
import { drawGlyph, type Glyph, type Materials } from './Materials';
import { Movable } from './Movable';
import { barrel, bench, brazier, cart, crate, fence, grave, rubble, table, torch } from './Props';
import { randomFrom } from './Noise';
import { terrainHeight } from './Terrain';

/** Colour of the shafts of light in the chapel, in full sunshine. */
export const SHAFT_LIGHT = new Color3(0.30, 0.225, 0.14);
export interface VillageParts { movables: Movable[]; glyphs: Record<Glyph, Mesh>; /** The shafts of light in the chapel. */ shaft: PBRMaterial }

export function buildVillage(scene: Scene, materials: Materials, collision: CollisionWorld, atmosphere: Atmosphere, root: TransformNode): VillageParts {
  const make = (parent = root) => new Builder(scene, materials, collision, atmosphere, parent);
  const movables: Movable[] = [];
  for (const house of HOUSES) { const b = make(); ruin(b, house); extras(b, house.id); b.finish(house.id, true); }
  tavern(make(), make, scene, root, collision, movables);
  smithy(make());
  const { glyphs, shaft } = chapel(make(), make, scene, materials, root, collision, movables);
  square(make());
  outskirts(make());
  return { movables, glyphs, shaft };
}

/** Details that belong to one particular house. */
function extras(b: Builder, id: string): void {
  if (id === 'maren') {
    for (let i = 0; i < 6; i++) b.beam('cloth', [-3 + i * 0.5, 2.6, -2.5], [-3 + i * 0.5 + 0.05, 2.1, -2.5], 0.07, { tint: [0.13, 0.17, 0.08] }); // Drying herbs
    b.flame(-3.2, 0.35, -1, 0.55);
  }
  if (id === 'brannoc') { b.box('cloth', 1.6, 0.1, 1.2, 0.8, 0.12, 1.9, { tint: [0.2, 0.03, 0.03], rough: 0.05 }); b.flame(-2.8, 0.35, -1, 0.35); }
  if (id === 'cooperage') {
    for (const [x, z] of [[-3.8, 2.6], [-3.1, 3.0], [3.9, 2.8], [3.4, 1.9]]) barrel(b, x, z);
    table(b, -2.6, -1.2, 2.2, 0.9); b.box('metal', -2.6, 0.79, -1.2, 0.08, 0.05, 0.5, { tint: 0.4 });
    b.box('planks', 1.1, 0.02, -0.4, 1.3, 0.09, 1.3, { tint: 0.7 });               // Cellar trapdoor
    b.beam('charred', [-0.4, 0.25, -1.4], [2.4, 0.75, 0.7], 0.26, { tint: 1.8 });    // The beam pinning it shut
  }
  if (id === 'east-5') { table(b, 0.4, 0.6, 1.6, 0.9); b.box('cloth', 2.4, 0.08, -1.2, 0.8, 0.12, 1.9, { tint: [0.25, 0.03, 0.03] }); b.flame(1, 0.79, 0.6, 0.12, false); }
}

function floorAround(b: Builder, hole: { minX: number; maxX: number; minZ: number; maxZ: number }, area: { minX: number; maxX: number; minZ: number; maxZ: number }, material: 'planks' | 'flagstone', tint: number): void {
  b.setFrame(0, 0, 0);
  for (const [x0, x1, z0, z1] of [[area.minX, area.maxX, area.minZ, hole.minZ], [area.minX, area.maxX, hole.maxZ, area.maxZ], [area.minX, hole.minX, hole.minZ, hole.maxZ], [hole.maxX, area.maxX, hole.minZ, hole.maxZ]]) {
    b.box(material, (x0 + x1) / 2, -0.24, (z0 + z1) / 2, x1 - x0, 0.3, z1 - z0, { tint, tile: 2.6 });
    b.collision.addFloor(x0, x1, z0, z1, 0.06);
    b.blocker((x0 + x1) / 2, -0.5, (z0 + z1) / 2, x1 - x0, 0.45, z1 - z0, 0, true); // Stops the camera looking up through the earth.
  }
}

type Make = (parent?: TransformNode) => Builder;

function tavern(b: Builder, make: Make, scene: Scene, root: TransformNode, collision: CollisionWorld, movables: Movable[]): void {
  ruin(b, { ...TAVERN, noFloor: true });
  // Bar, tables and stools. Local +z is east, towards the square; local +x is south.
  b.solid('planks', 4.6, 0, -4.6, 0.7, 1.1, 3.6, { tint: 0.55 }); b.box('planks', 4.6, 1.1, -4.6, 0.95, 0.07, 3.9, { tint: 0.75 });
  for (const [x, z] of [[6.2, -5.8], [6.2, -4.9]]) barrel(b, x, z);
  for (const [x, z, r] of [[4.2, 2.5, 0.2], [-3.6, 3.2, -0.4], [-4.4, -1.2, 0.1]]) { table(b, x, z, 1.7, 0.95, r); bench(b, x, z + 0.85, 1.5, r); bench(b, x, z - 0.85, 1.5, r); }
  rubble(b, -5.2, -5.2, 1.2, 4);
  b.flame(-6.2, 0.35, -1.7, 0.5);
  // The sign: a lantern under water.
  b.beam('wood', [2.6, 3.1, 7.1], [2.6, 3.1, 8.5], 0.1, { tint: 0.5 }); b.box('planks', 2.6, 2.15, 7.9, 0.08, 0.75, 1.0, { rx: 0.1, tint: 0.6 });
  b.ball('gold', 2.55, 2.52, 7.9, 0.1, 0.3, 0.24, { tint: 0.6 }); b.beam('metal', [2.6, 3.0, 7.6], [2.6, 2.85, 7.6], 0.03, { tint: 0.3 });
  const area = { minX: -32.95, maxX: -19.05, minZ: -2.95, maxZ: 10.95 };
  floorAround(b, TAVERN_HATCH, area, 'planks', 0.45);
  b.finish('tavern', true);

  // The hatch and the barrels that hide it. The trapdoor covers the whole staircase, as a loading hatch would.
  const h = TAVERN_HATCH, cx = (h.minX + h.maxX) / 2, cz = (h.minZ + h.maxZ) / 2;
  const hatch = new Movable(scene, root, 'hatch_open', new Vector3(2.5, 0.04, 0), 1.8);
  const lid = make(hatch.node); lid.random = randomFrom(3);
  lid.box('planks', cx, -0.04, cz, h.maxX - h.minX + 0.05, 0.11, h.maxZ - h.minZ + 0.05, { tint: 0.6, tile: 1.6 });
  for (const z of [1, 4.4]) lid.box('metal', cx, 0.05, z, 2.3, 0.035, 0.12, { tint: 0.2 });
  lid.build('hatch', scene, lid.materials, hatch.node, false).forEach((m) => { m.receiveShadows = true; });
  const cover = collision.addFloor(h.minX, h.maxX, h.minZ, h.maxZ, 0.07);
  hatch.closed.push(cover, collision.addBox(cx, cz, h.maxX - h.minX, h.maxZ - h.minZ, 0, -0.5, -0.05, true));
  hatch.opened.push(collision.addHole(h.minX, h.maxX, h.minZ, h.maxZ, false));
  movables.push(hatch);
  const casks = new Movable(scene, root, 'hatch_open', new Vector3(0, 0, 2.6), 1.6);
  const c = make(casks.node); c.random = randomFrom(9);
  const before = collision.boxes.length;
  for (const [x, z] of [[-29.6, 3.4], [-28.7, 3.6], [-29.2, 4.4]]) barrel(c, x, z);
  casks.closed.push(...collision.boxes.slice(before));
  c.build('casks', scene, c.materials, casks.node, false);
  movables.push(casks);
}

function smithy(b: Builder): void {
  ruin(b, SMITHY);
  // Local +z faces west, towards the square.
  b.solid('masonry', -2.6, 0, -2.2, 2.2, 0.95, 1.6, { tint: 0.6 }); b.box('charred', -2.6, 0.93, -2.2, 1.7, 0.08, 1.1, { tint: 1.5 });
  b.box('masonry', -2.6, 2.0, -2.9, 2.0, 3.6, 0.7, { tint: 0.6, soot: 0.4 }); b.flame(-2.6, 0.98, -2.2, 0.5);
  b.cylinder('wood', 0.2, 0, 0.2, 0.55, 0.55, { tint: 0.4 }); // Anvil on its block
  b.box('metal', 0.2, 0.55, 0.2, 0.2, 0.14, 0.3, { tint: 0.25 }); b.box('metal', 0.2, 0.68, 0.2, 0.26, 0.13, 0.62, { tint: 0.3 }); b.lathe('metal', 0.2, 0.745, 0.5, [[0.0, 0], [0.065, 0.0], [0.01, 0.28]], 1, 1, { rx: Math.PI / 2, tint: 0.3 });
  b.blocker(0.2, 0, 0.2, 0.55, 0.85, 0.7);
  table(b, 3.4, -2.6, 1.6, 0.8); for (let i = 0; i < 4; i++) b.beam('metal', [2.6 + i * 0.32, 1.2, -3.75], [2.65 + i * 0.32, 2.3, -3.8], 0.03, { tint: 0.4 }, 0.06);
  b.solid('masonry', 3.1, 0, 1.6, 0.95, 0.5, 0.95, { tint: 0.6 }); // Quenching trough
  b.cylinder('masonry', -0.2, 0, -2.4, 0.9, 0.34, { sides: 18, tint: 0.8, rz: 0 });
  b.finish('smithy', true);
}

function chapel(b: Builder, make: Make, scene: Scene, materials: Materials, root: TransformNode, collision: CollisionWorld, movables: Movable[]): Omit<VillageParts, 'movables'> {
  ruin(b, { ...CHAPEL, noFloor: true, tallWindows: true });
  b.setFrame(0, 0, 0); b.random = randomFrom(50);
  // Buttresses along both sides, and the broken bell tower beside the door.
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const z = 44 + i * 4.6; b.solid('masonry', s * 5.55, -0.2, z, 0.85, 3.4, 0.75, { tint: 0.75, ground: 0.4 }); b.box('masonry', s * 5.4, 3.2, z, 0.5, 1.3, 0.65, { tint: 0.75, rz: s * 0.15 }); }
  for (const [x, z, sx, sz, h] of [[-9.6, 43, 0.6, 4.4, 9.5], [-7.4, 45.2, 4.4, 0.6, 11], [-7.4, 40.8, 4.4, 0.6, 7.2], [-5.35, 43, 0.6, 4.4, 10]]) {
    b.solid('masonry', x, -0.2, z, sx, h * 0.6, sz, { tint: 0.85, ground: 0.35 });
    for (let i = 0; i < 5; i++) { const t = (i + 0.5) / 5 - 0.5; b.box('masonry', x + (sx > 1 ? t * sx : 0), h * 0.6 - 0.25, z + (sz > 1 ? t * sz : 0), sx > 1 ? sx / 5 : sx, h * (0.12 + b.random() * 0.4), sz > 1 ? sz / 5 : sz, { tint: 0.85, rough: 0.05 }); }
  }
  rubble(b, -10.6, 38.6, 1.9, 4);
  b.lathe('metal', -9.2, 0.35, 37.4, [[0.02, 0.9], [0.22, 0.86], [0.3, 0.6], [0.36, 0.25], [0.52, 0]], 1, 1, { rx: 1.15, ry: 0.6, tint: [0.42, 0.3, 0.15], sides: 20 }); // The fallen bell
  // Pews: some overturned, a clear aisle down the middle.
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) if (!(i === 1 && s === 1)) { bench(b, s * 2.75, 42.8 + i * 1.25, 2.6, b.between(-0.07, 0.07)); b.box('planks', s * 2.75, 0.42, 42.62 + i * 1.25, 2.6, 0.5, 0.05, { tint: 0.5, rx: -0.08 }); }
  b.box('planks', 2.9, 0.1, 44.1, 2.5, 0.06, 0.5, { rz: 0.12, ry: 0.5, tint: 0.5 });
  b.box('ancient', 0, 0.02, 56.6, 7.5, 0.22, 3.2, { tint: 0.9 }); collision.addFloor(-3.75, 3.75, 55, 58.2, 0.24); // Raised chancel
  table(b, -3.4, 57.6, 1.2, 0.6); torch(b, 4.6, 2.1, 47.5); torch(b, -4.6, 2.1, 47.5); torch(b, 1.9, 2.3, 58.6); torch(b, -1.9, 2.3, 58.6);
  // Two great swords carved into the end wall, far older than the chapel around them.
  for (const s of [-1, 1]) { b.beam('ancient', [s * 0.95, 4.9, 58.72], [-s * 0.75, 1.3, 58.72], 0.16, { tint: s < 0 ? 1.9 : 0.5 }, 0.24); b.box('ancient', -s * 0.42, 1.85, 58.7, 0.85, 0.16, 0.16, { rz: -s * 0.44, tint: s < 0 ? 1.9 : 0.5 }); }
  floorAround(b, CHAPEL_STAIR, { minX: -4.95, maxX: 4.95, minZ: 41.05, maxZ: 58.95 }, 'flagstone', 0.72);

  // The four rune stones.
  const glyphs = {} as Record<Glyph, Mesh>;
  for (const [glyph, x, z] of [['sun', -3.4, 53.2], ['moon', 3.4, 48.2], ['crown', -3.4, 48.2], ['blades', 3.4, 53.2]] as const) {
    b.setFrame(x, 0, z, 0);
    b.solid('ancient', 0, 0, 0, 0.72, 1.05, 0.72, { tint: 1.1, rough: 0.02, ground: 0.3 }); b.box('ancient', 0, 0, 0, 0.95, 0.18, 0.95, { tint: 1 });
    const plate = CreatePlane(`glyph:${glyph}`, { size: 0.62 }, scene);
    plate.rotation.x = Math.PI / 2; plate.position.set(x, 1.075, z); plate.parent = root; plate.isPickable = false;
    plate.material = materials.drawn(`glyph:${glyph}`, 256, (c, s) => drawGlyph(c, s, glyph), { emissive: new Color3(0.08, 0.075, 0.07) });
    glyphs[glyph] = plate;
  }
  b.finish('chapel', true);

  // The altar slides back and the slab beneath it sinks, opening the stairs.
  const altar = new Movable(scene, root, 'altar_open', new Vector3(0, 0, 5.2), 3.2, 0.6);
  const a = make(altar.node); a.setFrame(0, 0, 49.9);
  a.box('ancient', 0, 0.06, 0, 2.5, 0.2, 1.4, { tint: 1.15 }); a.box('ancient', 0, 0.26, 0, 2.0, 0.72, 0.95, { tint: 1.0, ground: 0.25 }); a.box('ancient', 0, 0.98, 0, 2.4, 0.16, 1.25, { tint: 1.3 });
  a.cylinder('gold', -0.8, 1.14, 0, 0.09, 0.3, { sides: 8, tint: 0.6 }); a.cylinder('gold', 0.8, 1.14, 0, 0.09, 0.3, { sides: 8, tint: 0.6 }); a.box('cloth', 0, 1.13, 0, 0.7, 0.03, 1.35, { tint: [0.25, 0.04, 0.05] });
  a.build('altar', scene, materials, altar.node, false);
  altar.closed.push(collision.addBox(0, 49.9, 2.4, 1.25, 0, 0, 1.15)); altar.opened.push(collision.addBox(0, 55.1, 2.4, 1.25, 0, 0, 1.4));
  altar.opened.forEach((o) => { o.enabled = false; });
  movables.push(altar);
  const s = CHAPEL_STAIR, slab = new Movable(scene, root, 'altar_open', new Vector3(0, -0.75, 6), 2.6, 2.4, true);
  const f = make(slab.node); f.box('ancient', 0, -0.2, (s.minZ + s.maxZ) / 2, s.maxX - s.minX, 0.26, s.maxZ - s.minZ, { tint: 0.95, tile: 2 });
  f.build('slab', scene, materials, slab.node, false);
  slab.closed.push(collision.addFloor(s.minX, s.maxX, s.minZ, s.maxZ, 0.06), collision.addBox(0, (s.minZ + s.maxZ) / 2, 2.4, 5.5, 0, -0.5, -0.05, true));
  slab.opened.push(collision.addHole(s.minX, s.maxX, s.minZ, s.maxZ, false));
  movables.push(slab);

  // Shafts of daylight through the broken roof.
  const shaft = materials.drawn('shaft', 128, (c, n) => {
    const g = c.createLinearGradient(0, 0, n, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, n, n); c.globalCompositeOperation = 'destination-in';
    const v = c.createLinearGradient(0, 0, 0, n); v.addColorStop(0, 'rgba(0,0,0,.9)'); v.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = v; c.fillRect(0, 0, n, n);
  }, { emissive: SHAFT_LIGHT.clone(), additive: true });
  for (const [x, z, w] of [[-1.2, 44, 1.6], [1.4, 47.6, 2.2], [-0.6, 51, 1.4], [2.2, 54.4, 1.7]]) {
    const p = CreatePlane('shaft', { width: w, height: 9 }, scene);
    p.material = shaft; p.position.set(x - 1.5, 3.7, z - 1); p.rotation.set(0.32, 0.55, -0.5); p.parent = root; p.isPickable = false;
  }
  return { glyphs, shaft };
}

function square(b: Builder): void {
  b.random = randomFrom(12);
  b.setFrame(0, 0, 2);
  // The well.
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; b.box('masonry', Math.sin(a) * 0.95, 0, Math.cos(a) * 0.95, 0.52, 0.85, 0.34, { ry: a, tint: b.between(0.7, 1), rough: 0.02 }); }
  b.cylinder('black', 0, 0.35, 0, 1.6, 0.05, { sides: 18 }); b.blocker(0, 0, 0, 2.0, 0.95, 2.0);
  for (const s of [-1, 1]) b.box('charred', s * 1.05, 0, 0, 0.15, 2.4, 0.15, { tint: 2, rz: s * 0.02 });
  b.beam('wood', [-1.15, 1.75, 0], [1.15, 1.75, 0], 0.13, { tint: 0.5 }); b.beam('charred', [-1.3, 2.35, 0], [1.1, 2.5, 0], 0.13, { tint: 2 });
  b.box('thatch', 0.35, 2.3, 0.45, 1.6, 0.1, 1.1, { rx: 0.65, tint: 0.45, rough: 0.04 });
  b.setFrame(0, 0, 0);
  // Notice board.
  for (const s of [-1, 1]) b.box('wood', 5.5 + s * 0.8, 0, -9.5, 0.12, 2.1, 0.12, { tint: 0.5 });
  b.box('planks', 5.5, 0.95, -9.5, 1.7, 0.95, 0.07, { tint: 0.6 }); b.box('paper', 5.35, 1.15, -9.55, 0.42, 0.56, 0.012, { rz: 0.04 }); b.box('paper', 5.95, 1.25, -9.55, 0.28, 0.36, 0.012, { rz: -0.1, tint: 0.6 });
  b.blocker(5.5, 0, -9.5, 1.8, 2, 0.2);
  // Market stalls, burned where they stood.
  for (const [x, z, r] of [[-8, 6.2, 0.7], [8.8, 5, -0.9], [-9.4, -4.2, 1.7]]) {
    b.setFrame(x, 0, z, r); table(b, 0, 0, 2.4, 0.9);
    for (const [px, pz] of [[-1.2, -0.6], [1.2, -0.6], [-1.2, 0.7], [1.2, 0.7]]) b.box('charred', px, 0, pz, 0.1, b.between(1.2, 2.5), 0.1, { tint: 1.8, rz: b.between(-0.08, 0.08) });
    b.box('cloth', 0.2, 2.1, 0, 2.2, 0.03, 1.5, { rx: 0.25, rz: 0.12, tint: [0.2, 0.06, 0.05], rough: 0.12 }); crate(b, 1.7, 0.5, 0.55);
  }
  b.setFrame(0, 0, 0);
  cart(b, 6.5, -4.4, 0.8); barrel(b, 8.2, -6); barrel(b, 8.9, -5.6, 0, true); rubble(b, -5.6, 9.6, 1.1, 3);
  b.solid('masonry', -4.8, 0, -8.4, 1.4, 0.5, 1.4, { tint: 0.8 }); b.box('masonry', -4.8, 0.5, -8.4, 0.9, 1.1, 0.9, { tint: 0.85 }); // Plinth of a pulled-down statue
  b.box('masonry', -4.95, 1.6, -8.45, 0.3, 0.45, 0.28, { tint: 0.9, rough: 0.05 }); b.box('masonry', -4.65, 1.6, -8.4, 0.28, 0.25, 0.28, { tint: 0.9, rough: 0.05 });
  brazier(b, 4.4, 10.6); brazier(b, -3.9, 12.2, 0, 0.7);
  b.finish('square', true);
}

function outskirts(b: Builder): void {
  b.random = randomFrom(77);
  // What is left of the palisade and the south gate.
  for (let i = 0; i < 46; i++) {
    const a = Math.PI + (i - 23) * 0.034, x = Math.sin(a) * 71, z = Math.cos(a) * 71 + 1;
    if (Math.abs(x - 1.4) < 3.4) continue;
    const h = b.random() < 0.3 ? b.between(0.4, 1.3) : b.between(2.3, 3.1);
    for (let k = 0; k < 3; k++) { const px = x + (k - 1) * 0.8; b.cylinder('charred', px, -0.2, z + b.between(-0.1, 0.1), 0.36, h * b.between(0.85, 1), { sides: 7, top: 0.7, tint: 1.6 }); }
    b.blocker(x, 0, z, 2.4, h, 0.4);
  }
  for (const s of [-1, 1]) { b.solid('charred', 1.4 + s * 3.2, 0, -69.6, 0.5, s < 0 ? 4.6 : 3.2, 0.5, { tint: 1.8 }); }
  b.beam('charred', [-2.4, 4.4, -69.6], [3.9, 2.4, -68.9], 0.34, { tint: 1.8 });
  cart(b, -4.4, -64, 2.5); rubble(b, 6, -66.5, 1.1, 4);
  // Field walls, garden fences and the graveyard.
  for (const [x1, z1, x2, z2] of [[-7, -53, -7, -47], [7.5, -54, 7.5, -48], [20, 26, 36, 27], [36, 27, 60, 27], [-52, 6, -34, 9], [-60, 8, -60, 24], [-60, 24, -50, 28], [-50, -28, -30, -28], [18, -15, 34, -15], [26, 36, 30, 47], [9, 49, 9, 67], [9, 67, 28, 67], [28, 67, 28, 47], [28, 47, 19, 47]]) fence(b, x1, z1, x2, z2);
  let k = 0;
  for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) if (b.random() > 0.15) grave(b, 12 + i * 3.1 + b.between(-0.3, 0.3), 54.5 + row * 4.4 + b.between(-0.3, 0.3), k++);
  for (let i = 0; i < 6; i++) { b.rock('dirt', 25.6, 0.05, 50 + i * 1.5, 1.7, 0.45, 0.75, { tint: 0.38 }); b.box('wood', 24.6, 0, 50 + i * 1.5, 0.07, 0.75, 0.07, { tint: 0.7 }); b.box('wood', 24.6, 0.5, 50 + i * 1.5, 0.05, 0.06, 0.4, { tint: 0.7 }); } // Fresh graves
  brazier(b, 5.6, 38.4); brazier(b, 34.5, 14.8, 0, 0.7); brazier(b, -38, -14.6, 0, 0.7); brazier(b, -4.6, -31, 0, 0.7); brazier(b, 4.8, -52, 0, 0.7);
  rubble(b, 34, 25, 1.4, 5); rubble(b, -36, 1.5, 1.3, 4); rubble(b, 47.5, 6, 1.0, 3); cart(b, 47.4, 15.2, 1.2); barrel(b, 36.4, 16.4); crate(b, 37.2, 16.2);
  b.finish('outskirts', true);

  // Standing stones: the first hint that something older lies underneath.
  const s = STANDING_STONES, base = terrainHeight(s.x, s.z);
  b.setFrame(s.x, base, s.z); b.random = randomFrom(33);
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + 0.3, h = b.between(1.9, 3.3), x = Math.sin(a) * 4.6, z = Math.cos(a) * 4.6; b.box('ancient', x, -1, z, 1.0, h + 1, 0.55, { ry: a, rz: b.between(-0.12, 0.12), rough: 0.09, tint: 1.25, ground: 0.3 }); b.blocker(x, -1, z, 1, h + 1, 0.55, a); }
  b.solid('ancient', 0, -0.6, 0, 1.7, 1.15, 1.2, { rough: 0.05, tint: 1.2 });
  b.finish('stones', true);
  // The foresters' camp.
  const c = HUNTERS_CAMP, cy = terrainHeight(c.x, c.z);
  b.setFrame(c.x, cy, c.z, 0.6);
  for (const e of [-1, 1]) for (const q of [-1, 1]) b.beam('wood', [e * 1.2, -0.2, q * 1.0], [e * 1.2, 1.75, 0], 0.08, { tint: 0.5 });
  for (const q of [-1, 1]) b.box('cloth', 0, 0.78, q * 0.52, 2.6, 0.04, 1.95, { rx: q * 1.04, tint: [0.16, 0.15, 0.11], rough: 0.04 });
  b.blocker(0, 0, 0, 2.6, 1.6, 0.5); for (let i = 0; i < 7; i++) b.rock('rock', 2.9 + Math.cos(i * 0.9) * 0.5, 0.05, 0.8 + Math.sin(i * 0.9) * 0.5, 0.28, 0.2, 0.25); b.box('charred', 2.9, 0, 0.8, 0.6, 0.1, 0.6); crate(b, -2.2, 1.2, 0.6);
  b.finish('camp', true);
}
