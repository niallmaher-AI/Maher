/** The screen of a fight for two: both heroes, the bar that they share, whom each enemy is after, and what the friend wants to do. */
import type { CombatManager } from '../../combat/CombatManager';
import type { ActionView } from '../../combat/CombatTurn';
import { controls } from '../../game/Controls';
import { CombatUI } from '../../ui/CombatUI';
import { bar, el, fixedKey } from '../../ui/dom';
import { friendName, NAMES, wire } from './link';
import type { Who } from './Messages';
import { DUO, type Choice, type TwinCombat } from './TwinCombat';

const JOINT = ['twin', 'eclipse'];
export class TwinCombatUI extends CombatUI {
  /** Whom the next number is about. TwinStage sets it before it shows anything. */
  who: Who = 0;
  private readonly theirs = bar('health', ''); private readonly theirEnergy = bar('energy', '');
  private readonly bond = bar('bond', 'Together');
  private readonly line = el('p', { class: 'friend-choice' });
  private friendWants: Choice | null = null;
  private pickAgain: (() => void) | null = null;

  constructor(layer: HTMLElement) {
    super(layer); this.root.classList.add('duo', 'twin');
    const self = this.root.querySelector('.self')!; self.querySelector('h2')!.remove(); this.log.before(this.theirs.root, this.theirEnergy.root, this.bond.root); this.actions.before(this.line);
  }
  private get duo(): TwinCombat { return this.combat as unknown as TwinCombat; }
  private get me(): Who { return wire.slot; }

  override begin(combat: CombatManager): void {
    super.begin(combat); this.line.textContent = ''; this.friendWants = null; const { heroes } = this.duo;
    for (const w of [0, 1] as Who[]) { this.who = w; this.setHealth(heroes[w].player.stats.health); this.setEnergy(heroes[w].player.energy.current); }
    this.setBond(this.duo.bond); this.bond.root.style.display = heroes[0].player.souls.awakened ? '' : 'none'; this.who = this.me;
  }
  override setHealth(v: number): void { const b = this.who === this.me ? this.health : this.theirs; b.set(v, this.duo.heroes[this.who].player.stats.maxHealth); b.root.querySelector('.bar-name')!.textContent = this.who === this.me ? `${NAMES[this.who]} (you)` : NAMES[this.who]; b.root.classList.toggle('down', v <= 0); }
  override setEnergy(v: number): void { (this.who === this.me ? this.energy : this.theirEnergy).set(v, this.duo.heroes[this.who].player.energy.max); }
  setBond(v: number): void { this.bond.set(v, DUO.bond.full); this.bond.root.classList.toggle('full', v >= DUO.bond.full); }

  override intents(): void {
    super.intents(); const c = this.duo; if (!c) return;
    c.enemies.forEach((e, i) => { const n = this.foeBars[i].root.querySelector('.intent')!; if (e.health <= 0) return; const at = c.targets[i], open = c.openings[i]; n.prepend(el('b', { class: at === this.me ? 'at-me' : 'at-friend', text: `At ${at === this.me ? 'you' : NAMES[at]}. ` })); if (open !== null && open !== undefined) n.append(el('b', { class: 'opening', text: open === this.me ? ` Open to ${friendName()}.` : ' Open to you!' })); });
    const down = c.down.findIndex(Boolean) as Who | -1; if (down >= 0) this.status.textContent = down === this.me ? `You are down. ${friendName()} can help you up.` : `${friendName()} is down. You can help them up.`;
  }

  /** Offers the choices. `picked` may be called again and again, because a player can change their mind until both have chosen. */
  offer(picked: (c: Choice | null) => void, want: (c: Choice) => void): void {
    const c = this.duo, list = c.choices(this.me); if (!c.alive(this.target)) this.select(c.enemies.findIndex((e) => e.health > 0));
    this.line.textContent = ''; this.friendWants = null; this.pickAgain = null; this.actions.classList.remove('waiting');
    if (!list.length) { this.actions.replaceChildren(); this.keys = []; this.hint.textContent = `You are down. ${friendName()} can help you up.`; picked(null); return; }
    const pick = (a: ActionView, i: number) => () => {
      if (a.blocked) { this.hint.textContent = `${a.label}: ${a.blocked}.`; return; } const joint = JOINT.includes(a.id), agreed = joint && this.friendWants?.action === a.id;
      const say = () => { const choice = { action: a.id, target: agreed && this.friendWants ? this.friendWants.target : this.target }; if (joint && this.friendWants && !agreed) want(choice); else picked(choice); }; this.pickAgain = a.needsTarget ? say : null;
      [...this.actions.children].forEach((b, k) => b.classList.toggle('chosen', k === i)); (document.activeElement as HTMLElement | null)?.blur(); // Or the timing key would press this button again.
      this.hint.textContent = joint && !agreed ? `${a.label}: ${friendName()} has to choose it too.` : `${a.label}. You can still change your mind.`; say();
    };
    this.actions.replaceChildren(...list.map((a, i) => {
      const b = el('button', { class: `act ${a.group}${a.blocked ? ' blocked' : ''}`, title: a.blocked ?? '', onclick: pick(a, i) }, fixedKey(String(i + 1)), el('span', { text: a.label }), ...(a.cost ? [el('em', { text: `${a.cost}` })] : []));
      b.dataset.action = a.id; const show = () => { this.hint.textContent = controls.fill(a.blocked ? `${a.hint} (${a.blocked}.)` : a.hint); }; b.addEventListener('mouseenter', show); b.addEventListener('focus', show); return b;
    }));
    this.hint.textContent = 'Choose with the mouse or the number keys. Talk to each other first.'; this.keys = list.map(pick);
  }
  protected override select(i: number): void { super.select(i); this.pickAgain?.(); }
  /** The friend has chosen, or asks for something that takes both. */
  friendChose(c: Choice | null, asks = false): void {
    if (!c) return; const who = (this.me ? 0 : 1) as Who, name = NAMES[who], a = this.duo?.choices(who).find((x) => x.id === c.action); if (!a) return; const { enemies } = this.duo;
    this.friendWants = c; const aim = a.needsTarget && enemies.length > 1 ? `, on ${enemies[c.target]?.def.name}` : '';
    this.line.textContent = asks || JOINT.includes(a.id) ? `${name} asks for ${a.label}${aim}. Choose it too, and you do it together.` : `${name}: ${a.label}${aim}`;
    [...this.actions.children].forEach((b) => b.classList.toggle('asked', JOINT.includes(c.action) && (b as HTMLElement).dataset.action === c.action));
  }
  chosen(): void { this.keys = []; this.pickAgain = null; this.actions.classList.add('waiting'); this.line.textContent = ''; }
  override end(): void { this.pickAgain = null; super.end(); this.line.textContent = ''; }
}
