import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { ECONOMY_CONSTANTS, UPGRADE_NODES } from '../../config/balance';
import { calculateAutoIntervalMs, getUpgradeCost, isUpgradeVisible } from '../../engine/economyEngine';
import { useGameStore } from '../../store/gameState';
import type { UpgradeNode } from '../../types/game';
import { formatNumber } from './HeaderHud';

interface TreeNodePos {
  id: string;
  col: 0 | 1 | 2 | 3;
  row: 0 | 1 | 2 | 3 | 4;
  shortLabel: string;
  color: string;
}

const UPGRADE_TREE_LAYOUT: TreeNodePos[] = [
  { id: 'click_power', col: 0, row: 0, shortLabel: 'Clic ★', color: '#fde047' },
  { id: 'shard_multiplier', col: 1, row: 0, shortLabel: 'Résonance', color: '#4ade80' },
  { id: 'click_crit', col: 2, row: 0, shortLabel: 'Crit ★', color: '#f97316' },
  { id: 'unlock_silver_pack', col: 3, row: 0, shortLabel: 'B. Argent', color: '#38bdf8' },
  { id: 'shard_cap_boost', col: 0, row: 1, shortLabel: 'Plafond', color: '#fbbf24' },
  { id: 'reveal_all_skill', col: 1, row: 1, shortLabel: 'Révélation', color: '#e879f9' },
  { id: 'cosmic_luck', col: 2, row: 1, shortLabel: 'Chance', color: '#38bdf8' },
  { id: 'unlock_gold_pack', col: 3, row: 1, shortLabel: 'B. Or', color: '#fbbf24' },
  { id: 'duplicate_recycler', col: 0, row: 2, shortLabel: 'Recyclage', color: '#f59e0b' },
  { id: 'pack_breaker', col: 1, row: 2, shortLabel: 'Brise-Sceau', color: '#fb7185' },
  { id: 'pity_accelerator', col: 2, row: 2, shortLabel: 'Garantie', color: '#22d3ee' },
  { id: 'unlock_diamond_pack', col: 3, row: 2, shortLabel: 'B. Diamant', color: '#60a5fa' },
  { id: 'set_synergy', col: 0, row: 3, shortLabel: 'Synergie', color: '#34d399' },
  { id: 'auto_tapper', col: 1, row: 3, shortLabel: 'Griffe Auto', color: '#c084fc' },
  { id: 'double_shard_chance', col: 2, row: 3, shortLabel: 'Écho ×2', color: '#fef08a' },
  { id: 'unlock_astral_pack', col: 3, row: 3, shortLabel: 'B. Astral', color: '#e879f9' },
  { id: 'click_synergy', col: 0, row: 4, shortLabel: 'Onde ★', color: '#fb923c' },
  { id: 'auto_opener', col: 1, row: 4, shortLabel: 'Auto-Achat', color: '#a855f7' },
  { id: 'multi_pull_discount', col: 2, row: 4, shortLabel: 'Rabais', color: '#f43f5e' },
  { id: 'unlock_divine_pack', col: 3, row: 4, shortLabel: 'B. Divin', color: '#22d3ee' },
];

const NODE_POS_MAP: Record<string, TreeNodePos> = Object.fromEntries(
  UPGRADE_TREE_LAYOUT.map((p) => [p.id, p])
);

function getNodeCenter(pos: TreeNodePos): { x: number; y: number } {
  return {
    x: pos.col * 100 + 50,
    y: pos.row * 100 + 50,
  };
}

function UpgradeSkillIcon({ id, color, locked }: { id: string; color: string; locked: boolean }) {
  const main = locked ? '#475569' : color;
  const hi = locked ? '#64748b' : '#ffffff';

  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 12 12"
      className="pixelated"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {id === 'shard_multiplier' && (
        <>
          <rect x="5" y="1" width="2" height="2" fill={hi} />
          <rect x="3" y="3" width="6" height="2" fill={main} />
          <rect x="2" y="5" width="8" height="2" fill={main} />
          <rect x="3" y="7" width="6" height="2" fill={main} />
          <rect x="5" y="9" width="2" height="2" fill={hi} />
        </>
      )}
      {id === 'shard_cap_boost' && (
        <>
          <rect x="2" y="2" width="8" height="2" fill={hi} />
          <rect x="3" y="4" width="6" height="6" fill={main} />
          <rect x="5" y="6" width="2" height="2" fill={hi} />
        </>
      )}
      {id === 'reveal_all_skill' && (
        <>
          <rect x="3" y="2" width="6" height="2" fill={main} />
          <rect x="1" y="4" width="10" height="4" fill={main} />
          <rect x="4" y="5" width="4" height="2" fill={hi} />
          <rect x="3" y="8" width="6" height="2" fill={main} />
        </>
      )}
      {id === 'cosmic_luck' && (
        <>
          <rect x="4" y="2" width="4" height="2" fill={main} />
          <rect x="2" y="4" width="8" height="4" fill={main} />
          <rect x="4" y="8" width="4" height="2" fill={main} />
          <rect x="5" y="5" width="2" height="2" fill={hi} />
        </>
      )}
      {id === 'duplicate_recycler' && (
        <>
          <rect x="3" y="2" width="6" height="2" fill={main} />
          <rect x="2" y="4" width="2" height="4" fill={main} />
          <rect x="8" y="4" width="2" height="4" fill={hi} />
          <rect x="3" y="8" width="6" height="2" fill={main} />
          <rect x="5" y="5" width="2" height="2" fill={hi} />
        </>
      )}
      {id === 'pack_breaker' && (
        <>
          <rect x="2" y="2" width="3" height="4" fill={hi} />
          <rect x="7" y="2" width="3" height="4" fill={main} />
          <rect x="4" y="5" width="4" height="2" fill={hi} />
          <rect x="5" y="7" width="2" height="4" fill={main} />
        </>
      )}
      {id === 'auto_tapper' && (
        <>
          <rect x="3" y="1" width="2" height="5" fill={main} />
          <rect x="7" y="1" width="2" height="5" fill={main} />
          <rect x="2" y="6" width="8" height="3" fill={hi} />
          <rect x="4" y="9" width="4" height="2" fill={main} />
        </>
      )}
      {id === 'auto_opener' && (
        <>
          <rect x="4" y="1" width="4" height="2" fill={main} />
          <rect x="2" y="3" width="8" height="6" fill={main} />
          <rect x="4" y="5" width="4" height="2" fill={hi} />
          <rect x="4" y="9" width="4" height="2" fill={main} />
        </>
      )}
      {id === 'pity_accelerator' && (
        <>
          <rect x="5" y="1" width="2" height="6" fill={hi} />
          <rect x="2" y="5" width="8" height="2" fill={main} />
          <rect x="3" y="8" width="6" height="3" fill={main} />
        </>
      )}
      {id === 'set_synergy' && (
        <>
          <rect x="2" y="2" width="3" height="4" fill={main} />
          <rect x="7" y="2" width="3" height="4" fill={main} />
          <rect x="4" y="5" width="4" height="2" fill={hi} />
          <rect x="2" y="7" width="8" height="3" fill={main} />
        </>
      )}
      {id === 'multi_pull_discount' && (
        <>
          <rect x="2" y="3" width="8" height="6" fill={main} />
          <rect x="4" y="5" width="4" height="2" fill={hi} />
          <rect x="3" y="2" width="2" height="1" fill={hi} />
          <rect x="7" y="9" width="2" height="1" fill={hi} />
        </>
      )}
      {id === 'double_shard_chance' && (
        <>
          <rect x="2" y="2" width="4" height="4" fill={main} />
          <rect x="6" y="6" width="4" height="4" fill={hi} />
          <rect x="4" y="4" width="4" height="4" fill={main} />
        </>
      )}
      {id === 'click_power' && (
        <>
          <rect x="5" y="1" width="2" height="10" fill={main} />
          <rect x="1" y="5" width="10" height="2" fill={main} />
          <rect x="3" y="3" width="6" height="6" fill={main} />
          <rect x="5" y="5" width="2" height="2" fill={hi} />
        </>
      )}
      {id === 'click_crit' && (
        <>
          <rect x="6" y="1" width="3" height="3" fill={hi} />
          <rect x="4" y="4" width="4" height="2" fill={main} />
          <rect x="5" y="6" width="4" height="2" fill={hi} />
          <rect x="3" y="8" width="3" height="3" fill={main} />
        </>
      )}
      {id === 'click_synergy' && (
        <>
          <rect x="4" y="4" width="4" height="4" fill={hi} />
          <rect x="2" y="2" width="8" height="1" fill={main} />
          <rect x="2" y="9" width="8" height="1" fill={main} />
          <rect x="2" y="3" width="1" height="6" fill={main} />
          <rect x="9" y="3" width="1" height="6" fill={main} />
        </>
      )}
      {id.endsWith('_pack') && (
        <>
          <rect x="3" y="1" width="6" height="2" fill={hi} />
          <rect x="3" y="3" width="6" height="7" fill={main} />
          <rect x="5" y="5" width="2" height="3" fill={hi} />
          <rect x="3" y="10" width="6" height="1" fill={hi} />
        </>
      )}
    </svg>
  );
}

function formatUpgradeEffect(node: UpgradeNode, level: number): string {
  switch (node.id) {
    case 'click_power':
      return `Actuel : +${1 + level * node.effectPerLevel} ◆ / clic de base`;
    case 'click_crit':
      return `Actuel : ${Math.round(level * node.effectPerLevel * 100)}% chance crit ×2.5`;
    case 'click_synergy':
      return `Actuel : +${(level * node.effectPerLevel * 100).toFixed(1)}% prod./s par clic`;
    case 'shard_multiplier': {
      const mult = Math.pow(1 + node.effectPerLevel, level);
      return `Actuel : ×${mult.toFixed(2)} Éclats`;
    }
    case 'cosmic_luck': {
      const bonus = level * node.effectPerLevel * 100;
      return `Actuel : +${bonus.toFixed(0)}% chance`;
    }
    case 'reveal_all_skill':
      return level > 0 ? 'Bouton « Tout révéler » débloqué !' : 'Débloque le bouton « Tout révéler »';
    case 'pack_breaker': {
      const pct = Math.round((1 - Math.pow(1 - node.effectPerLevel, level)) * 100);
      return `Actuel : -${pct}% clics requis`;
    }
    case 'auto_tapper': {
      if (level === 0) return 'Clique auto sur le paquet (1 clic/s au niv. 1)';
      return `Actuel : ${(0.5 + level * node.effectPerLevel).toFixed(1)} clics/s`;
    }
    case 'auto_opener': {
      if (level === 0) return `Débloque l’auto-ouverture (-${node.effectPerLevel}ms/niv)`;
      const interval = calculateAutoIntervalMs(level);
      return `Intervalle : ${(interval / 1000).toFixed(1)}s`;
    }
    case 'shard_cap_boost':
      return `Actuel : +${level * node.effectPerLevel} doublons max`;
    case 'duplicate_recycler':
      return `Actuel : +${Math.round(level * node.effectPerLevel * 100)}% recyclage`;
    case 'pity_accelerator':
      return `Actuel : -${level * node.effectPerLevel} tirages de garantie`;
    case 'set_synergy':
      return `Actuel : +${Math.round(level * node.effectPerLevel * 100)}% / 10 cartes`;
    case 'multi_pull_discount':
      return `Actuel : -${Math.round(level * node.effectPerLevel * 100)}% coût boosters`;
    case 'double_shard_chance':
      return `Actuel : ${Math.round(level * node.effectPerLevel * 100)}% chance de ×2`;
    default:
      return level > 0 ? 'Effet actif' : 'Amélioration de run';
  }
}

export function UpgradesPanel() {
  const { state, actions } = useGameStore();
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const holdTimerRef = useRef<number | null>(null);
  const didLongPressRef = useRef<boolean>(false);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
      }
    };
  }, []);

  const shardUpgrades = UPGRADE_NODES.filter((n) => n.currency === 'shards');
  const nodeById = Object.fromEntries(shardUpgrades.map((n) => [n.id, n]));

  const handleNodePointerEnter = (id: string, e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && !selectedId) {
      setHoveredId(id);
    }
  };

  const handleNodePointerLeave = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse') {
      setHoveredId(null);
    }
  };

  const handleNodePointerDown = (id: string, e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse') return;
    didLongPressRef.current = false;
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
    }
    holdTimerRef.current = window.setTimeout(() => {
      didLongPressRef.current = true;
      setHoveredId(id);
    }, 200);
  };

  const handleNodePointerUp = (node: UpgradeNode, e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse') {
      setSelectedId(node.id);
      setHoveredId(null);
      return;
    }
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (didLongPressRef.current) {
      didLongPressRef.current = false;
      setHoveredId(null);
      return;
    }
    setSelectedId(node.id);
    setHoveredId(null);
  };

  const handleNodePointerCancel = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    didLongPressRef.current = false;
    setHoveredId(null);
  };

  const activeId = selectedId ?? hoveredId;
  const inspectedNode = activeId ? nodeById[activeId] : null;
  const inspectedPos = activeId ? NODE_POS_MAP[activeId] : null;
  const isConfirmMode = selectedId !== null && selectedId === activeId;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <section className="pixel-box" style={{ padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div>
          <h2 style={{ fontSize: 13, color: 'var(--px-accent-primary)' }}>ARBRE D’AMÉLIORATIONS</h2>
          <div style={{ fontSize: 10, color: 'var(--px-text-secondary)', marginTop: 2 }}>
            Réinitialisé lors d’une Ascension · Seuil : {formatNumber(ECONOMY_CONSTANTS.ASCENSION_THRESHOLD_SHARDS)} ◆
          </div>
        </div>
        <span className="pixel-badge" style={{ color: 'var(--px-accent-primary)' }}>
          ◆ {formatNumber(state.shards)}
        </span>
      </section>

      <section
        className="pixel-box"
        style={{
          padding: 12,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          position: 'relative',
        }}
      >
        <div style={{ fontSize: 10, color: 'var(--px-text-secondary)', textAlign: 'center' }}>
          Survoler / maintenir pour aperçu · Cliquer pour confirmer l’achat
        </div>

        <div className="skill-tree-canvas">
          <svg
            className="skill-tree-lines"
            viewBox="0 0 400 500"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {UPGRADE_TREE_LAYOUT.map((childPos) => {
              const childNode = nodeById[childPos.id];
              if (!childNode || !isUpgradeVisible(state, childNode)) return null;
              const to = getNodeCenter(childPos);

              return childNode.requires.map((parentId) => {
                const parentPos = NODE_POS_MAP[parentId];
                const parentNode = nodeById[parentId];
                if (!parentPos || !parentNode || !isUpgradeVisible(state, parentNode)) return null;
                const from = getNodeCenter(parentPos);
                const parentUnlocked = (state.upgrades[parentId] ?? 0) > 0;
                const childUnlocked = (state.upgrades[childPos.id] ?? 0) > 0;
                const midY = (from.y + to.y) / 2;

                return (
                  <path
                    key={`${parentId}-${childPos.id}`}
                    d={`M ${from.x} ${from.y} L ${from.x} ${midY} L ${to.x} ${midY} L ${to.x} ${to.y}`}
                    fill="none"
                    stroke={childUnlocked ? '#4ade80' : parentUnlocked ? '#38bdf8' : '#334155'}
                    strokeWidth={childUnlocked ? 5 : 4}
                    strokeDasharray={parentUnlocked ? undefined : '6 6'}
                    vectorEffect="non-scaling-stroke"
                  />
                );
              });
            })}
          </svg>

          <div className="skill-tree-grid skill-tree-grid--5rows skill-tree-grid--4cols">
            {UPGRADE_TREE_LAYOUT.map((pos) => {
              const node = nodeById[pos.id];
              if (!node || !isUpgradeVisible(state, node)) return null;

              const level = state.upgrades[node.id] ?? 0;
              const isMax = level >= node.maxLevel;
              const requiresMet = node.requires.every((reqId) => (state.upgrades[reqId] ?? 0) > 0);
              const cost = getUpgradeCost(node.id, level);
              const canAfford = !isMax && requiresMet && state.shards >= cost;

              const stateClass = isMax
                ? 'skill-node--max'
                : level > 0
                  ? 'skill-node--owned'
                  : canAfford
                    ? 'skill-node--ready'
                    : requiresMet
                      ? 'skill-node--available'
                      : 'skill-node--locked';

              return (
                <div
                  key={node.id}
                  className="skill-tree-cell"
                  style={{ gridColumn: pos.col + 1, gridRow: pos.row + 1 }}
                >
                  <button
                    type="button"
                    className={`skill-node ${stateClass}`}
                    style={{
                      borderColor:
                        selectedId === node.id
                          ? '#ffffff'
                          : isMax
                            ? '#fbbf24'
                            : requiresMet
                              ? pos.color
                              : '#1e293b',
                    }}
                    onPointerEnter={(e) => handleNodePointerEnter(node.id, e)}
                    onPointerLeave={handleNodePointerLeave}
                    onPointerDown={(e) => handleNodePointerDown(node.id, e)}
                    onPointerUp={(e) => handleNodePointerUp(node, e)}
                    onPointerCancel={handleNodePointerCancel}
                    onContextMenu={(e) => e.preventDefault()}
                    aria-label={`${node.name} (${level}/${node.maxLevel})`}
                  >
                    <UpgradeSkillIcon id={node.id} color={pos.color} locked={!requiresMet} />
                    <span className="skill-node-lvl">
                      {level}/{node.maxLevel}
                    </span>
                    {!requiresMet && <span className="skill-node-lock">🔒</span>}
                    {canAfford && <span className="skill-node-ping">!</span>}
                  </button>
                  <span
                    className="skill-node-caption"
                    style={{ color: requiresMet ? pos.color : 'var(--px-text-muted)' }}
                  >
                    {pos.shortLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {inspectedNode && inspectedPos && (() => {
          const level = state.upgrades[inspectedNode.id] ?? 0;
          const isMax = level >= inspectedNode.maxLevel;
          const requiresMet = inspectedNode.requires.every((r) => (state.upgrades[r] ?? 0) > 0);
          const cost = getUpgradeCost(inspectedNode.id, level);
          const canAfford = !isMax && requiresMet && state.shards >= cost;
          const reqNames = inspectedNode.requires
            .map((r) => nodeById[r]?.name ?? r)
            .join(', ');

          return (
            <div
              className="pixel-box skill-tooltip-card"
              role="dialog"
              style={{
                borderColor: inspectedPos.color,
                pointerEvents: isConfirmMode ? 'auto' : 'none',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <strong style={{ fontSize: 12, color: inspectedPos.color }}>{inspectedNode.name}</strong>
                <span className="pixel-badge" style={{ color: isMax ? 'var(--px-accent-gold)' : '#f8fafc' }}>
                  Niv. {level} / {inspectedNode.maxLevel}
                </span>
              </div>

              <p style={{ margin: '4px 0', fontSize: 11, color: 'var(--px-text-primary)' }}>
                {inspectedNode.description}
              </p>

              <div style={{ fontSize: 11, color: 'var(--px-accent-green)' }}>
                {formatUpgradeEffect(inspectedNode, level)}
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: 6,
                  paddingTop: 6,
                  borderTop: '2px solid #1e293b',
                  fontSize: 11,
                  gap: 8,
                  flexWrap: 'wrap',
                }}
              >
                {isMax ? (
                  <span style={{ color: 'var(--px-accent-gold)', fontWeight: 700 }}>NIVEAU MAX</span>
                ) : !requiresMet ? (
                  <span style={{ color: 'var(--px-accent-red)' }}>Requis : {reqNames}</span>
                ) : (
                  <>
                    <span style={{ color: 'var(--px-text-secondary)' }}>
                      Coût :{' '}
                      <strong style={{ color: canAfford ? 'var(--px-accent-primary)' : 'var(--px-accent-red)' }}>
                        ◆ {formatNumber(cost)}
                      </strong>
                    </span>
                    {isConfirmMode && (
                      <div style={{ display: 'flex', gap: 6, marginLeft: 'auto' }}>
                        <button
                          type="button"
                          className="pixel-btn pixel-btn-sm"
                          onClick={() => setSelectedId(null)}
                        >
                          Annuler
                        </button>
                        <button
                          type="button"
                          className={`pixel-btn pixel-btn-sm ${canAfford ? 'pixel-btn-primary' : ''}`}
                          disabled={!canAfford}
                          onClick={() => {
                            actions.buyUpgrade(inspectedNode.id);
                          }}
                        >
                          Confirmer
                        </button>
                      </div>
                    )}
                  </>
                )}
                {isConfirmMode && (isMax || !requiresMet) && (
                  <button
                    type="button"
                    className="pixel-btn pixel-btn-sm"
                    style={{ marginLeft: 'auto' }}
                    onClick={() => setSelectedId(null)}
                  >
                    Fermer
                  </button>
                )}
              </div>
            </div>
          );
        })()}
      </section>
    </div>
  );
}
