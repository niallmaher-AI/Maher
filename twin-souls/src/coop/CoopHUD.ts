/** What is on the screen while the two are on the hill: the objective, the walls, the fire, the bag, the compass and messages. */
import { controls } from '../game/Controls';
import { bar, el, keycap } from '../ui/dom';
import type { CoopGame } from './CoopGame';
import { FIRE } from './rules/Night';
import { heroName } from './rules/Heroes';

export class CoopHUD {
  private readonly root = el('div', { class: 'hud coop-hud' });
  private readonly name = el('span'); private readonly friend = el('span', { class: 'level' });
  private readonly fire = bar('fire', 'The beacon'); private readonly stock = el('p', { class: 'coop-bag' });
  private readonly goal = el('p'); private readonly walls = el('p', { class: 'coop-walls' });
  private readonly prompt = el('div', { class: 'prompt' }); private readonly thought = el('div', { class: 'thought' }); private readonly notices = el('div', { class: 'notices' }); private readonly flashes = el('div', { class: 'flash' });
  private readonly strip = el('div', { class: 'strip' }); private readonly marker = el('div', { class: 'marker' }); private readonly other = el('div', { class: 'friend-mark' });
  private readonly hint = el('span', {}, keycap('note'), 'Hint');
  private readonly mouse = el('div', { class: 'look-hint', text: 'Click, or press any key, to look around with the mouse' });
  private until = 0;

  constructor(private readonly g: CoopGame, layer: HTMLElement) {
    for (const [name, a] of [['N', 0], ['NE', 45], ['E', 90], ['SE', 135], ['S', 180], ['SW', 225], ['W', 270], ['NW', 315]] as const) { const s = el('span', { text: name, class: name.length > 1 ? 'minor' : '' }); s.dataset.a = String(a); this.strip.append(s); }
    this.root.append(el('div', { class: 'vitals' }, el('div', { class: 'vitals-name' }, this.name, this.friend), this.fire.root, this.stock), el('div', { class: 'compass' }, this.strip, this.marker, this.other),
      el('div', { class: 'objective' }, el('h2', { text: 'Objective' }), this.goal, this.walls), this.prompt, el('div', { class: 'keys' }, this.hint, el('span', {}, keycap('listen'), 'Point'), el('span', {}, keycap('build'), 'Build'), el('span', {}, el('kbd', { text: 'Esc' }), 'Pause')));
    this.root.append(this.mouse); layer.append(this.root, this.thought, this.notices, this.flashes);
  }
  update(): void {
    const { g } = this, on = g.state.mode === 'explore' && !!g.line.rec; this.root.classList.toggle('hidden', !on); if (this.until && g.clock.now > this.until) { this.thought.classList.remove('on'); this.until = 0; } if (!on) return;
    const { rec, player: p } = g, me = rec.sides[g.slot], friend = g.friend.actor, set = (e: HTMLElement, text: string) => { if (e.textContent !== text) e.textContent = text; };
    set(this.name, heroName(me)); set(this.friend, `${g.names[g.slot ? 0 : 1]}: ${Math.round(Math.hypot(friend.x - p.x, friend.z - p.z))} m`);
    this.fire.root.style.display = rec.fuel > 0 ? '' : 'none'; this.fire.set(rec.fuel, FIRE.full); set(this.stock, `Shared bag: ${rec.bag.timber} timber, ${rec.bag.stone} stone`);
    this.mouse.classList.toggle('on', !g.input.locked); set(this.goal, g.objective); set(this.walls, g.walls); this.hint.style.display = rec.phase === 'dusk' ? '' : 'none';
    const yaw = g.camera.yaw * 180 / Math.PI, place = (e: HTMLElement, angle: number, clamp: boolean) => { let d = ((angle - yaw) % 360 + 540) % 360 - 180; const out = Math.abs(d) > 78; if (clamp) d = Math.max(-78, Math.min(78, d)); e.style.left = `${50 + d / 78 * 48}%`; e.style.opacity = !clamp && out ? '0' : '1'; };
    for (const s of this.strip.children) place(s as HTMLElement, Number((s as HTMLElement).dataset.a), false);
    const to = (x: number, z: number) => Math.atan2(x - p.x, z - p.z) * 180 / Math.PI, t = g.target; this.marker.style.display = t ? '' : 'none'; if (t) place(this.marker, to(t.x, t.z), true);
    place(this.other, to(friend.x, friend.z), true); this.other.classList.toggle('shade', me === 'flame');
  }
  setPrompt(text: string | null): void { if (this.prompt.dataset.text === (text ?? '')) return; this.prompt.dataset.text = text ?? ''; this.prompt.classList.toggle('on', !!text); if (text) this.prompt.replaceChildren(keycap('interact'), text); }
  notice(text: string, kind = ''): void { const n = el('div', { class: `notice ${kind}`, text: controls.fill(text) }); this.notices.append(n); while (this.notices.children.length > 4) this.notices.firstElementChild!.remove(); setTimeout(() => n.remove(), Math.max(4200, text.length * 75)); }
  story(text: string): void { this.notice(text, 'story'); }
  think(text: string): void { this.thought.textContent = text; this.thought.classList.add('on'); this.until = this.g.clock.now + 5; }
  flash(kind: string): void { this.flashes.className = 'flash'; void this.flashes.offsetWidth; this.flashes.className = `flash ${kind}`; }
}
