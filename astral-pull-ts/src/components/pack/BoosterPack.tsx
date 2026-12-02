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
  requiredClicks?: number;
  autoTapRatePerSec?: number;
}

interface SparkParticle {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  color: string;
}

/**
 * Sachet de booster interactif en Pixel Art.
 * Le joueur doit cliquer/taper un certain nombre de fois sur le paquet pour briser le sceau
 * (réductible et automatisable via l'arbre d'améliorations).
 */
export function BoosterPack({
  boosterId,
  onOpened,
  disabled = false,
  instantMode = false,
  requiredClicks = 10,
  autoTapRatePerSec = 0,
}: BoosterPackProps) {
  const cfg = BOOSTER_CONFIGS[boosterId];

  const [clicks, setClicks] = useState(0);
  const [isTapping, setIsTapping] = useState(false);
  const [isTorn, setIsTorn] = useState(false);
  const [sparks, setSparks] = useState<SparkParticle[]>([]);

  const sparkIdRef = useRef<number>(0);
  const tearTimeoutRef = useRef<number | null>(null);
  const tapAnimTimeoutRef = useRef<number | null>(null);
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const onOpenedRef = useRef(onOpened);
  onOpenedRef.current = onOpened;

  const [prevBoosterId, setPrevBoosterId] = useState<BoosterTierId>(boosterId);
  if (prevBoosterId !== boosterId) {
    setPrevBoosterId(boosterId);
    setClicks(0);
    setIsTapping(false);
    setIsTorn(false);
    setSparks([]);
  }

  useEffect(() => {
    return () => {
      if (tearTimeoutRef.current !== null) {
        window.clearTimeout(tearTimeoutRef.current);
      }
      if (tapAnimTimeoutRef.current !== null) {
        window.clearTimeout(tapAnimTimeoutRef.current);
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
    setIsTapping(false);
    spawnSparks(96, 34, 16);
    playPackSlice();

    if (instantMode) {
      onOpenedRef.current();
      return;
    }

    tearTimeoutRef.current = window.setTimeout(() => {
      onOpenedRef.current();
    }, 380);
  };

  const registerTap = (localX = 96, localY = 96, silent = false) => {
    if (disabled || isTorn) return;

    setIsTapping(true);
    if (tapAnimTimeoutRef.current !== null) {
      window.clearTimeout(tapAnimTimeoutRef.current);
    }
    tapAnimTimeoutRef.current = window.setTimeout(() => {
      setIsTapping(false);
    }, 110);

    spawnSparks(localX, localY, silent ? 2 : 4);

    setClicks((prev) => {
      const next = Math.min(requiredClicks, prev + 1);
      const pct = Math.round((next / Math.max(1, requiredClicks)) * 100);
      if (!silent) {
        playSliceTick(pct);
      }
      if (next >= requiredClicks) {
        window.setTimeout(() => triggerOpen(), 0);
      }
      return next;
    });
  };

  const registerTapRef = useRef(registerTap);
  useEffect(() => {
    registerTapRef.current = registerTap;
  });

  // Auto-focus et écoute clavier globale (Espace / Entrée) dès l'apparition du paquet
  useEffect(() => {
    if (!disabled && !isTorn) {
      zoneRef.current?.focus({ preventScroll: true });
    }
  }, [boosterId, disabled, isTorn]);

  useEffect(() => {
    if (disabled || isTorn) return;
    const handleWindowKeyDown = (e: KeyboardEvent) => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (target && target.tagName === 'BUTTON' && target !== zoneRef.current) {
        return;
      }
      e.preventDefault();
      registerTapRef.current(96, 96, false);
    };
    window.addEventListener('keydown', handleWindowKeyDown);
    return () => window.removeEventListener('keydown', handleWindowKeyDown);
  }, [disabled, isTorn]);

  // Griffe Automatique : clique automatiquement à intervalle modéré
  useEffect(() => {
    if (disabled || isTorn || autoTapRatePerSec <= 0) return;
    const intervalMs = Math.max(140, Math.round(1000 / autoTapRatePerSec));
    const id = window.setInterval(() => {
      registerTapRef.current(96 + (Math.random() - 0.5) * 60, 80 + (Math.random() - 0.5) * 60, true);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [disabled, isTorn, autoTapRatePerSec]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || isTorn) return;
    let localX = 96;
    let localY = 96;
    if (zoneRef.current) {
      const rect = zoneRef.current.getBoundingClientRect();
      localX = Math.max(8, Math.min(184, e.clientX - rect.left));
      localY = Math.max(8, Math.min(240, e.clientY - rect.top));
    }
    registerTap(localX, localY, false);
  };

  const sliceProgress = Math.min(100, Math.round((clicks / Math.max(1, requiredClicks)) * 100));
  const segments = 10;
  const filledSegments = Math.round((sliceProgress / 100) * segments);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
      {/* Sachet Booster Pixel Art */}
      <div
        ref={zoneRef}
        onPointerDown={handlePointerDown}
        className={`px-pack-wrapper ${
          isTapping ? 'px-pack-wrapper--slicing' : !isTorn ? 'px-pack-wrapper--idle' : ''
        }`}
        style={{
          width: 192,
          height: 256,
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.55 : 1,
        }}
        role="button"
        aria-label={`Cliquer pour ouvrir ${cfg.name} (${clicks}/${requiredClicks})`}
        tabIndex={disabled ? -1 : 0}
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

      {/* Jauge de clics segmentée */}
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
            : `CLICS : ${clicks} / ${requiredClicks}${autoTapRatePerSec > 0 ? ` · Auto ${autoTapRatePerSec.toFixed(1)}/s` : ''}`}
        </span>
      </div>
    </div>
  );
}
