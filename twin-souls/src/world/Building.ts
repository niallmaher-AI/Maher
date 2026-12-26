/**
 * Generates ruined houses from a short description. Every house in Harrowmere comes from ruin(), with a different size,
 * direction and amount of damage, so the village is varied but consistent, and one improvement improves all of them.
 */
import type { Builder } from './Builder';
import { barrel, bed, bench, crate, rubble, table } from './Props';
import type { ShapeOptions } from './MeshBatch';
import { clamp, noise, randomFrom } from './Noise';

export interface HouseSpec {
  id: string;
  x: number; z: number;
  /** Direction the front door faces, in degrees: 0 north, 90 east, 180 south, 270 west. */
  faces: number;
  width: number; depth: number;
  /** 0 is nearly whole, 1 is little more than a chimney. */
  damage: number;
  wall?: number;
  stone?: boolean;
  openFront?: boolean;
  furniture?: 'home' | 'none' | 'store';
  chimney?: boolean;
  smoke?: boolean;
  /** The caller builds the floor itself, because a staircase goes through it. */
  noFloor?: boolean;
  tallWindows?: boolean;
}

const THICK = 0.3;

/** After this returns, the builder's frame is still the house's, with the door in the middle of the +z side. */
export function ruin(b: Builder, h: HouseSpec): void {
  const seed = Math.round(h.x * 31 + h.z * 17);
  b.random = randomFrom(seed);
  b.setFrame(h.x, 0, h.z, h.faces * Math.PI / 180);
  const w = h.width, d = h.depth, wall = h.wall ?? 2.9;

  // Floor and foundation.
  if (!h.noFloor) {
    b.box(h.stone ? 'flagstone' : 'planks', 0, -0.2, 0, w - 0.1, 0.26, d - 0.1, { tint: h.stone ? 0.75 : 0.42, tile: 2.6 });
    b.collision.addFloor(...floorRect(b, w - 0.1, d - 0.1), 0.06);
  }
  b.box('masonry', 0, -0.3, d / 2 + 0.35, 1.8, 0.36, 0.7, { tint: 0.7 });

  const sides = [
    { x: 0, z: d / 2, length: w, turn: 0, door: true },
    { x: 0, z: -d / 2, length: w, turn: Math.PI, door: false },
    { x: w / 2, z: 0, length: d, turn: Math.PI / 2, door: false },
    { x: -w / 2, z: 0, length: d, turn: -Math.PI / 2, door: false },
  ];
  sides.forEach((s, i) => { if (!(h.openFront && s.door)) wallRun(b, h, s, wall, seed + i * 7); });

  // Corner posts.
  for (const [cx, cz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const height = h.stone ? 0 : wall * (1 - h.damage * b.random() * 0.5);
    if (height) b.box('charred', cx * w / 2, 0, cz * d / 2, 0.26, height, 0.26, { tint: 2.2, rough: 0.02 });
  }
  roof(b, h, wall);
  if (h.chimney ?? true) chimney(b, w, d, wall, h.damage);
  if ((h.furniture ?? 'home') !== 'none') furnish(b, h);

  // Fallen debris, kept away from the doorway so that the house can always be entered.
  const heaps = Math.round(h.damage * 3);
  for (let i = 0; i < heaps; i++) rubble(b, (i % 2 ? 1 : -1) * (w / 2 - 1.1), -d / 2 + 1.2 + i * 0.9, b.between(0.7, 1.05), 3);
  for (let i = 0; i < 7 * h.damage; i++) {
    const a = b.random() * 6.28, r = Math.max(w, d) / 2 + b.between(0.4, 1.6);
    b.rock('masonry', Math.cos(a) * r, 0.05, Math.sin(a) * r, b.between(0.15, 0.4), 0.2, b.between(0.15, 0.35), { tint: 0.6, ry: a });
  }
  if (h.smoke) { const p = b.world(-w / 4, -d / 4); b.atmosphere.addSmoke(p.x, 0.4, p.z, 1.1); }
}

function floorRect(b: Builder, w: number, d: number): [number, number, number, number] {
  // Houses face the compass points, so the rotated floor is still a plain rectangle.
  const c = b.world(0, 0), e = b.world(w / 2, d / 2), rx = Math.abs(e.x - c.x), rz = Math.abs(e.z - c.z);
  return [c.x - rx, c.x + rx, c.z - rz, c.z + rz];
}

/**
 * One wall, built from columns about a metre wide. Each column can be a different height. Its top is drawn as a row of narrow
 * slopes that meet the next column's, with some stones or plaster missing, so the outline looks broken instead of stepped.
 */
function wallRun(b: Builder, h: HouseSpec, s: { x: number; z: number; length: number; turn: number; door: boolean }, wall: number, seed: number): void {
  const n = Math.max(3, Math.round(s.length / 1.05)) | 1, col = s.length / n, c = Math.cos(s.turn), k = Math.sin(s.turn);
  const doorHalf = Math.max(0.8, col * 0.75);
  const put = (lx: number) => ({ x: s.x + lx * c, z: s.z - lx * k });
  const brokenAt = (i: number) => clamp((noise(i * 0.55 + seed, seed * 0.37, 3) - 0.28) * 2.1) * h.damage;
  const topAt = (t: number) => { const lost = brokenAt(t - 0.5), jag = Math.min(1, lost * 5); return Math.max(0.5, wall * (1 - lost) + jag * ((noise(t * 2.6, seed, 12) - 0.5) * 0.7 + (noise(t * 7.3, seed, 13) - 0.5) * 0.34)); };
  /** Fills column i from height `from` up to the broken top. */
  const crown = (key: 'masonry' | 'plaster', i: number, from: number, o: ShapeOptions) => {
    const parts = brokenAt(i) > 0.02 || brokenAt(i + 0.5) > 0.02 || brokenAt(i - 0.5) > 0.02 ? 4 : 1;
    for (let k = 0; k < parts; k++) {
      const a = topAt(i + k / parts), z = topAt(i + (k + 1) / parts), middle = (a + z) / 2, q = put((i + (k + 0.5) / parts) * col - s.length / 2);
      if (Math.min(a, z) > from + 0.03) b.box(key, q.x, from, q.z, col / parts + 0.004, middle - from, THICK, { ...o, slope: z - a });
    }
  };
  for (let i = 0; i < n; i++) {
    const lx = (i + 0.5) * col - s.length / 2, p = put(lx), isDoor = s.door && Math.abs(lx) < doorHalf;
    const broken = brokenAt(i);
    const height = Math.max(0.55, wall * (1 - broken)) + b.between(-0.08, 0.08), soot = 0.35 + h.damage * 0.45;
    const o = { ry: s.turn, tint: b.between(0.82, 1), soot, ground: 0.35 };
    if (isDoor) {
      if (height > 2.35) crown(h.stone ? 'masonry' : 'plaster', i, 2.2, o);
      continue;
    }
    const window = !s.door ? i % 3 === 1 && height > 2.2 : i === 1 && height > 2.2;
    const main = h.stone ? 'masonry' : 'plaster', base = h.stone ? 0 : 0.55;
    if (!h.stone) b.box('masonry', p.x, -0.1, p.z, col + 0.02, 0.65, THICK + 0.1, { ry: s.turn, tint: 0.8, ground: 0.4 });
    if (window) {
      const sill = h.tallWindows ? 1.7 : 1.05, head = h.tallWindows ? Math.min(4.7, height - 0.2) : 1.95;
      b.box(main, p.x, base, p.z, col + 0.01, sill - base, THICK, o);
      crown(main, i, head, o);
      if (h.tallWindows) {
        b.box('masonry', p.x, sill - 0.12, p.z, col + 0.1, 0.14, THICK + 0.2, { ry: s.turn, tint: 1.1 });
        b.box('metal', p.x, sill, p.z, 0.04, head - sill, 0.04, { ry: s.turn, tint: 0.1 });
        b.blocker(p.x, -0.2, p.z, col + 0.02, height + 0.2, THICK, s.turn);
        continue;
      }
      b.box('charred', p.x, 1.0, p.z, col, 0.09, THICK + 0.12, { ry: s.turn, tint: 1.6 }); b.box('charred', p.x, 1.9, p.z, col, 0.09, THICK + 0.1, { ry: s.turn, tint: 1.6 });
      if (b.random() > 0.5) b.box('planks', p.x + k * 0.22 + c * col * 0.4, 1.02, p.z + c * 0.22 - k * col * 0.4, 0.42, 0.88, 0.05, { ry: s.turn + 0.5, tint: 0.4 });
    } else if (height > base) {
      crown(main, i, base, o);
    }
    b.blocker(p.x, -0.2, p.z, col + 0.02, height + 0.2, THICK, s.turn);
    if (!h.stone) {
      // Timber frame: a post at each column edge and diagonal braces.
      const e = put(lx - col / 2);
      if (i % 2 === 0) b.box('charred', e.x, 0.5, e.z, 0.17, Math.max(0.2, height - 0.4), THICK + 0.09, { ry: s.turn, tint: 1.7, rough: 0.01 });
      if (height > wall * 0.86) b.box('charred', p.x, height - 0.16, p.z, col + 0.02, 0.17, THICK + 0.09, { ry: s.turn, tint: 1.7 });
      if (height > 2 && i % 4 === 2 && !window) { const q = put(lx - col / 2), r = put(lx + col / 2); b.beam('charred', [q.x, 0.6, q.z], [r.x, 2.1, r.z], 0.13, { tint: 1.6 }, THICK + 0.08); }
    } else if (broken > 0.1) b.rock('masonry', p.x, topAt(i + 0.5), p.z, col * 0.45, 0.3, THICK * 1.1, { ry: s.turn, tint: 0.8 });
  }
  if (s.door) for (const side of [-1, 1]) {
    const p = put(side * (Math.ceil((doorHalf - col / 2) / col) * col + col / 2));
    b.box(h.stone ? 'masonry' : 'charred', p.x, 0, p.z, 0.2, 2.25, THICK + 0.14, { ry: s.turn, tint: h.stone ? 0.9 : 1.8 });
  }
}

function roof(b: Builder, h: HouseSpec, wall: number): void {
  // The ridge runs along the longer side.
  const alongX = h.width >= h.depth, length = (alongX ? h.width : h.depth) + 0.7, span = (alongX ? h.depth : h.width) / 2 + 0.35, rise = span * 0.85;
  const n = Math.round(length / 1.15), gone = h.damage, at = (along: number, y: number, across: number): [number, number, number] => alongX ? [along, y, across] : [across, y, along];
  const pitch = Math.atan2(rise, span), slope = Math.hypot(rise, span), seed = h.x * 3 + h.z;
  for (let i = 0; i <= n; i++) {
    const along = i / n * length - length / 2, hole = noise(i * 0.5, seed, 8);
    for (const side of [-1, 1]) {
      if (b.random() > 1.05 - gone * 0.75) continue;
      const cut = b.random() < gone * 0.6 ? b.between(0.35, 0.8) : 1; // Some rafters are burned through part-way.
      b.beam('charred', at(along, wall - 0.1, side * span), at(along, wall - 0.1 + rise * cut, side * span * (1 - cut)), 0.14, { tint: 1.7, rough: 0.012 });
    }
    if (i === n) continue;
    if (gone < 0.85 || i % 3 === 0) if (b.random() > gone * 0.7) b.beam('charred', at(along, wall - 0.1 + rise, 0), at(along + length / n, wall - 0.1 + rise, 0), 0.18, { tint: 1.7 });
    for (const side of [-1, 1]) for (let j = 0; j < 3; j++) {
      // Three strips of roof covering per rafter gap. Fire opens holes from the ridge downwards.
      if (gone * 1.15 > 0.18 + hole * 0.55 + (2 - j) * 0.16 + b.random() * 0.2) continue;
      const t = (j + 0.5) / 3, across = side * span * (1 - t), y = wall + rise * t, mid = along + length / n / 2;
      const o = { tint: b.between(0.6, 1) * (1 - gone * 0.45), tile: 2.2, rough: 0.035 };
      if (alongX) b.box(h.stone ? 'planks' : 'thatch', mid, y - 0.02, across, length / n + 0.05, 0.2, slope / 3 + 0.12, { ...o, rx: side * pitch });
      else b.box(h.stone ? 'planks' : 'thatch', across, y - 0.02, mid, slope / 3 + 0.12, 0.2, length / n + 0.05, { ...o, rz: -side * pitch });
    }
  }
  // Boarded gable ends on houses that kept their shape.
  if (gone < 0.6) for (const end of [-1, 1]) for (let i = 0; i < 9; i++) {
    const across = (i / 8 * 2 - 1) * (span - 0.4), top = rise * (1 - Math.abs(across) / span) - 0.12;
    if (top < 0.15 || b.random() < gone * 0.5) continue;
    const p = at(end * (length / 2 - 0.45), 0, across);
    b.box('planks', p[0], wall - 0.1, p[2], alongX ? 0.07 : span / 4.1, top, alongX ? span / 4.1 : 0.07, { tint: 0.5, soot: 0.4 });
  }
  // Beams that came down inside.
  for (let i = 0; i < gone * 5; i++) {
    const x = b.between(-0.3, 0.3) * h.width, z = -b.between(0.05, 0.4) * h.depth, a = b.random() * 3.1;
    b.beam('charred', [x - Math.cos(a) * 1.6, 0.15, z - Math.sin(a) * 1.1], [x + Math.cos(a) * 1.6, b.between(0.5, 2.1), z + Math.sin(a) * 1.1], 0.16, { tint: 1.4 });
  }
}

function chimney(b: Builder, w: number, d: number, wall: number, damage: number): void {
  const x = -w / 2 + 0.55, z = -d * 0.12, height = wall + 2.6 - damage * b.random() * 1.6;
  b.solid('masonry', x, 0, z, 0.9, 1.5, 1.7, { tint: 0.75, soot: 0.3 });
  b.box('black', x + 0.38, 0.25, z, 0.2, 0.85, 0.95);
  b.box('masonry', x, 1.5, z, 0.8, 0.6, 1.2, { tint: 0.75 });
  b.solid('masonry', x - 0.1, 2.1, z, 0.75, height - 2.1, 0.85, { tint: 0.8, soot: 0.35, rough: 0.02 });
  b.box('masonry', x - 0.1, height, z, 0.92, 0.16, 1.0, { tint: 0.7, rough: 0.03 });
}

function furnish(b: Builder, h: HouseSpec): void {
  const w = h.width / 2, d = h.depth / 2;
  if (h.furniture === 'store') { for (let i = 0; i < 4; i++) barrel(b, w - 0.8, -d + 1 + i * 0.7, 0, i % 2 === 0); crate(b, -w + 1, d - 1.1); return; }
  bed(b, w - 0.95, d - 1.6 > 0.4 ? -d + 2.9 : 0, 0);
  table(b, -w * 0.15, -d * 0.35, 1.5, 0.8, b.between(-0.3, 0.3));
  bench(b, -w * 0.15, -d * 0.35 - 0.75, 1.3, b.between(-0.2, 0.2));
  if (b.random() > 0.5) barrel(b, w - 0.6, d - 0.7, 0, true); else crate(b, w - 0.7, d - 0.8, 0.6);
}
