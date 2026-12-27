/** Everything a film can do to the world: change a pose, crack the stone, set a soul free. Films call these from their cues. */
import { Color3, Mesh, MeshBuilder, PBRMaterial, TransformNode, Vector3, type AbstractMesh, type ParticleSystem } from '@babylonjs/core';
import type { Game } from '../game/Game';
import type { ActionName } from '../player/CharacterModel';
import type { Actor } from '../world/Actor';
import type { LightSource } from '../world/Atmosphere';
import { Breaking, type BreakKind } from './Breaking';
import { smooth, toWorld, type Spot } from './Film';

interface Soul { colour: Color3; ball: Mesh; at: Vector3; trail: ParticleSystem; light: LightSource; path: Vector3[]; time: number; seconds: number; arrive: () => void }

/** The glow in the ash of the dead. */
const EMBER = new Color3(1, 0.42, 0.12);

export class FilmSet {
  /** Below 1, the people move in slow motion. The camera and the captions keep normal time. */
  speed = 1;
  /** What stays behind in the world when the film is over. */
  readonly remains: { dispose: () => void }[] = [];
  readonly breaking: Breaking[] = [];
  private readonly souls: Soul[] = [];
  private glow: { material: PBRMaterial; from: number; to: number; time: number; seconds: number; colour: Color3 }[] = [];
  private readonly spare: { dispose: () => void }[] = [];
  private sword: TransformNode | null = null;
  /** Who has come apart or been hidden. StoryManager shows everyone who is near, every frame, unless they are in here. */
  readonly gone = new Set<Actor>();

  constructor(readonly game: Game, readonly boss: Actor, readonly others: Actor[] = []) {}

  // --- People ----------------------------------------------------------------

  pose(action: ActionName | null, drawn = true): void { const m = this.boss.model; m.clear(); m.guard = false; m.drawWeapons(drawn && !this.sword); if (action) m.play(action); }
  /** Kael puts the swords away: he has made up his mind. */
  sheathe(): void { this.game.kael.drawWeapons(false); }
  kael(action: ActionName | null, guard = false): void { const k = this.game.kael; k.clear(); k.guard = guard; if (action) k.play(action); }
  /** The same for one of those who stood beside the boss. */
  other(i: number, action: ActionName | null, drawn = false): void { const m = this.others[i]?.model; if (!m) return; m.clear(); m.guard = false; m.drawWeapons(drawn); if (action) m.play(action); }
  /** Moves Kael, for instance to make room for somebody who falls. Do it at a cut. */
  kaelTo(at: Spot): void { const g = this.game, p = toWorld(at, this.boss), y = g.world.collision.groundAt(p.x, p.z, this.boss.y + 0.5, 1.5); g.player.place(p.x, y > -100 ? y : this.boss.y, p.z, Math.atan2(this.boss.x - p.x, this.boss.z - p.z)); }
  sound(name: Parameters<Game['audio']['play']>[0]): void { this.game.audio.play(name); }
  shake(amount: number): void { this.game.camera.bump(amount); }

  // --- The one who is dying ----------------------------------------------------

  private parts(test: (m: AbstractMesh) => boolean, who = this.boss): AbstractMesh[] { return who.model.root.getChildMeshes().filter((m) => m.isEnabled() && test(m)); }

  /** A lamp for the film, so that a dark place does not hide the scene. */
  lamp(at: Spot, colour: Color3, strength: number, range = 11): void { const p = toWorld(at, this.boss), l = this.game.world.atmosphere.addLight(p.x, p.y, p.z, colour, strength, range, false); this.lamps.push(l); }
  private readonly lamps: LightSource[] = [];

  /** Changes the light in the eyes: 0 is out. */
  eyes(level: number, seconds: number, who = this.boss): void {
    for (const mesh of this.parts((m) => m.name.startsWith('eyes'), who)) {
      const old = mesh.material as PBRMaterial, own = old.name.endsWith(':film'), m = own ? old : share(old, `${old.name}:film`); if (!own) { mesh.material = m; this.spare.push(m); }
      const colour = own ? this.glow.find((g) => g.material === m)!.colour : old.emissiveColor.clone(), last = this.glow.find((g) => g.material === m);
      this.glow = this.glow.filter((g) => g.material !== m); this.glow.push({ material: m, from: last?.to ?? 1, to: level, time: 0, seconds, colour });
    }
  }
  /** Lines of light open across the stone. */
  crack(level: number, seconds: number, colour: Color3): void {
    const stone = this.parts((m) => m.material?.name === 'statue' || m.material?.name === 'statue:film'); if (!stone.length) return;
    let m = stone[0].material as PBRMaterial;
    if (m.name === 'statue') { m = share(m, 'statue:film'); m.emissiveTexture = this.game.world.materials.drawn('film-cracks', 1024, cracks, { emissive: Color3.White() }).emissiveTexture; m.emissiveColor = Color3.Black(); this.spare.push(m); stone.forEach((s) => { s.material = m; }); }
    const last = this.glow.find((g) => g.material === m)?.to ?? 0; this.glow = this.glow.filter((g) => g.material !== m); this.glow.push({ material: m, from: last, to: level, time: 0, seconds, colour });
  }
  /** Leaves the sword standing upright in the ground, out of the hand that held it. */
  plantSword(at: Spot, deep = 0.3): void {
    if (this.sword) return;
    const blade = this.boss.model.root.getChildMeshes().find((m) => m.name === 'blade'), from = blade?.parent as TransformNode | null; if (!blade || !from) return;
    const scale = this.boss.model.height / 1.8, length = blade.getBoundingInfo().boundingBox.maximum.z * scale, stand = new TransformNode('standing-sword', this.game.scene), copy = from.clone('standing-sword:blade', stand)!;
    copy.position.setAll(0); copy.rotationQuaternion = null; copy.rotation.set(Math.PI / 2, 0, 0); copy.scaling.setAll(scale); copy.setEnabled(true);
    const p = toWorld(at, this.boss); stand.position.set(p.x, p.y + length * (1 - deep), p.z); stand.rotation.set(0.05, this.boss.yaw + Math.PI / 2, 0.07);
    // It must outlast the figure, so it needs materials that are not thrown away with this film.
    this.game.world.atmosphere.castShadow(stand.getChildMeshes()); this.sword = stand; this.remains.push({ dispose: () => { this.game.world.atmosphere.removeCasters(stand.getChildMeshes()); stand.dispose(false, false); } });
    this.boss.model.drawWeapons(false);
  }
  /**
   * The body comes apart, after `wait` seconds. Working out the pieces takes a moment, so call this at a cut, where a
   * tiny pause cannot be seen. From then on the pieces take the place of the figure itself.
   */
  shatter(kind: BreakKind, pieces: number, wait = 0, who = this.boss, ember = EMBER): void {
    if (this.gone.has(who)) return;
    const g = this.game, all = this.parts((m) => !m.name.startsWith('eyes') && !!m.material && !/^(brow|lash|hair|beard)/.test(m.name), who);
    // One set of pieces for each surface, so that steel stays steel and cloth stays cloth as it comes apart.
    const surfaces = [...new Set(all.map((m) => m.material as PBRMaterial))], corners = (list: AbstractMesh[]) => list.reduce((n, m) => n + m.getTotalVertices(), 0), total = corners(all);
    for (const from of surfaces) {
      const mine = all.filter((m) => m.material === from), material = share(from, 'remains'), last = this.glow.find((x) => x.material === from)?.to ?? 0; material.backFaceCulling = false; material.twoSidedLighting = true;
      const b = new Breaking(g.scene, mine, material, who.y, kind, Math.max(6, Math.round(pieces * corners(mine) / total)), wait); this.breaking.push(b);
      this.glow.push(kind === 'stone' ? { material, from: last, to: 0, time: -wait, seconds: 1.6, colour: new Color3(1, 0.8, 0.6) } : { material, from: 0, to: 0.13, time: -wait, seconds: 1.5, colour: ember });
      this.remains.push({ dispose: () => { b.dispose(); material.dispose(false, false); } });
    }
    this.hide(who);
  }
  /** The same, for one of the other people in the scene. */
  hideOther(i: number): void { const o = this.others[i]; if (o) this.hide(o); }
  /** And brings in somebody who was hidden when the film began. */
  showOther(i: number): void { const o = this.others[i]; if (o) { this.gone.delete(o); o.model.setVisible(true); } }
  hide(who = this.boss): void { this.gone.add(who); who.model.setVisible(false); }

  // --- Souls and dust ------------------------------------------------------------

  /** A light that leaves the body and travels through these places. */
  soul(colour: Color3, path: Spot[], seconds: number, arrive: () => void = () => {}): void {
    const g = this.game, points = path.map((p) => { const w = toWorld(p, this.boss); return new Vector3(w.x, w.y, w.z); }), at = points[0].clone();
    const ball = MeshBuilder.CreatePlane('soul', { size: 1 }, g.scene); ball.billboardMode = Mesh.BILLBOARDMODE_ALL; ball.isPickable = false; ball.position = at;
    ball.material = g.world.materials.drawn(`soul:${colour.toHexString()}`, 128, (c, s) => { const r = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.12, 'rgba(255,255,255,.9)'); r.addColorStop(0.3, 'rgba(255,255,255,.22)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, s, s); }, { emissive: colour.scale(2.6), additive: true });
    this.souls.push({ colour, ball, at, trail: g.world.atmosphere.trail(at, colour), light: g.world.atmosphere.addLight(at.x, at.y, at.z, colour, 9, 12, false), path: points, time: 0, seconds, arrive });
  }
  burst(at: Spot, colour: Color3, count: number, rising = false): void { const p = toWorld(at, this.boss); this.game.world.atmosphere.burst(p.x, p.y, p.z, colour, count, rising); }
  dust(radius: number, count: number): void { this.game.world.atmosphere.dust(this.boss.x, this.boss.y, this.boss.z, radius, count); }

  // --- Every frame -------------------------------------------------------------------

  update(dt: number): void {
    for (const g of this.glow) { g.time += dt; const k = Math.max(0, Math.min(1, g.time / g.seconds)), level = g.from + (g.to - g.from) * k; g.colour.scaleToRef(level, g.material.emissiveColor); }
    for (const s of [...this.souls]) {
      s.time += dt; const k = Math.min(1, s.time / s.seconds), curve = smooth(k) * (s.path.length - 1), i = Math.min(s.path.length - 2, Math.floor(curve)), p = (n: number) => s.path[Math.max(0, Math.min(s.path.length - 1, n))];
      s.at.copyFrom(Vector3.CatmullRom(p(i - 1), p(i), p(i + 1), p(i + 2), curve - i)); s.ball.scaling.setAll(Math.min(1, s.time * 2.5) * (0.62 + Math.sin(s.time * 9) * 0.06));
      s.light.x = s.at.x; s.light.y = s.at.y; s.light.z = s.at.z;
      if (k === 1) { this.endSoul(s); s.arrive(); }
    }
    this.breaking.forEach((b) => b.update(dt));
  }
  private endSoul(s: Soul): void { this.souls.splice(this.souls.indexOf(s), 1); s.ball.dispose(); s.trail.stop(); this.game.world.atmosphere.removeLight(s.light); }
  /** Puts away what belonged only to the film. The remains stay in the world. */
  strike(): void { this.lamps.forEach((l) => this.game.world.atmosphere.removeLight(l)); [...this.souls].forEach((s) => this.endSoul(s)); this.breaking.forEach((b) => b.settle()); this.glow.forEach((g) => { if (g.material.name === 'remains') g.material.emissiveColor = Color3.Black(); }); this.glow = []; if (this.gone.has(this.boss)) this.spare.forEach((m) => m.dispose()); }
}

/** A copy of a surface that uses the same pictures. A plain clone() would load every picture again. */
function share(from: PBRMaterial, name: string): PBRMaterial {
  const m = from.clone(name, true); m.albedoTexture = from.albedoTexture; m.bumpTexture = from.bumpTexture; m.metallicTexture = from.metallicTexture; m.emissiveTexture = from.emissiveTexture; return m;
}
/** Thin branching lines, white on black, drawn once and laid over the stone. */
function cracks(c: CanvasRenderingContext2D, s: number): void {
  c.fillStyle = '#000'; c.fillRect(0, 0, s, s); c.lineCap = 'round'; let seed = 11; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const branch = (x: number, y: number, a: number, width: number, steps: number): void => {
    for (let i = 0; i < steps; i++) {
      const l = s * (0.012 + r() * 0.022), nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l;
      c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = width * 4; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = width; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke();
      x = nx; y = ny; a += (r() - 0.5) * 1.3; width *= 0.96; if (width > 1.2 && r() < 0.24) branch(x, y, a + (r() < 0.5 ? 1 : -1) * (0.5 + r() * 0.7), width * 0.65, Math.floor(steps * 0.6));
    }
  };
  for (let i = 0; i < 15; i++) branch(r() * s, r() * s, r() * 6.283, 3.4, 16);
}
