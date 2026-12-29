/** What moves on the mountain besides the people: the marching lights, the wind over the gorge, and getting Kael out if he falls in. */
import type { InstancedMesh } from '@babylonjs/core';
import { Color3 } from '@babylonjs/core';
import { PIECES } from '../data/buildables';
import type { Game } from '../game/Game';
import type { LightSource } from '../world/Atmosphere';
import { CAIRNHOLD, twinsJoined } from '../world/CairnholdShape';
import { isBelow } from '../world/VaultShape';
import { GATE, PASS, RAVINE, roadHeight, roadX } from '../world/MountainShape';

const RANKS = 14, SPACING = 1.9;
const EMBER = new Color3(1, 0.36, 0.1);

export class MountainLife {
  private lights: InstancedMesh[] = [];
  private glow: LightSource | null = null;
  /** How far up the road the first rank has come. */
  private lead = 0;
  /** The side of the gorge Kael last stood on. */
  private bank: 'south' | 'north' = 'south';
  private windTold = 0;
  private gustIn = 12;
  private look = 0;
  constructor(private readonly game: Game) {}
  private get here(): boolean { return this.game.chapter === 2; }

  reset(): void {
    if (!this.here) return;
    const { atmosphere, mountain } = this.game.world;
    if (!this.lights.length || this.lights[0].isDisposed()) { // The mountain is taken down while Kael is somewhere else.
      this.lights = [];
      for (let i = 0; i < RANKS * 2; i++) this.lights.push(atmosphere.addFlame(0, 0, 0, 0.3, mountain!.root, false).mesh);
      this.glow ??= atmosphere.addLight(0, 0, 0, EMBER, 8, 12);
    }
    // Whoever still has the gorge to cross finds the bridge ready to choose when they start building.
    if (!this.game.state.has('m_crossed')) { this.game.build.page = 1; this.game.build.tool = 'bridge'; }
    else if (!this.game.state.has('m_timber')) this.game.state.set('m_timber'); // Saved before gathering was a step of its own
    const z = this.game.player.z;
    this.bank = z > (RAVINE.south + RAVINE.north) / 2 ? 'north' : 'south'; this.lead = z + 24 + RANKS * SPACING * 0.5; this.windTold = 0; this.gustIn = 12;
  }

  /** Notices when the bridge between the hall towers is whole, and lets the two watchmen meet once Kael is up there with them. */
  private watchTowers(): void {
    const g = this.game, s = g.state, p = g.player, top = CAIRNHOLD.westTwin.top; if (s.has('towers_met') || s.data.visiting || p.z < CAIRNHOLD.southWall.minZ) return;
    if (!s.has('towers_bridged')) { if (g.build.active || !twinsJoined((x, z, y) => g.world.collision.groundAt(x, z, y))) return; s.set('towers_bridged'); }
    if (!g.build.active && p.grounded && p.y > top - 0.5 && p.z > CAIRNHOLD.westTwin.minZ && p.x > CAIRNHOLD.westTwin.minX && p.x < CAIRNHOLD.eastTwin.maxX && s.mode === 'explore') g.story.run('towers_meet');
  }

  /** This is where the player first meets building, so the first bridge comes with a word of advice at each step. */
  private teach(): void {
    const g = this.game, s = g.state; if (s.has('m_crossed') || !s.has('m_ravine')) return;
    const say = (flag: string, text: string) => { if (!s.has(flag)) { s.set(flag); g.hud.think(text); } }, decks = g.build.plan.pieces.filter((p) => p.kind === 'bridge').length, needed = PIECES.bridge.cost.timber! * (RAVINE.north - RAVINE.south) / 2;
    if (!s.has('m_timber') && g.inventory.count('timber') + decks * PIECES.bridge.cost.timber! >= needed) { s.set('m_timber'); g.hud.think('Twelve. That is a bridge, if I am careful. I should go to the edge and start building ({build}).'); }
    if (g.build.active) say('taught_open', 'Look where the piece should go. Gold means that it will hold, and red means that it will not. Click, or press {interact}, to place it.');
    if (decks > 0) say('taught_piece', 'Each deck hangs from the one before it. Four will reach. I can stand on what I have built and carry on.');
  }

  /** The wind in the gorge is too strong to dash through. Otherwise the leap would make the bridge pointless. */
  get dashBlocked(): boolean {
    const { player: p, world } = this.game; if (!this.here || isBelow(p.y) || p.z < RAVINE.south - 3 || p.z > RAVINE.north + 1) return false;
    return !p.grounded || world.collision.groundAt(p.x, p.z + (p.z < 6 ? 3 : -3), p.y) < RAVINE.bank - 2;
  }

  /** Only while exploring. */
  update(dt: number): void {
    if (!this.here || isBelow(this.game.player.y)) return; // None of this reaches the vault or the hall
    const g = this.game, p = g.player;
    // The ranks keep ahead of Kael, and slow down when he does. They never stop for him.
    const tail = this.lead - RANKS * SPACING, gap = tail - p.z;
    this.lead += dt * (gap < 6 ? 8.5 : gap < 16 ? 4 : 0.7);

    this.teach();
    if ((this.look -= dt) < 0) { this.look = 0.5; this.watchTowers(); }
    if (g.input.wasPressed('dash') && this.dashBlocked && g.clock.now > this.windTold) { this.windTold = g.clock.now + 12; g.hud.think('The wind coming up out of that gorge takes the dash from under me. I need something to walk on.'); }
    if (p.grounded && p.y > RAVINE.bank - 1) { if (p.z <= RAVINE.south) this.bank = 'south'; else if (p.z >= RAVINE.north) { this.bank = 'north'; if (!g.state.has('m_crossed')) { if (!g.state.has('m_timber')) g.state.set('m_timber'); g.state.set('m_crossed'); g.hud.think('It held. And whatever I build I can take down again ({build}, then 0) and carry away with me.'); g.save(); } } }
    if (p.y < RAVINE.bank - 7 && p.z > RAVINE.south - 3 && p.z < RAVINE.north + 3) this.climbOut();
    if ((this.gustIn -= dt) < 0) { this.gustIn = 18 + Math.random() * 26; g.audio.play('whisper'); }
  }
  /** Falling costs a little health and nothing else. Whatever Kael was carrying, he keeps. */
  private climbOut(): void {
    const g = this.game, p = g.player, z = this.bank === 'south' ? RAVINE.south - 2.5 : RAVINE.north + 2.5;
    g.stats.damage(Math.min(8, g.stats.health - 1)); g.hud.hurt(); g.audio.play('hurt');
    p.place(Math.max(998, Math.min(1004, p.x)), RAVINE.bank, z, this.bank === 'south' ? 0 : Math.PI); g.camera.snap();
    g.hud.think('A long way down, and a longer climb back.');
  }

  /** In every mode, so that the lights also move behind conversations. */
  animate(): void {
    if (!this.here) return;
    const t = this.game.clock.now; let last = -1;
    this.game.world.mountain!.cloak.rotation.y = Math.sin(t * 1.7) * 0.28 + Math.sin(t * 4.3) * 0.1;
    this.lights.forEach((mesh, i) => {
      const rank = Math.floor(i / 2), side = i % 2 ? 0.75 : -0.75, z = this.lead - rank * SPACING, on = z < GATE.z + 9 && z > PASS.south; mesh.isVisible = on;
      if (!on) return;
      // They walk at the height of the old bridge, whether or not it is there.
      mesh.position.set(roadX(z) + side, roadHeight(z) + 1.5 + Math.abs(Math.sin(t * 3 + rank * 0.6)) * 0.07, z); last = i;
    });
    const lamp = this.glow!; lamp.enabled = last >= 0;
    if (last >= 0) { const m = this.lights[last]; lamp.x = m.position.x; lamp.y = m.position.y + 0.3; lamp.z = m.position.z; }
  }
}
