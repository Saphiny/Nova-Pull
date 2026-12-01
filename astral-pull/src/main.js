import './styles.css';
import { GameEngine } from './gameEngine.js';
import { GameUI } from './ui.js';

const engine = new GameEngine();
const ui = new GameUI(engine);

engine.start();

window.addEventListener('beforeunload', () => {
  engine.save();
});

// Expose uniquement pour le débogage si nécessaire
window.__ASTRAL_PULL__ = { engine, ui };
