import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { BOOSTER_CONFIGS } from '../../config/balance';
import type { BoosterTierId } from '../../types/game';
import { BoosterBodySvg, BoosterTopSvg } from './PixelArtSprites';
import { playPackSlice, playSliceTick } from '../../audio/soundEngine';

export interface BoosterPackProps {
  boosterId: BoosterTierId;
  onOpened: () => void;
  disabled?: boolean;
  instantMode?: boolean;
}

interface SparkParticle {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  color: string;
}

const SLICE_THRESHOLD_PX = 120;

/**
 * Sachet de booster interactif en Pixel Art.
 * Le joueur peut trancher le haut du paquet horizontalement (souris/tactile)
 * ou utiliser le bouton d'ouverture rapide.
 */
export function BoosterPack({
  boosterId,
  onOpened,
  disabled = false,
  instantMode = false,
}: BoosterPackProps) {
  const cfg = BOOSTER_CONFIGS[boosterId];

  const [sliceProgress, setSliceProgress] = useState(0);
  const [isSlicing, setIsSlicing] = useState(false);
  const [isTorn, setIsTorn] = useState(false);
  const [bladeX, setBladeX] = useState<number | null>(null);
  const [sparks, setSparks] = useState<SparkParticle[]>([]);

  const startXRef = useRef<number | null>(null);
  const lastSparkXRef = useRef<number>(0);
  const sparkIdRef = useRef<number>(0);
  const tearTimeoutRef = useRef<number | null>(null);
  const zoneRef = useRef<HTMLDivElement | null>(null);

  const [prevBoosterId, setPrevBoosterId] = useState<BoosterTierId>(boosterId);
  if (prevBoosterId !== boosterId) {
    setPrevBoosterId(boosterId);
    setSliceProgress(0);
    setIsSlicing(false);
    setIsTorn(false);
    setBladeX(null);
    setSparks([]);
  }

  useEffect(() => {
    return () => {
      if (tearTimeoutRef.current !== null) {
        window.clearTimeout(tearTimeoutRef.current);
      }
    };
  }, []);

  const spawnSparks = (localX: number, localY: number, count = 4) => {
    const newSparks: SparkParticle[] = [];
    for (let i = 0; i < count; i++) {
      sparkIdRef.current += 1;
      newSparks.push({
        id: sparkIdRef.current,
        x: localX,
        y: localY,
        dx: (Math.random() - 0.5) * 56,
        dy: -12 - Math.random() * 34,
        color: i % 2 === 0 ? cfg.accentColor : '#ffffff',
      });
    }
    setSparks((prev) => [...prev.slice(-20), ...newSparks]);
  };

  const triggerOpen = () => {
    if (isTorn || disabled) return;
    setIsTorn(true);
    setIsSlicing(false);
    setBladeX(null);
    setSliceProgress(100);
    spawnSparks(96, 34, 16);
    playPackSlice();

    if (instantMode) {
      onOpened();
      return;
    }

    tearTimeoutRef.current = window.setTimeout(() => {
      onOpened();
    }, 420);
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || isTorn) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    startXRef.current = e.clientX;
    lastSparkXRef.current = e.clientX;
    if (zoneRef.current) {
      const rect = zoneRef.current.getBoundingClientRect();
      setBladeX(Math.max(6, Math.min(186, e.clientX - rect.left)));
    }
    setIsSlicing(true);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isSlicing || startXRef.current === null || disabled || isTorn) return;
    const deltaX = Math.abs(e.clientX - startXRef.current);
    const pct = Math.min(100, Math.round((deltaX / SLICE_THRESHOLD_PX) * 100));
    setSliceProgress(pct);

    if (zoneRef.current) {
      const rect = zoneRef.current.getBoundingClientRect();
      setBladeX(Math.max(6, Math.min(186, e.clientX - rect.left)));
    }

    if (Math.abs(e.clientX - lastSparkXRef.current) >= 14 && zoneRef.current) {
      const rect = zoneRef.current.getBoundingClientRect();
      spawnSparks(e.clientX - rect.left, 44, 3);
      playSliceTick(pct);
      lastSparkXRef.current = e.clientX;
    }

    if (pct >= 100) {
      startXRef.current = null;
      triggerOpen();
    }
  };

  const handlePointerUp = () => {
    if (!isTorn) {
      setIsSlicing(false);
      setBladeX(null);
      startXRef.current = null;
      setSliceProgress(0);
    }
  };

  const segments = 10;
  const filledSegments = Math.round((sliceProgress / 100) * segments);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      {/* Sachet Booster Pixel Art */}
      <div
        ref={zoneRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`px-pack-wrapper ${
          isSlicing ? 'px-pack-wrapper--slicing' : !isTorn ? 'px-pack-wrapper--idle' : ''
        }`}
        style={{
          width: 192,
          height: 256,
          cursor: disabled ? 'not-allowed' : isSlicing ? 'grabbing' : 'ew-resize',
          opacity: disabled ? 0.55 : 1,
        }}
        role="slider"
        aria-label={`Trancher le ${cfg.name}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={sliceProgress}
        tabIndex={disabled ? -1 : 0}
        onKeyDown={(e) => {
          if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            triggerOpen();
          }
        }}
      >
        {/* Particules pixels de découpe */}
        {sparks.map((s) => (
          <span
            key={s.id}
            className="px-pixel-spark"
            style={
              {
                left: s.x,
                top: s.y,
                backgroundColor: s.color,
                '--px-dx': `${s.dx}px`,
                '--px-dy': `${s.dy}px`,
              } as CSSProperties
            }
          />
        ))}

        {/* Haut détachable du sachet */}
        <div
          className={isTorn ? 'px-pack-top--torn' : undefined}
          style={{
            width: 192,
            height: 48,
            position: 'relative',
            zIndex: 2,
          }}
        >
          <BoosterTopSvg boosterId={boosterId} accentColor={cfg.accentColor} />

          {/* Trait de coupe lumineux progressif */}
          {sliceProgress > 0 && !isTorn && (
            <div
              style={{
                position: 'absolute',
                left: 8,
                bottom: 0,
                height: 4,
                width: `${Math.max(4, (sliceProgress / 100) * 176)}px`,
                backgroundColor: '#ffffff',
                boxShadow: `0 0 0 2px ${cfg.accentColor}`,
              }}
            />
          )}

          {/* Curseur lame pixelisée suivant le doigt/souris */}
          {isSlicing && bladeX !== null && !isTorn && (
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: bladeX - 5,
                bottom: -4,
                width: 10,
                height: 10,
                backgroundColor: '#ffffff',
                border: `2px solid ${cfg.accentColor}`,
                boxShadow: '2px 2px 0 #000000',
                zIndex: 10,
                pointerEvents: 'none',
              }}
            />
          )}
        </div>

        {/* Corps principal du sachet */}
        <div
          className={isTorn ? 'px-pack-body--torn' : undefined}
          style={{
            width: 192,
            height: 208,
            position: 'relative',
            boxShadow: '6px 6px 0px #000000',
          }}
        >
          <BoosterBodySvg boosterId={boosterId} accentColor={cfg.accentColor} />

          {/* Étiquette du booster */}
          <div
            style={{
              position: 'absolute',
              left: 14,
              right: 14,
              bottom: 22,
              backgroundColor: '#000000',
              border: `2px solid ${cfg.accentColor}`,
              padding: '5px 6px',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                fontFamily: 'var(--px-font-title)',
                fontSize: 9,
                color: cfg.accentColor,
                lineHeight: 1.3,
              }}
            >
              {cfg.name}
            </div>
            <div style={{ fontSize: 10, color: '#cbd5e1', marginTop: 2 }}>
              {cfg.cardCount} CARTES
            </div>
          </div>
        </div>
      </div>

      {/* Jauge de découpe segmentée */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
        <div
          style={{
            display: 'flex',
            gap: 3,
            padding: 4,
            backgroundColor: '#000000',
            border: '2px solid #475569',
          }}
          aria-hidden="true"
        >
          {Array.from({ length: segments }).map((_, idx) => (
            <span
              key={idx}
              style={{
                width: 12,
                height: 8,
                backgroundColor: idx < filledSegments ? cfg.accentColor : '#1e293b',
              }}
            />
          ))}
        </div>
        <span style={{ fontSize: 11, color: 'var(--px-text-secondary)' }}>
          {isTorn
            ? 'OUVERTURE...'
            : isSlicing
              ? `DÉCOUPE : ${sliceProgress}%`
              : 'GLISSER SUR LE HAUT POUR TRANCHER'}
        </span>
      </div>

      {/* Bouton d'ouverture accélérée */}
      <button
        type="button"
        className="px-btn px-btn--primary"
        disabled={disabled || isTorn}
        onClick={triggerOpen}
      >
        Ouverture rapide
      </button>
    </div>
  );
}
