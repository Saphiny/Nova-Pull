import { useMemo, useState } from 'react';
import { BOOSTER_CONFIGS } from '../../config/balance';
import { CARD_CATALOG } from '../../data/cards';
import { isBoosterVisible } from '../../engine/boosterEngine';
import { useGameStore } from '../../store/gameState';
import { RARITY_METADATA, type BoosterTierId, type CardDefinition, type CardRarity } from '../../types/game';
import { CardDetailModal } from './CardDetailModal';
import { CardTile } from './CardTile';

type DiscoveryFilter = 'all' | 'discovered' | 'missing' | 'favorites';
type SortBy = 'rarity' | 'production' | 'duplicates';

export function CardAlbum() {
  const { state } = useGameStore();
  const [tierFilter, setTierFilter] = useState<BoosterTierId | 'all'>('all');
  const [rarityFilter, setRarityFilter] = useState<CardRarity | 'all'>('all');
  const [discoveryFilter, setDiscoveryFilter] = useState<DiscoveryFilter>('all');
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const [sortBy, setSortBy] = useState<SortBy>('rarity');
  const [selectedCard, setSelectedCard] = useState<CardDefinition | null>(null);

  // Raretés autorisées à l'affichage (Épique+ masquées tant qu'aucune carte n'a été découverte)
  const visibleRarities = useMemo(() => {
    return (Object.values(RARITY_METADATA) as (typeof RARITY_METADATA)[CardRarity][])
      .filter((meta) => !meta.isSecret || state.discoveredRarities.includes(meta.id))
      .sort((a, b) => a.order - b.order);
  }, [state.discoveredRarities]);

  const effectiveRarityFilter: CardRarity | 'all' =
    rarityFilter === 'all' || visibleRarities.some((r) => r.id === rarityFilter)
      ? rarityFilter
      : 'all';

  // Paliers visibles dans le filtre (n'expose pas Diamant/Astral/Divin avant déblocage)
  const visibleTiers = useMemo(() => {
    return Object.values(BOOSTER_CONFIGS)
      .filter((cfg) => isBoosterVisible(state, cfg.id))
      .sort((a, b) => a.tierIndex - b.tierIndex);
  }, [state]);

  // Cartes visibles dans l'album (exclut les cartes de rareté secrète non découverte, et les paliers cachés non découverts)
  const visibleCatalogCards = useMemo(() => {
    return CARD_CATALOG.filter((card) => {
      const meta = RARITY_METADATA[card.rarity];
      if (meta.isSecret && !state.discoveredRarities.includes(card.rarity)) {
        return false;
      }
      const entry = state.collection[card.id];
      const tierVisible = isBoosterVisible(state, card.boosterTier);
      return tierVisible || Boolean(entry?.discovered);
    });
  }, [state]);

  const discoveredVisibleCount = useMemo(() => {
    return visibleCatalogCards.filter((c) => state.collection[c.id]?.discovered).length;
  }, [visibleCatalogCards, state.collection]);

  // Complétion par palier visible (sans jamais inclure de cartes secrètes non découvertes)
  const tierCompletion = useMemo(() => {
    return visibleTiers.map((cfg) => {
      const cardsInTier = visibleCatalogCards.filter((c) => c.boosterTier === cfg.id);
      const found = cardsInTier.filter((c) => state.collection[c.id]?.discovered).length;
      return { cfg, found, total: cardsInTier.length };
    });
  }, [visibleTiers, visibleCatalogCards, state.collection]);

  const filteredAndSortedCards = useMemo(() => {
    const filtered = visibleCatalogCards.filter((card) => {
      if (tierFilter !== 'all' && card.boosterTier !== tierFilter) return false;
      if (effectiveRarityFilter !== 'all' && card.rarity !== effectiveRarityFilter) return false;
      const isDisc = Boolean(state.collection[card.id]?.discovered);
      if (discoveryFilter === 'discovered' && !isDisc) return false;
      if (discoveryFilter === 'missing' && isDisc) return false;
      if (discoveryFilter === 'favorites' && !(state.favorites ?? []).includes(card.id)) return false;
      if (query && !card.name.toLowerCase().includes(query)) return false;
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'production') {
        return b.baseShardValue - a.baseShardValue;
      }
      if (sortBy === 'duplicates') {
        const countA = state.collection[a.id]?.count ?? 0;
        const countB = state.collection[b.id]?.count ?? 0;
        return countB - countA;
      }
      const orderDiff = RARITY_METADATA[b.rarity].order - RARITY_METADATA[a.rarity].order;
      if (orderDiff !== 0) return orderDiff;
      return a.name.localeCompare(b.name);
    });
  }, [visibleCatalogCards, tierFilter, effectiveRarityFilter, discoveryFilter, sortBy, state.collection, state.favorites, query]);

  return (
    <section
      className="pixel-box album-section"
      style={{
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        minWidth: 0,
        maxWidth: '100%',
        overflowX: 'hidden',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <h2 style={{ fontSize: 14, color: 'var(--px-accent-primary)' }}>ALBUM COSMIQUE</h2>
        <span className="pixel-badge" style={{ color: 'var(--px-accent-gold)', fontSize: 12 }}>
          Découvertes : {discoveredVisibleCount} / {visibleCatalogCards.length}
        </span>
      </div>

      {/* Barres de complétion par palier visible */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: 8,
        }}
      >
        {tierCompletion.map(({ cfg, found, total }) => {
          const pct = total > 0 ? Math.round((found / total) * 100) : 0;
          const isComplete = total > 0 && found >= total;
          return (
            <div key={cfg.id} className="pixel-inset" style={{ padding: '6px 10px', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, gap: 4 }}>
                <span style={{ color: cfg.accentColor, fontWeight: 700 }}>
                  {cfg.name.replace('Booster ', '')}
                </span>
                <span>
                  {found}/{total}
                  {isComplete && (
                    <span style={{ color: 'var(--px-accent-gold)', marginLeft: 4 }}>★ +25%</span>
                  )}
                </span>
              </div>
              <div className="pixel-progress-track pixel-progress-track-sm">
                <div
                  className="pixel-progress-fill"
                  style={{ width: `${pct}%`, backgroundColor: isComplete ? 'var(--px-accent-gold)' : cfg.accentColor }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Filtres par palier de booster, rareté, statut & tri */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          <span style={{ fontSize: 11, color: 'var(--px-text-secondary)', marginRight: 4 }}>PALIER :</span>
          <button
            type="button"
            className={`pixel-btn pixel-btn-sm ${tierFilter === 'all' ? 'pixel-btn-primary' : ''}`}
            onClick={() => setTierFilter('all')}
          >
            Tous
          </button>
          {visibleTiers.map((cfg) => (
            <button
              key={cfg.id}
              type="button"
              className={`pixel-btn pixel-btn-sm ${tierFilter === cfg.id ? 'pixel-btn-primary' : ''}`}
              style={{ color: tierFilter === cfg.id ? '#ffffff' : cfg.accentColor }}
              onClick={() => setTierFilter(cfg.id)}
            >
              {cfg.name.replace('Booster ', '')}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          <span style={{ fontSize: 11, color: 'var(--px-text-secondary)', marginRight: 4 }}>RARETÉ :</span>
          <button
            type="button"
            className={`pixel-btn pixel-btn-sm ${effectiveRarityFilter === 'all' ? 'pixel-btn-primary' : ''}`}
            onClick={() => setRarityFilter('all')}
          >
            Toutes
          </button>
          {visibleRarities.map((meta) => (
            <button
              key={meta.id}
              type="button"
              className={`pixel-btn pixel-btn-sm ${effectiveRarityFilter === meta.id ? 'pixel-btn-primary' : ''}`}
              style={{ color: effectiveRarityFilter === meta.id ? '#ffffff' : meta.color }}
              onClick={() => setRarityFilter(meta.id)}
            >
              {meta.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--px-text-secondary)', marginRight: 4 }}>STATUT :</span>
            {(
              [
                ['all', 'Toutes'],
                ['discovered', 'Découvertes'],
                ['missing', 'Manquantes'],
                ['favorites', '♥ Favoris'],
              ] as [DiscoveryFilter, string][]
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={`pixel-btn pixel-btn-sm ${discoveryFilter === val ? 'pixel-btn-primary' : ''}`}
                onClick={() => setDiscoveryFilter(val)}
              >
                {label}
              </button>
            ))}
          </div>

          <input
            type="search"
            className="pixel-select"
            style={{ padding: '4px 8px', fontSize: 11, minWidth: 130 }}
            placeholder="Rechercher un nom…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11 }}>
            <span style={{ color: 'var(--px-text-secondary)' }}>TRI :</span>
            <select
              className="pixel-select"
              style={{ padding: '4px 8px', fontSize: 11 }}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
            >
              <option value="rarity">Rareté</option>
              <option value="production">Production ◆/s</option>
              <option value="duplicates">Doublons</option>
            </select>
          </label>
        </div>
      </div>

      {/* Grille de cartes */}
      {filteredAndSortedCards.length === 0 ? (
        <div className="pixel-inset" style={{ padding: 20, textAlign: 'center', color: 'var(--px-text-secondary)' }}>
          Aucune carte ne correspond aux filtres sélectionnés.
        </div>
      ) : (
        <div className="grid-cards">
          {filteredAndSortedCards.map((card) => (
            <CardTile
              key={card.id}
              card={card}
              entry={state.collection[card.id]}
              onSelect={setSelectedCard}
              favorite={(state.favorites ?? []).includes(card.id)}
            />
          ))}
        </div>
      )}

      {selectedCard && (
        <CardDetailModal
          card={selectedCard}
          entry={state.collection[selectedCard.id]}
          onClose={() => setSelectedCard(null)}
        />
      )}
    </section>
  );
}
