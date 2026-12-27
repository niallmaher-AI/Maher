/**
 * "Listen to the swords": a way to find the objective by looking at the world instead of at the compass. Sparks of light
 * and shadow leave the two swords and drift towards the place the quest names. Some steps name no place on purpose.
 */
import { SOLARA_COLOUR, UMBRA_COLOUR } from '../world/Materials';
import type { Game } from './Game';

const SPARKS = 8, SPACING = 1.5, REST = 2.5;
/** The two trails start this far to either side, so that Kael does not hide them, and close in on each other ahead. */
const APART = 0.9;

/** What Kael feels, from how far the place is and whether it is above or below him. */
export function pullText(across: number, up: number): string {
  if (up < -3) return across < 12 ? 'Straight down. Whatever they want is beneath my feet.' : 'That way, and below the ground.';
  if (up > 3) return across < 12 ? 'Up. It is somewhere above me.' : 'That way, and higher than this.';
  return across < 6 ? 'They are humming. It is right here.' : across < 25 ? 'The pull is strong. Not far now.' : 'That way. A fair walk yet.';
}

export class SwordsPull {
  private rest = 0;
  constructor(private readonly game: Game) {}

  /** Only while exploring. */
  update(dt: number): void {
    this.rest -= dt;
    if (this.rest <= 0 && this.game.input.wasPressed('listen')) { this.rest = REST; void this.listen(); }
  }

  private async listen(): Promise<void> {
    const g = this.game, p = g.player, target = g.quests.target, hint = g.cityLife.hint() ?? g.underLife.hint() ?? g.campLife.hint() ?? g.archiveLife.hint() ?? g.moorLife.hint() ?? g.quietLife.hint() ?? g.fallenLife.hint() ?? g.lastLife.hint() ?? g.lastLife.silence(), gone = g.state.data.flags.sword_left;
    g.audio.play('whisper');
    if (hint) { g.hud.think(gone ? hint.replace(gone === 'solara' ? /^Solara:/ : /^Umbra:/, gone === 'solara' ? 'Umbra:' : 'Solara:') : hint); return; } // Beside a puzzle they talk about the puzzle.
    if (!target) { g.hud.think(gone ? 'Quiet. There is only the one of her, now.' : 'Quiet, both of them. This one I must find for myself.'); return; }
    const dx = target[0] - p.x, dz = target[2] - p.z, across = Math.hypot(dx, dz), up = target[1] - p.y;
    g.hud.think(pullText(across, up));
    const { x, y, z } = p, way = Math.max(across, 0.01);
    for (let i = 1; i <= SPARKS && g.state.mode === 'explore'; i++) {
      const d = Math.min(across, i * SPACING), aside = APART * (1 - i / SPARKS), fx = dx / way, fz = dz / way;
      for (const [side, colour, who] of [[1, SOLARA_COLOUR, 'solara'], [-1, UMBRA_COLOUR, 'umbra']] as const) if (who !== gone) g.world.atmosphere.burst(x + fx * d + fz * aside * side, y + 1.2, z + fz * d - fx * aside * side, colour, 22, true, 1.8);
      await g.clock.wait(0.12);
    }
  }
}
