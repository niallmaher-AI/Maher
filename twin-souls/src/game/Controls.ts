/**
 * Which key does what. The rest of the game asks about an ACTION ("is sprint held?") and never about a key, so the player
 * can change any key without another file knowing. Choices are kept in the browser, separately from the saved game.
 */
export type Action = 'forward' | 'back' | 'left' | 'right' | 'sprint' | 'sprintToggle' | 'jump' | 'interact' | 'dash' | 'inventory' | 'map' | 'target' | 'talkBack' | 'talkSkip' | 'build' | 'buildTurn' | 'buildPage' | 'listen' | 'note' | 'sneak';
interface Binding { code: string; label: string }

export const ACTIONS: { id: Action; name: string; code: string; label: string; /** Added after players could already change keys. */ late?: true }[] = [
  { id: 'forward', name: 'Move forward', code: 'KeyW', label: 'W' },
  { id: 'back', name: 'Move back', code: 'KeyS', label: 'S' },
  { id: 'left', name: 'Move left', code: 'KeyA', label: 'A' },
  { id: 'right', name: 'Move right', code: 'KeyD', label: 'D' },
  { id: 'sprintToggle', name: 'Sprint on or off', code: 'KeyR', label: 'R' },
  { id: 'sprint', name: 'Sprint while held', code: 'Shift', label: 'Shift' },
  { id: 'jump', name: 'Jump. In a fight: time a hit or block', code: 'Space', label: 'Space' },
  { id: 'interact', name: 'Interact, continue', code: 'KeyE', label: 'E' },
  { id: 'dash', name: 'Dash, once Umbra allows it', code: 'KeyQ', label: 'Q' },
  { id: 'inventory', name: 'Inventory', code: 'KeyI', label: 'I' },
  { id: 'map', name: 'Map', code: 'KeyM', label: 'M' },
  { id: 'target', name: 'Change target in a fight', code: 'Tab', label: 'Tab' },
  { id: 'talkBack', name: 'Conversation: read the last line again', code: 'Backspace', label: 'Backspace' },
  { id: 'talkSkip', name: 'Conversation or scene: skip', code: 'KeyX', label: 'X' },
  { id: 'build', name: 'Start or finish building', code: 'KeyB', label: 'B', late: true },
  { id: 'buildTurn', name: 'Building: turn the piece', code: 'KeyT', label: 'T', late: true },
  { id: 'buildPage', name: 'Building: show other pieces', code: 'KeyG', label: 'G', late: true },
  { id: 'listen', name: 'Listen to the swords: they pull towards the objective', code: 'KeyF', label: 'F', late: true },
  { id: 'sneak', name: 'Sneak, or stand up again', code: 'KeyC', label: 'C', late: true },
  { id: 'note', name: 'Write a note about a bug or an idea', code: 'KeyN', label: 'N', late: true },
];
/** The arrow keys also move Kael, unless the player gives them another job. */
const ARROWS: Record<string, Action> = { ArrowUp: 'forward', ArrowDown: 'back', ArrowLeft: 'left', ArrowRight: 'right' };
const LABELS: Record<string, string> = { Space: 'Space', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', Mouse1: 'Middle mouse', Mouse2: 'Right mouse' };
const STORAGE = 'twin-souls.controls';

/** Left and right Shift count as the same key. */
export const normalCode = (code: string): string => (code === 'ShiftLeft' || code === 'ShiftRight' ? 'Shift' : code);

/** The makers print different names on the same buttons. */
export type PadFamily = 'xbox' | 'playstation' | 'nintendo';
/** The browser gives a controller's name and its maker's number. */
export const padFamily = (id: string): PadFamily => (/054c|dualse|dualsh|playstation/i.test(id) ? 'playstation' : /057e|nintendo|pro controller|joy-con/i.test(id) ? 'nintendo' : 'xbox');
/** What each action is called on a controller. The buttons themselves are read in Gamepad.ts, and cannot be changed yet. */
const PAD: Record<PadFamily, { a: string; b: string; x: string; y: string; l: string; r: string; l2: string; r2: string; view: string; start: string }> = {
  xbox: { a: 'A', b: 'B', x: 'X', y: 'Y', l: 'LB', r: 'RB', l2: 'LT', r2: 'RT', view: 'View', start: 'Menu' },
  playstation: { a: 'Cross', b: 'Circle', x: 'Square', y: 'Triangle', l: 'L1', r: 'R1', l2: 'L2', r2: 'R2', view: 'Create', start: 'Options' },
  nintendo: { a: 'B', b: 'A', x: 'Y', y: 'X', l: 'L', r: 'R', l2: 'ZL', r2: 'ZR', view: '-', start: '+' },
};
const ON_PAD: Record<Action, keyof (typeof PAD)['xbox'] | { text: string }> = {
  forward: { text: 'Left stick' }, back: { text: 'Left stick' }, left: { text: 'Left stick' }, right: { text: 'Left stick' }, sprint: { text: 'Press left stick' }, sprintToggle: { text: 'Press left stick' },
  jump: 'a', dash: 'b', interact: 'x', listen: 'y', target: 'r', inventory: { text: 'Pad up' }, build: { text: 'Pad down' }, map: 'view', talkBack: 'b', talkSkip: 'y', buildTurn: 'r2', buildPage: 'l2', note: { text: 'Pause menu' }, sneak: { text: 'Press right stick' },
};

export class Controls {
  private bindings = {} as Record<Action, Binding>;
  /** The kind of controller in use, or null while the player uses the keyboard and mouse. */
  pad: PadFamily | null = null;
  /** Called after any change, so that keys shown on screen can be redrawn. */
  onChange: () => void = () => {};

  constructor() {
    this.setDefaults();
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE) ?? '{}') as Record<string, Partial<Binding> | undefined>;
      const next = { ...this.bindings };
      for (const a of ACTIONS) { const b = saved[a.id]; if (typeof b?.code === 'string' && typeof b.label === 'string' && !this.refusal(b.code)) next[a.id] = { code: b.code, label: b.label.slice(0, 14) }; }
      // The player may have chosen a key before a later version of the game gave it a job. The new action then takes a free one.
      for (const a of ACTIONS) if (a.late && !saved[a.id] && ACTIONS.some((o) => saved[o.id] && next[o.id].code === next[a.id].code)) {
        const free = [...'BTGCVZYUOPKLJHN'].find((l) => !Object.values(next).some((b) => b.code === `Key${l}`)); if (free) next[a.id] = { code: `Key${free}`, label: free };
      }
      // Ignore a damaged record in which two actions share a key.
      if (new Set(Object.values(next).map((b) => b.code)).size === ACTIONS.length) this.bindings = next;
    } catch { /* nothing stored, or storage is blocked: use the defaults */ }
  }
  private setDefaults(): void { for (const a of ACTIONS) this.bindings[a.id] = { code: a.code, label: a.label }; }

  usePad(family: PadFamily | null): void { this.pad = family; this.onChange(); }
  /** What to show the player for an action: a key, or a button while a controller is in use. */
  label(action: Action): string { return this.pad ? this.padLabel(action, this.pad) : this.keyLabel(action); }
  keyLabel(action: Action): string { return this.bindings[action].label; }
  padLabel(action: Action | 'start', family: PadFamily = this.pad ?? 'xbox'): string { const on = action === 'start' ? 'start' : ON_PAD[action]; return typeof on === 'string' ? PAD[family][on] : on.text; }
  /** The key itself, in the browser's words. */
  code(action: Action): string { return this.bindings[action].code; }
  /** Does this key perform this action? */
  matches(action: Action, code: string): boolean {
    const c = normalCode(code);
    return this.bindings[action].code === c || (ARROWS[c] === action && !this.owner(c));
  }
  /** Is this key used for anything? */
  used(code: string): boolean { return !!this.owner(normalCode(code)) || code in ARROWS; }
  private owner(code: string): Action | undefined { return ACTIONS.find((a) => this.bindings[a.id].code === code)?.id; }

  /** Why a key cannot be chosen, or null if it can. */
  refusal(code: string): string | null {
    if (code === 'Escape') return 'Esc always pauses the game.';
    if (/^(Digit|Numpad)\d$/.test(code)) return 'The number keys choose answers and attacks.';
    if (code === 'Enter' || code === 'NumpadEnter') return 'Enter always confirms.';
    if (/^(Control|Meta|Alt|F\d|OS|CapsLock|Fn)/.test(code) || !code) return 'The browser or the computer uses that key.';
    return null;
  }
  /** Gives an action a new key. If another action had that key, the two swap, so nothing is ever left without one. */
  assign(action: Action, rawCode: string, key = ''): { ok: boolean; message: string } {
    const code = normalCode(rawCode), refused = this.refusal(code); if (refused) return { ok: false, message: `${refused} Choose another.` };
    const name = (id: Action) => ACTIONS.find((a) => a.id === id)!.name;
    const label = LABELS[code] ?? (key.length === 1 && key.trim() ? key.toUpperCase() : code.replace(/^Key/, '').replace(/([a-z])([A-Z])/g, '$1 $2'));
    const other = this.owner(code), old = this.bindings[action];
    this.bindings[action] = { code, label };
    if (other && other !== action) this.bindings[other] = old;
    this.store();
    return { ok: true, message: other && other !== action ? `${label} was in use, so the two swapped. "${name(other)}" is now ${old.label}.` : `"${name(action)}" is now ${label}.` };
  }
  reset(): void { this.setDefaults(); this.store(); }
  private store(): void { try { localStorage.setItem(STORAGE, JSON.stringify(this.bindings)); } catch { /* kept until the page closes */ } this.onChange(); }

  /** Other words that can stand in a sentence, such as the name that the player gave the cat. */
  readonly words: Record<string, string> = { cat: 'the cat' };
  /** Replaces {inventory}, {dash} and so on in a sentence with the player's own key, and {cat} with the cat's name. */
  fill(text: string): string { return text.replace(/\{(\w+)\}/g, (whole, id) => (id in this.bindings ? this.label(id as Action) : Object.hasOwn(this.words, id) ? this.words[id] : whole)); }
}
/** There is one keyboard, so there is one of these. */
export const controls = new Controls();
