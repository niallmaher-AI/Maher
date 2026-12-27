/**
 * Building, as the player sees it: the see-through preview, placing and taking down, and the finished pieces in the world.
 * The rules are in BuildPlan.ts, the looks in BuildShapes.ts and the prices in data/buildables.ts.
 */
import { Color3, StandardMaterial, TransformNode, type Mesh } from '@babylonjs/core';
import { buildAreaAt, type Rect } from '../data/buildAreas';
import { LEVEL_HEIGHT, PAGES, PIECES, RAMP_RISE, REACH, type MaterialId, type PieceDef, type PieceId } from '../data/buildables';
import { ITEMS } from '../data/items';
import type { Game } from '../game/Game';
import { rayBox, type Box, type Floor, type Ladder } from '../world/CollisionWorld';
import { MeshBatch } from '../world/MeshBatch';
import { areas, baseOn, BuildPlan, forwards, groundUnder, heightOf, toWorld, type Area, type Placed, type SavedPiece, type Site } from './BuildPlan';
import { drawFooting, drawGable, drawPiece, drawPost } from './BuildShapes';

/** Pieces are joined into one set of meshes for each square of this many metres, so that a large house is still quick to draw. */
const CHUNK = 12;
/** How far, in metres, a grid position may be from the line of sight and still be what the player means. */
const AIM = 1.7;
const chunkOf = (x: number, z: number) => `${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)}`;

export type BuildTool = PieceId | 'remove';

export class BuildManager {
  readonly plan = new BuildPlan();
  tool: BuildTool = 'floor';
  /** Which page of the bar is showing (see PAGES in data/buildables.ts). */
  page = 0;
  active = false;
  /** What the player is aiming at, and why it cannot be done, if it cannot. */
  target: Placed | null = null;
  problem: string | null = null;
  /** With two players, the shared record decides (see src/coop/). A use is then only a request, and match() shows the answer. */
  request: ((piece: SavedPiece, remove: boolean) => void) | null = null;
  /** Extra quarter turns chosen by the player. Pieces otherwise face the way the camera looks. */
  private spin = 0;
  private readonly solid = new Map<Placed, { boxes: Box[]; other: (Floor | Ladder)[] }>();
  private readonly own = new Set<Box | Floor>();
  private readonly chunks = new Map<string, Mesh[]>();
  private readonly fires = new Map<Placed, ReturnType<Game['world']['atmosphere']['addFlame']>>();
  private readonly ghosts = new Map<PieceId, TransformNode>();
  private readonly good: StandardMaterial;
  private readonly bad: StandardMaterial;
  private readonly site: Site;

  constructor(private readonly game: Game) {
    const glass = (name: string, colour: Color3, alpha: number) => { const m = new StandardMaterial(name, game.scene); m.emissiveColor = colour; m.disableLighting = true; m.alpha = alpha; m.fogEnabled = false; return m; };
    this.good = glass('build-good', new Color3(0.95, 0.68, 0.25), 0.42); this.bad = glass('build-bad', new Color3(0.85, 0.1, 0.06), 0.28);
    const c = game.world.collision, inside = (a: Area, h: Rect) => a.minX < h.maxX && a.maxX > h.minX && a.minZ < h.maxZ && a.maxZ > h.minZ;
    const near = (a: Area, x: number, z: number, r: number) => Math.hypot(Math.max(a.minX - x, 0, x - a.maxX), Math.max(a.minZ - z, 0, z - a.maxZ)) < r;
    this.site = {
      // Land, floors and the tops of large rocks count as ground. Small things, such as crates, are obstacles instead.
      ground: (x, z, y) => c.groundAt(x, z, y, 0, (part) => this.own.has(part) || ('halfX' in part && Math.min(part.halfX, part.halfZ) < 1)),
      buildable: (x, z, y) => !!buildAreaAt(x, z, y),
      blocked: (a) => {
        const x = (a.minX + a.maxX) / 2, z = (a.minZ + a.maxZ) / 2;
        if (a.bottom - c.terrain(x, z) < 1 && buildAreaAt(x, z, a.bottom)?.shut.some((r) => inside(a, r)) || game.gathering.covers(a)) return true;
        // A hillside inside the piece. Land far above it is not in the way: that is the roof of a cave.
        if ([a.minX, x, a.maxX].some((px) => [a.minZ, z, a.maxZ].some((pz) => { const t = c.terrain(px, pz); return t > a.bottom + 0.5 && t < a.bottom + 3; }))) return true;
        // Shrink the area slightly, so that pieces may touch what is beside them.
        const g = 0.08, small = { minX: a.minX + g, maxX: a.maxX - g, minZ: a.minZ + g, maxZ: a.maxZ - g, bottom: a.bottom + 0.02, top: a.top - 0.02 };
        return c.overlaps(small, (b) => b.enabled && !b.cameraOnly && !this.own.has(b));
      },
      reserved: (a) => buildAreaAt((a.minX + a.maxX) / 2, (a.minZ + a.maxZ) / 2, a.bottom)?.reserved.some(([x, z, r]) => near(a, x, z, r)) ?? false,
      occupied: (a) => [game.player, ...game.story.actors()].some((p) => a.top > p.y + 0.3 && a.bottom < p.y + 1.7 && near(a, p.x, p.z, 0.4)),
    };
  }

  // --- Choosing ------------------------------------------------------------------

  toggle(): void {
    if (this.active) { this.close(); return; }
    if (!this.allowed) { this.game.hud.think('Not down here. This stone was old before anyone thought of building on it.'); return; }
    this.active = true; this.spin = 0; this.game.input.takeWheel(); this.game.audio.play('click');
  }
  close(): void { this.active = false; this.target = null; this.problem = null; this.showGhost(null); }
  choose(tool: BuildTool): void { if (this.tool === tool) return; this.tool = tool; this.spin = 0; this.game.audio.play('click'); }

  /** Shows the next page of pieces. The chosen piece stays if the new page has it too. */
  turnPage(): void { this.page = (this.page + 1) % PAGES.length; const { pieces } = PAGES[this.page]; if (this.tool !== 'remove' && !pieces.includes(this.tool)) this.choose(pieces[0]); else this.game.audio.play('click'); }
  private get allowed(): boolean { const p = this.game.player; return !!buildAreaAt(p.x, p.z, p.y); }

  /** Called every frame while exploring. */
  update(): void {
    const { input } = this.game;
    if (!this.game.canBuild) { this.close(); return; }
    if (input.wasPressed('build')) this.toggle();
    if (!this.active) return;
    if (!this.allowed) { this.close(); return; }
    if (input.wasPressed('buildPage')) this.turnPage();
    const n = input.digit(); if (n !== null) { const tool = n === 0 ? 'remove' : PAGES[this.page].pieces[n - 1]; if (tool) this.choose(tool); }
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
      this.target = hit; this.problem = !hit ? 'Aim at something you built' : this.plan.holdsSomething(hit, this.site) ? 'Something is resting on it' : null;
      this.showGhost(hit, true); return;
    }
    // Take every free grid position in reach, and try them in order of how close they are to the line of sight.
    const def = PIECES[this.tool], stop = world.collision.ray(eye.x, eye.y, eye.z, end.x, end.y, end.z) * far;
    const facing = [Math.sin(camera.yaw), Math.cos(camera.yaw)];
    const score = (p: Placed): number => {
      const [mx, mz] = toWorld(p, 0, def.middle.z), x = mx - eye.x, y = heightOf(p) + def.middle.y - eye.y, z = mz - eye.z, ahead = x * look.x + y * look.y + z * look.z;
      // Of two that look equally close, prefer the nearer one, and do not reach through walls.
      return Math.hypot(x - look.x * ahead, y - look.y * ahead, z - look.z * ahead) + ahead * 0.05 + (ahead > stop + 1.5 ? 2 : 0) + (ahead < 1 ? 50 : 0)
        + ((mx - player.x) * facing[0] + (mz - player.z) * facing[1] < -0.8 ? 2 : 0); // Behind Kael, between him and the camera
    };
    // Looking at any ladder is enough to stand another on top of it, so that a tall face can be climbed without looking straight up.
    const ladders = def.id === 'ladder' ? this.plan.pieces.filter((q) => q.kind === 'ladder') : [];
    const options = BuildPlan.positions(def, this.turn, player.x, player.z, REACH, this.heights(def))
      .map((p) => ({ p, score: Math.min(score(p), ...ladders.filter((q) => q.x === p.x && q.z === p.z && q.turn === p.turn && heightOf(q) < heightOf(p)).map((q) => score(q) + 0.1)) }))
      .sort((a, b) => a.score - b.score);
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

  /**
   * The heights worth trying for a piece at each spot. A piece takes the height of the buildings beside it if it can, so
   * that a floor stays level across a slope. Otherwise it follows the ground. Bridges and ramps join what is already there.
   */
  private heights(def: PieceDef): (p: Placed) => number[] {
    const { x, y, z } = this.game.player, step = (v: number) => Math.round(v * 2) / 2, near = this.plan.pieces.filter((q) => Math.hypot(q.x - x, q.z - z) < REACH + 4);
    if (def.spans) {
      const list = this.plan.joins(def, x, z, REACH), here = step(y), all = new Set([...list, here, ...(def.walk === 'slope' ? [here - RAMP_RISE] : [])]);
      return (p) => { const land = this.site.ground(p.x, p.z, y + 3); return land > y - 4 ? [...new Set([...all, step(land)])] : [...all]; };
    }
    return (p) => {
      const beside = near.filter((q) => Math.abs(q.x - p.x) <= 2 && Math.abs(q.z - p.z) <= 2).flatMap((q) => (PIECES[q.kind].spans ? [heightOf(q)] : [q.base])), { high } = groundUnder(p, this.site, y + 3);
      return [...new Set([...beside, ...(high > y - 8 ? [baseOn(high)] : [])])];
    };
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
    if (this.request) { this.request([p.kind, p.x, p.z, p.level, p.turn, p.base], this.tool === 'remove'); return; }
    if (this.tool === 'remove') {
      this.erase(p); this.plan.remove(p); for (const [id, n] of costs) inventory.add(id, n);
      hud.notice(`Taken down. Materials returned`, 'item'); audio.play('hit');
    } else {
      for (const [id, n] of costs) inventory.remove(id, n);
      this.plan.add(p); this.raise(p); audio.play(p.kind === 'stone_wall' ? 'block' : 'hit');
    }
    this.redrawAround(p); this.keepDry(); if (p.level === 0) this.clearGrass();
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
    this.clearGrass(); this.keepDry();
  }

  /** Makes the world the same as a record kept elsewhere, changing only the pieces that differ. Returns how many came and went. */
  match(wanted: readonly SavedPiece[]): { up: number; down: number } {
    const name = (p: Placed) => [p.kind, p.x, p.z, p.level, p.turn, p.base].join(), want = new Map(wanted.map(([kind, x, z, level, turn, base = 0]): [string, Placed] => { const p = { kind, x, z, level, turn, base }; return [name(p), p]; }));
    const gone = this.plan.pieces.filter((p) => !want.has(name(p))), have = new Set(this.plan.pieces.map(name)), come = [...want].filter(([k]) => !have.has(k)).map(([, p]) => p);
    for (const p of gone) { this.erase(p); this.plan.remove(p); }
    for (const p of come) { this.plan.add(p); this.raise(p); }
    for (const key of this.chunksFor([...gone, ...come])) this.draw(key);
    if (gone.length || come.length) { this.keepDry(); this.clearGrass(); }
    return { up: come.length, down: gone.length };
  }
  /** Something in the story has knocked these down. The material is lost. */
  breakDown(pieces: readonly Placed[]): void {
    for (const p of pieces) { this.erase(p); this.plan.remove(p); }
    for (const p of pieces) this.redrawAround(p);
    if (pieces.length) { this.keepDry(); this.game.state.data.built = this.plan.store(); }
  }

  /** How far the ground lies below a piece on the lowest storey, where a footing is needed to fill the gap. 0 if none is. */
  private gap(p: Placed): number {
    if (p.level || PIECES[p.kind].spans || p.kind === 'ladder' || p.kind === 'fence' || p.kind === 'barricade') return 0;
    const g = p.base - groundUnder(p, this.site, p.base + 0.25).low; return g > 0.06 && g <= 1.01 ? g : 0;
  }

  /** Collision, and fire if it burns. */
  private raise(p: Placed): void {
    const c = this.game.world.collision, y = heightOf(p), def = PIECES[p.kind], gap = this.gap(p), [dx, dz] = forwards(p.turn);
    const boxes = areas(p).map((a) => c.addBox((a.minX + a.maxX) / 2, (a.minZ + a.maxZ) / 2, a.maxX - a.minX, a.maxZ - a.minZ, 0, a.bottom, a.top, a.cameraOnly));
    if (gap > 0.3 && def.fits === 'cell') { const long = p.kind === 'stairs' ? 1 : 0; boxes.push(c.addBox(p.x + dx * long, p.z + dz * long, 1.96 + Math.abs(dx) * long * 2, 1.96 + Math.abs(dz) * long * 2, 0, y - gap, y + 0.05)); }
    const other: (Floor | Ladder)[] = [];
    if (def.walk === 'flat') other.push(c.addFloor(p.x - 1, p.x + 1, p.z - 1, p.z + 1, y + 0.12));
    if (def.walk === 'slope') { const up = dx + dz > 0, low = y + 0.12, high = low + RAMP_RISE; other.push(c.addFloor(p.x - 1, p.x + 1, p.z - 1, p.z + 1, up ? low : high, up ? high : low, dx ? 'x' : 'z')); }
    if (p.kind === 'ladder') other.push(c.addLadder({ x: p.x, z: p.z, dx, dz, bottom: y, top: y + LEVEL_HEIGHT }));
    if (def.walk === 'stairs') {
      const x0 = p.x - dx, z0 = p.z - dz, x1 = p.x + dx * 3, z1 = p.z + dz * 3, up = dx + dz > 0;
      other.push(c.addFloor(Math.min(x0, x1) - Math.abs(dz) * 0.95, Math.max(x0, x1) + Math.abs(dz) * 0.95, Math.min(z0, z1) - Math.abs(dx) * 0.95, Math.max(z0, z1) + Math.abs(dx) * 0.95, up ? y : y + LEVEL_HEIGHT, up ? y + LEVEL_HEIGHT : y, dx ? 'x' : 'z'));
    }
    for (const part of [...boxes, ...other]) if (!('dx' in part)) this.own.add(part);
    this.solid.set(p, { boxes, other });
    if (p.kind === 'campfire') this.fires.set(p, this.game.world.atmosphere.addFlame(p.x, y + 0.2, p.z, 0.75, this.game.world.landAt(p.x)));
  }
  private erase(p: Placed): void {
    const s = this.solid.get(p); if (!s) return;
    this.game.world.collision.remove([...s.boxes, ...s.other]); for (const part of [...s.boxes, ...s.other]) if (!('dx' in part)) this.own.delete(part); this.solid.delete(p);
    const f = this.fires.get(p); if (f) { this.game.world.atmosphere.removeFlame(f); this.fires.delete(p); }
  }
  /** Rain and snow stop at the roofs. */
  keepDry(): void { this.game.world.shelter(this.plan.pieces.filter((p) => p.kind === 'roof' || (p.kind === 'floor' && p.level > 0)).map((p) => ({ x: p.x, z: p.z, w: 1.1, d: 1.1, turn: 0, top: heightOf(p) + (p.kind === 'roof' ? 0.8 : 0.1) }))); }
  private clearGrass(): void { this.game.world.vegetation.clearGrass(this.plan.pieces.filter((p) => p.level === 0 && (p.kind === 'floor' || p.kind === 'campfire')).map((p) => ({ minX: p.x - 1, maxX: p.x + 1, minZ: p.z - 1, maxZ: p.z + 1 }))); }

  /** Neighbours share corner posts and roof ends, so everything within a cell of a change is redrawn too. */
  private chunksFor(pieces: Placed[]): Set<string> { return new Set(pieces.flatMap((p) => [-2, 0, 2].flatMap((i) => [-2, 0, 2].map((j) => chunkOf(p.x + i, p.z + j))))); }
  private redrawAround(p: Placed): void { for (const key of this.chunksFor([p])) this.draw(key); }
  private dropChunk(key: string): void { const old = this.chunks.get(key); if (!old) return; this.game.world.atmosphere.removeCasters(old); old.forEach((m) => m.dispose()); this.chunks.delete(key); }

  private draw(key: string): void {
    const { scene, world } = this.game, b = new MeshBatch(), posts = new Map<string, { x: number; z: number; y: number; kind: 'timber' | 'stone' | 'fence' }>(), rank = { fence: 0, timber: 1, stone: 2 };
    this.dropChunk(key);
    for (const p of this.plan.pieces) {
      if (PIECES[p.kind].fits === 'edge' && p.kind !== 'ladder' && p.kind !== 'barricade') for (const s of [-1, 1]) {
        const [x, z] = toWorld(p, s, 0), y = heightOf(p), id = `${x}:${z}:${y}`, kind = p.kind === 'fence' ? 'fence' : p.kind === 'stone_wall' ? 'stone' : 'timber', old = posts.get(id);
        if (chunkOf(x, z) === key && (!old || rank[kind] > rank[old.kind])) posts.set(id, { x, z, y, kind });
      }
      if (chunkOf(p.x, p.z) !== key) continue;
      b.startAt(Math.abs(p.x * 7919 + p.z * 104729 + p.level * 1299709) % 100000); b.setFrame(p.x, heightOf(p), p.z, p.turn * Math.PI / 2);
      const gap = this.gap(p); if (gap) drawFooting(b, p.kind, gap);
      drawPiece(b, p.kind, p.level > 0 || PIECES[p.kind].walk === 'flat' && p.base - this.site.ground(p.x, p.z, p.base + 0.25) > 1);
      if (p.kind === 'roof') for (const s of [-1, 1]) { const [x, z] = toWorld(p, s * 2, 0); if (!this.plan.sameRoof(x, z, heightOf(p), p.turn)) drawGable(b, s); }
    }
    for (const p of posts.values()) { b.startAt(Math.abs(p.x * 31 + p.z * 577) % 100000); b.setFrame(p.x, p.y, p.z); drawPost(b, p.kind); }
    const meshes = b.build(`built:${key}`, scene, world.materials, world.landAt(this.plan.pieces.find((p) => chunkOf(p.x, p.z) === key)?.x ?? 0));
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
    g.setEnabled(true); g.position.set(p.x, heightOf(p), p.z); g.rotation.y = p.turn * Math.PI / 2;
    for (const m of g.getChildMeshes()) m.material = bad ? this.bad : this.good;
  }
}
