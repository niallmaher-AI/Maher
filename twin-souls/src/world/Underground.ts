/**
 * Everything beneath the village.
 *
 *   tavern hatch -> store (Jory's hoard behind a false wall) -> pitch vents -> crossing -> chapel crypt -> chapel stairs
 *                                                                              |
 *                                                               great door -> long stair -> Sanctuary of Two Souls
 *                                                                              north: Light, south: Shadow, east: Unity
 *
 * Tunnels lie at y = -7 and the sanctuary at y = -20, directly below the streets above. Both ways in lead to the crossing.
 */
import { Color3, CreatePlane, Mesh, TransformNode, Vector3, type PBRMaterial, type Scene } from '@babylonjs/core';
import type { Atmosphere, LightSource } from './Atmosphere';
import { Builder } from './Builder';
import type { CollisionWorld } from './CollisionWorld';
import { drawGlyph, drawRunes, SOLARA_COLOUR, UMBRA_COLOUR, type Materials } from './Materials';
import { Movable } from './Movable';
import { barrel, bench, chest, crate, rubble, table, torch } from './Props';
import { randomFrom } from './Noise';

export const TUNNEL_Y = -7;
export const HALL_Y = -20;
type Side = 'n' | 's' | 'e' | 'w';
interface Opening { side: Side; at: number; width: number; height: number }
interface Room { x0: number; x1: number; z0: number; z1: number; y: number; h: number; style: 'cave' | 'crypt' | 'ancient'; openings?: Opening[]; skip?: Side[]; noFloor?: boolean }

const STYLE = {
  cave: { wall: 'rock', floor: 'dirt', depth: 0.34, floorTint: 0.45, wallTint: 0.85 },
  crypt: { wall: 'masonry', floor: 'flagstone', depth: 0, floorTint: 0.6, wallTint: 0.75 },
  ancient: { wall: 'ancient', floor: 'ancient', depth: 0, floorTint: 1.0, wallTint: 1.15 },
} as const;

/** Rooms for the map screen. */
export const ROOMS: Room[] = [];

function room(b: Builder, r: Room): void {
  ROOMS.push(r);
  const s = STYLE[r.style], w = r.x1 - r.x0, d = r.z1 - r.z0, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, T = 0.6, top = r.y + r.h;
  if (!r.noFloor) {
    if (r.style === 'cave') b.patch(s.floor, [r.x0 - 0.3, r.y - 0.02, r.z0 - 0.3], [w + 0.6, 0, 0], [0, 0, d + 0.6], [0, 1, 0], 0.09, { tint: s.floorTint });
    else b.box(s.floor, cx, r.y - 0.3, cz, w + 0.2, 0.3, d + 0.2, { tint: s.floorTint, tile: r.style === 'ancient' ? 4 : 2.6 });
    // Open sides stop exactly at the edge, so that the floor does not hang over a staircase that begins there.
    const edge = (side: Side) => (r.skip?.includes(side) ? 0 : T);
    b.collision.addFloor(r.x0 - edge('w'), r.x1 + edge('e'), r.z0 - edge('s'), r.z1 + edge('n'), r.y);
  }
  if (r.style === 'cave') b.patch(s.wall, [r.x0 - 0.3, top, r.z0 - 0.3], [w + 0.6, 0, 0], [0, 0, d + 0.6], [0, -1, 0], 0.5, { tint: 0.55 });
  else b.box(s.wall, cx, top, cz, w + T * 2, 0.4, d + T * 2, { tint: 0.6, tile: 4 });
  b.blocker(cx, top, cz, w + T * 2, 0.5, d + T * 2, 0, true);

  for (const side of ['n', 's', 'e', 'w'] as Side[]) {
    if (r.skip?.includes(side)) continue;
    const alongX = side === 'n' || side === 's', from = alongX ? r.x0 : r.z0, to = alongX ? r.x1 : r.z1, sign = side === 'n' || side === 'e' ? 1 : -1;
    const plane = side === 'n' ? r.z1 : side === 's' ? r.z0 : side === 'e' ? r.x1 : r.x0;
    const piece = (a: number, c: number, low: number, high: number) => {
      if (c - a < 0.02 || high - low < 0.02) return;
      const mid = (a + c) / 2, off = plane + sign * T / 2;
      if (r.style === 'cave') {
        const o: [number, number, number] = alongX ? [a - 0.05, low, plane] : [plane, low, a - 0.05];
        b.patch(s.wall, o, alongX ? [c - a + 0.1, 0, 0] : [0, 0, c - a + 0.1], [0, high - low, 0], alongX ? [0, 0, -sign] : [-sign, 0, 0], s.depth, { tint: s.wallTint, ground: 0.45, soot: 0.3 });
      } else b.box(s.wall, alongX ? mid : off, low, alongX ? off : mid, alongX ? c - a : T, high - low, alongX ? T : c - a, { tint: s.wallTint, ground: 0.45, soot: 0.25, tile: r.style === 'ancient' ? 4 : 2.4 });
      b.blocker(alongX ? mid : off, low, alongX ? off : mid, alongX ? c - a : T, high - low, alongX ? T : c - a);
    };
    let cursor = from - (r.style === 'cave' ? 0 : T);
    const end = to + (r.style === 'cave' ? 0 : T);
    for (const o of (r.openings ?? []).filter((q) => q.side === side).sort((p, q) => p.at - q.at)) {
      piece(cursor, o.at - o.width / 2, r.y, top);
      piece(o.at - o.width / 2, o.at + o.width / 2, r.y + o.height, top);
      cursor = o.at + o.width / 2;
      // A frame around the opening: rough timber in the tunnels, dressed stone elsewhere.
      const m = r.style === 'cave' ? 'wood' : r.style === 'crypt' ? 'masonry' : 'ancient', k = r.style === 'cave' ? 0.28 : 0.4, t = r.style === 'cave' ? 0.55 : 1.25;
      for (const e of [-1, 1]) { const p = o.at + e * (o.width / 2 + k * 0.1); b.box(m, alongX ? p : plane + sign * 0.2, r.y, alongX ? plane + sign * 0.2 : p, alongX ? k : 0.95, o.height, alongX ? 0.95 : k, { tint: t, ground: 0.4 }); }
      b.box(m, alongX ? o.at : plane + sign * 0.2, r.y + o.height - 0.06, alongX ? plane + sign * 0.2 : o.at, alongX ? o.width + k * 2 : 0.95, k, alongX ? 0.95 : o.width + k * 2, { tint: t });
    }
    piece(cursor, end, r.y, top);
  }
  if (r.style === 'cave' && (w > 6 || d > 6)) props(b, r);
}

/** Timber pit props holding up the longer passages. */
function props(b: Builder, r: Room): void {
  const w = r.x1 - r.x0, d = r.z1 - r.z0, alongZ = d > w, length = alongZ ? d : w;
  if (Math.min(w, d) > 5) return;
  for (let t = 1.8; t < length - 1; t += 3.4) {
    const at = (alongZ ? r.z0 : r.x0) + t, half = Math.min(w, d) / 2 - 0.16, c = alongZ ? (r.x0 + r.x1) / 2 : (r.z0 + r.z1) / 2;
    for (const e of [-1, 1]) b.box('wood', alongZ ? c + e * half : at, r.y, alongZ ? at : c + e * half, 0.2, r.h - 0.3, 0.2, { tint: 0.5, rough: 0.02 });
    b.box('wood', alongZ ? c : at, r.y + r.h - 0.55, alongZ ? at : c, alongZ ? half * 2 + 0.5 : 0.24, 0.24, alongZ ? 0.24 : half * 2 + 0.5, { tint: 0.5, rough: 0.02 });
  }
}

/** A straight staircase with side walls and a sloping roof. `axis` is the direction it runs in, from high to low. */
function stairs(b: Builder, o: { axis: 'x' | 'z'; from: number; to: number; centre: number; width: number; yTop: number; yBottom: number; headroom: number; openUntil: number; style: 'masonry' | 'ancient' | 'rock' }): void {
  const run = o.to - o.from, drop = o.yTop - o.yBottom, n = Math.round(drop / 0.24), half = o.width / 2, alongX = o.axis === 'x';
  const put = (m: 'masonry' | 'ancient' | 'rock', along: number, y: number, across: number, sAlong: number, sy: number, sAcross: number, tint: number) =>
    b.box(m, alongX ? along : across, y, alongX ? across : along, alongX ? sAlong : sAcross, sy, alongX ? sAcross : sAlong, { tint, ground: 0.15, tile: 3 });
  for (let i = 0; i < n; i++) put(o.style, o.from + (i + 0.5) / n * run, o.yTop - (i + 1) / n * drop - 0.5, o.centre, run / n + 0.03, 0.5 + 0.02, o.width, 0.85 + (i % 2) * 0.12);
  const lo = o.centre - half, hi = o.centre + half;
  if (alongX) b.collision.addFloor(o.from, o.to, lo, hi, o.yTop, o.yBottom, 'x'); else b.collision.addFloor(lo, hi, o.from, o.to, o.yTop, o.yBottom, 'z');
  const steps = Math.ceil(run / 1.5);
  for (let i = 0; i < steps; i++) {
    const a = o.from + i / steps * run, c = o.from + (i + 1) / steps * run, mid = (a + c) / 2, floorHigh = o.yTop - i / steps * drop, floorLow = o.yTop - (i + 1) / steps * drop;
    const ceiling = c <= o.openUntil ? -0.06 : Math.min(-0.3, floorHigh + o.headroom);
    for (const e of [-1, 1]) {
      const across = o.centre + e * (half + 0.25);
      put(o.style, mid, floorLow - 0.6, across, c - a + 0.02, ceiling - floorLow + 0.6, 0.5, 0.9);
      b.blocker(alongX ? mid : across, floorLow - 0.6, alongX ? across : mid, alongX ? c - a : 0.5, ceiling - floorLow + 0.6, alongX ? 0.5 : c - a);
    }
    if (c > o.openUntil) { put(o.style, mid, ceiling, o.centre, c - a + 0.05, 0.4, o.width + 1, 0.6); b.blocker(alongX ? mid : o.centre, ceiling, alongX ? o.centre : mid, alongX ? c - a : o.width + 1, 0.4, alongX ? o.width + 1 : c - a, 0, true); }
  }
  // Close the high end below ground level.
  put(o.style, o.from - 0.2, o.yTop - 1.2, o.centre, 0.4, 1.12, o.width + 1, 0.8);
}

/** A flame jet that hurts anyone standing in it while it burns. */
export interface Vent { x: number; z: number; y: number; phase: number; flame: { light: LightSource | null; mesh: { isVisible: boolean; scaling: Vector3; position: Vector3 } }; on: boolean }
export interface Mirror { node: TransformNode; x: number; z: number }
export interface Obelisk { x: number; z: number; whole: TransformNode; broken: TransformNode; box: { enabled: boolean } }

export interface UndergroundParts {
  movables: Movable[];
  vents: Vent[];
  mirrors: Mirror[];
  beam: Mesh[];
  sunSeal: PBRMaterial;
  obelisks: Obelisk[];
  pit: { minX: number; maxX: number; minZ: number; maxZ: number };
  doorGlyphs: { sun: Mesh; moon: Mesh };
  portal: TransformNode;
}

export function buildUnderground(scene: Scene, materials: Materials, collision: CollisionWorld, atmosphere: Atmosphere, root: TransformNode): UndergroundParts {
  const make = (parent = root) => new Builder(scene, materials, collision, atmosphere, parent);
  const movables: Movable[] = [];
  tunnels(make(), make, scene, root, collision, movables);
  const vents = pitchVents(make(), atmosphere);
  const doorGlyphs = greatDoor(make, scene, materials, collision, root, movables);
  const hall = sanctuary(make, scene, materials, collision, atmosphere, root, movables);
  return { movables, vents, doorGlyphs, ...hall };
}

type Make = (parent?: TransformNode) => Builder;

function tunnels(b: Builder, make: Make, scene: Scene, root: TransformNode, collision: CollisionWorld, movables: Movable[]): void {
  const Y = TUNNEL_Y;
  b.random = randomFrom(70);
  stairs(b, { axis: 'z', from: 0, to: 10, centre: -29, width: 2.4, yTop: 0, yBottom: Y, headroom: 3, openUntil: 5.5, style: 'rock' });
  room(b, { x0: -30.2, x1: -27.8, z0: 10, z1: 14, y: Y, h: 3, style: 'cave', skip: ['n', 's'] });
  room(b, { x0: -35, x1: -23, z0: 14, z1: 26, y: Y, h: 3.8, style: 'cave', openings: [{ side: 's', at: -29, width: 2.4, height: 2.6 }, { side: 'n', at: -29, width: 2.4, height: 2.6 }, { side: 'w', at: 20, width: 1.8, height: 2.3 }] });
  // The store: racks of barrels, crates and a counting table.
  for (let i = 0; i < 5; i++) barrel(b, -24, 15.4 + i * 0.75, Y); for (let i = 0; i < 3; i++) barrel(b, -24.8, 15.7 + i * 0.75, Y);
  for (const [x, z, s, y] of [[-33.8, 15.4, 0.9, 0], [-32.9, 15.3, 0.75, 0], [-33.7, 15.5, 0.6, 0.9], [-24.2, 24.6, 0.9, 0], [-25.2, 24.9, 0.7, 0], [-33.9, 24.7, 0.8, 0]]) crate(b, x, z, s, Y + y, 0.1);
  b.setFrame(0, Y, 0); table(b, -29.8, 20.4, 2, 1, 0.2); bench(b, -29.6, 21.4, 1.6, 0.2); torch(b, -29, 2, 14.35); torch(b, -23.35, 2.1, 20); torch(b, -34.6, 2.1, 23); torch(b, -28.05, 2, 11); b.setFrame(0, 0, 0);
  // Jory's hoard, behind a bricked-up opening.
  room(b, { x0: -36.6, x1: -35, z0: 19.1, z1: 20.9, y: Y, h: 2.3, style: 'crypt', skip: ['e', 'w'] });
  room(b, { x0: -42.5, x1: -36.6, z0: 17, z1: 23, y: Y, h: 3, style: 'ancient', openings: [{ side: 'e', at: 20, width: 1.8, height: 2.3 }] });
  chest(b, -41.2, Y, 20, Math.PI / 2); for (const [x, z] of [[-38, 17.8], [-40.6, 22.2]]) crate(b, x, z, 0.6, Y);
  b.setFrame(0, Y, 0); torch(b, -39.5, 2, 22.8); b.setFrame(0, 0, 0);
  const bricks = new Movable(scene, root, 'hoard_open', new Vector3(0, -2.4, 0), 2.2, 0.2, true), w = make(bricks.node);
  for (let r = 0; r < 8; r++) for (let i = 0; i < 4; i++) w.box('masonry', -35.05, Y + r * 0.29, 19.2 + i * 0.5 + (r % 2) * 0.12, 0.4, 0.28, 0.48, { tint: 0.62 + ((r * 3 + i) % 4) * 0.12, rough: 0.025 });
  w.build('bricks', scene, w.materials, bricks.node, false);
  bricks.closed.push(collision.addBox(-35.05, 20, 0.5, 1.9, 0, Y, Y + 2.4)); movables.push(bricks);

  // North passage with the pitch vents, then the crossing.
  room(b, { x0: -30.2, x1: -27.8, z0: 26, z1: 36, y: Y, h: 3, style: 'cave', skip: ['n', 's'] });
  room(b, { x0: -35, x1: -23, z0: 36, z1: 48, y: Y, h: 4.2, style: 'cave', openings: [{ side: 's', at: -29, width: 2.4, height: 2.6 }, { side: 'n', at: -29, width: 2.4, height: 2.6 }, { side: 'e', at: 42, width: 4, height: 3.6 }] });
  rubble(b, 0, 0, 0.01, 0, false);
  b.setFrame(0, Y, 0); rubble(b, -33.6, 46.6, 1.2, 3, true, 'rock'); rubble(b, -33.9, 37.3, 1.0, 2, true, 'rock'); barrel(b, -24, 37); crate(b, -24.1, 38.1, 0.7);
  torch(b, -30.8, 2.1, 47.6); torch(b, -27.2, 2.1, 36.4); torch(b, -34.6, 2.1, 41.4); torch(b, -24.05, 2.1, 44.6); b.setFrame(0, 0, 0);
  // Old stone showing through the rock near the great door.
  for (const z of [39.4, 44.6]) b.solid('ancient', -23.5, Y, z, 0.9, 3.9, 0.9, { tint: 1.2, rough: 0.03 });
  // The long way round to the chapel crypt.
  room(b, { x0: -30.2, x1: -27.8, z0: 48, z1: 63.2, y: Y, h: 3, style: 'cave', skip: ['s'], openings: [{ side: 'e', at: 62, width: 2.4, height: 2.6 }] });
  room(b, { x0: -27.8, x1: -5, z0: 60.8, z1: 63.2, y: Y, h: 3, style: 'cave', skip: ['e', 'w'] });
  b.setFrame(0, Y, 0); torch(b, -28.05, 2, 56); torch(b, -17, 2, 62.95); torch(b, -30, 2, 32); b.setFrame(0, 0, 0);
  room(b, { x0: -5, x1: 5, z0: 57, z1: 67, y: Y, h: 3.6, style: 'crypt', openings: [{ side: 'w', at: 62, width: 2.4, height: 2.6 }, { side: 's', at: 0, width: 2.4, height: 2.7 }] });
  b.setFrame(0, Y, 0);
  for (const [x, z] of [[3.6, 60], [3.6, 64], [-2.4, 65.6]] as const) {
    const turn = x < 0 ? Math.PI / 2 : 0;
    b.solid('masonry', x, 0, z, 1.1, 0.8, 2.3, { ry: turn, tint: 0.85, ground: 0.3 }); b.box('flagstone', x, 0.8, z, 1.25, 0.16, 2.45, { ry: turn, tint: 1 });
    b.ball('masonry', x, 1.05, z, turn ? 1.6 : 0.42, 0.3, turn ? 0.42 : 1.6, { tint: 0.95 });
  }
  torch(b, 1.8, 2.1, 57.35); torch(b, -4.6, 2.1, 59); torch(b, 1.2, 2.1, 66.6);
  b.setFrame(0, 0, 0);
  stairs(b, { axis: 'z', from: 47, to: 57, centre: 0, width: 2.4, yTop: 0, yBottom: Y, headroom: 3, openUntil: 52.5, style: 'masonry' });
  b.finish('tunnels', false);
}

function pitchVents(b: Builder, atmosphere: Atmosphere): Vent[] {
  const vents: Vent[] = [];
  for (const [z, phase] of [[28.6, 0], [31.2, 1.5], [33.8, 3]]) {
    b.setFrame(-29, TUNNEL_Y, z);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; b.rock('charred', Math.cos(a) * 0.55, 0.04, Math.sin(a) * 0.45, 0.35, 0.2, 0.3, { tint: 1.4 }); }
    b.cylinder('black', 0, 0.012, 0, 1.0, 0.02, { sides: 14 });
    const flame = b.flame(0, 0, 0, 2.5);
    vents.push({ x: -29, z, y: TUNNEL_Y, phase, flame, on: false });
  }
  b.finish('vents', false);
  void atmosphere;
  return vents;
}

function greatDoor(make: Make, scene: Scene, materials: Materials, collision: CollisionWorld, root: TransformNode, movables: Movable[]): { sun: Mesh; moon: Mesh } {
  const Y = TUNNEL_Y, b = make();
  room(b, { x0: -23, x1: -16, z0: 40, z1: 44, y: Y, h: 3.8, style: 'ancient', skip: ['e', 'w'] });
  for (const z of [40.25, 43.75]) { b.solid('ancient', -16.4, Y, z, 0.8, 3.8, 0.5, { tint: 1.35 }); }
  b.box('ancient', -16.4, Y + 3.35, 42, 0.8, 0.5, 4, { tint: 1.35 });
  stairs(b, { axis: 'x', from: -16, to: 6, centre: 42, width: 4, yTop: Y, yBottom: HALL_Y, headroom: 3.9, openUntil: -99, style: 'ancient' });
  b.setFrame(0, Y, 0); torch(b, -19.5, 2.2, 43.75); torch(b, -19.5, 2.2, 40.25);
  for (const [x, y] of [[-11, -2.9], [-4, -7.1], [2, -10.6]]) for (const z of [40.2, 43.8]) b.flame(x, y + 1.9, z, 0.3, z > 42);
  b.finish('door-hall', false);
  // Two leaves, one for each soul, that slide into the walls.
  const glyphs = {} as { sun: Mesh; moon: Mesh };
  for (const [side, glyph] of [[-1, 'sun'], [1, 'moon']] as const) {
    const leaf = new Movable(scene, root, 'door_open', new Vector3(0, 0, side * 1.72), 4.5, 0.8), l = make(leaf.node), z = 42 + side * 0.88;
    l.box('ancient', -16.4, Y, z, 0.42, 3.4, 1.75, { tint: 0.85, tile: 3.4 });
    l.box('ancient', -16.62, Y + 0.25, z, 0.08, 0.16, 1.5, { tint: 1.5 }); l.box('ancient', -16.62, Y + 3.0, z, 0.08, 0.16, 1.5, { tint: 1.5 });
    // A slot cut to the shape of a blade.
    l.box('black', -16.625, Y + 0.55, z, 0.03, 0.95, 0.09);
    l.build('door-leaf', scene, materials, leaf.node, false);
    const plate = CreatePlane(`door:${glyph}`, { size: 1.15 }, scene);
    plate.parent = leaf.node; plate.position.set(-16.63, Y + 2.2, z); plate.rotation.y = Math.PI / 2; plate.isPickable = false;
    plate.material = materials.drawn(`door:${glyph}`, 256, (c, s) => drawGlyph(c, s, glyph), { emissive: (glyph === 'sun' ? SOLARA_COLOUR : UMBRA_COLOUR).scale(0.12) });
    glyphs[glyph] = plate;
    leaf.closed.push(collision.addBox(-16.4, z, 0.5, 1.8, 0, Y, Y + 3.8));
    movables.push(leaf);
  }
  return glyphs;
}

function sanctuary(make: Make, scene: Scene, materials: Materials, collision: CollisionWorld, atmosphere: Atmosphere, root: TransformNode, movables: Movable[]) {
  const Y = HALL_Y, b = make();
  b.random = randomFrom(500);
  const runes = [1, 2, 3].map((n) => materials.drawn(`runes:${n}`, 512, (c, s) => drawRunes(c, s, n * 31), { emissive: new Color3(0.42, 0.38, 0.62) }));
  const sign = (material: PBRMaterial, x: number, y: number, z: number, ry: number, w: number, h: number, rx = 0) => {
    const p = CreatePlane('sign', { width: w, height: h }, scene); p.material = material; p.position.set(x, y, z); p.rotation.set(rx, ry, 0); p.parent = root; p.isPickable = false; return p;
  };
  // The great hall.
  room(b, { x0: 6, x1: 34, z0: 28, z1: 56, y: Y, h: 10, style: 'ancient', openings: [{ side: 'w', at: 42, width: 4, height: 3.9 }, { side: 'n', at: 20, width: 3.2, height: 3.6 }, { side: 's', at: 20, width: 3.2, height: 3.6 }, { side: 'e', at: 42, width: 3.6, height: 4 }] });
  b.setFrame(0, Y, 0);
  for (const [x, z] of [[11, 33], [11, 51], [29, 33], [29, 51], [20, 33], [20, 51], [11, 38.2], [11, 45.8], [29, 38.2], [29, 45.8]]) {
    if (x === 20) continue;
    b.box('ancient', x, 0, z, 2.0, 0.5, 2.0, { tint: 1.3 }); b.cylinder('ancient', x, 0.5, z, 1.35, 8.9, { sides: 8, top: 0.88, tint: 1.15, ground: 0.3, tile: 3 }); b.box('ancient', x, 9.3, z, 1.9, 0.7, 1.9, { tint: 1 });
    b.blocker(x, 0, z, 1.5, 10, 1.5);
    sign(runes[(x + z | 0) % 3], x + (x < 20 ? 0.66 : -0.66), Y + 3.2, z, x < 20 ? -Math.PI / 2 : Math.PI / 2, 0.62, 3.6);
  }
  // Altar on a stepped dais, between two colossal stone swords: one pale, one dark.
  for (let i = 0; i < 3; i++) { const s = 7.6 - i * 1.5; b.box('ancient', 20, i * 0.22, 42, s, 0.22, s, { tint: 1.2 + i * 0.12, tile: 3 }); collision.addFloor(20 - s / 2, 20 + s / 2, 42 - s / 2, 42 + s / 2, Y + (i + 1) * 0.22); }
  b.setFrame(0, Y + 0.66, 0);
  b.solid('ancient', 20, 0, 42, 1.1, 0.95, 2.4, { tint: 1.5 }); b.box('ancient', 20, 0.95, 42, 1.4, 0.18, 2.8, { tint: 1.8 });
  b.setFrame(0, Y, 0);
  for (const s of [-1, 1]) {
    const z = 42 + s * 6.2, t = s < 0 ? 2.6 : 0.42;
    b.box('ancient', 20, 0, z, 2.6, 0.9, 2.6, { tint: 1.1 }); b.blocker(20, 0, z, 2.6, 8, 2.6);
    b.box('ancient', 20, 0.9, z, 0.95, 5.4, 0.24, { tint: t, tile: 5 }); b.lathe('ancient', 20, 6.3, z, [[0.18, 0], [0.18, 1.5]], 1, 1, { tint: t * 0.8 }); b.box('ancient', 20, 6.1, z, 2.6, 0.38, 0.42, { tint: t }); b.ball('ancient', 20, 7.95, z, 0.5, 0.5, 0.5, { tint: t });
    const glow = materials.drawn(`idol:${s}`, 256, (c, n) => drawGlyph(c, n, s < 0 ? 'sun' : 'moon'), { emissive: (s < 0 ? SOLARA_COLOUR : UMBRA_COLOUR).scale(s < 0 ? 1.1 : 1.7) });
    sign(glow, 20 - 1.32, Y + 0.45, z, Math.PI / 2, 0.75, 0.75); sign(glow, 20 - 0.5, Y + 4.4, z, Math.PI / 2, 0.8, 0.8);
    atmosphere.addLight(18, Y + 4.5, z, s < 0 ? SOLARA_COLOUR : UMBRA_COLOUR, s < 0 ? 10 : 11, 24, false);
  }
  const blades = materials.drawn('blades:hall', 512, (c, s) => drawGlyph(c, s, 'blades'), { emissive: new Color3(0.6, 0.5, 0.75) });
  sign(blades, 20, Y + 0.675 + 0.96 + 0.18, 42, Math.PI / 2, 1.1, 1.1, Math.PI / 2);
  sign(blades, 33.9, Y + 6.6, 42, Math.PI / 2, 4.2, 4.2); sign(runes[0], 16, Y + 3, 55.9, 0, 5, 5); sign(runes[1], 25, Y + 3, 28.1, Math.PI, 5, 5);
  // Traces of the people who built it: benches, offering bowls, fallen masonry.
  for (const [x, z] of [[14.5, 30], [25.5, 54]]) { b.solid('ancient', x, 0, z, 3.4, 0.5, 0.8, { tint: 1.1 }); for (let i = 0; i < 3; i++) b.lathe('gold', x - 1 + i, 0.5, z, [[0.05, 0], [0.1, 0.02], [0.17, 0.12]], 1, 1, { tint: 0.4 }); }
  rubble(b, 31.6, 53.6, 1.5, 0, true, 'ancient'); rubble(b, 8.5, 30.4, 1.3, 0, true, 'ancient');
  for (const [x, z] of [[8.4, 39], [8.4, 45], [31.8, 38.8], [31.8, 45.2]]) { b.lathe('ancient', x, 0, z, [[0.4, 0], [0.22, 0.2], [0.2, 0.85], [0.5, 1.05], [0.52, 1.15], [0.4, 1.1]], 1, 1, { tint: 1.4, sides: 10 }); b.blocker(x, 0, z, 0.7, 1.2, 0.7); b.flame(x, 1.05, z, 0.8); }
  b.setFrame(0, 0, 0);
  b.finish('hall', false);

  // The light that carries Kael home after the trial.
  const portal = new TransformNode('portal', scene); portal.parent = root;
  const ray = materials.drawn('portal', 64, (c, n) => { const g = c.createLinearGradient(0, 0, n, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, n, n); }, { emissive: new Color3(0.55, 0.45, 0.6), additive: true });
  for (let i = 0; i < 3; i++) { const p = CreatePlane('ray', { width: 1.6, height: 9 }, scene); p.material = ray; p.position.set(17.6, Y + 4.5, 42); p.rotation.y = i * Math.PI / 3; p.parent = portal; p.isPickable = false; }
  portal.setEnabled(false);

  const light = chamberOfLight(make, scene, materials, atmosphere, collision, root, movables, sign);
  const shadow = chamberOfShadow(make, scene, materials, atmosphere, collision, root, movables, sign);
  chamberOfUnity(make, materials, atmosphere, collision, scene, root, movables, sign);
  return { portal, ...light, ...shadow };
}

type Sign = (m: PBRMaterial, x: number, y: number, z: number, ry: number, w: number, h: number, rx?: number) => Mesh;

/** A stone slab that sinks into the floor when the previous part of the trial is finished. */
function barrier(make: Make, scene: Scene, materials: Materials, collision: CollisionWorld, root: TransformNode, movables: Movable[], flag: string, x: number, z: number, width: number, alongX: boolean, glyph: 'sun' | 'moon' | 'blades', colour: Color3, facing: number): void {
  const m = new Movable(scene, root, flag, new Vector3(0, -4.2, 0), 3, 0.5, true), b = make(m.node);
  b.box('ancient', x, HALL_Y, z, alongX ? width : 0.5, 4.1, alongX ? 0.5 : width, { tint: 0.95, tile: 4 });
  b.build('barrier', scene, materials, m.node, false);
  const p = CreatePlane('barrier-glyph', { size: 1.7 }, scene), off = 0.27;
  p.material = materials.drawn(`barrier:${glyph}`, 256, (c, s) => drawGlyph(c, s, glyph), { emissive: colour });
  p.position.set(x - Math.sin(facing) * off, HALL_Y + 2, z - Math.cos(facing) * off); p.rotation.y = facing; p.parent = m.node; p.isPickable = false;
  m.closed.push(collision.addBox(x, z, alongX ? width : 0.6, alongX ? 0.6 : width, 0, HALL_Y, HALL_Y + 4.2)); movables.push(m);
}

function chamberOfLight(make: Make, scene: Scene, materials: Materials, atmosphere: Atmosphere, collision: CollisionWorld, root: TransformNode, movables: Movable[], sign: Sign) {
  const Y = HALL_Y, b = make();
  room(b, { x0: 18.4, x1: 21.6, z0: 56, z1: 60, y: Y, h: 3.8, style: 'ancient', skip: ['n', 's'] });
  room(b, { x0: 12, x1: 28, z0: 60, z1: 76, y: Y, h: 6.5, style: 'ancient', openings: [{ side: 's', at: 20, width: 3.2, height: 3.6 }] });
  barrier(make, scene, materials, collision, root, movables, 'read_prophecy', 20, 56.6, 3.6, true, 'sun', SOLARA_COLOUR.scale(1.3), 0);
  b.setFrame(0, Y, 0);
  for (const [x, z] of [[12.9, 60.9], [27.1, 60.9], [12.9, 75.1], [27.1, 75.1]]) b.solid('ancient', x, 0, z, 1.2, 6.5, 1.2, { tint: 1.35 });
  // Where the light enters, and the seal it must reach.
  b.solid('ancient', 15, 0, 62.6, 0.9, 1.1, 0.9, { tint: 1.5 }); b.lathe('gold', 15, 1.1, 62.6, [[0.12, 0], [0.32, 0.16], [0.34, 0.3]], 1, 1, { tint: 0.9 });
  const crystal = new Mesh('source', scene); crystal.dispose();
  b.solid('ancient', 20, 0, 66.5, 1.3, 1.0, 1.3, { tint: 1.5 }); b.box('ancient', 20, 1.0, 66.5, 0.24, 1.25, 1.25, { tint: 1.7 });
  const sunSeal = materials.drawn('sun-seal', 256, (c, s) => drawGlyph(c, s, 'sun'), { emissive: SOLARA_COLOUR.scale(0.15) });
  sign(sunSeal, 20.13, Y + 1.62, 66.5, -Math.PI / 2, 1.05, 1.05); sign(sunSeal, 19.87, Y + 1.62, 66.5, Math.PI / 2, 1.05, 1.05);
  sign(materials.drawn('floor-sun', 512, (c, s) => drawGlyph(c, s, 'sun'), { emissive: SOLARA_COLOUR.scale(0.18) }), 20, Y + 0.02, 70.6, 0, 5, 5, Math.PI / 2);
  b.flame(15, 1.25, 62.6, 0.4); for (const x of [12.7, 27.3]) b.flame(x, 2.6, 68, 0.5);
  for (const x of [12.45, 27.55]) b.cylinder('metal', x, 2.45, 68, 0.3, 0.15, { tint: 0.2, top: 1.5 });
  b.setFrame(0, 0, 0);
  atmosphere.addLight(20, Y + 5.5, 70, SOLARA_COLOUR, 7, 19, false);

  // Three mirrors on turning pedestals.
  const mirrors: Mirror[] = [];
  for (const [x, z] of [[15, 73], [25, 73], [25, 66.5]]) {
    b.setFrame(x, Y, z); b.solid('ancient', 0, 0, 0, 0.8, 0.9, 0.8, { tint: 1.3 });
    const node = new TransformNode('mirror', scene); node.parent = root; node.position.set(x, Y + 0.9, z);
    const m = make(node); m.cylinder('gold', 0, 0, 0, 0.7, 0.08, { sides: 20, tint: 0.7 }); m.box('gold', 0, 0.08, 0, 0.95, 1.1, 0.07, { tint: 0.75 });
    m.build('mirror', scene, materials, node, false);
    for (const side of [-1, 1]) { const g = CreatePlane('glass', { width: 0.8, height: 0.95 }, scene); g.parent = node; g.position.set(0, 0.63, side * 0.045); g.rotation.y = side < 0 ? 0 : Math.PI; g.material = materials.glow('glass', new Color3(0.5, 0.46, 0.38), 0.55); g.isPickable = false; }
    mirrors.push({ node, x, z });
  }
  b.setFrame(0, 0, 0); b.finish('light', false);
  const beamMaterial = materials.glow('beam', new Color3(1, 0.8, 0.45), 2.6);
  const beam = [0, 1, 2, 3].map(() => { const c = CreatePlane('beam', { size: 1 }, scene); c.dispose(); const batch = make(); batch.box('gold', 0, -0.5, 0, 1, 1, 1); const mesh = batch.build('beam', scene, materials, root, false)[0]; mesh.material = beamMaterial; mesh.receiveShadows = false; mesh.setEnabled(false); return mesh; });
  return { mirrors, beam, sunSeal };
}

function chamberOfShadow(make: Make, scene: Scene, materials: Materials, atmosphere: Atmosphere, collision: CollisionWorld, root: TransformNode, movables: Movable[], sign: Sign) {
  const Y = HALL_Y, b = make(), pit = { minX: 12, maxX: 28, minZ: 9.4, maxZ: 15.6 };
  room(b, { x0: 18.4, x1: 21.6, z0: 24, z1: 28, y: Y, h: 3.8, style: 'ancient', skip: ['n', 's'] });
  room(b, { x0: 12, x1: 28, z0: 3, z1: 24, y: Y, h: 6.5, style: 'ancient', noFloor: true, openings: [{ side: 'n', at: 20, width: 3.2, height: 3.6 }] });
  barrier(make, scene, materials, collision, root, movables, 'trial_light', 20, 27.4, 3.6, true, 'moon', UMBRA_COLOUR.scale(1.8), Math.PI);
  for (const [z0, z1] of [[pit.maxZ, 24.6], [2.4, pit.minZ]]) {
    b.box('ancient', 20, Y - 0.3, (z0 + z1) / 2, 17, 0.3, z1 - z0, { tint: 0.9, tile: 4 }); collision.addFloor(11.4, 28.6, z0, z1, Y);
  }
  // The chasm: walls going down into darkness.
  for (const z of [pit.minZ - 0.25, pit.maxZ + 0.25]) b.box('ancient', 20, Y - 9, z, 17, 9 - 0.02, 0.5, { tint: 0.8, ground: 0.95 });
  for (const x of [11.75, 28.25]) b.box('ancient', x, Y - 9, 12.5, 0.5, 9, 6.2, { tint: 0.8, ground: 0.95 });
  b.box('black', 20, Y - 9, 12.5, 17, 0.1, 6.2); collision.addFloor(12, 28, pit.minZ, pit.maxZ, Y - 8.9);
  for (const [z, s] of [[pit.maxZ + 0.02, 1], [pit.minZ - 0.02, -1]]) b.collision.addBox(20, z + s * 0.2, 17, 0.4, 0, Y - 9, Y - 0.5);
  const edge = materials.glow('edge', UMBRA_COLOUR, 1.4);
  for (const z of [pit.maxZ + 0.12, pit.minZ - 0.12]) { const e = make(); e.box('black', 20, Y - 0.01, z, 16, 0.03, 0.07); e.build('edge', scene, materials, root).forEach((m) => { m.material = edge; }); }
  b.setFrame(0, Y, 0);
  for (const [x, z] of [[12.9, 23.1], [27.1, 23.1], [12.9, 3.9], [27.1, 3.9]]) b.solid('ancient', x, 0, z, 1.2, 6.5, 1.2, { tint: 0.7 });
  sign(materials.drawn('floor-moon', 512, (c, s) => drawGlyph(c, s, 'moon'), { emissive: UMBRA_COLOUR.scale(0.35) }), 20, Y + 0.02, 19.6, 0, 4.4, 4.4, Math.PI / 2);
  b.setFrame(0, 0, 0);
  atmosphere.addLight(20, Y + 4.5, 20, UMBRA_COLOUR, 5, 17, false); atmosphere.addLight(20, Y + 4, 6, UMBRA_COLOUR, 5, 14, false);
  atmosphere.addLight(20, Y + 4.8, 13, new Color3(0.5, 0.5, 0.8), 4, 15, false);

  // Three obelisks of black glass.
  const obelisks: Obelisk[] = [];
  const vein = materials.drawn('vein', 128, (c, s) => { c.clearRect(0, 0, s, s); c.strokeStyle = '#fff'; c.lineWidth = 4; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(s * (0.2 + i * 0.2), 0); for (let k = 1; k < 7; k++) c.lineTo(s * (0.2 + i * 0.2 + ((k * 37 + i * 53) % 20 - 10) / 90), s * k / 6); c.stroke(); } }, { emissive: UMBRA_COLOUR.scale(1.8) });
  for (const [x, z] of [[14.6, 21], [25.4, 18], [20, 6.2]]) {
    b.setFrame(x, Y, z); b.box('ancient', 0, 0, 0, 1.5, 0.25, 1.5, { tint: 1 });
    const whole = new TransformNode('obelisk', scene), broken = new TransformNode('obelisk-broken', scene); whole.parent = broken.parent = root;
    for (const n of [whole, broken]) n.position.set(x, Y + 0.25, z);
    const w = make(whole); w.lathe('metal', 0, 0, 0, [[0.5, 0], [0.38, 2.2], [0.01, 2.75]], 1, 1, { sides: 4, tint: 0.05 }); w.build('obelisk', scene, materials, whole, false);
    for (let i = 0; i < 4; i++) { const v = CreatePlane('vein', { width: 0.45, height: 2 }, scene); const a = i * Math.PI / 2 + Math.PI / 4; v.parent = whole; v.position.set(Math.sin(a) * 0.325, 1.05, Math.cos(a) * 0.325); v.rotation.set(-0.045, a + Math.PI, 0); v.material = vein; v.isPickable = false; }
    const k = make(broken); k.random = randomFrom(x * 7 | 0); for (let i = 0; i < 12; i++) k.rock('metal', k.between(-0.7, 0.7), 0.08, k.between(-0.7, 0.7), 0.4, 0.25, 0.3, { tint: 0.06, ry: i }); k.lathe('metal', 0, 0, 0, [[0.5, 0], [0.45, 0.35], [0.01, 0.55]], 1, 1, { sides: 4, tint: 0.06 }); k.build('shards', scene, materials, broken, false);
    broken.setEnabled(false);
    obelisks.push({ x, z, whole, broken, box: collision.addBox(x, z, 1.1, 1.1, 0, Y, Y + 2.6) });
  }
  b.setFrame(0, 0, 0); b.finish('shadow', false);
  return { obelisks, pit };
}

function chamberOfUnity(make: Make, materials: Materials, atmosphere: Atmosphere, collision: CollisionWorld, scene: Scene, root: TransformNode, movables: Movable[], sign: Sign): void {
  const Y = HALL_Y, b = make();
  room(b, { x0: 34, x1: 40, z0: 40.2, z1: 43.8, y: Y, h: 4.2, style: 'ancient', skip: ['e', 'w'] });
  room(b, { x0: 40, x1: 62, z0: 31, z1: 53, y: Y, h: 9, style: 'ancient', openings: [{ side: 'w', at: 42, width: 3.6, height: 4 }] });
  barrier(make, scene, materials, collision, root, movables, 'trial_shadow', 34.9, 42, 4, false, 'blades', new Color3(1.0, 0.75, 1.2), Math.PI / 2);
  b.setFrame(0, Y, 0);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * 6.283 + 0.26, x = 51 + Math.sin(a) * 9.2, z = 42 + Math.cos(a) * 9.2;
    if (x < 43 && Math.abs(z - 42) < 3.5) continue;
    b.box('ancient', x, 0, z, 1.5, 0.6, 1.5, { ry: a, tint: 1.3 }); b.cylinder('ancient', x, 0.6, z, 1.0, 8.4, { sides: 8, tint: 1.1, tile: 3, ground: 0.3 }); b.blocker(x, 0, z, 1.2, 9, 1.2, a);
    if (i % 3 === 0) b.flame(x - Math.sin(a) * 0.75, 2.4, z - Math.cos(a) * 0.75, 0.5);
  }
  b.box('ancient', 58.6, 0, 42, 2.6, 0.7, 3.4, { tint: 1.3 }); b.blocker(58.6, 0, 42, 2.6, 0.7, 3.4);
  b.setFrame(0, 0, 0);
  sign(materials.drawn('floor-blades', 512, (c, s) => drawGlyph(c, s, 'blades'), { emissive: new Color3(0.14, 0.11, 0.2) }), 51, Y + 0.02, 42, Math.PI / 2, 9, 9, Math.PI / 2);
  atmosphere.addLight(49, Y + 5.5, 36, SOLARA_COLOUR, 7, 20, false); atmosphere.addLight(49, Y + 5.5, 48, UMBRA_COLOUR, 9, 20, false);
  b.finish('unity', false);
}
