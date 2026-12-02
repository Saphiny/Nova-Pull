import { BOOSTER_CONFIGS, ECONOMY_CONSTANTS, STAR_METADATA } from '../../config/balance';
import { RARITY_METADATA, type CardCollectionEntry, type CardDefinition } from '../../types/game';
import { formatNumber } from '../ui/HeaderHud';
import { PixelCardArtwork } from './CardTile';

interface CardDetailModalProps {
  card: CardDefinition;
  entry?: CardCollectionEntry;
  onClose: () => void;
}

export function CardDetailModal({ card, entry, onClose }: CardDetailModalProps) {
  const rarityMeta = RARITY_METADATA[card.rarity];
  const tierName = BOOSTER_CONFIGS[card.boosterTier]?.name ?? card.boosterTier;
  const count = entry?.count ?? 0;
  const starMeta = entry?.stars ? STAR_METADATA[entry.stars] : null;
  const unitBaseRate = card.baseShardValue * ECONOMY_CONSTANTS.PASSIVE_PRODUCTION_RATE;
  const effectiveBase =
    count > 0
      ? unitBaseRate *
        Math.pow(1 + ECONOMY_CONSTANTS.DUPLICATE_BONUS_PER_LEVEL, count - 1) *
        (starMeta ? starMeta.multiplier : 1)
      : 0;
  const capPct = Math.min(100, Math.round((count / card.duplicateCap) * 100));

  return (
    <div className="pixel-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="pixel-box pixel-modal"
        style={{ maxWidth: 460, display: 'flex', flexDirection: 'column', gap: 14 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <span className="pixel-badge" style={{ color: rarityMeta.color }}>
            {rarityMeta.label}
          </span>
          <button type="button" className="pixel-btn pixel-btn-sm" onClick={onClose}>
            ✕ Fermer
          </button>
        </div>

        <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          <div
            className="pixel-inset"
            style={{ padding: 10, borderColor: rarityMeta.color, flexShrink: 0 }}
          >
            <PixelCardArtwork card={card} discovered={true} size={112} />
          </div>
          <div style={{ flex: 1, minWidth: 180, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <h3 style={{ fontSize: 14, color: rarityMeta.color }}>{card.name}</h3>
            <div style={{ fontSize: 12, color: 'var(--px-text-secondary)' }}>
              Origine : {tierName}
            </div>
            <p style={{ margin: 0, fontSize: 12, color: 'var(--px-text-primary)', fontStyle: 'italic' }}>
              “{card.flavorText}”
            </p>
          </div>
        </div>

        <div className="pixel-inset" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
            <span style={{ color: 'var(--px-text-secondary)' }}>Exemplaires conservés</span>
            <span style={{ fontWeight: 700 }}>
              {count} / {card.duplicateCap}
            </span>
          </div>
          <div className="pixel-progress-track">
            <div
              className="pixel-progress-fill"
              style={{
                width: `${capPct}%`,
                backgroundColor: count >= card.duplicateCap ? 'var(--px-accent-gold)' : rarityMeta.color,
              }}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
            <span style={{ color: 'var(--px-text-secondary)' }}>Valeur de base</span>
            <span>+{formatNumber(unitBaseRate)} ◆/s</span>
          </div>
          {starMeta && (
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
              <span style={{ color: 'var(--px-text-secondary)' }}>Rang Stellaire</span>
              <span style={{ color: starMeta.color, fontWeight: 700 }}>
                {'★'.repeat(starMeta.rank)} ({starMeta.label} · ×{starMeta.multiplier})
              </span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
            <span style={{ color: 'var(--px-text-secondary)' }}>Production carte (avec doublons)</span>
            <span style={{ color: 'var(--px-accent-green)', fontWeight: 700 }}>
              +{formatNumber(effectiveBase)} ◆/s
            </span>
          </div>
        </div>

        {entry?.firstDiscoveredAt && (
          <div style={{ fontSize: 11, color: 'var(--px-text-muted)', textAlign: 'right' }}>
            Découverte le {new Date(entry.firstDiscoveredAt).toLocaleDateString('fr-FR')}
          </div>
        )}
      </div>
    </div>
  );
}
