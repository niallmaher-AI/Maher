/** Entry point: waits for the fonts, builds the game and starts the loop. */
import '@fontsource/cinzel/600.css';
import '@fontsource/cinzel/700.css';
import '@fontsource/eb-garamond/400.css';
import '@fontsource/eb-garamond/400-italic.css';
import '@fontsource/eb-garamond/600.css';
import './ui/style.css';
import { INTERACTIONS } from './data/interactions';
import { Game } from './game/Game';
import { el } from './ui/dom';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const layer = document.getElementById('ui')!;
const loading = el('div', { class: 'loading' }, 'Rebuilding Harrowmere');
document.body.append(loading);

// Let the browser draw the loading message before the heavy work begins.
requestAnimationFrame(() => setTimeout(async () => {
  try {
    const game = new Game(canvas, layer);
    // Add ?debug to the address to inspect the game from the browser console, as the automated tests do.
    const debug = new URLSearchParams(location.search).has('debug');
    if (debug) Object.assign(window, { game, interactions: INTERACTIONS });
    game.update(0.016);
    if (!debug) await game.scene.whenReadyAsync();
    game.start();
    loading.remove();
  } catch (error) {
    console.error(error);
    loading.textContent = 'The game could not start. It needs a browser with WebGL 2, such as a current version of Chrome, Edge or Firefox.';
  }
}, 30));
