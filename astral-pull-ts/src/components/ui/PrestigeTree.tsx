import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { ECONOMY_CONSTANTS, UPGRADE_NODES } from '../../config/balance';
import { getUpgradeCost, isUpgradeVisible } from '../../engine/economyEngine';
import {
  calculateGlobalPrestigeMultiplier,
  getPrestigeMaxedProgress,
} from '../../engine/prestigeEngine';
import { useGameStore } from '../../store/gameState';
import type { UpgradeNode } from '../../types/game';
import { formatNumber } from './HeaderHud';

interface TreeNodePos {
  id: string;
  col: 0 | 1 | 2;
  row: 0 | 1 | 2 | 3;
  shortLabel: string;
  color: string;
}

const TREE_LAYOUT: TreeNodePos[] = [
  { id: 'prestige_shard_mult', col: 1, row: 0, shortLabel: 'Harmonie', color: '#fbbf24' },
  { id: 'limit_break_1', col: 0, row: 1, shortLabel: 'Plafond', color: '#4ade80' },
  { id: 'unlock_diamond', col: 1, row: 1, shortLabel: 'Diamant', color: '#60a5fa' },
  { id: 'prestige_luck', col: 2, row: 1, shortLabel: 'Chance', color: '#38bdf8' },
  { id: 'prestige_starter_shards', col: 0, row: 2, shortLabel: 'Héritage', color: '#f59e0b' },
  { id: 'unlock_astral', col: 1, row: 2, shortLabel: 'Astral', color: '#e879f9' },
  { id: 'prestige_threshold_reduction', col: 2, row: 2, shortLabel: 'Seuils', color: '#fb7185' },
  { id: 'prestige_pp_boost', col: 0, row: 3, shortLabel: 'Moisson', color: '#fef08a' },
  { id: 'unlock_divine', col: 1, row: 3, shortLabel: 'Divin', color: '#22d3ee' },
  { id: 'prestige_keep_auto', col: 2, row: 3, shortLabel: 'Mémoire', color: '#a855f7' },
];

const NODE_POS_MAP: Record<string, TreeNodePos> = Object.fromEntries(
  TREE_LAYOUT.map((p) => [p.id, p])
);

function getNodeCenter(pos: TreeNodePos): { x: number; y: number } {
  return {
    x: pos.col * 100 + 50,
    y: pos.row * 100 + 50,
  };
}

function SkillNodeIcon({ id, color, locked }: { id: string; color: string; locked: boolean }) {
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
      {id === 'prestige_shard_mult' && (
        <>
          <rect x="5" y="1" width="2" height="10" fill={main} />
          <rect x="1" y="5" width="10" height="2" fill={main} />
          <rect x="3" y="3" width="6" height="6" fill={main} />
          <rect x="5" y="5" width="2" height="2" fill={hi} />
        </>
      )}
      {id === 'limit_break_1' && (
        <>
          <rect x="5" y="1" width="2" height="2" fill={hi} />
          <rect x="3" y="3" width="6" height="2" fill={main} />
          <rect x="2" y="5" width="8" height="2" fill={main} />
          <rect x="4" y="7" width="4" height="4" fill={main} />
        </>
      )}
      {id === 'prestige_luck' && (
        <>
          <rect x="4" y="2" width="4" height="2" fill={main} />
          <rect x="2" y="4" width="8" height="4" fill={main} />
          <rect x="4" y="8" width="4" height="2" fill={main} />
          <rect x="5" y="5" width="2" height="2" fill={hi} />
          <rect x="2" y="2" width="1" height="1" fill={hi} />
          <rect x="9" y="9" width="1" height="1" fill={hi} />
        </>
      )}
      {id === 'prestige_threshold_reduction' && (
        <>
          <rect x="2" y="1" width="8" height="2" fill={main} />
          <rect x="4" y="3" width="4" height="2" fill={hi} />
          <rect x="5" y="5" width="2" height="2" fill={main} />
          <rect x="4" y="7" width="4" height="2" fill={hi} />
          <rect x="2" y="9" width="8" height="2" fill={main} />
        </>
      )}
      {id === 'prestige_starter_shards' && (
        <>
          <rect x="5" y="1" width="2" height="3" fill={hi} />
          <rect x="3" y="4" width="6" height="6" fill={main} />
          <rect x="5" y="6" width="2" height="2" fill={hi} />
        </>
      )}
      {id === 'prestige_pp_boost' && (
        <>
          <rect x="2" y="2" width="3" height="3" fill={main} />
          <rect x="7" y="2" width="3" height="3" fill={hi} />
          <rect x="4" y="5" width="4" height="5" fill={main} />
          <rect x="5" y="6" width="2" height="2" fill={hi} />
        </>
      )}
      {id === 'prestige_keep_auto' && (
        <>
          <rect x="3" y="2" width="6" height="8" fill={main} />
          <rect x="5" y="4" width="2" height="4" fill={hi} />
          <rect x="4" y="5" width="4" height="2" fill={hi} />
        </>
      )}
      {id === 'unlock_diamond' && (
        <>
          <rect x="5" y="1" width="2" height="2" fill={hi} />
          <rect x="3" y="3" width="6" height="2" fill={main} />
          <rect x="1" y="5" width="10" height="2" fill={main} />
          <rect x="3" y="7" width="6" height="2" fill={main} />
          <rect x="5" y="9" width="2" height="2" fill={main} />
          <rect x="5" y="4" width="2" height="3" fill={hi} />
        </>
      )}
      {id === 'unlock_astral' && (
        <>
          <rect x="3" y="1" width="6" height="2" fill={main} />
          <rect x="1" y="3" width="2" height="6" fill={main} />
          <rect x="9" y="3" width="2" height="6" fill={main} />
          <rect x="3" y="9" width="6" height="2" fill={main} />
          <rect x="4" y="4" width="4" height="4" fill={hi} />
          <rect x="5" y="5" width="2" height="2" fill={main} />
        </>
      )}
      {id === 'unlock_divine' && (
        <>
          <rect x="4" y="1" width="4" height="1" fill={hi} />
          <rect x="1" y="4" width="3" height="2" fill={main} />
          <rect x="8" y="4" width="3" height="2" fill={main} />
          <rect x="2" y="6" width="2" height="2" fill={main} />
          <rect x="8" y="6" width="2" height="2" fill={main} />
          <rect x="4" y="3" width="4" height="7" fill={main} />
          <rect x="5" y="4" width="2" height="4" fill={hi} />
        </>
      )}
    </svg>
  );
}

function formatPrestigeEffect(node: UpgradeNode, level: number): string {
  switch (node.id) {
    case 'prestige_shard_mult': {
      const mult = Math.pow(1 + node.effectPerLevel, level);
      return `Actuel : ×${mult.toFixed(2)} Éclats`;
    }
    case 'limit_break_1':
      return `Actuel : +${level * node.effectPerLevel} doublons max`;
    case 'prestige_luck':
      return `Actuel : +${Math.round(level * node.effectPerLevel * 100)}% chance`;
    case 'prestige_threshold_reduction': {
      const red = Math.round((1 - Math.pow(1 - node.effectPerLevel, level)) * 100);
      return `Actuel : -${red}% seuils`;
    }
    case 'prestige_starter_shards':
      return `Actuel : ${formatNumber(ECONOMY_CONSTANTS.STARTING_SHARDS * Math.pow(4, level))} ◆ au départ`;
    case 'prestige_pp_boost':
      return `Actuel : +${Math.round(level * node.effectPerLevel * 100)}% PP`;
    case 'prestige_keep_auto':
      return level > 0 ? 'Auto-Ouverture conservée !' : 'Conserve Auto + Révélation';
    default:
      return level > 0 ? 'Débloqué !' : 'Non débloqué';
  }
}

export function PrestigeTree() {
  const { state, pendingAscensionPoints, actions, triggerCosmicAscension } = useGameStore();
  const [confirmAscend, setConfirmAscend] = useState(false);
  const [confirmCosmic, setConfirmCosmic] = useState(false);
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

  const prestigeNodes = UPGRADE_NODES.filter((n) => n.currency === 'ascensionPoints');
  const nodeById = Object.fromEntries(prestigeNodes.map((n) => [n.id, n]));
  const prestigeProgress = getPrestigeMaxedProgress(state);

  const projectedTotalPP = state.prestige.totalAscensionPointsEarned + pendingAscensionPoints;
  const projectedMult = calculateGlobalPrestigeMultiplier(projectedTotalPP);

  const handleAscend = () => {
    if (pendingAscensionPoints < 1) return;
    if (!confirmAscend) {
      setConfirmAscend(true);
      return;
    }
    actions.triggerAscension();
    setConfirmAscend(false);
  };

  const handleCosmicAscend = () => {
    if (!prestigeProgress.allMaxed) return;
    if (!confirmCosmic) {
      setConfirmCosmic(true);
      return;
    }
    triggerCosmicAscension();
    setConfirmCosmic(false);
  };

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
      {/* En-tête compact Prestige & Ascension */}
      <section className="pixel-box" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <h2 style={{ fontSize: 13, color: 'var(--px-accent-gold)' }}>ARBRE DE PRESTIGE</h2>
            <div style={{ fontSize: 10, color: 'var(--px-text-secondary)', marginTop: 2 }}>
              PP dispos : <strong style={{ color: 'var(--px-accent-gold)' }}>✦ {formatNumber(state.prestige.ascensionPoints)}</strong>
              {' · '}Mult : <strong style={{ color: 'var(--px-accent-purple)' }}>×{state.prestige.globalMultiplier.toFixed(2)}</strong>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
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
              className={`pixel-btn pixel-btn-sm ${pendingAscensionPoints >= 1 ? 'pixel-btn-gold' : ''}`}
              disabled={pendingAscensionPoints < 1}
              onClick={handleAscend}
              title={`Gain : +${formatNumber(pendingAscensionPoints)} PP (×${projectedMult.toFixed(2)})`}
            >
              {confirmAscend
                ? `Confirmer (+${formatNumber(pendingAscensionPoints)} PP)`
                : pendingAscensionPoints >= 1
                  ? `★ Ascension (+${formatNumber(pendingAscensionPoints)} PP)`
                  : `Ascension (${Math.min(100, Math.round((state.runShards / ECONOMY_CONSTANTS.ASCENSION_THRESHOLD_SHARDS) * 100))}%)`}
            </button>
          </div>
        </div>
      </section>

      {/* Arbre de compétences interactif */}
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
          PC : survoler pour les détails · Mobile : maintenir appuyé · Cliquer pour acheter
        </div>

        {/* Graphe 3 colonnes × 4 rangées avec connecteurs SVG */}
        <div className="skill-tree-canvas">
          <svg
            className="skill-tree-lines"
            viewBox="0 0 300 400"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {TREE_LAYOUT.map((childPos) => {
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
                    stroke={childUnlocked ? '#fbbf24' : parentUnlocked ? '#38bdf8' : '#334155'}
                    strokeWidth={childUnlocked ? 5 : 4}
                    strokeDasharray={parentUnlocked ? undefined : '6 6'}
                    vectorEffect="non-scaling-stroke"
                  />
                );
              });
            })}
          </svg>

          <div className="skill-tree-grid">
            {TREE_LAYOUT.map((pos) => {
              const node = nodeById[pos.id];
              if (!node || !isUpgradeVisible(state, node)) return null;

              const level = state.upgrades[node.id] ?? 0;
              const isMax = level >= node.maxLevel;
              const requiresMet = node.requires.every((reqId) => (state.upgrades[reqId] ?? 0) > 0);
              const cost = getUpgradeCost(node.id, level);
              const canAfford = !isMax && requiresMet && state.prestige.ascensionPoints >= cost;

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
                    style={{ borderColor: isMax ? '#fbbf24' : requiresMet ? pos.color : '#1e293b' }}
                    onPointerEnter={(e) => handleNodePointerEnter(node.id, e)}
                    onPointerLeave={handleNodePointerLeave}
                    onPointerDown={(e) => handleNodePointerDown(node.id, e)}
                    onPointerUp={(e) => handleNodePointerUp(node, e)}
                    onPointerCancel={handleNodePointerCancel}
                    onContextMenu={(e) => e.preventDefault()}
                    aria-label={`${node.name} (${level}/${node.maxLevel})`}
                  >
                    <SkillNodeIcon id={node.id} color={pos.color} locked={!requiresMet} />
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

        {/* Infobulle flottante / fixe au survol (PC) ou maintien du doigt (mobile) */}
        {inspectedNode && inspectedPos && (() => {
          const level = state.upgrades[inspectedNode.id] ?? 0;
          const isMax = level >= inspectedNode.maxLevel;
          const requiresMet = inspectedNode.requires.every((r) => (state.upgrades[r] ?? 0) > 0);
          const cost = getUpgradeCost(inspectedNode.id, level);
          const canAfford = !isMax && requiresMet && state.prestige.ascensionPoints >= cost;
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
                {formatPrestigeEffect(inspectedNode, level)}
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
                      <strong style={{ color: canAfford ? 'var(--px-accent-gold)' : 'var(--px-accent-red)' }}>
                        ✦ {formatNumber(cost)} PP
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
                          className={`pixel-btn pixel-btn-sm ${canAfford ? 'pixel-btn-gold' : ''}`}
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

      {/* Ascension Cosmique (au-dessus du Prestige, débloquée quand tout le Prestige est au max) */}
      <section
        className="pixel-box"
        style={{
          padding: 12,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          borderColor: prestigeProgress.allMaxed ? '#e879f9' : '#000000',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <h3 style={{ fontSize: 12, color: '#e879f9' }}>
              ✦ ASCENSION COSMIQUE {(state.cosmicAscensionCount ?? 0) > 0 ? `(Niv. ${state.cosmicAscensionCount})` : ''}
            </h3>
            <div style={{ fontSize: 10, color: 'var(--px-text-secondary)', marginTop: 2 }}>
              Complétez 100 % de l’Arbre de Prestige ({prestigeProgress.maxed}/{prestigeProgress.total}) pour repartir de zéro avec des raretés de 1★ à 5★ sur toutes les cartes.
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            {confirmCosmic && (
              <button
                type="button"
                className="pixel-btn pixel-btn-sm"
                onClick={() => setConfirmCosmic(false)}
              >
                Annuler
              </button>
            )}
            <button
              type="button"
              className={`pixel-btn pixel-btn-sm ${prestigeProgress.allMaxed ? 'pixel-btn-gold' : ''}`}
              disabled={!prestigeProgress.allMaxed}
              onClick={handleCosmicAscend}
            >
              {confirmCosmic
                ? 'Confirmer (Remise à 0 + Cartes 1★-5★)'
                : prestigeProgress.allMaxed
                  ? '✦ Ascension Cosmique'
                  : `Verrouillé (${prestigeProgress.maxed}/${prestigeProgress.total})`}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
