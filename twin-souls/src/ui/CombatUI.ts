/** The turn-based combat screen. It draws what CombatManager says and reports which action was chosen. */
import type { CombatManager } from '../combat/CombatManager';
import type { ActionView } from '../combat/CombatTurn';
import type { TacticId } from '../data/enemies';
import { controls } from '../game/Controls';
import { bar, el, fixedKey } from './dom';
import { TimingRing } from './TimingRing';

/** What the sign over an enemy says during a tactic, and once it has failed. */
const TACTIC: Record<TacticId, [string, string]> = {
  flank: ['To your side', 'Turned back: its blow will do less, and Defend works as usual'], guard: ['On guard', 'Guard broken: nobody is covered now'],
  withdraw: ['Falling back', 'Stopped: it will not recover'], together: ['As a pair', 'Out of step: its blow has lost its force'],
};

export class CombatUI {
  protected readonly root = el('div', { class: 'combat' });
  protected readonly foes = el('div', { class: 'foes' });
  protected readonly status = el('div', { class: 'status' });
  protected readonly log = el('div', { class: 'log' });
  protected readonly actions = el('div', { class: 'actions' });
  protected readonly hint = el('p', { class: 'hint' });
  protected readonly numbers = el('div', { class: 'numbers' });
  protected readonly health = bar('health', 'Health');
  protected readonly energy = bar('energy', 'Spirit Energy');
  protected readonly meter = bar('meter', '');
  protected foeBars: { root: HTMLElement; set: (v: number, m: number) => void }[] = [];
  protected target = 0;
  protected combat: CombatManager | null = null;
  protected keys: (() => void)[] = [];
  readonly ring = new TimingRing();
  /** Set while a blow is about to land. Called once, with the first press. */
  onPress: (() => void) | null = null;

  /** False while the game is paused, so that number keys do nothing behind the menu. */
  listening: () => boolean = () => true;
  constructor(layer: HTMLElement) {
    this.root.append(this.foes, this.status, this.numbers, this.ring.root, el('div', { class: 'deck' }, el('div', { class: 'self' }, el('h2', { text: 'Kael' }), this.health.root, this.energy.root, this.log), el('div', { class: 'choose' }, this.actions, this.hint)));
    layer.append(this.root);
    window.addEventListener('keydown', (e) => { if (!e.repeat && this.onPress && this.listening() && controls.matches('jump', e.code)) { e.preventDefault(); this.press(); } });
    window.addEventListener('mousedown', (e) => { if (e.button === 0 && this.onPress && this.listening()) this.press(); });
    window.addEventListener('keydown', (e) => {
      if (!this.keys.length || e.repeat || !this.listening()) return;
      const n = Number(e.key);
      if (n >= 1 && n <= this.keys.length) this.keys[n - 1]();
      if (controls.matches('target', e.code) && this.combat) { const c = this.combat, n = c.enemies.length, next = c.enemies.map((_e, i) => (this.target + 1 + i) % n).find((i) => c.alive(i)); if (next !== undefined) this.select(next); }
    });
  }

  protected press(): void { const act = this.onPress; this.onPress = null; act?.(); }

  begin(combat: CombatManager): void {
    this.combat = combat; this.target = 0; this.log.replaceChildren();
    const { stats, energy } = combat.player;
    this.health.set(stats.health, stats.maxHealth); this.energy.set(energy.current, energy.max);
    this.foeBars = combat.enemies.map((e, i) => {
      const b = bar('foe-health', e.def.name);
      const intent = el('div', { class: 'intent' });
      const weak = e.def.weakness ? el('span', { class: `weak ${e.def.weakness}`, text: `Weak to ${e.def.weakness}` }) : el('span');
      const card = el('button', { class: 'foe', title: e.def.lore, onclick: () => this.select(i) }, b.root, intent, el('div', { class: 'lore' }, weak, el('span', { text: e.def.lore })));
      this.foes.append(card); b.set(e.health, e.maxHealth);
      if (e.maxHealth > 900) b.root.querySelector('.num')!.textContent = 'Cannot be harmed';
      return { root: card, set: (v, m) => { b.set(v, m); if (m > 900) b.root.querySelector('.num')!.textContent = 'Cannot be harmed'; card.classList.toggle('dead', v <= 0); } };
    });
    const m = combat.rule.meter;
    if (m) { this.meter.root.querySelector('.bar-name')!.textContent = m.label; this.meter.set(m.value, m.max); this.foes.append(this.meter.root); }
    this.select(0); this.intents(); this.root.classList.add('on');
  }
  end(): void { this.onPress = null; this.ring.hide(); this.root.classList.remove('on'); this.foes.replaceChildren(); this.actions.replaceChildren(); this.numbers.replaceChildren(); this.status.textContent = ''; this.keys = []; this.combat = null; }

  protected select(i: number): void {
    if (!this.combat?.alive(i)) return;
    this.target = i; this.foeBars.forEach((f, k) => f.root.classList.toggle('selected', k === i && this.foeBars.length > 1));
  }
  /** Is it the player's turn to do something: to choose, or to time a blow? */
  get waiting(): boolean { return this.keys.length > 0 || this.onPress !== null; }
  get selected(): number { return this.target; }

  intents(): void {
    const c = this.combat; if (!c) return;
    c.enemies.forEach((e, i) => { const n = this.foeBars[i].root.querySelector('.intent')!; n.textContent = e.health > 0 ? `${e.intent.heavy ? (e.braced && c.canBreak(i) ? 'Braced heavy attack: ' : 'Heavy attack: ') : e.tactic ? `${TACTIC[e.tactic.kind][0]}: ` : ''}${e.intent.telegraph}` : ''; n.classList.toggle('heavy', !!e.intent.heavy); n.classList.toggle('tactic', !!e.tactic); });
    this.status.textContent = c.rule.status?.(c) ?? c.advice();
  }

  /** Kael has found the answer to what they were doing together. */
  spoiled(i: number, what: TacticId): void { const n = this.foeBars[i].root.querySelector('.intent')!; n.textContent = TACTIC[what][1]; n.classList.remove('tactic'); this.status.textContent = ''; }

  /** A heavy attack has been stopped or weakened. */
  interrupted(i: number, how: 'broken' | 'weakened'): void { const n = this.foeBars[i].root.querySelector('.intent')!; n.textContent = how === 'broken' ? 'Staggered: it will lose its turn' : 'Weakened: its heavy attack will do half as much'; n.classList.remove('heavy'); this.status.textContent = ''; }

  /** Waits for the player to choose an action. */
  choose(): Promise<{ action: string; target: number }> {
    const c = this.combat!;
    if (!c.alive(this.target)) this.select(c.enemies.findIndex((e) => e.health > 0));
    return new Promise((resolve) => {
      const list = c.actions();
      const pick = (a: ActionView) => () => { if (a.blocked) { this.hint.textContent = `${a.label}: ${a.blocked}.`; return; } this.keys = []; this.actions.classList.add('waiting'); (document.activeElement as HTMLElement | null)?.blur(); /* or the timing key would press this button again */ resolve({ action: a.id, target: this.target }); };
      this.actions.classList.remove('waiting');
      this.actions.replaceChildren(...list.map((a, i) => {
        const b = el('button', { class: `act ${a.group}${a.blocked ? ' blocked' : ''}`, title: a.blocked ?? '', onclick: pick(a) }, fixedKey(String(i + 1)), el('span', { text: a.label }), ...(a.cost ? [el('em', { text: `${a.cost}` })] : []));
        b.dataset.action = a.id;
        const show = () => { this.hint.textContent = controls.fill(a.blocked ? `${a.hint} (${a.blocked}.)` : a.hint); }; b.addEventListener('mouseenter', show); b.addEventListener('focus', show);
        return b;
      }));
      this.hint.textContent = controls.pad ? `Your turn. Move with the stick, then press ${controls.label('jump')}.` : 'Your turn. Choose with the mouse or the number keys.';
      this.keys = list.map(pick);
    });
  }

  say(text: string): void { const p = el('p', { text }); this.log.append(p); while (this.log.children.length > 4) this.log.firstChild!.remove(); }
  setPlayer(health: number, energy: number): void { const s = this.combat!.player; this.health.set(health, s.stats.maxHealth); this.energy.set(energy, s.energy.max); }
  setHealth(v: number): void { this.health.set(v, this.combat!.player.stats.maxHealth); }
  setEnergy(v: number): void { this.energy.set(v, this.combat!.player.energy.max); }
  setFoe(i: number, v: number): void { this.foeBars[i].set(v, this.combat!.enemies[i].maxHealth); }
  setMeter(v: number): void { this.meter.set(v, this.combat!.rule.meter!.max); }
  setWards(wards: { sun: boolean; moon: boolean }): void {
    let w = this.foes.querySelector('.wards'); if (!w) { w = el('div', { class: 'wards' }); this.foes.append(w); }
    w.replaceChildren(el('span', { class: `sun ${wards.sun ? 'up' : ''}`, text: wards.sun ? 'Sun Ward' : 'Sun Ward broken' }), el('span', { class: `moon ${wards.moon ? 'up' : ''}`, text: wards.moon ? 'Moon Ward' : 'Moon Ward broken' }));
  }
  /** A number that floats up from a point on the screen (0 to 1 in each direction). */
  float(x: number, y: number, text: string, kind: string): void {
    const n = el('span', { class: `float ${kind}`, text }); n.style.left = `${x * 100}%`; n.style.top = `${y * 100}%`; this.numbers.append(n); setTimeout(() => n.remove(), 1500);
  }
}
