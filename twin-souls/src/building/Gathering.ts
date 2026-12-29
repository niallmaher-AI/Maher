/** Finding materials: felling trees, and picking up timber and stone lying near the ruined houses. */
import { Mesh, type InstancedMesh } from '@babylonjs/core';
import { BUILD_AREAS } from '../data/buildAreas';
import { GATHERING, type MaterialId } from '../data/buildables';
import { INTERACTIONS } from '../data/interactions';
import { LIFE_CLEAR } from '../data/life';
import { CORIN_ROUTE, HOUSES, KEEP_CLEAR } from '../data/village';
import type { Game } from '../game/Game';
import { MeshBatch } from '../world/MeshBatch';
import { MOUNTAIN_EDGE } from '../world/MountainShape';
import { randomFrom } from '../world/Noise';
import type { Offer } from '../story/StoryManager';
import type { Tree } from '../world/Terrain';
import type { Area } from './BuildPlan';

interface Pile { id: string; x: number; y: number; z: number; material: MaterialId; mesh: InstancedMesh }

export class Gathering {
  readonly piles: Pile[] = [];
  /** The tree being cut, and how many blows it has taken. */
  private cutting: { tree: Tree; blows: number } | null = null;
  private rest = 0;
  constructor(private readonly game: Game) { this.scatter(); }

  /** Two heaps near every house, always in the same places, and those that each building area lists for itself. */
  private scatter(): void {
    const { scene, world } = this.game, random = randomFrom(2024), shape = (name: string, draw: (b: MeshBatch) => void) => { const b = new MeshBatch(); draw(b); const m = Mesh.MergeMeshes(b.build(name, scene, world.materials, null, false), true, true, undefined, false, true)!; m.isVisible = false; m.isPickable = false; m.receiveShadows = true; return m; };
    const timber = shape('timber-pile', (b) => { for (const [x, y, z, r] of [[-0.22, 0.02, 0, 0.05], [0.04, 0.02, 0.05, -0.04], [0.28, 0.02, -0.05, 0.1], [-0.08, 0.18, 0, -0.1], [0.17, 0.18, 0.03, 0.12], [0.03, 0.34, 0, 0.3]]) b.box('wood', x, y, z, 0.2, 0.15, 1.5, { ry: r, tint: 1.05, rough: 0.012 }); });
    const stone = shape('stone-pile', (b) => { for (const [x, y, z, r] of [[-0.3, 0, 0, 0.2], [0.18, 0, 0.16, -0.3], [0.1, 0, -0.3, 0.9], [-0.2, 0, 0.42, 1.2], [-0.08, 0.24, 0, 0.5], [0.42, 0, -0.1, 0.1]]) b.box('masonry', x, y, z, 0.42, 0.24, 0.3, { ry: r, tint: 1.15, rough: 0.02, tile: 1.1 }); });
    const put = (id: string, x: number, z: number, material: MaterialId) => {
      const y = world.collision.groundAt(x, z, world.collision.terrain(x, z), 1), mesh = (material === 'timber' ? timber : stone).createInstance(`pile:${id}`); mesh.position.set(x, y, z); mesh.rotation.y = random() * 6; mesh.isPickable = false;
      if (x < MOUNTAIN_EDGE && y < 1) mesh.parent = world.surface; this.piles.push({ id, x, y, z, material, mesh });
    };
    const spoken = [...INTERACTIONS.filter((i) => i.at[1] > -1).map((i) => [i.at[0], i.at[2]]), ...KEEP_CLEAR, ...LIFE_CLEAR, ...CORIN_ROUTE];
    for (const h of HOUSES) for (const material of ['timber', 'stone'] as const) for (let tries = 0; tries < 30; tries++) {
      const a = random() * 6.283, r = Math.max(h.width, h.depth) / 2 + 1 + random() * 2.5, x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r;
      if (world.collision.push(x, z, 0, 0.85).hit || Math.abs(world.collision.terrain(x, z)) > 0.05 || spoken.some(([sx, sz]) => Math.hypot(sx - x, sz - z) < 2.4) || this.piles.some((p) => Math.hypot(p.x - x, p.z - z) < 2)) continue;
      put(`${material}:${h.id}`, x, z, material); break;
    }
    for (const a of BUILD_AREAS) for (const p of a.piles) put(p.id, p.x, p.z, p.material);
  }

  private get done(): string[] { return this.game.state.data.gathered; }

  /** Makes trees and heaps match the saved game. Where nothing can be built, no heaps are shown, but trees that were felled stay down. */
  restore(): void {
    this.cutting = null; const done = new Set(this.done);
    for (const p of this.piles) p.mesh.setEnabled(this.game.canBuild && !done.has(p.id));
    for (const t of this.game.world.vegetation.trees) this.game.world.vegetation.setFelled(t, done.has(t.id));
  }
  /** Is there a heap here that has not been picked up? */
  covers(a: Area): boolean { return this.piles.some((p) => a.bottom < p.y + 0.8 && a.top > p.y - 0.5 && p.mesh.isEnabled(false) && p.x > a.minX - 0.5 && p.x < a.maxX + 0.5 && p.z > a.minZ - 0.5 && p.z < a.maxZ + 0.5); }

  /** The nearest thing to gather, in the same form as the story's own prompts. */
  nearest(): Offer | null {
    const g = this.game, p = g.player; if (!g.canBuild || g.clock.now < this.rest) return null;
    let best = 1.9, found: Offer | null = null;
    for (const q of this.piles) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < best && Math.abs(p.y - q.y) < 1 && q.mesh.isEnabled(false)) { best = d; found = { key: `g:${q.id}`, prompt: `Gather ${q.material}`, use: () => this.pickUp(q) }; } }
    for (const t of g.world.vegetation.trees) { if (Math.abs(t.x - p.x) > 2 || Math.abs(t.z - p.z) > 2 || INTERACTIONS.some((i) => Math.hypot(i.at[0] - t.x, i.at[2] - t.z) < 0.6)) continue; /* The hollow tree is a hiding place, not timber. */ const d = Math.hypot(t.x - p.x, t.z - p.z); if (d < best && Math.abs(g.world.collision.terrain(t.x, t.z) - p.y) < 1.5 && !g.world.vegetation.isFelled(t)) { best = d; found = { key: `g:${t.id}`, prompt: 'Cut the tree', use: () => this.chop(t) }; } }
    return found;
  }
  /** Gathers from the tree or the heap with this name. */
  gather(id: string): void { const pile = this.piles.find((p) => p.id === id), tree = this.game.world.vegetation.trees.find((t) => t.id === id); if (this.done.includes(id)) return; if (pile) this.pickUp(pile); else if (tree) this.chop(tree); }
  private pickUp(p: Pile): void { this.game.kael.play('reach'); p.mesh.setEnabled(false); this.finish(p.id, p.material, p.material === 'timber' ? GATHERING.timberPile.timber : GATHERING.stonePile.stone); }
  private chop(tree: Tree): void {
    const g = this.game, p = g.player;
    if (!g.inventory.has('tools')) { g.hud.think('I would need tools.'); return; }
    p.place(p.x, p.y, p.z, Math.atan2(tree.x - p.x, tree.z - p.z)); g.kael.play('attack'); g.audio.play('hit'); this.rest = g.clock.now + 0.45;
    if (this.cutting?.tree !== tree) this.cutting = { tree, blows: 0 };
    if (++this.cutting.blows < GATHERING.tree.strikes) return;
    this.cutting = null; g.world.vegetation.setFelled(tree, true, Math.atan2(tree.x - p.x, tree.z - p.z)); g.audio.play('stone'); // It falls away from Kael.
    this.finish(tree.id, 'timber', GATHERING.tree.timber);
  }
  private finish(id: string, material: MaterialId, amount: number): void {
    const g = this.game, first = !g.inventory.has('timber') && !g.inventory.has('stone') && !g.state.data.built.length;
    this.done.push(id); g.consequences.apply([{ give: material, count: amount }]); g.audio.play('pickup'); g.saveSoon();
    if (first) g.hud.think('Sound enough to use again. A few more armfuls and I could build something.');
  }
}
