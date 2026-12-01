# Nova-Pull

Jeu incrémental d'ouverture de boosters cosmiques en **Pixel Art 16-bit**, avec séquence d'ouverture tactile inspirée de *JCC Pokémon Pocket*, audio 8-bit synthétisé via Web Audio API, système de découverte secrète (Brouillard de Guerre) et arbre d'Ascension.

## Contenu du dépôt

- **`astral-pull/`** : Application complète et jouable (Vite + JS modulaire, 84 cartes uniques, 6 paliers de boosters, raretés secrètes *Mythique* et *Transcendante*, sauvegarde `localStorage` + export/import JSON).
  ```bash
  cd astral-pull
  npm install
  npm run dev
  ```
- **`astral-pull-ts/`** : Architecture modulaire React + TypeScript + Vite (Étape 0 : contrats stricts dans `src/types/game.ts`, moteur pur dans `src/engine/`, règles multi-agents dans `.antigravity/rules.md`).
  ```bash
  cd astral-pull-ts
  npm install
  npm run build
  ```
