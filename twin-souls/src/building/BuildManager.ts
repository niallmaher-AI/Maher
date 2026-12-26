/**
 * Building, as the player sees it: the see-through preview, placing and taking down, and the finished pieces in the world.
 * The rules are in BuildPlan.ts, the looks in BuildShapes.ts and the prices in data/buildables.ts.
 */
import { Color3, StandardMaterial, TransformNode, type Mesh } from '@babylonjs/core';
import { BUILDABLES, LEVEL_HEIGHT, PIECES, REACH, type MaterialId, type PieceDef, type PieceId } from '../data/buildables';
import { INTERACTIONS } from '../data/interactions';
import { ITEMS } from '../data/items';
import { PATROLS } from '../data/enemies';
import { LIFE_CLEAR } from '../data/life';
import { CHAPEL_STAIR, CORIN_ROUTE, KEEP_CLEAR, TAVERN_HATCH, VILLAGE_RADIUS } from '../data/village';
import type { Game } from '../game/Game';
import { rayBox, type Box, type Floor } from '../world/CollisionWorld';
import { MeshBatch } from '../world/MeshBatch';
import { areas, BuildPlan, forwards, toWorld, type Area, type Placed, type Site } from './BuildPlan';
import { drawGable, drawPiece, drawPost } from './BuildShapes';

/** Pieces are joined into one set of meshes for each square of this many metres, so that a large house is still quick to draw. */
const CHUNK = 12;
/** How far, in metres, a grid position may be from the line of sight and still be what the player means. */
const AIM = 1.7;
const chunkOf = (x: number, z: number) => `${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)}`;

/** Points along a path, half a metre apart, so that the whole path can be kept open. */
function along(path: [number, number][], radius: number): [number, number, number][] {
  return path.slice(1).flatMap(([x2, z2], i) => { const [x1, z1] = path[i], n = Math.ceil(Math.hypot(x2 - x1, z2 - z1) * 2); return Array.from({ length: n + 1 }, (_, k): [number, number, number] => [x1 + (x2 - x1) * k / n, z1 + (z2 - z1) * k / n, radius]); });
}
/** Circles that must stay open for the story: things to use, people, and the paths they walk. */
const RESERVED: [x: number, z: number, radius: number][] = [
  ...INTERACTIONS.filter((i) => i.at[1] > -1).map((i): [number, number, number] => [i.at[0], i.at[2], 1.2]),
  ...[...KEEP_CLEAR, ...LIFE_CLEAR].map(([x, z]): [number, number, number] => [x, z, 1.3]),
  ...along([[0, 28.5], ...CORIN_ROUTE], 0.9), ...PATROLS.filter((p) => p.level === 'surface').flatMap((p) => along([...p.route, p.route[0]], 0.9)),
];

export type BuildTool = PieceId | 'remove';

export class BuildManager {
  readonly plan = new BuildPlan();
  tool: BuildTool = 'floor';
  active = false;
  /** What the player is aiming at, and why it cannot be done, if it cannot. */
  target: Placed | null = null;
  problem: string | null = null;
  /** Extra quarter turns chosen by the player. Pieces otherwise face the way the camera looks. */
  private spin = 0;
  private readonly solid = new Map<Placed, { boxes: Box[]; floor: Floor | null }>();
  private readonly own = new Set<Box>();
  private readonly chunks = new Map<string, Mesh[]>();
  private readonly fires = new Map<Placed, ReturnType<Game['world']['atmosphere']['addFlame']>>();
  private readonly ghosts = new Map<PieceId, TransformNode>();
  private readonly good: StandardMaterial;
  private readonly bad: StandardMaterial;
  private readonly site: Site;

  constructor(private readonly game: Game) {
    const glass = (name: string, colour: Color3, alpha: number) => { const m = new StandardMaterial(name, game.scene); m.emissiveColor = colour; m.disableLighting = true; m.alpha = alpha; m.fogEnabled = false; return m; };
    this.good = glass('build-good', new Color3(0.95, 0.68, 0.25), 0.42); this.bad = glass('build-bad', new Color3(0.85, 0.1, 0.06), 0.28);
    const c = game.world.collision, inside = (a: Area, h: typeof TAVERN_HATCH) => a.minX < h.maxX && a.maxX > h.minX && a.minZ < h.maxZ && a.maxZ > h.minZ;
    const near = (a: Area, x: number, z: number, r: number) => Math.hypot(Math.max(a.minX - x, 0, x - a.maxX), Math.max(a.minZ - z, 0, z - a.maxZ)) < r;
    this.site = {
      buildable: (x, z) => Math.hypot(x, z) < VILLAGE_RADIUS && Math.abs(c.terrain(x, z)) < 0.05,
      blocked: (a) => {
        if (a.bottom < 1 && (inside(a, TAVERN_HATCH) || inside(a, CHAPEL_STAIR) || game.gathering.covers(a))) return true;
        // Shrink the area slightly, so that pieces may touch what is beside them.
        const g = 0.08, small = { minX: a.minX + g, maxX: a.maxX - g, minZ: a.minZ + g, maxZ: a.maxZ - g, bottom: a.bottom + 0.02, top: a.top - 0.02 };
        return c.overlaps(small, (b) => b.enabled && !b.cameraOnly && !this.own.has(b));
      },
      reserved: (a) => RESERVED.some(([x, z, r]) => near(a, x, z, r)),
      occupied: (a) => [game.player, ...game.story.actors()].some((p) => a.top > p.y + 0.3 && a.bottom < p.y + 1.7 && near(a, p.x, p.z, 0.4)),
    };
  }

  // --- Choosing ------------------------------------------------------------------

  toggle(): void {
    if (this.active) { this.close(); return; }
    if (this.game.player.y < -0.5) { this.game.hud.think('Not down here. This stone was old before anyone thought of building on it.'); return; }
    this.active = true; this.spin = 0; this.game.audio.play('click');
  }
  close(): void { this.active = false; this.target = null; this.problem = null; this.showGhost(null); }
  choose(tool: BuildTool): void { if (this.tool === tool) return; this.tool = tool; this.spin = 0; this.game.audio.play('click'); }

  /** Called every frame while exploring. */
  update(): void {
    const { input, player } = this.game;
    if (input.wasPressed('build')) this.toggle();
    if (!this.active) return;
    if (player.y < -0.5) { this.close(); return; }
    const n = input.digit(); if (n !== null) this.choose(n === 0 ? 'remove' : BUILDABLES[n - 1].id);
    this.spin += (input.wasPressed('buildTurn') ? 1 : 0) + input.takeWheel();
    this.aim();
    if (input.takeClick() || input.wasPressed('interact')) this.use();
  }

  /** Which way pieces face: the quarter turn nearest to the camera's direction, plus the player's own turns. */
  private get turn(): number { return (((Math.round(this.game.camera.yaw / (Math.PI / 2)) + this.spin) % 4) + 4) % 4; }

  private aim(): void {
    const { camera, player, world } = this.game, eye = camera.camera.position, look = camera.camera.getForwardRay().direction;
    const far = Math.hypot(eye.x - player.x, eye.z - player.z) + REACH + 2, end = eye.add(look.scale(far));
    if (this.tool === 'remove') {
      let best = 1, hit: Placed | null = null;
      for (const [p, { boxes }] of this.solid) { if (Math.hypot(p.x - player.x, p.z - player.z) > REACH + 1) continue; for (const b of boxes) { const t = rayBox(b, eye.x, eye.y, eye.z, end.x, end.y, end.z); if (t !== null && t < best) { best = t; hit = p; } } }
      this.target = hit; this.problem = !hit ? 'Aim at something you built' : this.plan.holdsSomething(hit) ? 'Something is resting on it' : null;
      this.showGhost(hit, true); return;
    }
    // Take every free grid position in reach, and try them in order of how close they are to the line of sight.
    const def = PIECES[this.tool], stop = world.collision.ray(eye.x, eye.y, eye.z, end.x, end.y, end.z) * far;
    const options = BuildPlan.positions(def, this.turn, player.x, player.z, REACH).map((p) => {
      const [mx, mz] = toWorld(p, 0, def.middle.z), x = mx - eye.x, y = p.level * LEVEL_HEIGHT + def.middle.y - eye.y, z = mz - eye.z, ahead = x * look.x + y * look.y + z * look.z;
      // Of two that look equally close, prefer the nearer one, and do not reach through walls.
      return { p, score: Math.hypot(x - look.x * ahead, y - look.y * ahead, z - look.z * ahead) + ahead * 0.05 + (ahead > stop + 1.5 ? 2 : 0) + (ahead < 1 ? 50 : 0) };
    }).sort((a, b) => a.score - b.score);
    let choice = options[0], problem: string | null = 'Nothing fits here';
    for (const o of options) {
      const no = this.plan.refusal(o.p, this.site);
      if (o === choice) problem = no;
      if (!no) { choice = o; problem = null; break; }
      if (o.score > AIM) break;
    }
    this.target = choice?.p ?? null; this.problem = problem ?? this.shortage(def);
    this.showGhost(this.target, !!this.problem);
  }

  /** What is still missing, in words, or null if Kael carries enough. */
  shortage(def: PieceDef): string | null {
    const missing = (Object.entries(def.cost) as [MaterialId, number][]).filter(([id, n]) => this.game.inventory.count(id) < n).map(([id, n]) => `${n - this.game.inventory.count(id)} more ${ITEMS[id].name.toLowerCase()}`);
    return missing.length ? `Needs ${missing.join(' and ')}` : null;
  }

  /** Places the piece, or takes down the one being aimed at. */
  private use(): void {
    const { inventory, audio, hud } = this.game;
    if (!this.target || this.problem) { audio.play('block'); if (this.problem) hud.notice(this.problem); return; }
    const p = this.target, costs = Object.entries(PIECES[p.kind].cost);
    if (this.tool === 'remove') {
      this.erase(p); this.plan.remove(p); for (const [id, n] of costs) inventory.add(id, n);
      hud.notice(`Taken down. Materials returned`, 'item'); audio.play('hit');
    } else {
      for (const [id, n] of costs) inventory.remove(id, n);
      this.plan.add(p); this.raise(p); audio.play(p.kind === 'stone_wall' ? 'block' : 'hit');
    }
    this.redrawAround(p); if (p.level === 0) this.clearGrass();
    this.game.state.data.built = this.plan.store(); this.game.saveSoon(); this.aim();
  }

  // --- In the world --------------------------------------------------------------

  /** Puts everything from a saved game back. */
  restore(): void {
    this.close(); for (const p of [...this.solid.keys()]) this.erase(p);
    for (const key of [...this.chunks.keys()]) this.dropChunk(key);
    this.plan.restore(this.game.state.data.built);
    for (const p of this.plan.pieces) this.raise(p);
    for (const key of this.chunksFor(this.plan.pieces)) this.draw(key);
    this.clearGrass();
  }

  /** Collision, and fire if it burns. */
  private raise(p: Placed): void {
    const c = this.game.world.collision, y = p.level * LEVEL_HEIGHT, def = PIECES[p.kind], [dx, dz] = forwards(p.turn);
    const boxes = areas(p).map((a) => c.addBox((a.minX + a.maxX) / 2, (a.minZ + a.maxZ) / 2, a.maxX - a.minX, a.maxZ - a.minZ, 0, a.bottom, a.top, a.cameraOnly));
    let floor: Floor | null = null;
    if (def.walk === 'flat') floor = c.addFloor(p.x - 1, p.x + 1, p.z - 1, p.z + 1, y + 0.12);
    if (def.walk === 'ramp') {
      const x0 = p.x - dx, z0 = p.z - dz, x1 = p.x + dx * 3, z1 = p.z + dz * 3, up = dx + dz > 0;
      floor = c.addFloor(Math.min(x0, x1) - Math.abs(dz) * 0.95, Math.max(x0, x1) + Math.abs(dz) * 0.95, Math.min(z0, z1) - Math.abs(dx) * 0.95, Math.max(z0, z1) + Math.abs(dx) * 0.95, up ? y : y + LEVEL_HEIGHT, up ? y + LEVEL_HEIGHT : y, dx ? 'x' : 'z');
    }
    boxes.forEach((b) => this.own.add(b)); this.solid.set(p, { boxes, floor });
    if (p.kind === 'campfire') this.fires.set(p, this.game.world.atmosphere.addFlame(p.x, y + 0.2, p.z, 0.75, this.game.world.surface));
  }
  private erase(p: Placed): void {
    const s = this.solid.get(p); if (!s) return;
    this.game.world.collision.remove([...s.boxes, ...(s.floor ? [s.floor] : [])]); s.boxes.forEach((b) => this.own.delete(b)); this.solid.delete(p);
    const f = this.fires.get(p); if (f) { this.game.world.atmosphere.removeFlame(f); this.fires.delete(p); }
  }
  private clearGrass(): void { this.game.world.vegetation.clearGrass(this.plan.pieces.filter((p) => p.level === 0 && (p.kind === 'floor' || p.kind === 'campfire')).map((p) => ({ minX: p.x - 1, maxX: p.x + 1, minZ: p.z - 1, maxZ: p.z + 1 }))); }

  /** Neighbours share corner posts and roof ends, so everything within a cell of a change is redrawn too. */
  private chunksFor(pieces: Placed[]): Set<string> { return new Set(pieces.flatMap((p) => [-2, 0, 2].flatMap((i) => [-2, 0, 2].map((j) => chunkOf(p.x + i, p.z + j))))); }
  private redrawAround(p: Placed): void { for (const key of this.chunksFor([p])) this.draw(key); }
  private dropChunk(key: string): void { const old = this.chunks.get(key); if (!old) return; this.game.world.atmosphere.removeCasters(old); old.forEach((m) => m.dispose()); this.chunks.delete(key); }

  private draw(key: string): void {
    const { scene, world } = this.game, b = new MeshBatch(), posts = new Map<string, { x: number; z: number; level: number; kind: 'timber' | 'stone' | 'fence' }>(), rank = { fence: 0, timber: 1, stone: 2 };
    this.dropChunk(key);
    for (const p of this.plan.pieces) {
      if (PIECES[p.kind].fits === 'edge') for (const s of [-1, 1]) {
        const [x, z] = toWorld(p, s, 0), id = `${x}:${z}:${p.level}`, kind = p.kind === 'fence' ? 'fence' : p.kind === 'stone_wall' ? 'stone' : 'timber', old = posts.get(id);
        if (chunkOf(x, z) === key && (!old || rank[kind] > rank[old.kind])) posts.set(id, { x, z, level: p.level, kind });
      }
      if (chunkOf(p.x, p.z) !== key) continue;
      b.startAt(Math.abs(p.x * 7919 + p.z * 104729 + p.level * 1299709) % 100000); b.setFrame(p.x, p.level * LEVEL_HEIGHT, p.z, p.turn * Math.PI / 2);
      drawPiece(b, p.kind, p.level > 0);
      if (p.kind === 'roof') for (const s of [-1, 1]) { const [x, z] = toWorld(p, s * 2, 0); if (!this.plan.sameRoof(x, z, p.level, p.turn)) drawGable(b, s); }
    }
    for (const p of posts.values()) { b.startAt(Math.abs(p.x * 31 + p.z * 577) % 100000); b.setFrame(p.x, p.level * LEVEL_HEIGHT, p.z); drawPost(b, p.kind); }
    const meshes = b.build(`built:${key}`, scene, world.materials, world.surface);
    if (meshes.length) { this.chunks.set(key, meshes); world.atmosphere.castShadow(meshes); }
  }

  private showGhost(p: Placed | null, bad = false): void {
    for (const [kind, g] of this.ghosts) if (kind !== p?.kind) g.setEnabled(false);
    if (!p) return;
    let g = this.ghosts.get(p.kind);
    if (!g) {
      g = new TransformNode(`ghost:${p.kind}`, this.game.scene); const b = new MeshBatch(); drawPiece(b, p.kind, false);
      b.build('ghost', this.game.scene, this.game.world.materials, g, false).forEach((m) => { m.receiveShadows = false; }); g.scaling.setAll(1.012); this.ghosts.set(p.kind, g);
    }
    g.setEnabled(true); g.position.set(p.x, p.level * LEVEL_HEIGHT, p.z); g.rotation.y = p.turn * Math.PI / 2;
    for (const m of g.getChildMeshes()) m.material = bad ? this.bad : this.good;
  }
}
