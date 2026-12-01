# Règles d'Architecture & Contrats Multi-Agents

Ces règles s'appliquent obligatoirement à tout agent intervenant sur le projet :

## 1. Cloisonnement strict des fichiers
- **Agents UI & Scène d'ouverture** (`src/components/ui/`, `src/components/album/`, `src/components/pack/`, `src/styles/`) :
  - **Interdiction formelle** de modifier les fichiers de `src/engine/` et `src/config/balance.ts`.
  - Toute interaction avec la logique métier doit passer exclusivement par les actions et sélecteurs exposés dans `src/store/gameState.ts`.
- **Agent Moteur & Équilibrage** (`src/engine/`, `src/config/balance.ts`, `src/data/cards.ts`) :
  - **Interdiction formelle** de modifier les composants React (`src/components/`) ou les styles (`src/styles/`).
  - Le moteur (`src/engine/`) doit rester **100 % pur** sans aucune dépendance à React (`react`, `react-dom`).

## 2. Contrat unique (`src/types/game.ts`)
- `src/types/game.ts` est la **source de vérité unique** du projet.
- Toute modification d'interface ou de signature dans `src/types/game.ts` doit être validée explicitement et ne jamais casser les signatures existantes consommées par `src/store/gameState.ts`.

## 3. Direction Artistique Pixel Art
- Style **Pixel Art rétro-moderne strict** :
  - `image-rendering: pixelated;` obligatoire sur tous les sprites, icônes, SVG et canvas.
  - Bordures franches (`border-radius: 0`), cadres façon RPG / cartouches avec ombres dures décalées (`box-shadow: 4px 4px 0 #000`).
  - **Aucun** dégradé CSS lisse moderne ni ombre portée floue.
  - Typographie monospace / pixel uniquement (`Press Start 2P`, `Silkscreen`, `VT323`).
