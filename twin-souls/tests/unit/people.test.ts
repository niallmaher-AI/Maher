import { readFileSync, statSync } from 'node:fs';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
import { describe, expect, it } from 'vitest';
import { MODEL_FILES } from '../../src/player/Appearance';
import { read } from '../../src/player/People';

describe('the people\'s model files', () => {
  it('are packed small, and unpack into whole, upright people', async () => {
    await MeshoptDecoder.ready; let size = 0;
    for (const name of MODEL_FILES) {
      const path = `public/assets/people/${name}.glb`, file = readFileSync(path); size = Math.max(size, statSync(path).size);
      const model = read(file.buffer.slice(file.byteOffset, file.byteOffset + file.length) as ArrayBuffer); let low = 9, high = -9;
      expect(model.joints.length).toBe(27);
      for (const p of model.pieces) {
        const points = p.positions.length / 3; for (let i = 1; i < p.positions.length; i += 3) { low = Math.min(low, p.positions[i]); high = Math.max(high, p.positions[i]); }
        expect(p.indices.length % 3).toBe(0); expect(p.indices.reduce((a, b) => Math.max(a, b), 0)).toBe(points - 1);
        expect(p.levels.length, `${name}: run node tools/art/levels.mjs`).toBe(2); let last = p.indices.length;
        for (const l of p.levels) { expect(l.length % 3).toBe(0); expect(l.length).toBeLessThanOrEqual(last); expect(l.reduce((a, b) => Math.max(a, b), 0)).toBeLessThan(points); last = l.length || 1; }
        for (const [list, each] of [[p.normals, 3], [p.uvs, 2], [p.colours, 4], [p.joints, 4], [p.weights, 4]] as const) expect(list.length).toBe(points * each);
        for (let i = 0; i < points; i += 97) { expect(Math.hypot(...p.normals.slice(i * 3, i * 3 + 3))).toBeCloseTo(1, 1); expect(p.weights.slice(i * 4, i * 4 + 4).reduce((a, b) => a + b)).toBeCloseTo(1, 2); }
      }
      expect(low, name).toBeGreaterThan(-0.15); expect(low, name).toBeLessThan(0.1); expect(high, name).toBeGreaterThan(1.1); expect(high, name).toBeLessThan(2.4);
    }
    expect(size, 'Run node tools/art/squeeze.mjs').toBeLessThan(1.1e6);
  }, 20000); // Reads every model in full, which takes a few seconds on a busy computer.
});
