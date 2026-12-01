import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { RARITY_METADATA, type DrawnCard } from '../../types/game';
import { ECONOMY_CONSTANTS } from '../../config/balance';
import { formatNumber } from '../ui/HeaderHud';
import { AnticipationAura } from './AnticipationAura';
import { CardBackArtworkSvg, CardIllustrationSvg } from './PixelArtSprites';
import { playAnticipation, playCardFlip, playShardGain } from '../../audio/soundEngine';

export interface CardFlipperProps {
  cards: DrawnCard[];
  revealedIndices: number[];
  onRevealCard: (index: number) => void;
  onRevealAll: () => void;
  instantMode?: boolean;
}

interface ConfettiBit {
  id: number;
  cx: number;
  cy: number;
  color: string;
}

const SWIPE_FLIP_THRESHOLD_PX = 36;

/**
 * Dos de carte pixel art enrichi avec indication de tranche.
 */
function CardBack({ edgePeekColor }: { edgePeekColor: string }) {
  return (
    <div
      className="px-card-back"
      style={{
        position: 'relative',
        backgroundColor: '#090d16',
        border: '2px solid #000000',
        boxShadow: '5px 5px 0 #000000',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <CardBackArtworkSvg edgePeekColor={edgePeekColor} />
      <div
        className="px-card-back-hint"
        style={{
          position: 'absolute',
          bottom: 10,
          left: 14,
          right: 14,
          backgroundColor: '#000000cc',
          border: '2px solid #334155',
          padding: '3px 4px',
          fontFamily: 'var(--px-font-title)',
          fontSize: 8,
          color: '#cbd5e1',
          textAlign: 'center',
        }}
      >
        CLIC / GLISSER
      </div>
    </div>
  );
}

/**
 * Grille interactive de retournement des cartes sur tapis de jeu cosmique,
 * avec Full Art (Légendaire+), gemmes de rareté, confettis pixel et audio 8-bit.
 */
export function CardFlipper({
  cards,
  revealedIndices,
  onRevealCard,
  onRevealAll,
  instantMode = false,
}: CardFlipperProps) {
  const [chargingIndex, setChargingIndex] = useState<number | null>(null);
  const [confettiByCard, setConfettiByCard] = useState<Record<number, ConfettiBit[]>>({});
  const swipeStartXRef = useRef<Record<number, number>>({});
  const chargeTimerRef = useRef<number | null>(null);
  const confettiIdRef = useRef<number>(0);

  const revealedSet = new Set(revealedIndices);
  const allRevealed = cards.length > 0 && revealedIndices.length >= cards.length;

  useEffect(() => {
    return () => {
      if (chargeTimerRef.current !== null) {
        window.clearTimeout(chargeTimerRef.current);
      }
    };
  }, []);

  const spawnCardConfetti = (index: number, color: string, secondary?: string) => {
    const bits: ConfettiBit[] = [];
    for (let i = 0; i < 10; i++) {
      confettiIdRef.current += 1;
      const angle = (Math.PI * 2 * i) / 10;
      const dist = 36 + (i % 3) * 18;
      bits.push({
        id: confettiIdRef.current,
        cx: Math.round(Math.cos(angle) * dist),
        cy: Math.round(Math.sin(angle) * dist - 14),
        color: i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? color : (secondary ?? '#fbbf24'),
      });
    }
    setConfettiByCard((prev) => ({ ...prev, [index]: bits }));
  };

  const completeReveal = (index: number, card: DrawnCard) => {
    const meta = RARITY_METADATA[card.definition.rarity];
    playCardFlip(card.definition.rarity, card.isNew);
    if (card.shardsEarned > 0) {
      playShardGain(card.isCappedDuplicate);
    }
    if (card.isNew || meta.order >= 5) {
      spawnCardConfetti(index, meta.color, meta.secondaryColor);
    }
    onRevealCard(index);
  };

  const handleTriggerFlip = (index: number, card: DrawnCard) => {
    if (revealedSet.has(index) || chargingIndex !== null) return;

    if (!instantMode && card.anticipationLevel > 0) {
      playAnticipation(card.anticipationLevel);
    }

    if (!instantMode && card.anticipationLevel === 3) {
      setChargingIndex(index);
      chargeTimerRef.current = window.setTimeout(() => {
        setChargingIndex(null);
        completeReveal(index, card);
      }, 520);
      return;
    }

    completeReveal(index, card);
  };

  const handlePointerDown = (index: number, e: ReactPointerEvent<HTMLDivElement>) => {
    if (revealedSet.has(index)) return;
    swipeStartXRef.current[index] = e.clientX;
  };

  const handlePointerUp = (index: number, card: DrawnCard, e: ReactPointerEvent<HTMLDivElement>) => {
    if (revealedSet.has(index)) return;
    const startX = swipeStartXRef.current[index];
    delete swipeStartXRef.current[index];
    if (startX === undefined) return;

    const deltaX = Math.abs(e.clientX - startX);
    if (deltaX >= SWIPE_FLIP_THRESHOLD_PX || deltaX < 8) {
      handleTriggerFlip(index, card);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Barre d'actions */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <span style={{ fontSize: 12, color: 'var(--px-text-secondary)' }}>
          CARTES RÉVÉLÉES : {revealedIndices.length} / {cards.length}
        </span>

        {!allRevealed && (
          <button
            type="button"
            className="px-btn px-btn--gold"
            onClick={() => {
              if (chargeTimerRef.current !== null) {
                window.clearTimeout(chargeTimerRef.current);
                chargeTimerRef.current = null;
              }
              setChargingIndex(null);
              const unrevealed = cards.filter((_, idx) => !revealedSet.has(idx));
              const bestUnrevealed = unrevealed.reduce<DrawnCard | null>((best, cur) => {
                if (!best) return cur;
                return RARITY_METADATA[cur.definition.rarity].order >
                  RARITY_METADATA[best.definition.rarity].order
                  ? cur
                  : best;
              }, null);
              if (bestUnrevealed) {
                playCardFlip(bestUnrevealed.definition.rarity, unrevealed.some((c) => c.isNew));
              } else {
                playCardFlip('rare', false);
              }
              if (unrevealed.some((c) => c.shardsEarned > 0)) {
                playShardGain(unrevealed.some((c) => c.isCappedDuplicate));
              }
              onRevealAll();
            }}
          >
            Tout révéler
          </button>
        )}
      </div>

      {/* Tapis de jeu cosmique (Playmat) */}
      <div className="px-playmat">
        <div className="px-playmat-grid">
          {cards.map((card, index) => {
            const isRevealed = revealedSet.has(index);
            const isCharging = chargingIndex === index;
            const rarityMeta = RARITY_METADATA[card.definition.rarity];
            const isHolo = rarityMeta.order >= 4;
            const isFullArt = rarityMeta.order >= 5;
            const isDualBorder = rarityMeta.order >= 6;
            const hasCornerGems = rarityMeta.order >= 3;
            const bits = confettiByCard[index] ?? [];

            return (
              <div
                key={`${card.definition.id}-${index}`}
                className="px-card-slot"
                onPointerDown={(e) => handlePointerDown(index, e)}
                onPointerUp={(e) => handlePointerUp(index, card, e)}
                role={isRevealed ? 'article' : 'button'}
                tabIndex={isRevealed ? -1 : 0}
                aria-label={
                  isRevealed
                    ? `${card.definition.name} (${rarityMeta.label})`
                    : `Retourner la carte ${index + 1}`
                }
                onKeyDown={(e) => {
                  if (!isRevealed && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    handleTriggerFlip(index, card);
                  }
                }}
                style={{ cursor: isRevealed ? 'default' : 'pointer' }}
              >
                {/* Confettis pixelisés à la révélation */}
                {bits.map((b) => (
                  <span
                    key={b.id}
                    className="px-confetti-pixel"
                    style={
                      {
                        left: 90,
                        top: 120,
                        backgroundColor: b.color,
                        '--px-cx': `${b.cx}px`,
                        '--px-cy': `${b.cy}px`,
                      } as CSSProperties
                    }
                  />
                ))}

                <AnticipationAura
                  level={card.anticipationLevel}
                  color={rarityMeta.color}
                  secondaryColor={rarityMeta.secondaryColor}
                  active={!isRevealed}
                  isCharging={isCharging}
                >
                  {!isRevealed ? (
                    <CardBack edgePeekColor={card.edgePeekColor} />
                  ) : (
                    <div
                      className={`px-card-flipped${isDualBorder ? ' px-card-dual-border' : ''}`}
                      style={
                        {
                          position: 'relative',
                          backgroundColor: card.definition.palette.background,
                          border: `4px solid ${rarityMeta.color}`,
                          boxShadow: `inset 3px 3px 0 ${card.definition.palette.secondary}, inset -3px -3px 0 #000000, 5px 5px 0 #000000`,
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          overflow: 'hidden',
                          '--px-card-primary': rarityMeta.color,
                          '--px-card-secondary': rarityMeta.secondaryColor ?? '#ffffff',
                        } as CSSProperties
                      }
                    >
                      {/* Illustration Full Art en arrière-plan pour Légendaire+ */}
                      {isFullArt && (
                        <div
                          aria-hidden="true"
                          style={{
                            position: 'absolute',
                            inset: 0,
                            zIndex: 1,
                            opacity: 0.92,
                          }}
                        >
                          <CardIllustrationSvg definition={card.definition} fullArt />
                        </div>
                      )}

                      {/* Gemmes d'angle pour Rare+ */}
                      {hasCornerGems && (
                        <>
                          <span
                            aria-hidden="true"
                            style={{
                              position: 'absolute',
                              top: 2,
                              left: 2,
                              width: 6,
                              height: 6,
                              backgroundColor: rarityMeta.secondaryColor ?? rarityMeta.color,
                              border: '1px solid #000000',
                              zIndex: 6,
                            }}
                          />
                          <span
                            aria-hidden="true"
                            style={{
                              position: 'absolute',
                              top: 2,
                              right: 2,
                              width: 6,
                              height: 6,
                              backgroundColor: rarityMeta.secondaryColor ?? rarityMeta.color,
                              border: '1px solid #000000',
                              zIndex: 6,
                            }}
                          />
                        </>
                      )}

                      {/* Reflet holographique pixelisé pour Épique+ */}
                      {isHolo && <div className="px-holo-sheen" aria-hidden="true" />}

                      {/* En-tête : Rareté, étoiles & Badges */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, zIndex: 3 }}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 4,
                            backgroundColor: '#000000cc',
                            border: `2px solid ${rarityMeta.color}`,
                            padding: '3px 5px',
                          }}
                        >
                          <span
                            style={{
                              fontFamily: 'var(--px-font-title)',
                              fontSize: 7,
                              color: rarityMeta.color,
                              textTransform: 'uppercase',
                            }}
                          >
                            {rarityMeta.label}
                          </span>
                          <span
                            style={{
                              fontSize: 9,
                              color: rarityMeta.secondaryColor ?? rarityMeta.color,
                              letterSpacing: 1,
                            }}
                          >
                            {'★'.repeat(Math.min(5, rarityMeta.order))}
                          </span>
                        </div>

                        {(card.isNew || card.isFirstRarityDiscovery) && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                            {card.isNew && (
                              <span
                                className="px-badge-pop"
                                style={{
                                  fontFamily: 'var(--px-font-title)',
                                  fontSize: 8,
                                  backgroundColor: '#16a34a',
                                  color: '#ffffff',
                                  border: '2px solid #000000',
                                  padding: '2px 5px',
                                }}
                              >
                                NOUVEAU !
                              </span>
                            )}

                            {card.isFirstRarityDiscovery && (
                              <span
                                className="px-badge-pop"
                                style={{
                                  fontFamily: 'var(--px-font-title)',
                                  fontSize: 7,
                                  backgroundColor: '#7e22ce',
                                  color: '#fef08a',
                                  border: '2px solid #000000',
                                  padding: '2px 5px',
                                }}
                              >
                                RARETÉ !
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Illustration encadrée pour Commune -> Épique */}
                      {!isFullArt ? (
                        <div className="px-card-art-wrap" style={{ display: 'flex', justifyContent: 'center', zIndex: 3 }}>
                          <CardIllustrationSvg definition={card.definition} />
                        </div>
                      ) : (
                        <div className="px-card-fullart-spacer" style={{ flex: 1 }} />
                      )}

                      {/* Nom, Description & Pied de carte (fond sombre lisible en Full Art) */}
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 5,
                          zIndex: 3,
                          backgroundColor: isFullArt ? '#000000cc' : 'transparent',
                          border: isFullArt ? `2px solid ${rarityMeta.color}` : 'none',
                          padding: isFullArt ? 6 : 0,
                        }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'baseline',
                              gap: 4,
                            }}
                          >
                            <div
                              className="px-card-name"
                              style={{
                                fontFamily: 'var(--px-font-title)',
                                fontSize: 9,
                                color: '#f8fafc',
                                lineHeight: 1.3,
                              }}
                            >
                              {card.definition.name}
                            </div>
                            <span style={{ fontSize: 10, color: '#cbd5e1', flexShrink: 0 }}>
                              x{card.newCount}
                            </span>
                          </div>
                          <div
                            className="px-card-flavor"
                            style={{
                              fontSize: 10,
                              color: '#cbd5e1',
                              lineHeight: 1.25,
                            }}
                          >
                            {card.definition.flavorText}
                          </div>
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 4,
                            borderTop: '2px solid #1e293b',
                            paddingTop: 5,
                          }}
                        >
                          {card.shardsEarned > 0 && (
                            <div
                              className="px-badge-pop"
                              style={{
                                fontFamily: 'var(--px-font-title)',
                                fontSize: 8,
                                backgroundColor: '#0369a1',
                                color: '#fef08a',
                                border: '2px solid #000000',
                                padding: '3px 5px',
                                textAlign: 'center',
                              }}
                            >
                              +{card.shardsEarned} Éclats
                            </div>
                          )}

                          {card.isCappedDuplicate && (
                            <div
                              className="px-badge-pop"
                              style={{
                                fontFamily: 'var(--px-font-title)',
                                fontSize: 7,
                                backgroundColor: '#b45309',
                                color: '#ffffff',
                                border: '2px solid #000000',
                                padding: '3px 5px',
                                textAlign: 'center',
                              }}
                            >
                              MAX - Bonus recyclage
                            </div>
                          )}

                          {card.shardsEarned === 0 && !card.isCappedDuplicate && (
                            <div style={{ fontSize: 10, color: '#94a3b8', textAlign: 'right' }}>
                              +{formatNumber(card.definition.baseShardValue * ECONOMY_CONSTANTS.PASSIVE_PRODUCTION_RATE)} Éclat/s
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </AnticipationAura>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
