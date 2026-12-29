/** Entry point of twins.html, the ten chapters for two players. The one-player game starts in src/main.ts. */
import '@fontsource/cinzel/600.css';
import '@fontsource/cinzel/700.css';
import '@fontsource/eb-garamond/400.css';
import '@fontsource/eb-garamond/400-italic.css';
import '@fontsource/eb-garamond/600.css';
import '../../ui/style.css';
import '../coop.css';
import './twin.css';
import { CHAPTERS } from '../../data/chapters';
import { loadPeople } from '../../player/People';
import { el } from '../../ui/dom';
import { gateOf } from './Together';
import { pact, wire } from './link';
import { TwinGame } from './TwinGame';

const canvas = document.getElementById('game') as HTMLCanvasElement, layer = document.getElementById('ui')!, loading = el('div', { class: 'loading' }, 'Raising Harrowmere');
document.body.append(loading);
requestAnimationFrame(() => setTimeout(async () => {
  try {
    await loadPeople(); const game = new TwinGame(canvas, layer), debug = new URLSearchParams(location.search).has('debug'); if (debug) Object.assign(window, { game, wire, pact, gateOf, interactions: Object.values(CHAPTERS).flatMap((c) => c.interactions) });
    game.update(0.016); if (!debug) await Promise.race([game.scene.whenReadyAsync(), new Promise((r) => setTimeout(r, 6000))]);
    game.start(); loading.remove();
  } catch (error) { console.error(error); loading.textContent = 'The game could not start. It needs a browser with WebGL 2, such as a current version of Chrome.'; }
}, 30));
