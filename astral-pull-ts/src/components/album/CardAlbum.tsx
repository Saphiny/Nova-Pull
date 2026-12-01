import { useGameStore } from '../../store/gameState';

/**
 * Futur composant Album / Galerie de cartes.
 */
export function CardAlbum() {
  const { state } = useGameStore();
  const discoveredCount = Object.values(state.collection).filter((c) => c.discovered).length;

  return (
    <section className="pixel-box" style={{ padding: 16 }}>
      <h2>Album (Stub)</h2>
      <p>Cartes découvertes : {discoveredCount}</p>
    </section>
  );
}
