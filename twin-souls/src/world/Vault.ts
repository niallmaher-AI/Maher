/**
 * What lies beneath Cairnhold: three halls where the nameless dead still stand in their ranks, and the Hall of the Banner above
 * them. The plan is in VaultShape.ts and the story in data/finale.ts.
 *
 * PLACEHOLDER MODELS: simple shapes joined together by code, like the rest of the game.
 */
import { Color3 } from '@babylonjs/core';
import type { Builder } from './Builder';
import { bench, brazier, rubble, torch } from './Props';
import { GALLERY, HALL, VAULT, VAULT_Y, type Room } from './VaultShape';

type Rgb = [number, number, number];
const COLD: Rgb = [0.8, 0.9, 1.15];
const cold = (k: number): Rgb => [COLD[0] * k, COLD[1] * k, COLD[2] * k];
const PALE = new Color3(0.32, 0.55, 1);
const DOOR = 1.6;

export function buildVault(b: Builder): void {
  b.setFrame(0, VAULT_Y, 0);
  VAULT.forEach((r, i) => { shell(b, r, i > 0, i < VAULT.length - 1); b.finish(`vault-${r.id}`, true); });
  landing(b); muster(b); niches(b); lastMuster(b);
  b.setFrame(0, HALL.y, 0); hall(b); b.setFrame(0, 0, 0);
}

/** Floor, ceiling and walls. Wide rooms have a doorway in the middle of their south and north walls. */
function shell(b: Builder, r: Room, south: boolean, north: boolean): void {
  const x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2, w = r.x1 - r.x0, d = r.z1 - r.z0;
  b.solid('ancient', x, -0.5, z, w + 2, 0.5, d, { tint: cold(1), tile: 3 }); b.solid('ancient', x, r.high, z, w + 2, 0.6, d + 2, { tint: cold(0.6), tile: 3 });
  for (const s of [-1, 1]) b.solid('ancient', x + s * (w / 2 + 0.5), -0.5, z, 1, r.high + 0.5, d, { tint: cold(0.95), tile: 3, rough: 0.02 });
  for (const [side, open] of [[-1, south], [1, north]] as const) {
    const at = z + side * (d / 2 + 0.5); if (w < 4) continue; // The ways run straight into the rooms at their ends.
    if (!open) { b.solid('ancient', x, -0.5, at, w + 2, r.high + 0.5, 1, { tint: cold(0.95), tile: 3 }); continue; }
    const each = (w + 2) / 2 - DOOR; for (const s of [-1, 1]) { b.solid('ancient', x + s * (DOOR + each / 2), -0.5, at, each, r.high + 0.5, 1, { tint: cold(0.95), tile: 3 }); b.box('ancient', x + s * (DOOR + 0.12), 0, at - side * 0.55, 0.45, 3.4, 0.3, { tint: cold(1.5) }); }
    b.solid('ancient', x, 3.3, at, DOOR * 2, r.high - 3.3, 1, { tint: cold(1.1), tile: 3 });
  }
}
/** Light with no flame: it comes from the eyes and lamps of the dead. */
const glow = (b: Builder, x: number, y: number, z: number, strength = 6, range = 13) => { b.atmosphere.addLight(x, VAULT_Y + y, z, PALE, strength, range); };

/** One of the dead who has stood so long that the stone has taken him. */
function stander(b: Builder, x: number, z: number, ry: number): void {
  const k = b.between(0.75, 1.05), h = b.between(0.94, 1.06), c = Math.sin(ry), s = Math.cos(ry);
  const stone = { ry, tint: cold(k * 1.5), rough: 0.02 }, at = (side: number, ahead: number) => [x + s * side + c * ahead, z - c * side + s * ahead] as const;
  // Legs, a long mail coat, shoulders, and arms that end where the hands rest on the hilt of a sword.
  for (const side of [-1, 1]) { const [lx, lz] = at(side * 0.12, 0); b.cylinder('ancient', lx, 0, lz, 0.2, 0.55 * h, { ...stone, sides: 7 }); }
  b.cylinder('ancient', x, 0.45 * h, z, 0.5, 0.6 * h, { ...stone, sides: 10, top: 0.72 }); b.ball('ancient', x, 1.0 * h, z, 0.46, 0.72 * h, 0.32, stone); b.ball('ancient', x, 1.33 * h, z, 0.62, 0.24, 0.3, stone);
  const [hx, hz] = at(0, 0.27); for (const side of [-1, 1]) { const [ax, az] = at(side * 0.28, 0), [ex, ez] = at(side * 0.33, 0.06); b.beam('ancient', [ax, 1.36 * h, az], [ex, 1.05 * h, ez], 0.13, { tint: stone.tint }); b.beam('ancient', [ex, 1.05 * h, ez], [hx, 0.98 * h, hz], 0.1, { tint: stone.tint }); }
  b.box('black', hx, 0, hz, 0.09, 0.95 * h, 0.03, { ry }); b.box('black', hx, 0.86 * h, hz, 0.3, 0.04, 0.05, { ry });
  // A bowed head in a pointed helmet.
  const [nx, nz] = at(0, 0.05); b.ball('ancient', nx, 1.56 * h, nz, 0.23, 0.3, 0.26, stone); b.cylinder('ancient', nx, 1.6 * h, nz, 0.29, 0.22, { ...stone, sides: 9, top: 0.15 });
}

function landing(b: Builder): void {
  // The last steps of a stair that comes down through the roof.
  for (let i = 0; i < 7; i++) b.box('ancient', 1100, 0, 0.35 + i * 0.3, 2.6, 2.1 - i * 0.3, 0.3, { tint: cold(1.3) }); b.blocker(1100, 0, 1.2, 2.6, 2.4, 2.1);
  torch(b, 1097.25, 2.2, 5); torch(b, 1102.75, 2.2, 5); b.finish('vault-stair', true);
}

function muster(b: Builder): void {
  for (const s of [-1, 1]) for (const z of [18, 26]) { b.solid('ancient', 1100 + s * 6.4, 0, z, 1.1, 6, 1.1, { tint: cold(1.25), tile: 2 }); b.box('ancient', 1100 + s * 6.4, 0, z, 1.5, 0.4, 1.5, { tint: cold(1.4) }); }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) stander(b, 1100 + s * 8.2, 16 + i * 2.3, -s * Math.PI / 2);
  for (const s of [-1, 1]) b.blocker(1100 + s * 8.3, 0, 22, 1.2, 2, 14); rubble(b, 1106.4, 28.4, 0.8, 0, true, 'ancient');
  brazier(b, 1093.4, 28.2); brazier(b, 1106.6, 15.8); glow(b, 1100, 4.4, 22); for (const s of [-1, 1]) glow(b, 1100 + s * 6.5, 2.6, 22, 5, 9); b.finish('vault-muster', true);
}

function niches(b: Builder): void {
  // Rows of upright niches, most of them still full.
  for (let z = 37.5; z < 57; z += 1.9) for (const s of [-1, 1]) {
    if (s < 0 && z > 42.5) continue; const x = 1100 + s * 11.6;
    b.box('black', x + s * 0.3, 0, z, 0.2, 2.3, 1.2); b.box('ancient', x, 0, z + 0.86, 0.7, 2.7, 0.35, { tint: cold(1.3) }); b.box('ancient', x, 2.4, z, 0.7, 0.35, 1.5, { tint: cold(1.3) }); if (b.random() < 0.72 && !(s > 0 && Math.abs(z - 48.9) < 0.1)) stander(b, x + s * 0.05, z, -s * Math.PI / 2);
  }
  b.blocker(1111.6, 0, 47, 0.9, 2.7, 22); b.blocker(1088.4, 0, 40, 0.9, 2.7, 6);
  // The gallery, where whoever counted them used to stand.
  const g = GALLERY, h = g.top - VAULT_Y; b.solid('ancient', (g.minX + g.maxX) / 2, 0, (g.minZ + g.maxZ) / 2, g.maxX - g.minX, h, g.maxZ - g.minZ, { tint: cold(1.15), tile: 2.5 });
  b.box('ancient', g.maxX + 0.03, h - 0.5, 49, 0.14, 0.3, 9.9, { tint: cold(1.7) }); for (let i = 0; i < 9; i++) for (let k = 0; k < 5; k++) b.box('black', g.maxX + 0.02, 1 + (i % 3) * 0.8, 44.8 + Math.floor(i / 3) * 3.1 + k * 0.16, 0.03, 0.45, 0.04, { rx: k === 4 ? 1.1 : 0 });
  for (const [x, z] of [[1105.6, 42], [1105.6, 52], [1094.6, 41]]) { b.solid('ancient', x, 0, z, 1.2, 9.5, 1.2, { tint: cold(1.2), tile: 2 }); b.box('ancient', x, 0, z, 1.7, 0.45, 1.7, { tint: cold(1.4) }); }
  // The lectern in the gallery, with the guard laid across it.
  b.solid('ancient', 1089.6, h, 49, 0.6, 1.0, 0.8, { tint: cold(1.6) }); brazier(b, 1108.8, 56); brazier(b, 1096.4, 37.6); glow(b, 1100, 6, 47, 7, 16); glow(b, 1090, h + 2.2, 49, 4, 7); b.finish('vault-niches', true);
}

function lastMuster(b: Builder): void {
  for (const s of [-1, 1]) for (const z of [68, 78, 88]) { b.solid('ancient', 1100 + s * 11, 0, z, 1.6, 11, 1.6, { tint: cold(1.2), tile: 2.2 }); b.box('ancient', 1100 + s * 11, 0, z, 2.2, 0.5, 2.2, { tint: cold(1.4) }); }
  // The ranks along the walls. The middle of the floor is kept clear, because that is where he drills them.
  for (const s of [-1, 1]) for (let i = 0; i < 11; i++) stander(b, 1100 + s * 13.1, 66.5 + i * 2.2, -s * Math.PI / 2);
  for (let i = 0; i < 9; i++) if (i < 3 || i > 5) stander(b, 1090.5 + i * 2.4, 91, Math.PI);
  for (const s of [-1, 1]) b.blocker(1100 + s * 13.3, 0, 78, 1.2, 2, 27); for (const s of [-1, 1]) b.blocker(1100 + s * 7, 0, 91.2, 6.5, 2, 1);
  for (let r = 0; r < 3; r++) b.cylinder('ancient', 1100, 0, 78, 14 - r * 4.4, 0.02 + r * 0.012, { sides: 40, tint: cold(1.15 + r * 0.25) });
  // The second inscription, over the place where he stood.
  b.box('ancient', 1100, 0, 91.7, 5.2, 4.6, 0.5, { tint: cold(1.7) }); for (let i = 0; i < 5; i++) b.box('black', 1100, 3.7 - i * 0.42, 91.44, i === 4 ? 1.5 : 3.8, 0.12, 0.03); b.box('ancient', 1100, 0.9, 91.42, 4, 0.9, 0.06, { tint: cold(0.9), rough: 0.05 }); b.ball('cloth', 1101.7, 1.7, 91.4, 0.26, 0.26, 0.08, { tint: [0.6, 0.03, 0.03] });
  for (const [x, z] of [[1091, 72], [1109, 72], [1091, 84], [1109, 84]]) brazier(b, x, z, 0, 1.05); glow(b, 1100, 7, 78, 9, 20); for (const s of [-1, 1]) glow(b, 1100 + s * 10.5, 3, 78, 6, 13); glow(b, 1100, 4, 89, 5, 10); b.finish('vault-last', true);
}

/** Warm, orderly and well lit: the only room on the mountain that has been kept for a guest. */
function hall(b: Builder): void {
  const { x0, x1, z0, z1, high } = HALL, x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, warm: Rgb = [0.75, 0.72, 0.7];
  b.solid('flagstone', x, -0.5, z, w + 2, 0.5, d + 2, { tint: warm, tile: 3 }); b.solid('planks', x, high, z, w + 2, 0.4, d + 2, { tint: 0.3, tile: 3 });
  for (const s of [-1, 1]) { b.solid('masonry', x + s * (w / 2 + 0.5), -0.5, z, 1, high + 0.5, d + 2, { tint: warm, tile: 3 }); b.solid('masonry', x, -0.5, z + s * (d / 2 + 0.5), w, high + 0.5, 1, { tint: warm, tile: 3 }); }
  for (const s of [-1, 1]) for (const pz of [5, 12, 19]) { b.solid('wood', x + s * 5.4, 0, pz, 0.5, high, 0.5, { tint: 0.5 }); b.beam('wood', [x + s * 5.4, high - 1.8, pz], [x + s * 3, high - 0.1, pz], 0.28, { tint: 0.45 }); torch(b, x + s * 5.1, 2.4, pz, pz !== 12); }
  for (let bz = 2; bz < z1; bz += 3.5) b.box('wood', x, high - 0.45, bz, w, 0.45, 0.4, { tint: 0.4 });
  // One long table laid for a dinner that was never served.
  b.solid('planks', x, 0.78, 11, 2, 0.1, 11, { tint: 0.7 }); b.blocker(x, 0, 11, 2, 0.9, 11); for (const tz of [6.2, 11, 15.8]) b.box('wood', x, 0, tz, 1.4, 0.78, 0.2, { tint: 0.5 });
  for (const s of [-1, 1]) { bench(b, x + s * 1.75, 11, 9.5, Math.PI / 2); for (let i = 0; i < 8; i++) { b.cylinder('metal', x + s * 0.65, 0.88, 6.4 + i * 1.3, 0.3, 0.02, { sides: 16, tint: 0.7 }); b.cylinder('metal', x + s * 0.4, 0.88, 6.7 + i * 1.3, 0.08, 0.13, { sides: 10, tint: 0.6 }); } }
  // The King's banner, with the crest cut out very neatly.
  b.box('flagstone', x, 0, z1 - 2.4, 9, 0.2, 4.6, { tint: [0.9, 0.86, 0.84] }); for (const [bx, by, bw, bh] of [[0, 5.4, 4.4, 1.6], [0, 1.2, 4.4, 1.6], [-1.55, 2.8, 1.3, 2.6], [1.55, 2.8, 1.3, 2.6]]) b.box('cloth', x + bx, by, z1 - 0.1, bw, bh, 0.05, { tint: [0.42, 0.04, 0.045], rough: 0.02 }); b.beam('wood', [x - 2.5, 7.05, z1 - 0.15], [x + 2.5, 7.05, z1 - 0.15], 0.1, { tint: 0.5 });
  brazier(b, x - 5, z1 - 2.5, 0, 1.2); brazier(b, x + 5, z1 - 2.5, 0, 1.2); b.solid('wood', x + 2.6, 0.2, z1 - 1.6, 0.8, 0.5, 0.75, { tint: 0.5 }); b.box('wood', x + 2.6, 0.7, z1 - 1.25, 0.8, 0.95, 0.1, { tint: 0.5 });
  b.box('planks', x, 0, z0 + 0.05, 3, 3.9, 0.12, { tint: 0.42 }); b.finish('hall-of-the-banner', true);
}
