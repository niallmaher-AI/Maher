/** The screen of a fight for two: what the dead are about to do, how both players are, and what this player can choose. */
import { controls } from '../game/Controls';
import { bar, el, fixedKey } from '../ui/dom';
import { TimingRing } from '../ui/TimingRing';
import { actionsFor, COST, DUO, type ActionView, type Choice, type FightView, type Who } from './rules/DuoFight';
import { FIRE } from './rules/Night';

export class DuoUI {
  readonly ring = new TimingRing();
  /** Set while a blow is about to land. Called once, with the first press. */
  onPress: (() => void) | null = null;
  listening: () => boolean = () => true;
  private readonly root = el('div', { class: 'combat duo' });
  private readonly foes = el('div', { class: 'foes' });
  private readonly status = el('div', { class: 'status' });
  private readonly numbers = el('div', { class: 'numbers' });
  private readonly actions = el('div', { class: 'actions' });
  private readonly hint = el('p', { class: 'hint' });
  private readonly friendLine = el('p', { class: 'friend-choice' });
  private readonly mine = bar('health', ''); private readonly energy = bar('energy', 'Spirit Energy'); private readonly theirs = bar('health', ''); private readonly fire = bar('fire', 'The fire');
  private cards: { root: HTMLElement; set: (v: number, m: number) => void; intent: HTMLElement }[] = [];
  private keys: (() => void)[] = [];
  private view: FightView | null = null;
  private target = 0;
  private names: [string, string] = ['', ''];
  private me: Who = 0;

  constructor(layer: HTMLElement) {
    this.root.append(this.foes, this.status, this.numbers, this.ring.root, el('div', { class: 'deck' }, el('div', { class: 'self' }, this.mine.root, this.energy.root, this.theirs.root, this.fire.root), el('div', { class: 'choose' }, this.friendLine, this.actions, this.hint)));
    layer.append(this.root);
    const press = () => { const act = this.onPress; this.onPress = null; act?.(); };
    window.addEventListener('mousedown', (e) => { if (e.button === 0 && this.onPress && this.listening()) press(); });
    window.addEventListener('keydown', (e) => {
      if (e.repeat || !this.listening()) return;
      if (this.onPress && controls.matches('jump', e.code)) { e.preventDefault(); press(); return; }
      if (!this.keys.length) return; const n = Number(e.key); if (n >= 1 && n <= this.keys.length) this.keys[n - 1]();
      if (controls.matches('target', e.code) && this.view) { e.preventDefault(); const f = this.view.foes; let t = this.target; do t = (t + 1) % f.length; while (f[t].health <= 0); this.select(t); }
    });
  }
  /** As last shown: it falls as the blows land. */
  healthOf(w: Who): number { return this.now[w]; }
  private readonly now: [number, number] = [DUO.health, DUO.health];
  get on(): boolean { return this.root.classList.contains('on'); }

  begin(view: FightView, names: [string, string], me: Who): void {
    this.names = names; this.me = me; this.target = view.foes.findIndex((f) => f.health > 0);
    this.cards = view.foes.map((f, i) => {
      const b = bar('foe-health', f.name), intent = el('div', { class: 'intent' }), root = el('button', { class: 'foe', onclick: () => this.select(i) }, b.root, intent, el('div', { class: 'lore' }, el('span', { class: `weak ${f.weakness ?? ''}`, text: f.weakness ? `Weak to ${f.weakness}` : 'No weakness. Break its heavy blows together.' })));
      this.foes.append(root); return { root, set: b.set, intent };
    });
    this.show(view); this.root.classList.add('on');
  }
  /** Brings the whole screen up to date. */
  show(v: FightView): void {
    this.view = v; const { me, names } = this, friend = me ? 0 : 1;
    v.foes.forEach((f, i) => { this.setFoe(i, f.health); const c = this.cards[i].intent; c.replaceChildren(); if (f.health <= 0) return; const at = f.intent.at === 'fire' ? 'the fire' : f.intent.at === me ? 'you' : names[f.intent.at]; c.append(el('b', { class: f.intent.at === 'fire' ? 'at-fire' : f.intent.at === me ? 'at-me' : 'at-friend', text: `${f.intent.heavy ? 'HEAVY, ' : ''}at ${at}: ` }), f.intent.telegraph, ...(f.open === null ? [] : [el('b', { class: 'opening', text: ` Open to ${f.open === me ? 'you' : names[f.open]}` })])); c.classList.toggle('heavy', f.intent.heavy); });
    this.setHealth(0, v.health[0]); this.setHealth(1, v.health[1]); this.setEnergy(0, v.energy[0]); this.setEnergy(1, v.energy[1]); this.setFire(v.fuel); this.status.textContent = advice(v, me, names[friend]);
    if (v.foes[this.target]?.health <= 0) this.target = v.foes.findIndex((f) => f.health > 0); this.select(this.target);
  }
  end(): void { this.stopChoosing(); this.onPress = null; this.ring.hide(); this.root.classList.remove('on'); for (const p of [this.foes, this.actions, this.numbers]) p.replaceChildren(); this.status.textContent = this.friendLine.textContent = ''; this.view = null; this.cards = []; }
  private select(i: number): void { if (!this.view || this.view.foes[i]?.health <= 0) return; this.target = i; this.cards.forEach((c, k) => c.root.classList.toggle('selected', k === i)); this.repeat?.(); }

  // --- Choosing --------------------------------------------------------------------

  private repeat: (() => void) | null = null;
  /** Offers the choices. `picked` may be called more than once, because a player can change their mind until both have chosen. */
  choose(picked: (c: Choice) => void): void {
    const v = this.view!, { me } = this; this.friendLine.textContent = ''; this.repeat = null; this.actions.classList.remove('waiting');
    if (v.health[me] <= 0) { this.actions.replaceChildren(); this.keys = []; this.hint.textContent = `You are down. ${this.names[me ? 0 : 1]} can help you up.`; picked({ action: 'strike', foe: 0 }); return; }
    const list = actionsFor(me, v), pick = (a: ActionView, i: number) => () => {
      if (a.blocked) { this.hint.textContent = `${a.label}: ${a.blocked}.`; return; }
      const say = () => picked({ action: a.id, foe: this.target }); this.repeat = a.aimed ? say : null; [...this.actions.children].forEach((b, k) => b.classList.toggle('chosen', k === i)); (document.activeElement as HTMLElement | null)?.blur();
      this.hint.textContent = `${a.label}. You can still change your mind.`; say();
    };
    this.keys = list.map(pick);
    this.actions.replaceChildren(...list.map((a, i) => {
      const b = el('button', { class: `act ${a.group}${a.blocked ? ' blocked' : ''}`, title: a.blocked ?? '', onclick: this.keys[i] }, fixedKey(String(i + 1)), el('span', { text: a.id === 'feed' ? `${a.label} (${v.timber} timber)` : a.label }), ...(a.cost ? [el('em', { text: `${a.cost}` })] : []));
      b.dataset.action = a.id; const show = () => { this.hint.textContent = a.blocked ? `${a.hint} (${a.blocked}.)` : a.hint; }; b.addEventListener('mouseenter', show); return b;
    }));
    this.hint.textContent = 'Choose with the mouse or the number keys. Talk to each other first.';
  }
  stopChoosing(): void { this.keys = []; this.repeat = null; this.actions.classList.add('waiting'); }
  /** What the friend has chosen, as soon as they have. */
  friendChose(c: Choice): void {
    const v = this.view; if (!v || v.health[this.me ? 0 : 1] <= 0) return; const who = (this.me ? 0 : 1) as Who, a = actionsFor(who, v).find((x) => x.id === c.action); if (!a) return;
    this.friendLine.textContent = `${this.names[who]}: ${a.label}${a.aimed && a.id !== 'twin' && v.foes.length > 1 ? `, ${label(v, c.foe)}` : ''}`;
  }

  // --- While it plays out ------------------------------------------------------------

  setFoe(i: number, health: number): void { const f = this.view?.foes[i]; if (!f) return; this.cards[i].set(health, f.max); this.cards[i].root.classList.toggle('dead', health <= 0); if (health <= 0) this.cards[i].intent.textContent = ''; }
  broken(i: number): void { const c = this.cards[i].intent; c.textContent = 'Broken: it loses its turn'; c.classList.remove('heavy'); }
  setHealth(who: Who, v: number): void { this.now[who] = v; const b = who === this.me ? this.mine : this.theirs; b.set(v, DUO.health); b.root.classList.toggle('low', v < 35); b.root.querySelector('.bar-name')!.textContent = who === this.me ? `${this.names[who]} (you)` : `${this.names[who]}   ${Math.round(this.friendEnergy)} energy`; }
  private friendEnergy = 0;
  setEnergy(who: Who, v: number): void { if (who === this.me) this.energy.set(v, 100); else { this.friendEnergy = v; this.theirs.root.querySelector('.bar-name')!.textContent = `${this.names[who]}   ${Math.round(v)} energy`; } }
  setFire(v: number): void { this.fire.set(v, FIRE.full); this.fire.root.classList.toggle('low', v < 25); }
  say(text: string): void { this.status.textContent = text; }
  float(x: number, y: number, text: string, kind: string): void { const n = el('span', { class: `float ${kind}`, text }); n.style.left = `${x * 100}%`; n.style.top = `${y * 100}%`; this.numbers.append(n); setTimeout(() => n.remove(), 1500); }
}
/** Two of the same kind are told apart by where they stand. */
function label(v: FightView, i: number): string { const f = v.foes[i]; if (!f) return ''; const same = v.foes.filter((x) => x.name === f.name).length > 1; return `${f.name}${same ? ` (${['first', 'second', 'third', 'fourth'][i]} from the left)` : ''}`; }

/** One thing worth talking about before choosing. */
function advice(v: FightView, me: Who, friend: string): string {
  if (v.health[me ? 0 : 1] <= 0) return `${friend} is down. Help them up before the dead come round again.`;
  if (v.embers) return 'Only embers are left. One of you must feed them this round.';
  if (v.fuel <= 25) return 'The fire is almost out. One of you must feed it.';
  const heavy = v.foes.findIndex((f) => f.health > 0 && f.intent.heavy); if (heavy >= 0) return `Strike the ${label(v, heavy)} together, and its heavy blow is broken.`;
  if (v.foes.filter((f) => f.health > 0 && f.intent.at === 'fire').length > 1) return 'Two of them are going for the fire. One of you could stand before it.';
  const open = v.foes.findIndex((f) => f.health > 0 && f.open !== null); if (open >= 0) return `The ${label(v, open)} is open. ${v.foes[open].open === me ? 'Strike it now.' : `${friend} should strike it.`}`;
  if (!v.eclipsed && v.energy.every((n) => n >= COST.twin) && v.fuel > DUO.twinFire + 20) return 'You both have the strength for Eclipse, if you choose it together.';
  return 'Light hurts some of them more, and shadow the others. Who takes which?';
}
