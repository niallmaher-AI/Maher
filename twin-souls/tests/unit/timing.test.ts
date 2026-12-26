import { describe, expect, it } from 'vitest';
import { CombatManager, type CombatPlayer } from '../../src/combat/CombatManager';
import { chooseGround } from '../../src/combat/Staging';
import { gradePress } from '../../src/combat/Timing';
import { DIFFICULTY, type Difficulty, type Grade } from '../../src/data/balance';
import { PATROLS } from '../../src/data/enemies';
import { SIDE_STORIES } from '../../src/data/quests';
import { GameState } from '../../src/game/GameState';
import { Inventory } from '../../src/inventory/Inventory';
import { SpiritEnergy } from '../../src/magic/SpiritEnergy';
import { TwinSouls } from '../../src/magic/TwinSouls';
import { PlayerStats } from '../../src/player/PlayerStats';
import { CollisionWorld } from '../../src/world/CollisionWorld';

function round(timing: Grade, action = 'attack', difficulty: Difficulty = 'normal') {
  const state = new GameState(), inventory = new Inventory(state);
  const player: CombatPlayer = { stats: new PlayerStats(state, inventory), energy: new SpiritEnergy(state, inventory), inventory, souls: new TwinSouls(state) };
  const c = new CombatManager(['kingsman'], player, {}, () => 0.5, undefined, () => difficulty), energy = player.energy.current, health = player.stats.health;
  c.act(action, 0, () => timing);
  return { dealt: 32 - c.enemies[0].health, taken: health - player.stats.health, energy: player.energy.current - energy };
}

describe('timing', () => {
  it('grades a press by how far it is from the blow', () => {
    expect(gradePress(0, 'normal')).toEqual({ grade: 'perfect', note: 'Perfect' });
    expect(gradePress(-0.12, 'normal').grade).toBe('good');
    expect(gradePress(-0.4, 'normal')).toEqual({ grade: 'ordinary', note: 'Too early' });
    expect(gradePress(0.4, 'normal').note).toBe('Too late');
    expect(gradePress(null, 'normal')).toEqual({ grade: 'ordinary', note: '' });
  });
  it('gives more time on Story and less on Hard', () => {
    expect(gradePress(0.12, 'story').grade).toBe('perfect'); expect(gradePress(0.12, 'normal').grade).toBe('good'); expect(gradePress(0.12, 'hard').grade).toBe('ordinary');
    expect(DIFFICULTY.story.enemyDamage).toBeLessThan(DIFFICULTY.hard.enemyDamage);
  });
  it('makes good timing hit harder, hurt less and earn more energy, and ordinary blows still earn a little', () => {
    const [plain, good, perfect] = (['ordinary', 'good', 'perfect'] as Grade[]).map((g) => round(g));
    expect(plain.energy).toBeGreaterThan(0);
    expect(plain.dealt).toBeLessThan(good.dealt); expect(good.dealt).toBeLessThan(perfect.dealt);
    expect(plain.taken).toBeGreaterThan(good.taken); expect(good.taken).toBeGreaterThan(perfect.taken);
    expect(plain.energy).toBeLessThan(good.energy); expect(good.energy).toBeLessThan(perfect.energy);
  });
  it('makes enemies hit harder on Hard', () => {
    expect(round('ordinary', 'attack', 'hard').taken).toBeGreaterThan(round('ordinary', 'attack', 'story').taken);
  });
});

describe('where a fight is held', () => {
  /** A room 12 metres square with a 2.4 metre doorway in its south wall, and a passage leading up to it. */
  const room = () => {
    const w = new CollisionWorld(), wall = (x: number, z: number, sx: number, sz: number) => w.addBox(x, z, sx, sz, 0, 0, 4);
    wall(-6, 6, 0.5, 12); wall(6, 6, 0.5, 12); wall(0, 12, 12, 0.5); wall(-3.6, 0, 4.8, 0.5); wall(3.6, 0, 4.8, 0.5); wall(-1.4, -5, 0.4, 10); wall(1.4, -5, 0.4, 10);
    return w;
  };
  it('moves Kael out of a doorway, with nobody in a wall and a clear view', () => {
    const w = room(), s = chooseGround(w, { x: 0, y: 0, z: 0 }, { x: 0, z: 6 }, 2, false);
    expect(s.kael.z).toBeGreaterThan(1.5);
    for (const p of [s.kael, ...s.foes]) expect(w.push(p.x, p.z, 0, 0.4).hit).toBe(false);
    for (const f of s.foes) expect(w.ray(s.camera.x, s.camera.y, s.camera.z, f.x, 1.2, f.z, true)).toBe(1);
  });
  it('leaves him where he is on open ground', () => {
    const s = chooseGround(new CollisionWorld(), { x: 3, y: 0, z: 4 }, { x: 3, z: 9 }, 1, false);
    expect(s.kael).toEqual({ x: 3, z: 4 }); expect(s.room).toBe(1);
  });
  it('still finds something when nothing fits', () => {
    const w = new CollisionWorld(); for (const x of [-0.8, 0.8]) w.addBox(x, 0, 0.4, 40, 0, 0, 4);
    expect(chooseGround(w, { x: 0, y: 0, z: 0 }, { x: 0, z: 3 }, 2, false).foes).toHaveLength(2);
  });
  it('springs the tunnel ambush only well inside the room, which starts at z 36', () => {
    const a = PATROLS.find((p) => p.id === 'tunnel_dead')!.ambush!;
    expect(a.area.minZ - 36).toBeGreaterThan(3.5); expect(48 - a.area.maxZ).toBeGreaterThan(3.5);
    expect(a.hide).toHaveLength(2);
  });
});

describe('side stories', () => {
  it('always have something to say about the next step', () => {
    for (const s of SIDE_STORIES) { expect(s.steps[s.steps.length - 1].flag).toBeUndefined(); expect(s.finished).toBeTruthy(); }
  });
});
