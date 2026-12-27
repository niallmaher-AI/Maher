/** Entry point of coop.html, the game for two. The one-player game starts in src/main.ts and shares none of this. */
import '@fontsource/cinzel/600.css';
import '@fontsource/cinzel/700.css';
import '@fontsource/eb-garamond/400.css';
import '@fontsource/eb-garamond/400-italic.css';
import '@fontsource/eb-garamond/600.css';
import '../ui/style.css';
import './coop.css';
import { loadPeople } from '../player/People';
import { el } from '../ui/dom';
import { CoopGame } from './CoopGame';
import { needed } from './rules/Signs';

const canvas = document.getElementById('game') as HTMLCanvasElement, layer = document.getElementById('ui')!, loading = el('div', { class: 'loading' }, 'Raising Beacon Hill');
document.body.append(loading);
requestAnimationFrame(() => setTimeout(async () => {
  try {
    await loadPeople(); const game = new CoopGame(canvas, layer), debug = new URLSearchParams(location.search).has('debug'); if (debug) Object.assign(window, { game, needed });
    game.update(0.016); if (!debug) await Promise.race([game.scene.whenReadyAsync(), new Promise((r) => setTimeout(r, 6000))]);
    game.start(); loading.remove();
  } catch (error) { console.error(error); loading.textContent = 'The game could not start. It needs a browser with WebGL 2, such as a current version of Chrome.'; }
}, 30));
