import { useState } from 'react';
import { BOOSTER_CONFIGS } from '../../config/balance';
import { isBoosterVisible } from '../../engine/boosterEngine';
import { getEffectiveBoosterCost } from '../../engine/economyEngine';
import { useGameStore } from '../../store/gameState';
import { RARITY_METADATA, type BoosterConfig, type CardRarity, type PackOpenResult } from '../../types/game';
import { formatNumber } from './HeaderHud';

interface BoosterShopProps {
  onPackOpened: (result: PackOpenResult) => void;
  onPrestiged?: () => void;
}

type PullQuantity = 1 | 5 | 10 | 30;

function PixelPackIcon({ color }: { color: string }) {
  return (
    <svg
      width="48"
      height="56"
      viewBox="0 0 12 14"
      className="pixelated"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="1" y="0" width="10" height="2" fill="#e2e8f0" />
      <rect x="1" y="2" width="10" height="10" fill={color} />
      <rect x="2" y="3" width="8" height="8" fill="#0b111b" />
      <rect x="4" y="5" width="4" height="4" fill={color} />
      <rect x="5" y="6" width="2" height="2" fill="#ffffff" />
      <rect x="1" y="12" width="10" height="2" fill="#e2e8f0" />
      <rect x="0" y="1" width="1" height="12" fill="#000000" />
      <rect x="11" y="1" width="1" height="12" fill="#000000" />
    </svg>
  );
}

function isNextTierClose(
  lifetimeShards: number,
  ascensions: number,
  nextCfg: BoosterConfig
): boolean {
  const { minLifetimeShards, minAscensions } = nextCfg.unlockCondition;
  const shardsClose = minLifetimeShards <= 0 || lifetimeShards >= minLifetimeShards * 0.05;
  const ascClose = minAscensions <= 0 || ascensions >= Math.max(1, minAscensions - 1);
  return shardsClose || ascClose;
}

function formatEta(missingShards: number, shardsPerSecond: number): string {
  if (missingShards <= 0) return 'Prêt !';
  if (shardsPerSecond <= 0) return 'Prod. 0/s';
  const sec = Math.ceil(missingShards / shardsPerSecond);
  if (sec < 60) return `~${sec}s`;
  const min = Math.floor(sec / 60);
  const remSec = sec % 60;
  if (min < 60) return `~${min}m ${remSec}s`;
  const hr = Math.floor(min / 60);
  return `~${hr}h ${min % 60}m`;
}

export function BoosterShop({ onPackOpened, onPrestiged }: BoosterShopProps) {
  const { state, shardsPerSecond, pendingAscensionPoints, actions } = useGameStore();
  const [pullQty, setPullQty] = useState<PullQuantity>(1);
  const [confirmPrestige, setConfirmPrestige] = useState(false);

  const canPrestige = pendingAscensionPoints >= 1;

  const allSorted = Object.values(BOOSTER_CONFIGS).sort((a, b) => a.tierIndex - b.tierIndex);
  const visibleBoosters = allSorted.filter((cfg) => isBoosterVisible(state, cfg.id));
  const nextHidden = allSorted.find((cfg) => !isBoosterVisible(state, cfg.id));

  const showMysteriousHint =
    nextHidden !== undefined &&
    isNextTierClose(state.lifetimeShards, state.prestige.ascensionCount, nextHidden);

  const handlePrestigeClick = () => {
    if (!canPrestige) return;
    if (!confirmPrestige) {
      setConfirmPrestige(true);
      return;
    }
    const ok = actions.triggerAscension();
    setConfirmPrestige(false);
    if (ok) {
      onPrestiged?.();
    }
  };

  const handleBuy = (cfg: BoosterConfig) => {
    const unitCost = getEffectiveBoosterCost(state, cfg.costShards);
    const totalCost = unitCost * pullQty;
    if (state.shards < totalCost) return;

    const first = actions.buyAndOpenBooster(cfg.id, false);
    if (!first) return;

    if (pullQty === 1) {
      onPackOpened(first);
      return;
    }

    const allDrawn = [...first.drawnCards];
    let totalShardsEarned = first.totalShardsEarned;
    for (let i = 1; i < pullQty; i++) {
      const next = actions.buyAndOpenBooster(cfg.id, false);
      if (!next) break;
      allDrawn.push(...next.drawnCards);
      totalShardsEarned += next.totalShardsEarned;
    }

    onPackOpened({
      ...first,
      drawnCards: allDrawn,
      totalShardsEarned,
    });
  };

  return (
    <section className="pixel-box shop-section" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="shop-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h2 style={{ fontSize: 14, color: 'var(--px-accent-primary)' }}>BOUTIQUE DE BOOSTERS</h2>
          <span className="shop-subtext" style={{ fontSize: 12, color: 'var(--px-text-secondary)' }}>
            Paliers découverts : {visibleBoosters.length}
          </span>
        </div>

        {/* Bouton Prestige (grisé jusqu'à 1 PP) + Sélecteur de quantité */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`pixel-btn pixel-btn-sm ${canPrestige ? 'pixel-btn-gold' : ''}`}
            disabled={!canPrestige}
            onClick={handlePrestigeClick}
            onBlur={() => setConfirmPrestige(false)}
            title={
              canPrestige
                ? `Déclencher un Prestige pour gagner +${formatNumber(pendingAscensionPoints)} PP`
                : 'Atteignez 1 Point de Prestige pour débloquer le Prestige'
            }
          >
            {confirmPrestige
              ? `Confirmer (+${formatNumber(pendingAscensionPoints)} PP)`
              : canPrestige
                ? `★ Prestige (+${formatNumber(pendingAscensionPoints)} PP)`
                : '★ Prestige (0 PP)'}
          </button>

          <span className="shop-qty-label" style={{ fontSize: 11, color: 'var(--px-text-secondary)', marginLeft: 4 }}>TIRAGE :</span>
          {([1, 5, 10, 30] as PullQuantity[]).map((qty) => (
            <button
              key={qty}
              type="button"
              className={`pixel-btn pixel-btn-sm ${pullQty === qty ? 'pixel-btn-primary' : ''}`}
              onClick={() => setPullQty(qty)}
            >
              ×{qty}
            </button>
          ))}
        </div>
      </div>

      <div className="grid-boosters">
        {visibleBoosters.map((cfg) => {
          const unitCost = getEffectiveBoosterCost(state, cfg.costShards);
          const totalCost = unitCost * pullQty;
          const canAffordAll = state.shards >= totalCost;
          const costPct = Math.min(100, Math.round((state.shards / totalCost) * 100));
          const eta = formatEta(totalCost - state.shards, shardsPerSecond);
          const dropEntries = Object.entries(cfg.dropTable) as [CardRarity, number][];

          return (
            <article
              key={cfg.id}
              className="pixel-box-alt booster-card"
              style={{
                padding: 14,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 12,
                borderColor: '#000000',
              }}
            >
              <div className="booster-card-top" style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <div className="pixel-inset booster-icon-wrap" style={{ padding: 6, flexShrink: 0 }}>
                  <PixelPackIcon color={cfg.accentColor} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <h3 className="booster-title" style={{ fontSize: 12, color: cfg.accentColor }}>{cfg.name}</h3>
                    <span className="pixel-badge booster-count-badge" style={{ color: 'var(--px-text-secondary)' }}>
                      {cfg.cardCount} cartes
                    </span>
                  </div>
                  <p className="booster-desc" style={{ margin: '6px 0 0', fontSize: 12, color: 'var(--px-text-secondary)' }}>
                    {cfg.description}
                  </p>
                </div>
              </div>

              {/* Taux de drop (masque les raretés secrètes non découvertes) */}
              <div className="pixel-inset booster-drops" style={{ padding: 8, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {dropEntries.map(([rarity, pct]) => {
                  const meta = RARITY_METADATA[rarity];
                  const isHiddenSecret = meta.isSecret && !state.discoveredRarities.includes(rarity);
                  return (
                    <span
                      key={rarity}
                      className="pixel-badge"
                      style={{
                        color: isHiddenSecret ? 'var(--px-text-muted)' : meta.color,
                      }}
                    >
                      {isHiddenSecret ? '???' : meta.label} {pct}%
                    </span>
                  );
                })}
              </div>

              {/* Barre de progression vers le coût + ETA */}
              <div className="booster-progress" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--px-text-secondary)' }}>
                  <span>Accessibilité ({costPct}%)</span>
                  <span style={{ color: canAffordAll ? 'var(--px-accent-green)' : 'var(--px-text-muted)' }}>
                    {eta}
                  </span>
                </div>
                <div className="pixel-progress-track pixel-progress-track-sm">
                  <div
                    className="pixel-progress-fill"
                    style={{
                      width: `${costPct}%`,
                      backgroundColor: canAffordAll ? 'var(--px-accent-green)' : cfg.accentColor,
                    }}
                  />
                </div>
              </div>

              {/* Prix & Bouton d'achat */}
              <div className="booster-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div>
                  <div className="booster-cost-label" style={{ fontSize: 10, color: 'var(--px-text-secondary)' }}>
                    COÛT {pullQty > 1 ? `(×${pullQty})` : ''}
                  </div>
                  <div
                    className="booster-cost-value"
                    style={{
                      fontSize: 15,
                      fontWeight: 700,
                      color: canAffordAll ? 'var(--px-accent-gold)' : 'var(--px-accent-red)',
                    }}
                  >
                    ◆ {formatNumber(totalCost)}
                  </div>
                </div>
                <button
                  type="button"
                  className={`pixel-btn booster-buy-btn ${canAffordAll ? 'pixel-btn-primary' : ''}`}
                  disabled={!canAffordAll}
                  onClick={() => handleBuy(cfg)}
                >
                  Ouvrir {pullQty > 1 ? `×${pullQty}` : ''}
                </button>
              </div>
            </article>
          );
        })}

        {/* Indice mystérieux uniquement si le prochain palier est proche, sans jamais révéler son nom */}
        {showMysteriousHint && nextHidden && (
          <article
            className="pixel-inset"
            style={{
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              gap: 8,
              borderStyle: 'dashed',
              borderColor: 'var(--px-border-light)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="pixel-badge" style={{ color: 'var(--px-accent-purple)' }}>
                SIGNAL INCONNU
              </span>
              <span style={{ fontSize: 12, color: 'var(--px-text-secondary)' }}>Palier ???</span>
            </div>
            <p style={{ margin: 0, fontSize: 12, color: 'var(--px-text-secondary)' }}>
              Une anomalie cosmique approche… Accumulez davantage d’Éclats et progressez dans l’Arbre de Prestige pour la révéler.
            </p>
            <div style={{ fontSize: 11, color: 'var(--px-text-muted)' }}>
              Indice :{' '}
              {state.prestige.ascensionCount < nextHidden.unlockCondition.minAscensions
                ? 'Ascensions supplémentaires requises'
                : 'Seuil d’Éclats ou nœud de Prestige requis'}
            </div>
          </article>
        )}
      </div>
    </section>
  );
}
