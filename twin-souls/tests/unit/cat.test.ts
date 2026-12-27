import { readFileSync, statSync } from 'node:fs';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
import { describe, expect, it } from 'vitest';
import { read } from '../../src/player/People';
import { angleOf, ARCHED, ASLEEP, bendLeg, blend, catGait, catStride, landings, LOAF, onGround, SIT, STAND, STROKED } from '../../src/world/CatMoves';

const SPEEDS = [0.3, 0.7, 1, 2, 4, 6.4];

describe('how the cat moves', () => {
  it('keeps a paw still on the ground while the body passes over it', () => {
    for (const speed of SPEEDS) for (let paw = 0; paw < 4; paw++) {
      const down = onGround(speed), land = landings(speed)[paw], at = (u: number) => { const p = catGait(3 + land + u * down, speed).paws[paw]; return { y: p.y, along: p.z + u * down * catStride(speed) }; }, first = at(0.05);
      for (const u of [0.3, 0.6, 0.95]) { expect(at(u).along, `${speed} m/s`).toBeCloseTo(first.along, 5); expect(at(u).y).toBeCloseTo(first.y, 5); }
    }
  });
  it('moves smoothly, with no jump anywhere in a stride', () => {
    for (const speed of SPEEDS) for (let i = 0; i < 400; i++) { const a = catGait(i / 400, speed), b = catGait((i + 1) / 400, speed); a.paws.forEach((p, k) => { expect(Math.hypot(p.y - b.paws[k].y, p.z - b.paws[k].z), `${speed} m/s`).toBeLessThan(0.012); expect(Math.abs(p.heel - b.paws[k].heel)).toBeLessThan(0.12); }); expect(Math.abs(a.hips - b.hips)).toBeLessThan(0.02); }
  });
  it('walks one paw at a time and trots in crosswise pairs', () => {
    expect(new Set(landings(0.6).map((v) => v % 1)).size).toBe(4); const [fl, fr, hl, hr] = landings(2).map((v) => v % 1); expect(fr).toBeCloseTo(hl); expect(fl).toBeCloseTo(hr); expect(Math.abs(fl - fr)).toBeCloseTo(0.5);
  });
  it('bends a leg so that it ends where it should, with the elbow behind and the knee in front', () => {
    const leg = { upper: 0.09, lower: 0.11 };
    for (const [y, z] of [[-0.15, 0], [-0.12, 0.08], [-0.1, -0.09], [-0.05, 0.02]]) for (const hind of [false, true]) {
      const [a, b] = bendLeg(leg, y, z, hind), ky = Math.cos(a) * leg.upper, kz = Math.sin(a) * leg.upper;
      expect(ky + Math.cos(b) * leg.lower).toBeCloseTo(y, 6); expect(kz + Math.sin(b) * leg.lower).toBeCloseTo(z, 6);
      const side = Math.sin(a - angleOf(y, z)); expect(hind ? side : -side).toBeLessThan(0);
    }
    const [a, b] = bendLeg(leg, -5, 0, true); expect(Number.isFinite(a + b)).toBe(true); // Out of reach: it stretches, and no more.
  });
  it('has its paws on the ground in every resting pose, and blends between them', () => {
    for (const pose of [STAND, SIT, LOAF, ASLEEP, STROKED, ARCHED]) for (const p of pose.paws) expect(p.y).toBe(STAND.paws[0].y);
    const half = blend(STAND, SIT, 0.5); expect(half.height).toBeCloseTo((STAND.height + SIT.height) / 2); expect(STAND.paws[2].z).toBe(blend(STAND, SIT, 0).paws[2].z);
  });
});

describe('the cat\'s model file', () => {
  it('is packed small, and holds every bone and piece that Cat.ts asks for', async () => {
    await MeshoptDecoder.ready; const path = 'public/assets/animals/cat.glb', file = readFileSync(path), model = read(file.buffer.slice(file.byteOffset, file.byteOffset + file.length) as ArrayBuffer), names = model.joints.map((j) => j.name);
    expect(statSync(path).size, 'Run node tools/art/squeeze.mjs animals').toBeLessThan(4e5); expect(model.pieces.map((p) => p.material).sort()).toEqual(['catCoat', 'catEyes', 'catLid', 'catLid', 'catWhisker']);
    for (const n of ['hips', 'loin', 'back', 'chest', 'neck', 'nape', 'head', 'tail1', 'tail9', ...['ear', 'lid', 'scap', 'arm', 'elbow', 'wrist', 'paw', 'thigh', 'knee', 'hock', 'foot'].flatMap((n) => [`${n}L`, `${n}R`])]) expect(names).toContain(n);
    for (const p of model.pieces) { const points = p.positions.length / 3; expect(p.colours.length).toBe(points * 4); expect(p.weights.length).toBe(points * 4); for (let i = 0; i < points; i += 53) expect(p.weights.slice(i * 4, i * 4 + 4).reduce((a, b) => a + b)).toBeCloseTo(1, 1); }
  });
});
