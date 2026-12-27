/**
 * What Chapter Nine adds to Ostrey: the bridge let down, barricades in five streets, lamps, the baker's tables, and somebody's toys
 * in the Court of Kings. The city itself is built in City.ts, and where things stand is in FallenShape.ts.
 *
 * Players can also visit the Ostrey of Chapter Three, where none of this has happened yet. So everything here can be put
 * away again, with its collision and its lights: see show().
 *
 * PLACEHOLDER MODELS, like the rest of the game: everything is simple shapes joined together by code.
 */
import { Color3, TransformNode, type Scene } from '@babylonjs/core';
import { COMPANIES, type Company } from '../story/FallenPuzzles';
import type { Atmosphere, LightSource } from './Atmosphere';
import { Builder } from './Builder';
import type { CityParts } from './City';
import { COURT, CX, LODGING, THRONE_HALL } from './CityShape';
import type { CollisionWorld } from './CollisionWorld';
import { BRIDGE, DOG_GRAVE, HIDING, LAMPS, PALACE_DOOR, POSTS, TABLES } from './FallenShape';
import type { Materials } from './Materials';
import { randomFrom } from './Noise';
import { barrel, bench, brazier, cart, crate, table } from './Props';

type Rgb = [number, number, number];
const CRUST: Rgb = [0.72, 0.42, 0.16], RYE: Rgb = [0.2, 0.12, 0.07], GREY: Rgb = [0.5, 0.42, 0.34], WHITE: Rgb = [1.3, 1.25, 1.1];
const UNDER_LIGHT = new Color3(0.62, 0.42, 1);

export interface FallenParts {
  root: TransformNode;
  /** The palace doors, which the King has shut behind him. */
  doors: { shut(on: boolean): void };
  /** The light that comes up out of the floor of the throne hall when the door beneath it is open. */
  glow: { show(on: boolean): void };
  lamps: { light(on: boolean): void }[];
  /** Lays a loaf on one of the five tables, lifted a little if it is in Kael's hand. */
  loaves: Record<Company, { put(tableAt: number, held: boolean): void }>;
  /** Puts all of it into the city, or takes all of it out. */
  show(on: boolean): void;
}

export function buildFallen(scene: Scene, materials: Materials, collision: CollisionWorld, atmosphere: Atmosphere, city: CityParts): FallenParts {
  const root = new TransformNode('fallen', scene); root.parent = city.root;
  // Whatever is made through these two is written down, so that it can be switched off with the rest.
  const solids: { enabled: boolean }[] = [], lights: LightSource[] = [];
  const walls = Object.create(collision) as CollisionWorld, air = Object.create(atmosphere) as Atmosphere;
  walls.addBox = (...a) => { const box = collision.addBox(...a); solids.push(box); return box; }; walls.addFloor = (...a) => { const floor = collision.addFloor(...a); solids.push(floor); return floor; };
  air.addFlame = (...a) => { const f = atmosphere.addFlame(...a); if (f.light) lights.push(f.light); return f; };
  const b = new Builder(scene, materials, walls, air, root); b.random = randomFrom(909);
  const apart = (name: string, draw: (d: Builder) => void, solid = walls): TransformNode => { const node = new TransformNode(name, scene); node.parent = root; const d = new Builder(scene, materials, solid, air, node); d.random = randomFrom(name.length); draw(d); atmosphere.castShadow(d.build(name, scene, materials, node, false)); return node; };

  bridge(b); barricades(b); square(b); court(b); home(b); b.finish('fallen', true);

  // The palace doors have a wall of their own, which goes when they open. They are not in `solids`, because show() must not bring it back.
  const doorNode = apart('palace-doors', palaceDoors, collision), doorBox = collision.addBox(PALACE_DOOR.x, PALACE_DOOR.z + 0.3, 5, 0.7, 0, -0.2, 5);
  let shut = true, here = true; const doorsNow = () => { doorNode.setEnabled(shut); doorBox.enabled = shut && here; };
  const glowNode = apart('door-light', (d) => { for (let i = 0; i < 4; i++) d.box('paper', CX, -4.8 + i * 1.15, 105.6, 3.6 - i * 0.5, 0.02, 2.2 - i * 0.3, { tint: [2.4, 1.7, 4.2] }); }), glowLights = [atmosphere.addLight(CX, 1.2, 107.2, UNDER_LIGHT, 60, 64), atmosphere.addLight(CX - 2.4, 4.5, 99.5, UNDER_LIGHT, 34, 64)];
  let shining = false; const glowNow = () => { glowNode.setEnabled(shining); for (const l of glowLights) l.enabled = shining && here; };

  const lit = LAMPS.map(() => false), flames = LAMPS.map(([x, z]) => atmosphere.addFlame(x, 2.62, z, 0.42, root));
  const lampNow = (i: number) => { const f = flames[i]; f.mesh.setEnabled(lit[i]); if (f.light) f.light.enabled = lit[i] && here; };
  const loaves = Object.fromEntries(COMPANIES.map((who) => { const node = apart(`loaf-${who}`, (d) => loaf(d, who)); return [who, { put: (i: number, held: boolean) => { node.position.set(TABLES[i].x, held ? 1.12 : 0.83, TABLES[i].z); node.rotation.y = held ? 0.5 : 0; } }]; })) as FallenParts['loaves'];
  return {
    root, loaves, lamps: LAMPS.map((_, i) => ({ light: (on: boolean) => { lit[i] = on; lampNow(i); } })), doors: { shut: (on) => { shut = on; doorsNow(); } }, glow: { show: (on) => { shining = on; glowNow(); } },
    show: (on) => {
      here = on; root.setEnabled(on); for (const s of solids) s.enabled = on; for (const l of lights) l.enabled = on; doorsNow(); glowNow(); LAMPS.forEach((_, i) => lampNow(i));
      city.raised.node.setEnabled(!on); city.raised.box.enabled = !on;
    },
  };
}

/** The King's bridge, down again. */
function bridge(b: Builder): void {
  const { minX, maxX, minZ, maxZ, y } = BRIDGE, long = maxZ - minZ, mid = (minZ + maxZ) / 2;
  for (let i = 0; i < 26; i++) b.box('planks', CX, y - 0.14, minZ + (i + 0.5) * long / 26, maxX - minX, 0.14, long / 26 - 0.03, { tint: b.between(0.4, 0.55) }); for (const s of [-1, 0, 1]) b.box('wood', CX + s * 2.1, y - 0.5, mid, 0.34, 0.36, long, { tint: 0.4 });
  b.collision.addFloor(minX, maxX, minZ, maxZ, y);
  for (const s of [-1, 1]) { for (let i = 0; i <= 6; i++) b.box('wood', CX + s * 2.45, y, minZ + 0.6 + i * (long - 1.2) / 6, 0.14, 1.05, 0.14, { tint: 0.5 }); b.box('wood', CX + s * 2.45, y + 0.98, mid, 0.12, 0.12, long - 0.8, { tint: 0.55 }); b.blocker(CX + s * 2.55, -0.4, mid, 0.24, 1.6, long - 0.4); b.beam('metal', [CX + s * 2.45, 1, minZ + 8], [CX + s * 3.1, 7.6, maxZ + 0.6], 0.07, { tint: 0.22 }); }
}

/** Two heaps of what people had in their houses, with a way between them wide enough for somebody in a hurry. */
function barricades(b: Builder): void {
  for (const [id, [x, , z, yaw]] of Object.entries(POSTS)) {
    const long = id === 'lantern' || id === 'rope' ? 3.1 : id === 'lane' ? 0 : 3.6; if (!long) { barrel(b, CX + 40.8, 11.4); crate(b, CX + 44, 11.6, 0.9); crate(b, CX + 43.9, 11.7, 0.6, 0.9); continue; }
    const cx = id === 'gate' || id === 'bridge' ? CX : x; b.setFrame(cx, 0, z, yaw);
    for (const s of [-1, 1]) {
      const m = s * (long - 0.4); table(b, m, 1.9, 1.7, 0.9, 0.1 * s); b.box('planks', m, 0, 2.5, 2, 1.25, 0.09, { rx: -0.12, tint: b.between(0.45, 0.7) }); b.blocker(m, 0, 2.4, 2, 1.3, 0.4); crate(b, m + s * 0.3, 1.2, 0.7); barrel(b, m - s * 0.7, 1.1);
      for (let i = 0; i < 3; i++) b.beam('wood', [m - 0.7 + i * 0.7, 0.05, 2.2], [m - 0.7 + i * 0.7, 1.35, 3.3], 0.09, { tint: 0.5 });
    }
    brazier(b, -long - 0.1, -1.6, 0, 0.8);
  }
  b.setFrame(0, 0, 0);
  for (const [x, z] of LAMPS) { b.solid('wood', x, 0, z, 0.13, 2.6, 0.13, { tint: 0.4 }); b.box('metal', x, 2.56, z, 0.34, 0.05, 0.34, { tint: 0.2 }); for (const [ex, ez] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.box('metal', x + ex * 0.15, 2.6, z + ez * 0.15, 0.03, 0.5, 0.03, { tint: 0.2 }); b.box('metal', x, 3.1, z, 0.38, 0.07, 0.38, { tint: 0.2 }); }
}

/** Bell Square: the baker's tables, each with the name of a street chalked on a slate, and what a crowd leaves about. */
function square(b: Builder): void {
  TABLES.forEach(({ x, z }, i) => { table(b, x, z, 0.95, 1.6); b.box('cloth', x, 0.785, z, 0.8, 0.02, 1.4, { tint: [0.9, 0.86, 0.76], rough: 0.02 }); b.box('black', x + 0.62, 0.8, z, 0.05, 0.62, 1.1, { rz: -0.15 }); for (let k = 0; k <= i; k++) b.box('paper', x + 0.56, 1.02, z + (k - i / 2) * 0.15, 0.03, 0.22, 0.045, { rz: -0.15, tint: 1.6 }); });
  b.box('planks', CX + 13.4, 0, 27.9, 0.1, 1.7, 0.1, { tint: 0.5 }); b.box('black', CX + 13.34, 0.85, 27.9, 0.06, 0.8, 1.1); for (let i = 0; i < 5; i++) b.box('paper', CX + 13.3, 1.5 - i * 0.13, 27.9 - (i % 2) * 0.08, 0.02, 0.035, 0.7 - (i % 3) * 0.12, { tint: 1.5 });
  // Bedding against the walls, and a line of washing, because there are children.
  for (const [x, z, r] of [[-17.4, 9.2, 0.1], [-18.2, 32, -0.2], [16.6, 32.4, 0.2]] as const) for (let i = 0; i < 3; i++) b.ball('cloth', CX + x + i * 0.5, 0.14 + (i % 2) * 0.1, 0 + z + r, 0.8, 0.28, 0.55, { tint: ([[0.5, 0.42, 0.34], [0.3, 0.34, 0.42], [0.55, 0.3, 0.24]] as Rgb[])[i], rough: 0.03 });
  bench(b, CX - 5.2, 23.4, 1.8, 0.7); bench(b, CX - 9.6, 19.2, 1.8, Math.PI / 2); brazier(b, CX - 6.8, 26.2, 0, 0.9);
  // A small grave behind the tower, among the ringers.
  b.ball('dirt', DOG_GRAVE.x, 0, DOG_GRAVE.z - 0.5, 0.6, 0.16, 0.9, { tint: 0.7 }); b.box('masonry', DOG_GRAVE.x, -0.1, DOG_GRAVE.z, 0.44, 0.62, 0.12, { rx: -0.08, tint: 1.05 }); b.box('metal', DOG_GRAVE.x, 0.36, DOG_GRAVE.z - 0.09, 0.2, 0.03, 0.03, { tint: 0.6 });
}

/** What is lying about in the Court of Kings: a barrel under a spout, a very small cart, and a yew in a tub. */
function court(b: Builder): void {
  const { barrel: rain, cart: toy, yew } = HIDING;
  b.cylinder('planks', rain.x, 0, rain.z, 1.15, 1.25, { tint: 0.5, top: 1.05 }); for (const y of [0.25, 0.9]) b.cylinder('metal', rain.x, y, rain.z, 1.2, 0.07, { tint: 0.25 }); b.blocker(rain.x, 0, rain.z, 1.1, 1.3, 1.1);
  cart(b, toy.x, toy.z, 0.5); b.box('cloth', toy.x, 1.02, toy.z, 1.1, 0.22, 1.5, { ry: 0.5, tint: [0.4, 0.12, 0.1], rough: 0.05 });
  b.solid('masonry', yew.x, 0, yew.z, 1.2, 0.7, 1.2, { tint: 0.85 }); for (let i = 0; i < 5; i++) b.ball('moss', yew.x, 0.85 + i * 0.34, yew.z, 1.25 - i * 0.2, 0.62, 1.25 - i * 0.2, { tint: 0.55 });
  // Toys that somebody has put out, and that nobody has played with.
  b.ball('cloth', CX - 2.2, 0.16, 60.4, 0.32, 0.32, 0.32, { tint: [0.7, 0.12, 0.1] }); b.box('wood', CX + 2.6, 0.06, 61, 0.5, 0.16, 0.2, { ry: 0.6, tint: 1 }); b.ball('wood', CX + 2.85, 0.32, 60.85, 0.16, 0.2, 0.2, { tint: 1 }); for (let i = 0; i < 6; i++) b.box('planks', CX + 3.4 + (i % 3) * 0.24, i > 2 ? 0.14 : 0, 59.6, 0.2, 0.14, 0.14, { ry: i, tint: 1.1 });
  bench(b, CX + 11.6, 60.4, 1.6, Math.PI / 2);
  // One place laid, in the great hall, and a very small chair beside the throne.
  const z = THRONE_HALL.minZ + 27; b.box('wood', CX + 3.6, 0, z + 5.4, 0.55, 0.42, 0.5, { tint: 0.7 }); b.box('wood', CX + 3.6, 0.4, z + 5.64, 0.55, 0.7, 0.07, { tint: 0.7 }); b.box('cloth', CX + 3.6, 0.42, z + 5.36, 0.48, 0.06, 0.42, { tint: [0.2, 0.3, 0.5] });
  table(b, CX - 5, z - 3, 1.5, 0.8, Math.PI / 2); b.cylinder('metal', CX - 5, 0.8, z - 3.3, 0.24, 0.03, { tint: 0.7 }); b.cylinder('metal', CX - 5, 0.8, z - 2.6, 0.3, 0.03, { tint: 0.7 });
}

/** Lantern Street: chairs brought out of other people's houses, and a pot on the hearth. */
function home(b: Builder): void {
  const { x, z } = LODGING; bench(b, x - 1.1, z - 2.9, 1.6, 0); b.box('wood', x + 1.5, 0.06, z + 2.1, 0.42, 0.42, 0.42, { tint: 0.7 }); b.lathe('metal', x - 2.2, 0.06, z - 1.9, [[0.001, 0], [0.2, 0.04], [0.24, 0.2], [0.2, 0.3]], 1, 1, { tint: 0.2 });
  bench(b, x + 2.8, z + 5.5, 1.6, 0);
}

function palaceDoors(b: Builder): void {
  const z = PALACE_DOOR.z + 0.3;
  for (const s of [-1, 1]) { b.box('planks', CX + s * 1.1, 0.02, z, 2.16, 4.66, 0.18, { tint: 0.32 }); for (const y of [0.6, 2.2, 3.8]) b.box('metal', CX + s * 1.1, y, z - 0.12, 2.1, 0.18, 0.05, { tint: 0.28 }); b.box('gold', CX + s * 0.35, 2, z - 0.15, 0.12, 0.5, 0.08); }
  // Pushed under it from the inside: a drawing.
  b.box('paper', CX - 0.7, 0.012, COURT.maxZ - 0.35, 0.3, 0.008, 0.4, { ry: 0.3, tint: 1.3 });
}

/** One loaf for each company, so different that nobody could take one for another. */
function loaf(b: Builder, who: Company): void {
  if (who === 'dead') { b.ball('bark', 0, 0.1, 0, 0.26, 0.2, 0.84, { tint: RYE }); for (let i = 0; i < 4; i++) b.box('paper', 0, 0.185, -0.24 + i * 0.16, 0.17, 0.012, 0.025, { ry: 0.5, tint: 1.1 }); }
  else if (who === 'sixty') { b.box('thatch', 0, 0, 0, 0.3, 0.27, 0.62, { tint: GREY, rough: 0.012 }); b.box('thatch', 0, 0.25, 0, 0.34, 0.07, 0.66, { tint: [0.4, 0.3, 0.2], rough: 0.012 }); }
  else if (who === 'harrowmere') { b.ball('thatch', 0, 0.14, 0, 0.52, 0.3, 0.52, { tint: CRUST }); b.ball('thatch', 0, 0.34, 0, 0.3, 0.22, 0.3, { tint: CRUST }); }
  else if (who === 'camp') { for (const [x, z] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) { b.ball('thatch', x, 0.11, z, 0.3, 0.22, 0.3, { tint: CRUST }); b.box('paper', x, 0.215, z, 0.2, 0.012, 0.035, { tint: WHITE }); b.box('paper', x, 0.216, z, 0.035, 0.012, 0.2, { tint: WHITE }); } }
  else for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.ball('thatch', s * 0.07, 0.11 + (i % 2 ? 0.02 : 0), -0.33 + i * 0.13, 0.2, 0.2, 0.2, { tint: [0.85, 0.55, 0.2], ry: s * 0.5 });
}
