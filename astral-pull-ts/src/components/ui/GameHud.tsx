import { useGameStore } from '../../store/gameState';

/**
 * Futur composant HUD (Éclats, boutique de boosters, arbre de prestige, automatisation).
 */
export function GameHud() {
  const { state, shardsPerSecond, pendingAscensionPoints } = useGameStore();

  return (
    <header className="pixel-box" style={{ padding: 16 }}>
      <h1>Astral Pull — Architecture Étape 0</h1>
      <p>
        Éclats : {state.shards} | Prod/s : {shardsPerSecond} | Ascension : +{pendingAscensionPoints} PP
      </p>
    </header>
  );
}
