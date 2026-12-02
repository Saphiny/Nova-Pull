import { useGameStore } from '../../store/gameState';
import { useRef, useState } from 'react';
import { BOOSTER_CONFIGS, ECONOMY_CONSTANTS, STAR_METADATA } from '../../config/balance';
import { RARITY_METADATA, type CardCollectionEntry, type CardDefinition } from '../../types/game';
import { CardBackArtworkSvg } from '../pack/PixelArtSprites';
import { formatNumber } from '../ui/HeaderHud';
import { PixelCardArtwork } from './CardTile';

interface CardDetailModalProps {
  card: CardDefinition;
  entry?: CardCollectionEntry;
  onClose: () => void;
}

export function CardDetailModal({ card, entry, onClose }: CardDetailModalProps) {
  const { state, toggleFavorite } = useGameStore();
  const isFavorite = (state.favorites ?? []).includes(card.id);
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

  const [rotY, setRotY] = useState(0);
  const [rotX, setRotX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    startRotY: number;
    startRotX: number;
  } | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startRotY: rotY,
      startRotX: rotX,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setRotY(dragRef.current.startRotY + dx * 0.8);
    setRotX(Math.max(-22, Math.min(22, dragRef.current.startRotX - dy * 0.35)));
  };

  const handlePointerEnd = () => {
    dragRef.current = null;
    setIsDragging(false);
  };

  return (
    <div className="pixel-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="pixel-box pixel-modal"
        style={{
          maxWidth: 460,
          maxHeight: '90vh',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <span className="pixel-badge" style={{ color: rarityMeta.color }}>
            {rarityMeta.label}
          </span>
          <button
            type="button"
            className={`pixel-btn pixel-btn-sm ${isFavorite ? 'pixel-btn-primary' : ''}`}
            onClick={() => toggleFavorite(card.id)}
            aria-pressed={isFavorite}
          >
            {isFavorite ? '♥ Favori' : '♡ Favori'}
          </button>
          <button type="button" className="pixel-btn pixel-btn-sm" onClick={onClose}>
            ✕ Fermer
          </button>
        </div>

        {/* Scène 3D interactive */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            style={{
              perspective: '900px',
              width: 196,
              height: 278,
              cursor: isDragging ? 'grabbing' : 'grab',
              touchAction: 'none',
              userSelect: 'none',
            }}
          >
            <div
              style={{
                width: '100%',
                height: '100%',
                position: 'relative',
                transformStyle: 'preserve-3d',
                transition: isDragging ? 'none' : 'transform 0.28s ease-out',
                transform: `rotateY(${rotY}deg) rotateX(${rotX}deg)`,
              }}
            >
              {/* Épaisseur 3D de la carte (tranches + cœur) */}
              {[-1.5, 0, 1.5].map((z) => (
                <div
                  key={z}
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: 14,
                    background: rarityMeta.color,
                    opacity: 0.75,
                    transform: `translateZ(${z}px)`,
                    pointerEvents: 'none',
                  }}
                />
              ))}
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: 12,
                  width: 6,
                  height: 254,
                  marginLeft: -3,
                  background: `linear-gradient(180deg, ${rarityMeta.color}, #1e293b 50%, ${rarityMeta.color})`,
                  transform: 'rotateY(-90deg) translateZ(98px)',
                  pointerEvents: 'none',
                }}
              />
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: 12,
                  width: 6,
                  height: 254,
                  marginLeft: -3,
                  background: `linear-gradient(180deg, ${rarityMeta.color}, #1e293b 50%, ${rarityMeta.color})`,
                  transform: 'rotateY(90deg) translateZ(98px)',
                  pointerEvents: 'none',
                }}
              />
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: 12,
                  width: 172,
                  height: 6,
                  marginTop: -3,
                  background: `linear-gradient(90deg, ${rarityMeta.color}, #1e293b 50%, ${rarityMeta.color})`,
                  transform: 'rotateX(90deg) translateZ(139px)',
                  pointerEvents: 'none',
                }}
              />
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: 12,
                  width: 172,
                  height: 6,
                  marginTop: -3,
                  background: `linear-gradient(90deg, ${rarityMeta.color}, #1e293b 50%, ${rarityMeta.color})`,
                  transform: 'rotateX(-90deg) translateZ(139px)',
                  pointerEvents: 'none',
                }}
              />

              {/* Recto */}
              <div
                className="card-3d-face"
                style={{
                  position: 'absolute',
                  inset: 0,
                  transform: 'translateZ(3px)',
                  border: `3px solid ${rarityMeta.color}`,
                  background: 'linear-gradient(160deg, #1b2442 0%, #0d1324 100%)',
                  boxShadow: `0 12px 26px rgba(0, 0, 0, 0.55), 0 0 18px ${rarityMeta.color}44`,
                  padding: 10,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    pointerEvents: 'none',
                    background: `linear-gradient(${115 + (rotY % 180) * 0.4}deg, transparent 28%, rgba(255,255,255,0.12) 50%, transparent 72%)`,
                  }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                  <span style={{ fontSize: 9, fontWeight: 700, color: rarityMeta.color }}>
                    {rarityMeta.label.toUpperCase()}
                  </span>
                  {starMeta && (
                    <span style={{ fontSize: 11, color: starMeta.color }}>
                      {'★'.repeat(entry!.stars!)}
                    </span>
                  )}
                </div>

                <div
                  className="card-3d-art"
                  style={{
                    flex: 1,
                    margin: '8px 0',
                    border: `2px solid ${rarityMeta.color}88`,
                    background: '#090d1a',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 6,
                  }}
                >
                  <PixelCardArtwork card={card} discovered={true} size={118} />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: rarityMeta.color,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {card.name}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--px-text-secondary)' }}>
                    {tierName}
                  </div>
                </div>
              </div>

              {/* Verso */}
              <div
                className="card-3d-face"
                style={{
                  position: 'absolute',
                  inset: 0,
                  transform: 'rotateY(180deg) translateZ(3px)',
                  border: `3px solid ${rarityMeta.color}`,
                  background: '#0c1020',
                  boxShadow: '0 12px 26px rgba(0, 0, 0, 0.55)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  padding: 6,
                }}
              >
                <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CardBackArtworkSvg edgePeekColor={rarityMeta.color} />
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              type="button"
              className="pixel-btn pixel-btn-sm"
              onClick={() => {
                setRotY((y) => Math.round(y / 180) * 180 + 180);
                setRotX(0);
              }}
            >
              ⇄ Retourner
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <h3 style={{ fontSize: 14, color: rarityMeta.color, margin: 0 }}>{card.name}</h3>
          <div style={{ fontSize: 12, color: 'var(--px-text-secondary)' }}>
            Origine : {tierName}
          </div>
          <p style={{ margin: 0, fontSize: 12, color: 'var(--px-text-primary)', fontStyle: 'italic' }}>
            “{card.flavorText}”
          </p>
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
