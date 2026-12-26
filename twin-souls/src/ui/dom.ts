import { controls, type Action } from '../game/Controls';

/** One small helper instead of a UI framework: el('button', { class: 'x', text: 'Hello' }, child, child). */
export interface Props { class?: string; text?: string; title?: string; id?: string; disabled?: boolean; onclick?: () => void; aria?: string }
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (props.class) e.className = props.class;
  if (props.id) e.id = props.id;
  if (props.text !== undefined) e.textContent = props.text;
  if (props.title) e.title = props.title;
  if (props.aria) e.setAttribute('aria-label', props.aria);
  if (props.disabled) (e as unknown as HTMLButtonElement).disabled = true;
  if (props.onclick) e.addEventListener('click', props.onclick);
  e.append(...children);
  return e;
}
/** A drawn key that always shows the player's current choice for an action. */
export function keycap(action: Action): HTMLElement { const k = el('kbd', { text: controls.label(action) }); k.dataset.key = action; return k; }
controls.onChange = () => document.querySelectorAll<HTMLElement>('kbd[data-key]').forEach((k) => { k.textContent = controls.label(k.dataset.key as Action); });

/** A labelled bar. set(value, max) updates it. */
export function bar(kind: string, label: string): { root: HTMLElement; set: (value: number, max: number) => void } {
  const fill = el('i'), ghost = el('b'), number = el('span', { class: 'num' }), name = el('span', { class: 'bar-name', text: label });
  const root = el('div', { class: `bar ${kind}` }, el('div', { class: 'bar-head' }, name, number), el('div', { class: 'track' }, ghost, fill));
  return { root, set: (value, max) => {
    const w = `${Math.max(0, Math.min(100, value / max * 100))}%`; fill.style.width = w; ghost.style.width = w; number.textContent = `${Math.round(value)} / ${Math.round(max)}`;
  } };
}
