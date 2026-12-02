import { ECONOMY_CONSTANTS, UPGRADE_NODES } from '../../config/balance';
import { calculateAutoIntervalMs, getUpgradeCost } from '../../engine/economyEngine';
import { useGameStore } from '../../store/gameState';
import type { UpgradeCategory, UpgradeNode } from '../../types/game';
import { formatNumber } from './HeaderHud';

const CATEGORY_LABELS: Record<UpgradeCategory, { label: string; color: string }> = {
  economy: { label: 'Économie', color: 'var(--px-accent-green)' },
  luck: { label: 'Chance', color: 'var(--px-accent-primary)' },
  automation: { label: 'Auto', color: 'var(--px-accent-purple)' },
  cap: { label: 'Plafond', color: 'var(--px-accent-gold)' },
  prestige: { label: 'Prestige', color: '#fb7185' },
};

function formatUpgradeEffect(node: UpgradeNode, level: number): string {
  switch (node.id) {
    case 'shard_multiplier': {
      const mult = Math.pow(1 + node.effectPerLevel, level);
      return `+${Math.round(node.effectPerLevel * 100)}%/niv (Actuel : ×${mult.toFixed(2)})`;
    }
    case 'cosmic_luck': {
      const bonus = level * node.effectPerLevel * 100;
      return `+${Math.round(node.effectPerLevel * 100)}%/niv (Actuel : +${bonus.toFixed(0)}%)`;
    }
    case 'auto_opener': {
      if (level === 0) return `Débloque l’auto-ouverture (-${node.effectPerLevel}ms/niv)`;
      const interval = calculateAutoIntervalMs(level);
      return `-${node.effectPerLevel}ms/niv (Intervalle : ${(interval / 1000).toFixed(1)}s)`;
    }
    case 'shard_cap_boost':
      return `+${node.effectPerLevel} doublons max (Actuel : +${level * node.effectPerLevel})`;
    default:
      return level > 0 ? 'Effet actif' : 'Amélioration de run';
  }
}

export function UpgradesPanel() {
  const { state, actions } = useGameStore();
  const shardUpgrades = UPGRADE_NODES.filter((n) => n.currency === 'shards');

  const handleBuyMax = (node: UpgradeNode) => {
    let lvl = state.upgrades[node.id] ?? 0;
    let remainingBalance = state.shards;
    while (lvl < node.maxLevel) {
      const cost = getUpgradeCost(node.id, lvl);
      if (remainingBalance < cost) break;
      const ok = actions.buyUpgrade(node.id);
      if (!ok) break;
      remainingBalance -= cost;
      lvl += 1;
    }
  };

  return (
    <section className="pixel-box" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div>
          <h2 style={{ fontSize: 13, color: 'var(--px-accent-primary)' }}>AMÉLIORATIONS (ÉCLATS)</h2>
          <div style={{ fontSize: 11, color: 'var(--px-text-secondary)' }}>
            Réinitialisées lors d’une Ascension.
          </div>
        </div>
        <span className="pixel-badge" style={{ color: 'var(--px-accent-primary)' }}>
          ◆ {formatNumber(state.shards)}
        </span>
      </div>

      <div className="grid-upgrades">
        {shardUpgrades.map((node) => {
          const level = state.upgrades[node.id] ?? 0;
          const isMax = level >= node.maxLevel;
          const cost = getUpgradeCost(node.id, level);
          const requiresMet = node.requires.every((reqId) => (state.upgrades[reqId] ?? 0) > 0);
          const canAfford = !isMax && requiresMet && state.shards >= cost;
          const cat = CATEGORY_LABELS[node.category];
          const lvlPct = Math.round((level / node.maxLevel) * 100);
          const showMaxBtn = node.maxLevel > 1 && !isMax && requiresMet;

          return (
            <article
              key={node.id}
              className="pixel-box-alt"
              style={{
                padding: 12,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 8,
                opacity: requiresMet ? 1 : 0.65,
                borderColor: level > 0 && isMax ? 'var(--px-accent-gold)' : '#000000',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span className="pixel-badge" style={{ color: cat.color }}>
                    {cat.label}
                  </span>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: isMax ? 'var(--px-accent-gold)' : 'var(--px-text-primary)',
                    }}
                  >
                    Niv. {level} / {node.maxLevel}
                  </span>
                </div>

                <h3 style={{ fontSize: 12, color: 'var(--px-text-primary)' }}>{node.name}</h3>
                <p style={{ margin: 0, fontSize: 11, color: 'var(--px-text-secondary)' }}>{node.description}</p>

                <div className="pixel-progress-track">
                  <div
                    className="pixel-progress-fill"
                    style={{
                      width: `${lvlPct}%`,
                      backgroundColor: isMax ? 'var(--px-accent-gold)' : cat.color,
                    }}
                  />
                </div>

                <div className="pixel-inset" style={{ padding: '5px 8px', fontSize: 11, color: 'var(--px-accent-green)' }}>
                  {formatUpgradeEffect(node, level)}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                {isMax ? (
                  <span className="pixel-badge" style={{ color: 'var(--px-accent-gold)' }}>
                    NIVEAU MAX
                  </span>
                ) : !requiresMet ? (
                  <span style={{ fontSize: 11, color: 'var(--px-accent-red)' }}>
                    Prérequis verrouillé
                  </span>
                ) : (
                  <div>
                    <div style={{ fontSize: 10, color: 'var(--px-text-secondary)' }}>COÛT</div>
                    <div
                      style={{
                        fontSize: 14,
                        fontWeight: 700,
                        color: canAfford ? 'var(--px-accent-primary)' : 'var(--px-accent-red)',
                      }}
                    >
                      ◆ {formatNumber(cost)}
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', gap: 6 }}>
                  {showMaxBtn && (
                    <button
                      type="button"
                      className="pixel-btn pixel-btn-sm"
                      disabled={!canAfford}
                      onClick={() => handleBuyMax(node)}
                      title="Acheter autant de niveaux que possible"
                    >
                      Max
                    </button>
                  )}
                  <button
                    type="button"
                    className={`pixel-btn pixel-btn-sm ${canAfford ? 'pixel-btn-primary' : ''}`}
                    disabled={!canAfford}
                    onClick={() => actions.buyUpgrade(node.id)}
                  >
                    {isMax ? 'MAX' : '+1'}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      <div style={{ fontSize: 10, color: 'var(--px-text-muted)', textAlign: 'right' }}>
        Seuil Ascension : {formatNumber(ECONOMY_CONSTANTS.ASCENSION_THRESHOLD_SHARDS)} ◆ sur la run
      </div>
    </section>
  );
}
