import { describe, expect, it } from 'vitest';
import { CollisionWorld } from '../../src/world/CollisionWorld';

describe('collision', () => {
  it('pushes a person out of a rotated wall', () => {
    const w = new CollisionWorld(); w.addBox(0, 0, 4, 0.4, Math.PI / 4, 0, 3);
    const p = w.push(0.1, 0.1, 0, 0.35);
    expect(p.hit).toBe(true);
    expect(w.push(p.x, p.z, 0, 0.34).hit).toBe(false);
  });
  it('finds the right floor when one is above another', () => {
    const w = new CollisionWorld(); w.addFloor(-5, 5, -5, 5, -7);
    expect(w.groundAt(0, 0, 0)).toBe(0);
    expect(w.groundAt(0, 0, -7)).toBe(-7);
  });
  it('lets a person walk down a ramp through a hole', () => {
    const w = new CollisionWorld(); w.addHole(-1, 1, 0, 6, true); w.addFloor(-1, 1, 0, 10, 0, -7);
    let y = 0;
    for (let z = -1; z < 10; z += 0.1) y = w.groundAt(0, z, y);
    expect(y).toBeCloseTo(-7, 0);
  });
  it('steps over low objects and rays stop at walls', () => {
    const w = new CollisionWorld(); w.addBox(0, 0, 1, 1, 0, 0, 0.3); w.addBox(5, 0, 1, 4, 0, 0, 3);
    expect(w.push(0.2, 0, 0, 0.35).hit).toBe(false);
    expect(w.groundAt(0, 0, 0)).toBeCloseTo(0.3);
    expect(w.ray(0, 1, 0, 10, 1, 0)).toBeCloseTo(0.45);
  });
});
