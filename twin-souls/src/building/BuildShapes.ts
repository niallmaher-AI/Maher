/**
 * What each piece looks like. PLACEHOLDER models, made of the same simple shapes and surfaces as the village.
 * Everything is drawn around the piece's own middle, with "forwards" as +z.
 */
import type { MeshBatch } from '../world/MeshBatch';
import { LEVEL_HEIGHT as H, PIECES, RAMP_RISE, type PieceId } from '../data/buildables';

const FRESH = 1.15; // New timber is paler than the burned village around it.

export function drawPiece(b: MeshBatch, kind: PieceId, upstairs: boolean): void {
  const board = (x: number, y: number, w: number, h: number) => b.box('planks', x, y, 0, w, h, 0.1, { tint: FRESH, tile: 1.6, ground: 0.12 });
  const rail = (y: number, w = 1.98, h = 0.14) => b.box('wood', 0, y, 0, w, h, 0.18, { tint: 0.95 });
  switch (kind) {
    case 'floor':
      b.box('planks', 0, -0.1, 0, 2, 0.22, 2, { tint: 1.05, tile: 1.8 });
      if (upstairs) for (const x of [-0.6, 0, 0.6]) b.box('wood', x, -0.26, 0, 0.14, 0.17, 1.98, { tint: 0.8 });
      break;
    case 'wall':
      board(0, 0.05, 1.98, H - 0.1); rail(0); rail(H - 0.14);
      for (const z of [-0.055, 0.055]) b.beam('wood', [-0.85, 0.2, z], [0.85, H - 0.2, z], 0.1, { tint: 0.85 }, 0.05);
      break;
    case 'stone_wall': b.box('masonry', 0, 0, 0, 2, H, 0.32, { tint: 1.05, ground: 0.25 }); break;
    case 'doorway':
      for (const s of [-1, 1]) { board(s * 0.8, 0.05, 0.38, H - 0.1); b.box('wood', s * 0.62, 0, 0, 0.1, 2.15, 0.22, { tint: 0.8 }); }
      board(0, 2.2, 1.3, 0.28); b.box('wood', 0, 2.1, 0, 1.36, 0.12, 0.24, { tint: 0.8 }); rail(H - 0.14);
      break;
    case 'window':
      board(0, 0.05, 1.98, 0.9); board(0, 1.85, 1.98, 0.6); for (const s of [-1, 1]) { board(s * 0.75, 0.93, 0.48, 0.94); b.box('wood', s * 0.5, 0.9, 0, 0.08, 1, 0.2, { tint: 0.8 }); }
      rail(0); rail(H - 0.14); rail(0.88, 1.2, 0.09); rail(1.84, 1.2, 0.09); b.box('wood', 0, 0.95, 0, 0.05, 0.9, 0.06, { tint: 0.7 });
      break;
    case 'stairs':
      for (let i = 0; i < 8; i++) b.box('planks', 0, (i + 0.5) * H / 8 - 0.03, -0.75 + i * 0.5, 1.8, 0.08, 0.54, { tint: 1.1, tile: 1.6 });
      for (const s of [-1, 1]) { b.beam('wood', [s * 0.86, 0, -0.95], [s * 0.86, H - 0.12, 2.95], 0.26, { tint: 0.85 }, 0.09); b.box('wood', s * 0.86, 0, 2.85, 0.14, H - 0.2, 0.14, { tint: 0.8 }); b.box('wood', s * 0.86, 0, 1, 0.12, H / 2 - 0.1, 0.12, { tint: 0.8 }); }
      break;
    case 'roof': {
      const slope = -Math.atan2(H, 2);
      b.box('thatch', 0, H / 2 - 0.05, -0.03, 2.02, 0.2, 3.36, { rx: slope, tint: 1.15, tile: 2, rough: 0.025 });
      for (const x of [-0.8, 0, 0.8]) b.beam('wood', [x, -0.08, -0.98], [x, H - 0.14, 0.98], 0.12, { tint: 0.85 });
      break;
    }
    case 'fence':
      for (const y of [0.38, 0.82]) b.box('wood', 0, y, 0, 2, 0.1, 0.05, { tint: 0.95, rough: 0.012 });
      for (const x of [-0.6, 0, 0.6]) b.box('planks', x, 0.08, 0.05, 0.13, 0.98, 0.04, { tint: FRESH, rough: 0.012 });
      break;
    case 'barricade':
      // Crossed stakes at both ends and in the middle, a rail through the crossings, and a row of points between them.
      for (const x of [-0.82, 0, 0.82]) for (const s of [-1, 1]) b.beam('wood', [x + s * 0.03, 0, s * 0.42], [x + s * 0.03, 1.12, -s * 0.34], 0.1, { tint: 0.9 }, 0.09);
      b.beam('wood', [-1, 0.62, 0], [1, 0.62, 0], 0.13, { tint: 0.8 }); b.beam('wood', [-1, 0.2, 0.32], [1, 0.2, 0.32], 0.09, { tint: 0.8 });
      for (let i = 0; i < 5; i++) { const x = -0.62 + i * 0.31, tip = i % 2 ? 1.1 : 0.96; for (const s of [-1, 1]) { b.beam('wood', [x, 0.3, -s * 0.22], [x, tip - 0.12, s * 0.4], 0.075, { tint: 1.05 }); b.beam('wood', [x, tip - 0.13, s * 0.395], [x, tip, s * 0.46], 0.012, { tint: 1.7 }, 0.07); } }
      break;
    case 'campfire':
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; b.rock('rock', Math.cos(a) * 0.45, 0.07, Math.sin(a) * 0.45, 0.24, 0.2, 0.2, { ry: a, tint: 0.85 }); }
      for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; b.beam('charred', [Math.cos(a) * 0.36, 0.06, Math.sin(a) * 0.36], [0, 0.34, 0], 0.09, { tint: 2 }); }
      break;
    case 'bridge': {
      for (const s of [-1, 1]) { b.box('wood', s * 0.72, -0.34, 0, 0.2, 0.28, 2.02, { tint: 0.8 }); b.box('wood', s * 0.94, 0.1, 0, 0.12, 0.12, 2, { tint: 0.9, rough: 0.01 }); }
      for (let i = 0; i < 7; i++) b.box('planks', 0, -0.05, -0.857 + i * 0.2857, 1.94, 0.15, 0.255, { tint: 1.02 + (i % 3) * 0.06, tile: 1.6, rough: 0.012 });
      break;
    }
    case 'ramp': {
      const slope = -Math.atan2(RAMP_RISE, 2), long = Math.hypot(RAMP_RISE, 2);
      b.box('planks', 0, RAMP_RISE / 2 - 0.02, 0, 1.94, 0.13, long + 0.04, { rx: slope, tint: 1.08, tile: 1.6 });
      for (const s of [-1, 1]) b.beam('wood', [s * 0.72, -0.12, -1], [s * 0.72, RAMP_RISE - 0.12, 1], 0.24, { tint: 0.8 }, 0.18);
      for (let i = 0; i < 5; i++) { const z = -0.8 + i * 0.4; b.box('wood', 0, (z + 1) / 2 * RAMP_RISE + 0.09, z, 1.8, 0.045, 0.07, { tint: 0.85 }); } // Strips for grip
      break;
    }
    case 'ladder':
      for (const s of [-1, 1]) b.box('wood', s * 0.34, 0, -0.2, 0.09, H + 0.02, 0.09, { tint: 0.9, rough: 0.008 });
      for (let i = 0; i < 8; i++) b.box('wood', 0, 0.16 + i * H / 8, -0.2, 0.66, 0.06, 0.06, { tint: 1.1, rough: 0.006 });
      break;
  }
}

/** Rough stone between a piece and lower ground, so that nothing floats on a slope. `gap` is how far down the ground is. */
export function drawFooting(b: MeshBatch, kind: PieceId, gap: number): void {
  const deep = gap + 0.2, o = { tint: 0.95, ground: 0.25 };
  if (PIECES[kind].fits === 'edge') b.box('masonry', 0, -deep, 0, 2.02, deep + 0.02, 0.38, o);
  else if (kind === 'stairs') b.box('masonry', 0, -deep, 1, 1.94, deep + 0.02, 3.94, o);
  else b.box('masonry', 0, -deep, 0, kind === 'floor' ? 1.98 : 1.3, deep - 0.08, kind === 'floor' ? 1.98 : 1.3, o);
}

/** The upright where walls or fences meet. Drawn once for each meeting point, so that corners are closed and nothing overlaps. */
export function drawPost(b: MeshBatch, kind: 'timber' | 'stone' | 'fence'): void {
  if (kind === 'stone') b.box('masonry', 0, 0, 0, 0.4, H, 0.4, { tint: 0.95, ground: 0.25 });
  else if (kind === 'timber') b.box('wood', 0, 0, 0, 0.21, H, 0.21, { tint: 0.85, rough: 0.008 });
  else b.box('wood', 0, 0, 0, 0.13, 1.2, 0.13, { tint: 0.8, rough: 0.01 });
}

/** Boards that close the open end of a roof. `side` is -1 or 1. */
export function drawGable(b: MeshBatch, side: number): void {
  for (let i = 0; i < 8; i++) b.box('planks', side * 0.94, 0, -0.875 + i * 0.25, 0.07, Math.max(0.05, (i + 0.4) * H / 8 - 0.05), 0.25, { tint: 1.0, tile: 1.6 });
}
