/** Inventory, equipment, character attributes and the record of decisions. Opened with the inventory key. */
import type { Game } from '../game/Game';
import { controls } from '../game/Controls';
import type { Attribute } from '../game/GameState';
import { ABILITIES } from '../data/abilities';
import { ITEMS, type EquipSlot, type ItemDef } from '../data/items';
import { ATTRIBUTE_INFO } from '../player/PlayerStats';
import { el, keycap } from './dom';

const SLOTS: Record<EquipSlot, string> = { mainHand: 'Right hand', offHand: 'Left hand', armour: 'Armour', cloak: 'Cloak', trinket: 'Trinket', solaraFitting: 'Solara\'s hilt', umbraFitting: 'Umbra\'s hilt' };

export class InventoryUI {
  private readonly root = el('div', { class: 'panel inventory' });
  private selected = 'steel_sword';
  constructor(private readonly game: Game, layer: HTMLElement) { layer.append(this.root); }
  get isOpen(): boolean { return this.root.classList.contains('on'); }
  open(): void { this.root.classList.add('on'); this.draw(); }
  close(): void { this.root.classList.remove('on'); }

  /** Shows the present state, if the inventory is open. */
  refresh(): void { if (this.isOpen) this.draw(); }
  private draw(): void {
    const { inventory, stats, energy, state, souls } = this.game, items = inventory.entries();
    if (!inventory.has(this.selected)) this.selected = items[0]?.item.id ?? '';
    const list = el('div', { class: 'items' }, ...items.map(({ item, quantity }) => el('button', { class: item.id === this.selected ? 'sel' : '', onclick: () => { this.selected = item.id; this.draw(); } },
      el('span', { text: item.name }), ...(inventory.equippedCount(item.id) ? [el('em', { text: 'worn' })] : []), el('b', { text: `×${quantity}` }))));
    const equip = el('dl', { class: 'equip' }, ...(Object.keys(SLOTS) as EquipSlot[]).flatMap((s) => { const id = inventory.equipment[s]; return [el('dt', { text: SLOTS[s] }), el('dd', { text: id ? ITEMS[id].name : 'Empty', class: id ? '' : 'empty' })]; }));
    const attributes = el('div', { class: 'attrs' }, ...(Object.keys(ATTRIBUTE_INFO) as Attribute[]).map((a) => el('div', {}, el('span', { text: ATTRIBUTE_INFO[a].name }), el('b', { text: String(stats.attributes[a]) }), el('small', { text: ATTRIBUTE_INFO[a].effect }),
      ...(stats.attributePoints ? [el('button', { text: '+', aria: `Raise ${ATTRIBUTE_INFO[a].name}`, onclick: () => { this.game.manage('raise', a); this.draw(); } })] : []))));
    const abilities = el('ul', { class: 'skills' }, ...Object.values(ABILITIES).filter((a) => a.tier !== 'whisper').map((a) => { const has = souls.isUnlocked(a.id); return el('li', { class: `${has ? a.sword : 'locked'}`, title: a.description }, el('span', { text: a.name }), el('em', { text: has ? `${a.cost} energy` : 'Locked' })); }));
    const decisions = state.data.decisions, side = this.game.quests.sideStories();
    this.root.replaceChildren(el('div', { class: 'sheet' },
      el('header', {}, el('h1', { text: 'Inventory' }), el('span', { class: 'gold', text: `${inventory.gold} gold` }), el('button', { class: 'close', onclick: () => this.game.togglePanel('inventory') }, keycap('inventory'), 'Close')),
      el('section', { class: 'bag' }, el('h2', { text: 'Carried' }), list, this.details(ITEMS[this.selected])),
      el('section', {}, el('h2', { text: 'Equipped' }), equip, el('h2', { text: `${this.game.heroName}, level ${stats.level}` }),
        el('p', { class: 'line', text: `Health ${stats.health} / ${stats.maxHealth}. Spirit Energy ${Math.round(energy.current)} / ${energy.max}. Attack ${stats.attack}. Armour ${stats.armour}. Experience ${stats.xp} / ${stats.xpNeeded}.` }),
        ...(stats.attributePoints ? [el('p', { class: 'points', text: `${stats.attributePoints} attribute ${stats.attributePoints === 1 ? 'point' : 'points'} to spend` })] : []), attributes),
      el('section', {}, el('h2', { text: 'The Twin Souls' }), abilities, ...(side.length ? [el('h2', { text: 'Side stories' }), el('ul', { class: 'deeds side' }, ...side.map((q) => el('li', { class: q.done ? 'done' : '' }, el('b', { text: q.title }), q.text)))] : []), el('h2', { text: 'What you have done' }), decisions.length ? el('ul', { class: 'deeds' }, ...decisions.map((d) => el('li', { text: d.text }))) : el('p', { class: 'line', text: 'Nothing yet that anyone will remember.' }))));
  }

  private details(item: ItemDef | undefined): HTMLElement {
    if (!item) return el('div', { class: 'details' });
    const { inventory, stats } = this.game, buttons: HTMLElement[] = [];
    if (item.slots) {
      const worn = (Object.keys(inventory.equipment) as EquipSlot[]).filter((s) => inventory.equipment[s] === item.id);
      const act = (what: 'equip' | 'unequip', id: string) => () => { this.game.manage(what, id); this.draw(); };
      if (inventory.equippedCount(item.id) < Math.min(inventory.count(item.id), item.slots.length)) buttons.push(el('button', { text: 'Equip', onclick: act('equip', item.id) }));
      if (worn.length) buttons.push(el('button', { text: 'Take off', onclick: act('unequip', worn[worn.length - 1]) }));
    }
    if (item.heal) buttons.push(el('button', { text: stats.health >= stats.maxHealth ? 'Already at full health' : 'Use', disabled: stats.health >= stats.maxHealth, onclick: () => { this.game.manage('use', item.id); this.draw(); } }));
    if (item.body) buttons.push(el('button', { text: 'Read', onclick: () => this.game.readFromInventory(item.name, item.body!) }));
    return el('div', { class: 'details' }, el('h3', { text: item.name }), el('p', { text: controls.fill(item.description) }), el('div', { class: 'row' }, ...buttons));
  }
}
