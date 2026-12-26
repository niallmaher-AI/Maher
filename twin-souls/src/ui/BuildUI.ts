/** The bar shown while building: what can be built, what it costs, and what is wrong with the chosen spot. */
import type { Game } from '../game/Game';
import type { BuildTool } from '../building/BuildManager';
import { BUILDABLES, type MaterialId } from '../data/buildables';
import { el, keycap } from './dom';

/** Simple line drawings, on a 24 by 24 grid. */
const ICONS: Record<BuildTool, string> = {
  floor: 'M2 14l10-5 10 5-10 5zM7 11.5l10 5M12 9l-10 5', wall: 'M4 4h16v16H4zM4 20L20 4M9.3 4v16M14.7 4v16', stone_wall: 'M3 5h18v14H3zM3 9.7h18M3 14.4h18M9 5v4.7M15 9.7v4.7M9 14.4V19M15 5v0',
  doorway: 'M4 4h16v16h-4V9H8v11H4z', window: 'M4 4h16v16H4zM8.5 8.5h7v7h-7zM12 8.5v7', stairs: 'M3 20h4.5v-4H12v-4h4.5V8H21v12z', roof: 'M2 17L12 6l10 11M5.5 17L12 10l6.5 7',
  fence: 'M5 6v14M12 6v14M19 6v14M2 10h20M2 15h20', campfire: 'M12 4c4 4 5 6 5 8.5a5 5 0 0 1-10 0C7 10 9 8.5 12 4zM4 20l16-3M4 17l16 3', remove: 'M5 5l14 14M19 5L5 19',
};
function icon(tool: BuildTool): SVGElement {
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); path.setAttribute('d', ICONS[tool]); svg.append(path); return svg;
}
const price = (cost: Partial<Record<MaterialId, number>>) => Object.entries(cost).map(([id, n]) => `${n} ${id}`).join(', ');

export class BuildUI {
  private readonly root = el('div', { class: 'build' });
  private readonly stock = el('p', { class: 'stock' });
  private readonly status = el('p', { class: 'build-status' });
  private readonly slots = new Map<BuildTool, HTMLButtonElement>();
  private shown = '';

  constructor(private readonly game: Game, layer: HTMLElement) {
    const bar = el('div', { class: 'slots' });
    [...BUILDABLES.map((b) => ({ tool: b.id as BuildTool, name: b.name, cost: price(b.cost) })), { tool: 'remove' as const, name: 'Take down', cost: 'returns all' }].forEach((s, i) => {
      const button = el('button', { class: 'slot', onclick: () => game.build.choose(s.tool) }, el('kbd', { text: String((i + 1) % 10) }), icon(s.tool), el('span', { text: s.name }), el('small', { text: s.cost }));
      // The button must not keep the keyboard, or Space would press it instead of jumping.
      button.tabIndex = -1; button.addEventListener('mousedown', (e) => e.preventDefault()); this.slots.set(s.tool, button); bar.append(button);
    });
    this.root.append(this.status, bar, el('div', { class: 'build-help' }, this.stock, el('span', {}, el('kbd', { text: 'Click' }), 'or ', keycap('interact'), 'Use'), el('span', {}, keycap('buildTurn'), 'Turn'), el('span', {}, keycap('build'), 'Finish')));
    layer.append(this.root);
  }

  update(): void {
    const { build, inventory, state } = this.game, on = build.active && state.mode === 'explore', timber = inventory.count('timber'), stone = inventory.count('stone');
    const now = `${on} ${build.tool} ${build.problem} ${timber} ${stone}`; if (now === this.shown) return;
    this.shown = now; this.root.classList.toggle('on', on); this.root.parentElement!.classList.toggle('building', on); if (!on) return;
    for (const [tool, b] of this.slots) b.classList.toggle('sel', tool === build.tool);
    for (const d of BUILDABLES) this.slots.get(d.id)!.classList.toggle('poor', !!build.shortage(d));
    this.stock.textContent = `Timber ${timber}   Stone ${stone}`;
    this.status.textContent = build.problem ?? ''; this.status.classList.toggle('on', !!build.problem);
  }
}
