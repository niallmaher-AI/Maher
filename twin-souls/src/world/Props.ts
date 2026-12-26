/** Small reusable objects. All of them are PLACEHOLDER models made of simple shapes. */
import type { Builder } from './Builder';

export function barrel(b: Builder, x: number, z: number, y = 0, burned = false): void {
  const t = burned ? 0.35 : 0.8, turn = b.random() * 6;
  b.lathe('planks', x, y, z, [[0.001, 0.02], [0.25, 0.02], [0.3, 0.25], [0.32, 0.45], [0.3, 0.65], [0.25, 0.88], [0.23, 0.84], [0.001, 0.84]], 1, 1, { tint: t, ry: turn, tile: 1 });
  for (const [h, r] of [[0.14, 0.286], [0.72, 0.294]]) b.lathe('metal', x, y + h, z, [[r, 0], [r + 0.012, 0.01], [r + 0.012, 0.05], [r, 0.06]], 1, 1, { tint: 0.16 });
  b.blocker(x, y, z, 0.55, 0.9, 0.55);
}
export function crate(b: Builder, x: number, z: number, size = 0.7, y = 0, ry = b.random()): void {
  b.solid('planks', x, y, z, size, size, size, { ry, tint: 0.75, tile: 1.4 });
  const c = Math.cos(ry), s = Math.sin(ry), h = size / 2;
  for (const [lx, lz] of [[h, h], [-h, h], [h, -h], [-h, -h]]) b.box('wood', x + lx * c + lz * s, y - 0.01, z - lx * s + lz * c, 0.08, size + 0.03, 0.08, { ry, tint: 0.55 });
}
export function table(b: Builder, x: number, z: number, w: number, d: number, ry = 0): void {
  b.box('planks', x, 0.72, z, w, 0.07, d, { ry, tint: 0.7 });
  const c = Math.cos(ry), s = Math.sin(ry);
  for (const [lx, lz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const px = lx * (w / 2 - 0.1), pz = lz * (d / 2 - 0.1); b.box('wood', x + px * c + pz * s, 0, z - px * s + pz * c, 0.09, 0.72, 0.09, { ry, tint: 0.5 }); }
  b.blocker(x, 0, z, w, 0.8, d, ry);
}
export function bench(b: Builder, x: number, z: number, w: number, ry = 0): void {
  b.box('planks', x, 0.4, z, w, 0.06, 0.32, { ry, tint: 0.6 });
  const c = Math.cos(ry), s = Math.sin(ry);
  for (const k of [-1, 1]) b.box('wood', x + k * (w / 2 - 0.15) * c, 0, z - k * (w / 2 - 0.15) * s, 0.08, 0.4, 0.28, { ry, tint: 0.45 });
  b.blocker(x, 0, z, w, 0.46, 0.32, ry);
}
export function bed(b: Builder, x: number, z: number, ry = 0): void {
  b.box('wood', x, 0.18, z, 1.0, 0.16, 2.0, { ry, tint: 0.5 });
  b.box('cloth', x, 0.34, z, 0.9, 0.14, 1.85, { ry, tint: [0.22, 0.19, 0.15], rough: 0.04 });
  const c = Math.cos(ry), s = Math.sin(ry);
  b.box('wood', x - 1.0 * s, 0, z - 1.0 * c, 1.05, 0.85, 0.08, { ry, tint: 0.45 });
  b.blocker(x, 0, z, 1.0, 0.6, 2.0, ry);
}
/** A heap of broken stone and burned timber. */
export function rubble(b: Builder, x: number, z: number, radius: number, timber = 3, solid = true, stone: 'masonry' | 'rock' | 'ancient' = 'masonry'): void {
  const n = Math.round(radius * 11);
  for (let i = 0; i < n; i++) {
    const a = b.random() * 6.28, r = Math.pow(b.random(), 0.7) * radius, s = b.between(0.14, 0.42) * (1.2 - r / radius * 0.6);
    b.rock(stone, x + Math.cos(a) * r, (1 - r / radius) * radius * 0.38 + s * 0.1, z + Math.sin(a) * r, s * 1.3, s * 0.8, s, { ry: b.random() * 6, rx: b.random(), tint: b.between(0.5, 0.95), tile: 1.2 });
  }
  for (let i = 0; i < timber; i++) {
    const a = b.random() * 6.28, l = b.between(0.7, 1.4) * radius;
    b.beam('charred', [x - Math.cos(a) * l, 0.08, z - Math.sin(a) * l], [x + Math.cos(a) * l * 0.7, b.between(0.3, 0.9) * radius, z + Math.sin(a) * l * 0.7], b.between(0.1, 0.17));
  }
  if (solid) b.blocker(x, 0, z, radius * 1.25, radius * 0.6 + 0.35, radius * 1.25);
}
export function torch(b: Builder, x: number, y: number, z: number, lit = true): void {
  b.cylinder('wood', x, y - 0.45, z, 0.05, 0.5, { sides: 6, tint: 0.5 });
  b.cylinder('metal', x, y, z, 0.1, 0.09, { sides: 8, top: 1.4, tint: 0.2 });
  if (lit) b.flame(x, y + 0.05, z, 0.42);
}
export function brazier(b: Builder, x: number, z: number, y = 0, size = 0.9): void {
  for (let i = 0; i < 3; i++) { const a = i * 2.09; b.beam('metal', [x + Math.cos(a) * 0.32, y, z + Math.sin(a) * 0.32], [x + Math.cos(a) * 0.17, y + 0.8, z + Math.sin(a) * 0.17], 0.045, { tint: 0.14 }); }
  b.lathe('metal', x, y + 0.72, z, [[0.12, 0], [0.32, 0.12], [0.36, 0.26], [0.33, 0.26], [0.2, 0.14]], 1, 1, { tint: 0.14 });
  for (let i = 0; i < 5; i++) b.rock('charred', x + Math.cos(i * 1.3) * 0.15, y + 0.9, z + Math.sin(i * 1.3) * 0.15, 0.18, 0.12, 0.15);
  b.blocker(x, y, z, 0.6, 1, 0.6);
  b.flame(x, y + 0.92, z, size);
}
export function cart(b: Builder, x: number, z: number, ry: number): void {
  const w = (lx: number, lz: number): [number, number] => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];
  b.box('planks', x, 0.55, z, 1.3, 0.08, 2.4, { ry, rx: 0.16, tint: 0.45 });
  for (const s of [-1, 1]) { const [px, pz] = w(s * 0.65, 0); b.box('planks', px, 0.6, pz, 0.06, 0.4, 2.4, { ry, rx: 0.16, tint: 0.4 }); }
  for (const s of [-1, 1]) {
    const [px, pz] = w(s * 0.8, 0.2);
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, a2 = (i + 1) / 10 * 6.283, q = (t: number): [number, number, number] => { const [qx, qz] = w(s * 0.8, 0.2 + Math.cos(t) * 0.5); return [qx, 0.52 + Math.sin(t) * 0.5, qz]; }; b.beam('wood', q(a), q(a2), 0.07, { tint: 0.4 }); if (i % 2) b.beam('wood', [px, 0.52, pz], q(a), 0.04, { tint: 0.4 }); }
  }
  for (const s of [-0.4, 0.4]) { const a = w(s, 1.1), c = w(s, 2.7); b.beam('wood', [a[0], 0.4, a[1]], [c[0], 0.08, c[1]], 0.07, { tint: 0.4 }); }
  b.blocker(x, 0, z, 1.6, 1, 2.5, ry);
}
export function grave(b: Builder, x: number, z: number, kind: number): void {
  const lean = b.between(-0.14, 0.14), t = b.between(0.55, 0.85);
  if (kind % 3 === 0) { b.box('masonry', x, 0, z, 0.14, 1.15, 0.14, { rz: lean, tint: t }); b.box('masonry', x, 0.72, z, 0.62, 0.14, 0.13, { rz: lean, tint: t }); }
  else { b.box('masonry', x, -0.1, z, 0.6, 0.85, 0.14, { rz: lean, rx: lean * 0.6, tint: t, ground: 0.4 }); b.cylinder('masonry', x - lean * 0.8, 0.45, z, 0.6, 0.14, { rx: Math.PI / 2, tint: t }); }
  b.rock('dirt', x, 0.02, z - 0.95, 0.8, 0.28, 1.7, { tint: 0.32 });
  b.blocker(x, 0, z, 0.6, 1, 0.2);
}
export function fence(b: Builder, x1: number, z1: number, x2: number, z2: number, broken = 0.35): void {
  const length = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(length / 1.9));
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t, standing = b.random() > broken * 0.6;
    b.box('wood', x, -0.1, z, 0.11, standing ? 1.15 : 0.5, 0.11, { rz: b.between(-0.12, 0.12), rx: b.between(-0.12, 0.12), tint: 0.35, rough: 0.015 });
    if (i < n && b.random() > broken) {
      const nx = x1 + (x2 - x1) * (i + 1) / n, nz = z1 + (z2 - z1) * (i + 1) / n;
      for (const h of [0.45, 0.85]) b.beam('wood', [x, h + b.between(-0.06, 0.06), z], [nx, h + b.between(-0.12, 0.08), nz], 0.05, { tint: 0.38 }, 0.09);
      b.blocker((x + nx) / 2, 0, (z + nz) / 2, 0.15, 1, length / n, Math.atan2(nx - x, nz - z));
    }
  }
}
export function chest(b: Builder, x: number, y: number, z: number, ry: number): void {
  b.box('planks', x, y, z, 0.8, 0.36, 0.5, { ry, tint: 0.6 });
  b.cylinder('planks', x, y - 0.04, z, 0.5, 0.8, { rz: Math.PI / 2, ry, sides: 14, tint: 0.55 });
  for (const s of [-0.28, 0, 0.28]) b.cylinder('metal', x + s * Math.cos(ry), y + 0.33, z - s * Math.sin(ry), 0.53, 0.06, { rz: Math.PI / 2, ry, sides: 14, tint: 0.3 });
  b.blocker(x, y, z, 0.8, 0.6, 0.5, ry);
}
