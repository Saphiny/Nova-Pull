import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { BOOSTER_CONFIGS } from '../../config/balance';
import { isBoosterVisible } from '../../engine/boosterEngine';
import { getAutoTapRatePerSec, getRequiredPackClicks } from '../../engine/economyEngine';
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
import { formatNumber } from '../ui/HeaderHud';

export interface PendingPackRequest {
  boosterId: BoosterTierId;
  pullQty: number;
  sessionId: number;
}

export interface PackOpeningStageProps {
  initialBoosterId?: BoosterTierId;
  pendingPack?: PendingPackRequest | null;
  externalPackResult?: PackOpenResult | null;
  onPackComplete?: (result: PackOpenResult) => void;
  onPackPurchased?: (result: PackOpenResult) => void;
}

type StagePhase = 'ready' | 'cracking' | 'revealing';

const MAX_DISPLAYED_CARDS = 8;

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

function selectDisplayedCards(cards: DrawnCard[]): DrawnCard[] {
  if (cards.length <= MAX_DISPLAYED_CARDS) return cards;
  const indexed = cards.map((card, idx) => ({ card, idx }));
  indexed.sort((a, b) => {
    if (a.card.isFirstRarityDiscovery !== b.card.isFirstRarityDiscovery) {
      return a.card.isFirstRarityDiscovery ? -1 : 1;
    }
    const rarityDiff =
      RARITY_METADATA[b.card.definition.rarity].order -
      RARITY_METADATA[a.card.definition.rarity].order;
    if (rarityDiff !== 0) return rarityDiff;
    if (a.card.isNew !== b.card.isNew) {
      return a.card.isNew ? -1 : 1;
    }
    return b.card.shardsEarned - a.card.shardsEarned;
  });
  const top = indexed.slice(0, MAX_DISPLAYED_CARDS).sort((a, b) => a.idx - b.idx);
  return top.map((item) => item.card);
}

/**
 * Scène interactive d'ouverture de boosters en Pixel Art :
 * 1. Sélection du palier & clics/appuis pour briser le sceau (`BoosterPack`)
 * 2. Consommation des Éclats uniquement une fois le paquet ouvert, puis révélation des cartes
 */
export function PackOpeningStage({
  initialBoosterId = 'standard',
  pendingPack = null,
  externalPackResult = null,
  onPackComplete,
  onPackPurchased,
}: PackOpeningStageProps) {
  const { state, actions } = useGameStore();

  const [selectedTier, setSelectedTier] = useState<BoosterTierId>(initialBoosterId);
  const [phase, setPhase] = useState<StagePhase>('ready');
  const [activeResult, setActiveResult] = useState<PackOpenResult | null>(null);
  const [activePending, setActivePending] = useState<PendingPackRequest | null>(null);
  const [packIndex, setPackIndex] = useState<number>(1);
  const [revealedIndices, setRevealedIndices] = useState<number[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [flashColor, setFlashColor] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState<boolean>(false);

  const flashTimerRef = useRef<number | null>(null);

  const visibleTiers = useMemo(() => {
    return ALL_TIER_IDS.filter((tierId) => isBoosterVisible(state, tierId));
  }, [state]);

  const displayedCards = useMemo(
    () => (activeResult ? selectDisplayedCards(activeResult.drawnCards) : []),
    [activeResult]
  );

  useEffect(() => {
    return () => {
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

  const [prevPendingSession, setPrevPendingSession] = useState<number | null>(null);
  if (pendingPack && pendingPack.sessionId !== prevPendingSession) {
    setPrevPendingSession(pendingPack.sessionId);
    setActivePending(pendingPack);
    setPackIndex(1);
    setActiveResult(null);
    setSelectedTier(pendingPack.boosterId);
    setRevealedIndices([]);
    setErrorMessage(null);
    setPhase('cracking');
  }

  const [prevExternalResult, setPrevExternalResult] = useState<PackOpenResult | null>(null);
  if (externalPackResult !== prevExternalResult) {
    setPrevExternalResult(externalPackResult);
    if (externalPackResult) {
      const shown = selectDisplayedCards(externalPackResult.drawnCards);
      setActiveResult(externalPackResult);
      setActivePending(null);
      setPackIndex(1);
      setSelectedTier(externalPackResult.boosterId);
      setErrorMessage(null);
      if (externalPackResult.wasAutoOpened) {
        setRevealedIndices(shown.map((_, i) => i));
      } else {
        setRevealedIndices([]);
      }
      setPhase('revealing');
    }
  }

  const executePackPurchase = (boosterId: BoosterTierId, pullQty: number): PackOpenResult | null => {
    const first = actions.buyAndOpenBooster(boosterId, false);
    if (!first) return null;
    if (pullQty <= 1) return first;

    const allDrawn = [...first.drawnCards];
    let totalShardsEarned = first.totalShardsEarned;
    for (let i = 1; i < pullQty; i++) {
      const next = actions.buyAndOpenBooster(boosterId, false);
      if (!next) break;
      allDrawn.push(...next.drawnCards);
      totalShardsEarned += next.totalShardsEarned;
    }

    return {
      ...first,
      drawnCards: allDrawn,
      totalShardsEarned,
    };
  };

  const handlePendingCracked = () => {
    if (!activePending) return;
    setErrorMessage(null);
    const result = executePackPurchase(activePending.boosterId, 1);
    if (!result) {
      const cfg = BOOSTER_CONFIGS[activePending.boosterId];
      setErrorMessage(`Éclats insuffisants pour ouvrir le ${cfg.name}.`);
      setPhase('ready');
      return;
    }
    setActiveResult(result);
    setRevealedIndices([]);
    setPhase('revealing');
    if (packIndex >= activePending.pullQty) {
      onPackPurchased?.(result);
    }
  };

  const handleNextPendingPack = () => {
    if (!activePending) return;
    setPackIndex((prev) => prev + 1);
    setActiveResult(null);
    setRevealedIndices([]);
    setErrorMessage(null);
    setFlashColor(null);
    setIsShaking(false);
    setPhase('cracking');
  };

  const handleSkipRemainingPacks = (remainingCount: number) => {
    if (!activePending || remainingCount <= 0) return;
    setErrorMessage(null);
    const result = executePackPurchase(activePending.boosterId, remainingCount);
    if (!result) {
      const cfg = BOOSTER_CONFIGS[activePending.boosterId];
      setErrorMessage(`Éclats insuffisants pour ouvrir les ${cfg.name} restants.`);
      setPhase('ready');
      return;
    }
    setPackIndex(activePending.pullQty);
    setActiveResult(result);
    setRevealedIndices([]);
    setPhase('revealing');
    onPackPurchased?.(result);
  };

  const handlePackSliced = () => {
    setErrorMessage(null);
    const result = executePackPurchase(selectedTier, 1);

    if (!result) {
      const cfg = BOOSTER_CONFIGS[selectedTier];
      setErrorMessage(
        state.shards < cfg.costShards
          ? `Éclats insuffisants (${formatNumber(state.shards)} / ${formatNumber(cfg.costShards)} requis).`
          : `Impossible d'ouvrir le ${cfg.name}.`
      );
      return;
    }

    const shown = selectDisplayedCards(result.drawnCards);
    setActiveResult(result);

    if (result.wasAutoOpened) {
      setRevealedIndices(shown.map((_, idx) => idx));
      setPhase('revealing');
      onPackComplete?.(result);
      return;
    }

    setRevealedIndices([]);
    setPhase('revealing');
  };

  const handleRevealCard = (index: number) => {
    const card = displayedCards[index];
    if (card) {
      const meta = RARITY_METADATA[card.definition.rarity];
      if (meta.order >= 5) {
        triggerHighRarityJuice(meta.color);
      }
    }

    setRevealedIndices((prev) => {
      if (prev.includes(index)) return prev;
      const next = [...prev, index];
      if (activeResult && next.length === displayedCards.length) {
        onPackComplete?.(activeResult);
      }
      return next;
    });
  };

  const handleRevealAll = () => {
    if (!activeResult) return;
    const best = getMaxRarityCard(displayedCards);
    if (best) {
      const meta = RARITY_METADATA[best.definition.rarity];
      if (meta.order >= 5) {
        triggerHighRarityJuice(meta.color);
      }
    }
    setRevealedIndices(displayedCards.map((_, i) => i));
    onPackComplete?.(activeResult);
  };

  const handleResetToReady = () => {
    setActiveResult(null);
    setRevealedIndices([]);
    setErrorMessage(null);
    setFlashColor(null);
    setIsShaking(false);
    setPhase('ready');
  };

  const selectedConfig = BOOSTER_CONFIGS[selectedTier];
  const canAffordSelected = state.shards >= selectedConfig.costShards;
  const canRevealAll = (state.upgrades['reveal_all_skill'] ?? 0) > 0;
  const requiredClicks = getRequiredPackClicks(
    state,
    activePending ? activePending.boosterId : activeResult ? activeResult.boosterId : selectedTier
  );
  const autoTapRatePerSec = getAutoTapRatePerSec(state);

  const allRevealed =
    activeResult !== null && revealedIndices.length >= displayedCards.length;
  const newCardsCount = activeResult
    ? activeResult.drawnCards.filter((c) => c.isNew).length
    : 0;
  const hiddenExtraCount = activeResult
    ? Math.max(0, activeResult.drawnCards.length - displayedCards.length)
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
        className="px-stage-header"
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
            className="px-stage-title"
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
            Éclats : <strong style={{ color: '#f8fafc' }}>◆ {formatNumber(state.shards)}</strong>
          </div>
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
                  {cfg.name.replace('Booster ', '')}
                </button>
              );
            })}
          </div>

          <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--px-text-secondary)' }}>
            <span>{selectedConfig.description}</span>{' '}
            <strong style={{ color: canAffordSelected ? '#4ade80' : '#f43f5e' }}>
              Coût : {formatNumber(selectedConfig.costShards)} Éclats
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
            requiredClicks={requiredClicks}
            autoTapRatePerSec={autoTapRatePerSec}
          />
        </div>
      )}

      {/* PHASE 1B : OUVERTURE PAR CLICS / APPUIS (Éclats consommés uniquement à la fin) */}
      {phase === 'cracking' && activePending && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, padding: '8px 0' }}>
          {activePending.pullQty > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
              <span className="pixel-badge" style={{ color: 'var(--px-accent-gold)', fontSize: 12 }}>
                Paquet {packIndex} / {activePending.pullQty}
              </span>
              {activePending.pullQty - packIndex + 1 > 1 && (
                <button
                  type="button"
                  className="pixel-btn pixel-btn-sm pixel-btn-gold"
                  onClick={() => handleSkipRemainingPacks(activePending.pullQty - packIndex + 1)}
                >
                  ⚡ Ouvrir le reste (×{activePending.pullQty - packIndex + 1})
                </button>
              )}
            </div>
          )}
          <div style={{ fontSize: 12, color: 'var(--px-text-secondary)', textAlign: 'center' }}>
            Cliquez ou tapez sur le paquet pour l’ouvrir !
          </div>
          <BoosterPack
            key={`${activePending.boosterId}-${activePending.sessionId}-${packIndex}`}
            boosterId={activePending.boosterId}
            onOpened={handlePendingCracked}
            requiredClicks={requiredClicks}
            autoTapRatePerSec={autoTapRatePerSec}
          />
        </div>
      )}

      {/* PHASE 2 : RÉVÉLATION DES CARTES */}
      {phase === 'revealing' && activeResult && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {activePending && activePending.pullQty > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <span className="pixel-badge" style={{ color: 'var(--px-accent-gold)', fontSize: 11 }}>
                Paquet {packIndex} / {activePending.pullQty}
              </span>
            </div>
          )}

          {hiddenExtraCount > 0 && (
            <div
              className="pixel-inset"
              style={{
                padding: '6px 10px',
                fontSize: 11,
                color: 'var(--px-text-secondary)',
                textAlign: 'center',
              }}
            >
              Affichage des <strong style={{ color: 'var(--px-accent-gold)' }}>8 meilleures cartes</strong> sur{' '}
              <strong>{activeResult.drawnCards.length}</strong> tirées (+{hiddenExtraCount} cartes ajoutées à l’album / recyclées).
            </div>
          )}

          <CardFlipper
            cards={displayedCards}
            revealedIndices={revealedIndices}
            onRevealCard={handleRevealCard}
            onRevealAll={handleRevealAll}
            canRevealAll={canRevealAll}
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
                    +{formatNumber(activeResult.totalShardsEarned)}
                  </strong>
                </span>
              </div>

              {activePending && packIndex < activePending.pullQty ? (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {activePending.pullQty - packIndex > 1 && (
                    <button
                      type="button"
                      className="pixel-btn pixel-btn-sm"
                      onClick={() => handleSkipRemainingPacks(activePending.pullQty - packIndex)}
                    >
                      ⚡ Passer le reste (×{activePending.pullQty - packIndex})
                    </button>
                  )}
                  <button
                    type="button"
                    className="px-btn px-btn--gold"
                    onClick={handleNextPendingPack}
                  >
                    Paquet suivant ({packIndex + 1} / {activePending.pullQty}) →
                  </button>
                </div>
              ) : (
                <button type="button" className="px-btn px-btn--primary" onClick={handleResetToReady}>
                  Ouvrir un autre booster
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
