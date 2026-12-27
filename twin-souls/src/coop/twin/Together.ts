/**
 * What the puzzles of the ten chapters ask of two. The puzzles themselves are those of the one-player game. A gate adds
 * WHO has to do something, or WHERE THE OTHER ONE HAS TO BE meanwhile, so that neither can simply follow the stronger one.
 * The gates are data, in Gates.ts. Kael's browser decides whether a gate is open; nothing here is ever saved.
 */
import { CreatePlane, Color3, type Mesh } from '@babylonjs/core';
import type { Game } from '../../game/Game';
import { drawGlyph } from '../../world/Materials';
import { GATES, type Gate, type Plate } from './Gates';
import { NAMES } from './link';
import type { Who } from './Messages';
import type { TwinGame } from './TwinGame';

const at = (key: string) => key.replace(/^o:/, ''), REACH = 1.15;
export function gateOf(g: Game, key: string): Gate | undefined { return GATES.find((x) => x.chapter === g.chapter && x.keys.test(at(key)) && g.consequences.allowed(x.if)); }
const stands = (g: TwinGame, p: Plate, who: Who) => { const w = g.walkers[who]; return Math.hypot(w.x - p.at[0], w.z - p.at[2]) < REACH && Math.abs(w.y - p.at[1]) < 1.2; };

/** Null: go ahead. Otherwise what is missing, in words for both to read. */
export function gateFor(g: TwinGame, key: string, who: Who): string | null {
  const gate = gateOf(g, key), other: Who = who ? 0 : 1; if (!gate) return null;
  if (gate.only !== undefined && gate.only !== who) return gate.wrong ?? `It answers only to ${NAMES[gate.only]}.`;
  if (gate.hold && !stands(g, gate.hold, other)) return gate.missing ?? `${NAMES[other]} has to stand on the plate with the ${gate.hold.sign} meanwhile.`;
  if (gate.near && !g.together(gate.near)) return gate.missing ?? 'This needs both of you, side by side.';
  return null;
}
/** Where Umbra cannot take Kael with her through the shadow. */
export function apart(g: TwinGame): boolean { const p = g.walkers[0]; return GATES.some((x) => x.apart && x.chapter === g.chapter && g.consequences.allowed(x.if) && p.x > x.apart[0] && p.x < x.apart[1] && p.z > x.apart[2] && p.z < x.apart[3]); }

/** The plates in the floor. One that is stood on lights up. */
export class Plates {
  private readonly made = new Map<Plate, { dull: Mesh; lit: Mesh; on: boolean }>();
  constructor(private readonly g: TwinGame) {}
  update(): void {
    const { g } = this;
    for (const { hold, chapter, if: when } of GATES) {
      if (!hold) continue; const shown = chapter === g.chapter && Math.abs(g.walkers[g.slot].y - hold.at[1]) < 12 && g.consequences.allowed(when); let m = this.made.get(hold);
      if (!m) { if (!shown) continue; m = { dull: this.make(hold, 0.12), lit: this.make(hold, 1.3), on: false }; this.made.set(hold, m); }
      const on = shown && (stands(g, hold, 0) || stands(g, hold, 1)); if (on && !m.on) g.audio.play('stone'); m.on = on; m.dull.setEnabled(shown && !on); m.lit.setEnabled(on);
    }
  }
  private make({ at: [x, y, z], sign }: Plate, glow: number): Mesh {
    const colour = sign === 'moon' ? new Color3(0.55, 0.3, 1) : new Color3(1, 0.72, 0.32), m = CreatePlane('plate', { size: 1.9 }, this.g.scene); m.rotation.x = Math.PI / 2; m.position.set(x, y + 0.03, z); m.isPickable = false;
    m.material = this.g.world.materials.drawn(`plate:${sign}:${glow}`, 256, (c, s) => { c.fillStyle = '#2a2622'; c.beginPath(); c.arc(s / 2, s / 2, s * 0.49, 0, 7); c.fill(); c.strokeStyle = '#b99a5c'; c.lineWidth = s * 0.03; c.beginPath(); c.arc(s / 2, s / 2, s * 0.46, 0, 7); c.stroke(); drawGlyph(c, s, sign); }, { emissive: colour.scale(glow), cutout: true }); return m;
  }
}
