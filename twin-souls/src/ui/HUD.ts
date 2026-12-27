/** What is on screen while exploring: health, Spirit Energy, objective, compass, prompts and messages. */
import type { Game } from '../game/Game';
import { controls } from '../game/Controls';
import { bar, el, fixedKey, keycap } from './dom';

export class HUD {
  readonly root = el('div', { class: 'hud' });
  private readonly health = bar('health', 'Health');
  private readonly energy = bar('energy', 'Spirit Energy');
  private readonly level = el('span', { class: 'level' });
  private readonly xp = el('i');
  private readonly objective = el('p');
  private readonly prompt = el('div', { class: 'prompt' });
  private readonly thought = el('div', { class: 'thought' });
  private readonly notices = el('div', { class: 'notices' });
  private readonly strip = el('div', { class: 'strip' });
  private readonly marker = el('div', { class: 'marker', title: 'Where the story goes next' });
  /** While sneaking or being chased: whether anybody has noticed. */
  private readonly watch = el('div', { class: 'watch' }, el('span'), el('i'));
  private readonly timer = el('div', { class: 'timer' });
  private readonly sprint = el('button', { class: 'sprint', onclick: () => this.game.toggleSprint() }, keycap('sprintToggle'), el('span', { text: 'Sprint: off' }));
  private readonly buildKey = el('span', {}, keycap('build'), 'Build');
  private readonly sneakKey = el('span', {}, keycap('sneak'), el('span', { text: 'Sneak' }));
  private readonly flash = el('div', { class: 'flash' });
  private readonly who = el('span', { text: 'Kael' });
  private thoughtUntil = 0;
  private objectiveText = '';

  constructor(private readonly game: Game, layer: HTMLElement) {
    const compass = el('div', { class: 'compass' }, this.strip, this.marker);
    for (const [name, a] of [['N', 0], ['NE', 45], ['E', 90], ['SE', 135], ['S', 180], ['SW', 225], ['W', 270], ['NW', 315]] as const) { const s = el('span', { text: name, class: name.length > 1 ? 'minor' : '' }); s.dataset.a = String(a); this.strip.append(s); }
    this.root.append(
      el('div', { class: 'vitals' }, el('div', { class: 'vitals-name' }, this.who, this.level), this.health.root, this.energy.root, el('div', { class: 'xp', title: 'Experience' }, this.xp)),
      compass, el('div', { class: 'objective' }, el('h2', { text: 'Objective' }), this.objective), this.timer, this.watch,
      this.prompt, el('div', { class: 'keys' }, this.sprint, this.buildKey, this.sneakKey, el('span', {}, keycap('listen'), 'Listen'), el('span', {}, keycap('inventory'), 'Inventory'), el('span', {}, keycap('map'), 'Map'), el('span', { class: 'keys-only' }, keycap('note'), 'Note'), el('span', {}, fixedKey('Esc', () => controls.padLabel('start')), 'Pause')));
    // Never let the button keep the keyboard, or Space would press it instead of jumping.
    this.sprint.tabIndex = -1; this.sprint.addEventListener('mousedown', (e) => e.preventDefault());
    layer.append(this.root, this.thought, this.notices, this.flash);
  }

  update(): void {
    const { stats, energy, quests, state } = this.game, mode = state.mode;
    this.root.classList.toggle('hidden', mode === 'menu' || mode === 'combat' || mode === 'dialogue');
    this.buildKey.style.display = this.game.canBuild ? '' : 'none';
    const running = this.game.settings.sprint; this.sprint.classList.toggle('on', running); this.sprint.lastElementChild!.textContent = running ? 'Sprint: on' : 'Sprint: off';
    const low = this.game.player.sneaking, watch = mode === 'explore' ? this.game.story.watch : null;
    this.sneakKey.lastElementChild!.textContent = low ? 'Stand up' : 'Sneak';
    this.watch.className = `watch${watch && (low || watch.seen) ? ' on' : ''}${watch?.seen ? ' seen' : watch && watch.suspicion > 0 ? ' unsure' : ''}`;
    if (watch) { this.watch.firstElementChild!.textContent = watch.seen ? 'Seen' : watch.suspicion > 0 ? 'They have noticed something' : watch.near ? 'Hidden' : 'Sneaking'; (this.watch.lastElementChild as HTMLElement).style.width = `${(watch.seen ? 1 : watch.suspicion) * 100}%`; }
    this.health.set(stats.health, stats.maxHealth); this.energy.set(energy.current, energy.max);
    // At the very end of the story it may be somebody else who walks through Harrowmere.
    const f = this.game.state.data.flags, who = f.ln_home && f.last_end === 'hold' ? 'Wren' : 'Kael'; if (this.who.textContent !== who) this.who.textContent = who;
    this.level.textContent = `Level ${stats.level}`; this.xp.style.width = `${stats.xp / stats.xpNeeded * 100}%`;
    const goal = controls.fill(quests.objective);
    if (this.objectiveText !== goal) { this.objectiveText = this.objective.textContent = goal; const p = this.objective.parentElement!; p.classList.remove('fresh'); void p.offsetWidth; p.classList.add('fresh'); }
    // Compass: place each letter by its angle from where the camera looks.
    const yaw = this.game.camera.yaw * 180 / Math.PI, place = (e: HTMLElement, angle: number, clampIt: boolean) => {
      let d = ((angle - yaw) % 360 + 540) % 360 - 180; const out = Math.abs(d) > 78; if (clampIt) d = Math.max(-78, Math.min(78, d));
      e.style.left = `${50 + d / 78 * 48}%`; e.style.opacity = !clampIt && out ? '0' : '1';
    };
    for (const s of this.strip.children) place(s as HTMLElement, Number((s as HTMLElement).dataset.a), false);
    const target = this.game.settings.marker ? quests.target : undefined, p = this.game.player;
    this.marker.style.display = target ? '' : 'none';
    if (target) place(this.marker, Math.atan2(target[0] - p.x, target[2] - p.z) * 180 / Math.PI, true);
    if (this.thoughtUntil && this.game.clock.now > this.thoughtUntil) { this.thought.classList.remove('on'); this.thoughtUntil = 0; }
  }

  setPrompt(text: string | null): void {
    if (this.prompt.dataset.text === (text ?? '')) return;
    this.prompt.dataset.text = text ?? '';
    this.prompt.replaceChildren(...(text ? [keycap('interact'), el('span', { text })] : []));
    this.prompt.classList.toggle('on', !!text);
  }
  think(text: string): void { this.thought.textContent = controls.fill(text); this.thought.classList.add('on'); this.thoughtUntil = this.game.clock.now + 3 + text.length * 0.055; }
  /** Takes a thought away at once, for when somebody starts to speak. */
  hush(): void { this.thought.classList.remove('on'); this.thoughtUntil = 0; }
  notice(text: string, kind: 'item' | 'story' | 'level' = 'story'): void {
    const n = el('div', { class: `notice ${kind}`, text: controls.fill(text) }); this.notices.append(n);
    while (this.notices.children.length > 5) this.notices.firstChild!.remove();
    setTimeout(() => n.classList.add('gone'), 4200); setTimeout(() => n.remove(), 4800);
  }
  setTimer(seconds: number | null): void { this.timer.textContent = seconds === null ? '' : `${seconds.toFixed(1)}`; this.timer.classList.toggle('on', seconds !== null); }
  hurt(kind: 'red' | 'gold' | 'violet' = 'red'): void { this.flash.className = 'flash'; void this.flash.offsetWidth; this.flash.className = `flash ${kind}`; }
  clear(): void { this.notices.replaceChildren(); this.thought.classList.remove('on'); this.setPrompt(null); this.setTimer(null); }
}
