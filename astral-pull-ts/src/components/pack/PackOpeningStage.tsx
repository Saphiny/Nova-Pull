import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { BOOSTER_CONFIGS } from '../../config/balance';
import { useGameStore } from '../../store/gameState';
import {
  RARITY_METADATA,
  type BoosterTierId,
  type DrawnCard,
  type PackOpenResult,
} from '../../types/game';
import '../../styles/effects.css';
import { BoosterPack } from './BoosterPack';
import { CardFlipper } from './CardFlipper';
import { isRetroAudioMuted, setRetroAudioMuted } from './retroAudio';

export interface PackOpeningStageProps {
  initialBoosterId?: BoosterTierId;
  externalPackResult?: PackOpenResult | null;
  onPackComplete?: (result: PackOpenResult) => void;
}

type StagePhase = 'ready' | 'edge_peek' | 'revealing';

const ALL_TIER_IDS: BoosterTierId[] = [
  'standard',
  'silver',
  'gold',
  'diamond',
  'astral',
  'divine',
];

function getMaxRarityCard(cards: DrawnCard[]): DrawnCard | null {
  if (cards.length === 0) return null;
  return cards.reduce((best, current) => {
    const bestOrder = RARITY_METADATA[best.definition.rarity].order;
    const curOrder = RARITY_METADATA[current.definition.rarity].order;
    return curOrder > bestOrder ? current : best;
  }, cards[0]);
}

/**
 * Scène interactive complète d'ouverture de boosters en Pixel Art :
 * 1. Sélection du palier & découpe interactive du sachet (`BoosterPack`)
 * 2. Aperçu interactif de la tranche empilée trahissant la rareté max (`edge_peek`)
 * 3. Révélation carte par carte sur tapis de jeu avec anticipation, flash & screen shake
 */
export function PackOpeningStage({
  initialBoosterId = 'standard',
  externalPackResult = null,
  onPackComplete,
}: PackOpeningStageProps) {
  const { state, actions } = useGameStore();

  const [selectedTier, setSelectedTier] = useState<BoosterTierId>(initialBoosterId);
  const [phase, setPhase] = useState<StagePhase>('ready');
  const [activeResult, setActiveResult] = useState<PackOpenResult | null>(null);
  const [revealedIndices, setRevealedIndices] = useState<number[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [localInstantMode, setLocalInstantMode] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(() => isRetroAudioMuted());
  const [flashColor, setFlashColor] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState<boolean>(false);

  const edgePeekTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const edgeSwipeStartYRef = useRef<number | null>(null);

  const effectiveInstant = state.automationSettings.instantMode || localInstantMode;

  const visibleTiers = useMemo(() => {
    return ALL_TIER_IDS.filter((tierId) => {
      if (state.unlockedTiers.includes(tierId)) return true;
      const cond = BOOSTER_CONFIGS[tierId].unlockCondition;
      const hasUpgrade = !cond.requiredUpgradeId || (state.upgrades[cond.requiredUpgradeId] ?? 0) > 0;
      return (
        state.lifetimeShards >= cond.minLifetimeShards &&
        state.prestige.ascensionCount >= cond.minAscensions &&
        hasUpgrade
      );
    });
  }, [state.unlockedTiers, state.lifetimeShards, state.prestige.ascensionCount, state.upgrades]);

  useEffect(() => {
    return () => {
      if (edgePeekTimerRef.current !== null) {
        window.clearTimeout(edgePeekTimerRef.current);
      }
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  const triggerHighRarityJuice = (color: string) => {
    setFlashColor(color);
    setIsShaking(true);
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }
    flashTimerRef.current = window.setTimeout(() => {
      setFlashColor(null);
      setIsShaking(false);
    }, 390);
  };

  const [prevExternalResult, setPrevExternalResult] = useState<PackOpenResult | null>(null);
  if (externalPackResult !== prevExternalResult) {
    setPrevExternalResult(externalPackResult);
    if (externalPackResult) {
      setActiveResult(externalPackResult);
      setErrorMessage(null);
      if (externalPackResult.wasAutoOpened || effectiveInstant) {
        setRevealedIndices(externalPackResult.drawnCards.map((_, i) => i));
        setPhase('revealing');
      } else {
        setRevealedIndices([]);
        setPhase('edge_peek');
      }
    }
  }

  const handlePackSliced = () => {
    setErrorMessage(null);
    const result = actions.buyAndOpenBooster(selectedTier, false);

    if (!result) {
      const cfg = BOOSTER_CONFIGS[selectedTier];
      setErrorMessage(
        state.shards < cfg.costShards
          ? `Éclats insuffisants (${state.shards} / ${cfg.costShards} requis).`
          : `Impossible d'ouvrir le ${cfg.name}.`
      );
      return;
    }

    setActiveResult(result);

    if (effectiveInstant || result.wasAutoOpened) {
      setRevealedIndices(result.drawnCards.map((_, idx) => idx));
      setPhase('revealing');
      onPackComplete?.(result);
      return;
    }

    setRevealedIndices([]);
    setPhase('edge_peek');

    edgePeekTimerRef.current = window.setTimeout(() => {
      setPhase('revealing');
    }, 1500);
  };

  const handleSkipEdgePeek = () => {
    if (edgePeekTimerRef.current !== null) {
      window.clearTimeout(edgePeekTimerRef.current);
      edgePeekTimerRef.current = null;
    }
    setPhase('revealing');
  };

  const handleEdgePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    edgeSwipeStartYRef.current = e.clientY;
  };

  const handleEdgePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (edgeSwipeStartYRef.current === null) return;
    const deltaY = e.clientY - edgeSwipeStartYRef.current;
    edgeSwipeStartYRef.current = null;
    if (deltaY <= -28 || Math.abs(deltaY) < 8) {
      handleSkipEdgePeek();
    }
  };

  const handleRevealCard = (index: number) => {
    if (activeResult) {
      const card = activeResult.drawnCards[index];
      const meta = RARITY_METADATA[card.definition.rarity];
      if (meta.order >= 5) {
        triggerHighRarityJuice(meta.color);
      }
    }

    setRevealedIndices((prev) => {
      if (prev.includes(index)) return prev;
      const next = [...prev, index];
      if (activeResult && next.length === activeResult.drawnCards.length) {
        onPackComplete?.(activeResult);
      }
      return next;
    });
  };

  const handleRevealAll = () => {
    if (!activeResult) return;
    const best = getMaxRarityCard(activeResult.drawnCards);
    if (best) {
      const meta = RARITY_METADATA[best.definition.rarity];
      if (meta.order >= 5) {
        triggerHighRarityJuice(meta.color);
      }
    }
    setRevealedIndices(activeResult.drawnCards.map((_, i) => i));
    onPackComplete?.(activeResult);
  };

  const handleResetToReady = () => {
    if (edgePeekTimerRef.current !== null) {
      window.clearTimeout(edgePeekTimerRef.current);
      edgePeekTimerRef.current = null;
    }
    setActiveResult(null);
    setRevealedIndices([]);
    setErrorMessage(null);
    setFlashColor(null);
    setIsShaking(false);
    setPhase('ready');
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setRetroAudioMuted(next);
  };

  const selectedConfig = BOOSTER_CONFIGS[selectedTier];
  const canAffordSelected = state.shards >= selectedConfig.costShards;
  const maxRarityCard = activeResult ? getMaxRarityCard(activeResult.drawnCards) : null;
  const maxRarityMeta = maxRarityCard
    ? RARITY_METADATA[maxRarityCard.definition.rarity]
    : null;

  const allRevealed =
    activeResult !== null && revealedIndices.length >= activeResult.drawnCards.length;
  const newCardsCount = activeResult
    ? activeResult.drawnCards.filter((c) => c.isNew).length
    : 0;

  return (
    <section
      className={`px-stage${isShaking ? ' px-stage--shake' : ''}`}
      aria-label="Scène d'ouverture de boosters"
    >
      {/* Flash chromatique plein écran pour Légendaire+ */}
      {flashColor && (
        <div
          className="px-screen-flash"
          aria-hidden="true"
          style={{ backgroundColor: flashColor }}
        />
      )}

      {/* En-tête de la scène */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          marginBottom: 16,
          borderBottom: '3px solid #000000',
          paddingBottom: 12,
        }}
      >
        <div>
          <h2
            style={{
              margin: 0,
              fontFamily: 'var(--px-font-title)',
              fontSize: 13,
              color: 'var(--px-accent-gold)',
            }}
          >
            OUVERTURE DE BOOSTER
          </h2>
          <div style={{ fontSize: 12, color: 'var(--px-text-secondary)', marginTop: 4 }}>
            Éclats disponibles : <strong style={{ color: '#f8fafc' }}>{state.shards}</strong>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
          <button
            type="button"
            className="px-btn"
            onClick={toggleMute}
            style={{ padding: '6px 10px', fontSize: 9 }}
            aria-pressed={muted}
          >
            SFX: {muted ? 'OFF' : 'ON'}
          </button>

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 11,
              cursor: 'pointer',
              color: effectiveInstant ? 'var(--px-accent-gold)' : 'var(--px-text-secondary)',
            }}
          >
            <input
              type="checkbox"
              checked={localInstantMode}
              disabled={state.automationSettings.instantMode}
              onChange={(e) => setLocalInstantMode(e.target.checked)}
            />
            Mode instantané {state.automationSettings.instantMode ? '(Auto)' : ''}
          </label>
        </div>
      </div>

      {/* PHASE 1 : SÉLECTION & DÉCOUPE DU BOOSTER */}
      {phase === 'ready' && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
            {visibleTiers.map((tierId) => {
              const cfg = BOOSTER_CONFIGS[tierId];
              const isSelected = tierId === selectedTier;
              const affordable = state.shards >= cfg.costShards;

              return (
                <button
                  key={tierId}
                  type="button"
                  className="px-btn"
                  onClick={() => {
                    setSelectedTier(tierId);
                    setErrorMessage(null);
                  }}
                  style={{
                    borderColor: isSelected ? cfg.accentColor : '#000000',
                    backgroundColor: isSelected ? '#0f172a' : '#1e293b',
                    color: isSelected ? cfg.accentColor : '#cbd5e1',
                    opacity: affordable ? 1 : 0.7,
                  }}
                >
                  {cfg.name.replace('Booster ', '')} ({cfg.costShards})
                </button>
              );
            })}
          </div>

          <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--px-text-secondary)' }}>
            <span>{selectedConfig.description}</span>{' '}
            <strong style={{ color: canAffordSelected ? '#4ade80' : '#f43f5e' }}>
              Coût : {selectedConfig.costShards} Éclats
            </strong>
          </div>

          {errorMessage && (
            <div
              role="alert"
              style={{
                backgroundColor: '#450a0a',
                border: '3px solid #f43f5e',
                color: '#fecdd3',
                padding: '8px 12px',
                fontSize: 11,
                fontFamily: 'var(--px-font-title)',
              }}
            >
              {errorMessage}
            </div>
          )}

          <BoosterPack
            boosterId={selectedTier}
            onOpened={handlePackSliced}
            disabled={!canAffordSelected}
            instantMode={effectiveInstant}
          />
        </div>
      )}

      {/* PHASE 2 : APERÇU INTERACTIF DE LA TRANCHE (EDGE PEEK) */}
      {phase === 'edge_peek' && activeResult && maxRarityMeta && (
        <div
          onPointerDown={handleEdgePointerDown}
          onPointerUp={handleEdgePointerUp}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleSkipEdgePeek();
            }
          }}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 18,
            padding: '24px 12px',
            cursor: 'pointer',
            touchAction: 'none',
          }}
        >
          <div
            style={{
              fontFamily: 'var(--px-font-title)',
              fontSize: 11,
              color: maxRarityMeta.color,
              textAlign: 'center',
            }}
          >
            APERÇU DE LA TRANCHE — GLISSER VERS LE HAUT
          </div>

          {/* Pile étagée de tranches pixelisées */}
          <div
            className="px-edge-stack px-edge-glow"
            style={
              {
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
                padding: 10,
                backgroundColor: '#0f172a',
                border: '4px solid #000000',
                '--px-edge-color': maxRarityMeta.color,
                '--px-edge-secondary': maxRarityMeta.secondaryColor ?? maxRarityMeta.color,
              } as CSSProperties
            }
          >
            {activeResult.drawnCards.map((card, idx) => (
              <div
                key={`edge-${idx}`}
                style={{
                  width: 224,
                  height: 11,
                  marginLeft: idx * 5,
                  backgroundColor: card.edgePeekColor,
                  border: '2px solid #000000',
                  boxShadow: 'inset 0 2px 0 #ffffff44',
                }}
              />
            ))}
          </div>

          <div style={{ fontSize: 11, color: 'var(--px-text-secondary)' }}>
            Lueur détectée :{' '}
            <strong style={{ color: maxRarityMeta.color }}>
              {maxRarityMeta.isSecret && !state.discoveredRarities.includes(maxRarityMeta.id)
                ? '??? (SIGNAL INCONNU)'
                : maxRarityMeta.label.toUpperCase()}
            </strong>
          </div>

          <button type="button" className="px-btn px-btn--primary" onClick={handleSkipEdgePeek}>
            Tirer les cartes
          </button>
        </div>
      )}

      {/* PHASE 3 : RÉVÉLATION DES CARTES */}
      {phase === 'revealing' && activeResult && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <CardFlipper
            cards={activeResult.drawnCards}
            revealedIndices={revealedIndices}
            onRevealCard={handleRevealCard}
            onRevealAll={handleRevealAll}
            instantMode={effectiveInstant}
          />

          {allRevealed && (
            <div
              className="pixel-box px-badge-pop"
              style={{
                padding: 12,
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                backgroundColor: '#0f172a',
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: 12 }}>
                <span>
                  Nouvelles cartes : <strong style={{ color: '#4ade80' }}>{newCardsCount}</strong>
                </span>
                <span>
                  Éclats gagnés :{' '}
                  <strong style={{ color: 'var(--px-accent-gold)' }}>
                    +{activeResult.totalShardsEarned}
                  </strong>
                </span>
              </div>

              <button type="button" className="px-btn px-btn--primary" onClick={handleResetToReady}>
                Ouvrir un autre booster
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
