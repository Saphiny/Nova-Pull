import { useState } from 'react';
import { ECONOMY_CONSTANTS, UPGRADE_NODES } from '../../config/balance';
import { getUpgradeCost } from '../../engine/economyEngine';
import { calculateGlobalPrestigeMultiplier } from '../../engine/prestigeEngine';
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
      const interval = Math.max(
        ECONOMY_CONSTANTS.MIN_AUTO_INTERVAL_MS,
        ECONOMY_CONSTANTS.DEFAULT_AUTO_INTERVAL_MS - (level - 1) * node.effectPerLevel
      );
      return `-${node.effectPerLevel}ms/niv (Intervalle : ${(interval / 1000).toFixed(1)}s)`;
    }
    case 'limit_break_1':
      return `+${node.effectPerLevel} doublons max (Actuel : +${level * node.effectPerLevel})`;
    default:
      return level > 0 ? 'Effet actif' : 'Déblocage permanent';
  }
}

export function PrestigeTree() {
  const { state, pendingAscensionPoints, actions } = useGameStore();
  const [confirmAscend, setConfirmAscend] = useState(false);

  const threshold = ECONOMY_CONSTANTS.ASCENSION_THRESHOLD_SHARDS;
  const runProgressPct = Math.min(100, Math.round((state.runShards / threshold) * 100));
  const projectedTotalPP = state.prestige.totalAscensionPointsEarned + pendingAscensionPoints;
  const projectedMult = calculateGlobalPrestigeMultiplier(projectedTotalPP);

  const shardUpgrades = UPGRADE_NODES.filter((n) => n.currency === 'shards');
  const prestigeCapUpgrades = UPGRADE_NODES.filter(
    (n) => n.currency === 'ascensionPoints' && n.category !== 'prestige'
  );
  const prestigeChainIds = ['unlock_diamond', 'unlock_astral', 'unlock_divine'];
  const prestigeChainNodes = prestigeChainIds
    .map((id) => UPGRADE_NODES.find((n) => n.id === id))
    .filter((n): n is UpgradeNode => Boolean(n));

  const handleAscend = () => {
    if (!confirmAscend) {
      setConfirmAscend(true);
      return;
    }
    actions.triggerAscension();
    setConfirmAscend(false);
  };

  const handleBuyMax = (node: UpgradeNode) => {
    let lvl = state.upgrades[node.id] ?? 0;
    let remainingBalance = node.currency === 'shards' ? state.shards : state.prestige.ascensionPoints;
    while (lvl < node.maxLevel) {
      const cost = getUpgradeCost(node.id, lvl);
      if (remainingBalance < cost) break;
      const ok = actions.buyUpgrade(node.id);
      if (!ok) break;
      remainingBalance -= cost;
      lvl += 1;
    }
  };

  const renderNode = (node: UpgradeNode, extraClass = '') => {
    const level = state.upgrades[node.id] ?? 0;
    const isMax = level >= node.maxLevel;
    const cost = getUpgradeCost(node.id, level);
    const requiresMet = node.requires.every((reqId) => (state.upgrades[reqId] ?? 0) > 0);
    const balance = node.currency === 'shards' ? state.shards : state.prestige.ascensionPoints;
    const canAfford = !isMax && requiresMet && balance >= cost;
    const cat = CATEGORY_LABELS[node.category];
    const lvlPct = Math.round((level / node.maxLevel) * 100);
    const showMaxBtn = node.maxLevel > 1 && !isMax && requiresMet;

    return (
      <article
        key={node.id}
        className={`pixel-box-alt ${extraClass}`}
        style={{
          padding: 14,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 10,
          opacity: requiresMet ? 1 : 0.65,
          borderColor: level > 0 && isMax ? 'var(--px-accent-gold)' : '#000000',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span className="pixel-badge" style={{ color: cat.color }}>
              {cat.label}
            </span>
            <span style={{ fontSize: 12, fontWeight: 700, color: isMax ? 'var(--px-accent-gold)' : 'var(--px-text-primary)' }}>
              Niv. {level} / {node.maxLevel}
            </span>
          </div>

          <h3 style={{ fontSize: 12, color: 'var(--px-text-primary)' }}>{node.name}</h3>
          <p style={{ margin: 0, fontSize: 12, color: 'var(--px-text-secondary)' }}>{node.description}</p>

          <div className="pixel-progress-track">
            <div
              className="pixel-progress-fill"
              style={{
                width: `${lvlPct}%`,
                backgroundColor: isMax ? 'var(--px-accent-gold)' : cat.color,
              }}
            />
          </div>

          <div className="pixel-inset" style={{ padding: '6px 8px', fontSize: 11, color: 'var(--px-accent-green)' }}>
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
                  color: canAfford
                    ? node.currency === 'shards'
                      ? 'var(--px-accent-primary)'
                      : 'var(--px-accent-gold)'
                    : 'var(--px-accent-red)',
                }}
              >
                {node.currency === 'shards' ? `◆ ${formatNumber(cost)}` : `✦ ${formatNumber(cost)} PP`}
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
              className={`pixel-btn pixel-btn-sm ${
                canAfford ? (node.currency === 'shards' ? 'pixel-btn-primary' : 'pixel-btn-gold') : ''
              }`}
              disabled={!canAfford}
              onClick={() => actions.buyUpgrade(node.id)}
            >
              {isMax ? 'MAX' : '+1'}
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Panneau d'Ascension */}
      <section className="pixel-box" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <h2 style={{ fontSize: 14, color: 'var(--px-accent-gold)' }}>ASCENSION & PRESTIGE</h2>
          <span className="pixel-badge" style={{ color: 'var(--px-accent-purple)' }}>
            Multiplicateur Global : ×{state.prestige.globalMultiplier.toFixed(2)}
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 12,
          }}
        >
          <div className="pixel-inset" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: 11, color: 'var(--px-text-secondary)' }}>
              ÉCLATS DE LA RUN ({formatNumber(state.runShards)} / {formatNumber(threshold)})
            </div>
            <div className="pixel-progress-track">
              <div
                className="pixel-progress-fill"
                style={{ width: `${runProgressPct}%`, backgroundColor: 'var(--px-accent-purple)' }}
              />
            </div>
            <div style={{ fontSize: 11, color: 'var(--px-text-muted)' }}>
              Seuil minimum : {formatNumber(threshold)} ◆ sur cette run
            </div>
          </div>

          <div className="pixel-inset" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ fontSize: 11, color: 'var(--px-text-secondary)' }}>GAIN PRÉVISIONNEL</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: pendingAscensionPoints > 0 ? 'var(--px-accent-gold)' : 'var(--px-text-muted)' }}>
              +{formatNumber(pendingAscensionPoints)} PP
            </div>
            <div style={{ fontSize: 11, color: 'var(--px-accent-green)' }}>
              Nouveau multiplicateur : ×{projectedMult.toFixed(2)}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <span style={{ fontSize: 12, color: 'var(--px-text-secondary)' }}>
            L’Ascension réinitialise vos Éclats et améliorations de run, mais conserve vos PP, nœuds de Prestige et votre Album.
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            {confirmAscend && (
              <button
                type="button"
                className="pixel-btn pixel-btn-sm"
                onClick={() => setConfirmAscend(false)}
              >
                Annuler
              </button>
            )}
            <button
              type="button"
              className={`pixel-btn ${pendingAscensionPoints > 0 ? 'pixel-btn-gold' : ''}`}
              disabled={pendingAscensionPoints <= 0}
              onClick={handleAscend}
            >
              {confirmAscend
                ? `Confirmer Ascension (+${formatNumber(pendingAscensionPoints)} PP)`
                : `Ascension (+${formatNumber(pendingAscensionPoints)} PP)`}
            </button>
          </div>
        </div>
      </section>

      {/* Arbre de Prestige connecté (Points d'Ascension) */}
      <section className="pixel-box" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <h2 style={{ fontSize: 14, color: 'var(--px-accent-gold)' }}>ARBRE DE PRESTIGE (PP)</h2>
          <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--px-accent-gold)' }}>
            Disponible : ✦ {formatNumber(state.prestige.ascensionPoints)} PP
          </span>
        </div>

        <div style={{ fontSize: 11, color: 'var(--px-text-secondary)', textTransform: 'uppercase' }}>
          Branche des Paliers Cosmiques (Progression séquentielle)
        </div>
        <div className="prestige-chain">
          {prestigeChainNodes.map((node, index) => {
            const isUnlocked = (state.upgrades[node.id] ?? 0) > 0;
            return (
              <div key={node.id} style={{ display: 'flex', alignItems: 'stretch', flex: '1 1 240px' }}>
                {renderNode(node, 'prestige-chain-node')}
                {index < prestigeChainNodes.length - 1 && (
                  <div className="prestige-chain-link" aria-hidden="true">
                    <div className={`prestige-chain-bar ${isUnlocked ? 'prestige-chain-bar-active' : ''}`} />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {prestigeCapUpgrades.length > 0 && (
          <>
            <div style={{ fontSize: 11, color: 'var(--px-text-secondary)', textTransform: 'uppercase' }}>
              Maîtrise de Collection
            </div>
            <div className="grid-upgrades">{prestigeCapUpgrades.map((n) => renderNode(n))}</div>
          </>
        )}
      </section>

      {/* Améliorations de Run (Éclats) */}
      <section className="pixel-box" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <h2 style={{ fontSize: 14, color: 'var(--px-accent-primary)' }}>AMÉLIORATIONS DE RUN (ÉCLATS)</h2>
          <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--px-accent-primary)' }}>
            Disponible : ◆ {formatNumber(state.shards)}
          </span>
        </div>
        <div className="grid-upgrades">{shardUpgrades.map((n) => renderNode(n))}</div>
      </section>
    </div>
  );
}
