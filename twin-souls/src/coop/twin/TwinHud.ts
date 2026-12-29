/** What the screen shows about the friend: how they are, where they are, and what the game is waiting for. */
import { bar, el } from '../../ui/dom';
import { friendName, wire } from './link';
import type { TwinGame } from './TwinGame';

export class TwinHud {
  private readonly name = el('span'); private readonly far = el('span', { class: 'level' });
  private readonly health = bar('health', ''); private readonly energy = bar('energy', '');
  private readonly box = el('div', { class: 'friend-vitals' }, el('div', { class: 'vitals-name' }, this.name, this.far), this.health.root, this.energy.root);
  private readonly mark = el('div', { class: 'friend-mark' });
  private readonly tag = el('div', { class: 'friend-tag' });
  private readonly wait = el('div', { class: 'friend-wait' });
  private readonly mouse = el('div', { class: 'look-hint', text: 'Click, or press any key, to look around with the mouse' });
  constructor(private readonly g: TwinGame, layer: HTMLElement) {
    g.hud.root.querySelector('.vitals')!.append(this.box); g.hud.root.querySelector('.compass')!.append(this.mark); layer.append(this.tag, this.wait, this.mouse);
  }
  waiting(on: boolean): void { this.wait.textContent = on ? `Waiting for ${friendName()}...` : ''; this.wait.classList.toggle('on', on); }
  update(): void {
    const { g } = this, on = g.resting && wire.playing, f = g.walkers[g.slot ? 0 : 1], p = g.walkers[g.slot], hero = g.heroes[g.slot ? 0 : 1], set = (e: HTMLElement, text: string) => { if (e.textContent !== text) e.textContent = text; };
    this.mouse.classList.toggle('on', on && g.state.mode === 'explore' && !g.input.locked); if (!on) { this.tag.classList.remove('on'); return; }
    const d = Math.hypot(f.x - p.x, f.z - p.z), up = f.y - p.y; set(this.name, friendName()); set(this.far, Math.abs(up) > 3 ? (up > 0 ? 'above you' : 'below you') : `${Math.round(d)} m`);
    this.health.set(hero.stats.health, hero.stats.maxHealth); this.energy.set(hero.energy.current, hero.energy.max);
    let a = (Math.atan2(f.x - p.x, f.z - p.z) - g.camera.yaw) * 180 / Math.PI; a = ((a % 360) + 540) % 360 - 180; this.mark.style.left = `${50 + Math.max(-78, Math.min(78, a)) / 78 * 48}%`; this.mark.classList.toggle('shade', g.slot === 0);
    const at = d < 45 ? g.onScreen(f.x, f.y + 2.15, f.z) : null; this.tag.classList.toggle('on', !!at && d > 2.5); if (at) { this.tag.style.left = `${at.x * 100}%`; this.tag.style.top = `${at.y * 100}%`; set(this.tag, friendName()); }
  }
}
