import { useGameStore } from '../../store/gameState';

/**
 * Futur composant de la scène d'ouverture tactile (découpe, tranche, retournement, anticipation).
 */
export function PackOpeningStage() {
  const { actions } = useGameStore();

  return (
    <section className="pixel-box" style={{ padding: 16 }}>
      <h2>Scène d’Ouverture (Stub)</h2>
      <button onClick={() => actions.buyAndOpenBooster('standard')}>
        Tester tirage Standard
      </button>
    </section>
  );
}
