import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { getStarClickStats } from '../../engine/economyEngine';
import { useGameStore } from '../../store/gameState';
import { formatNumber } from './HeaderHud';

interface FloatingGain {
  id: number;
  x: number;
  y: number;
  amount: number;
  isCrit: boolean;
}

export function StarClicker() {
  const { state, clickStar } = useGameStore();
  const [isPressed, setIsPressed] = useState(false);
  const [gains, setGains] = useState<FloatingGain[]>([]);
  const nextIdRef = useRef(0);
  const pressTimerRef = useRef<number | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);

  const stats = getStarClickStats(state);

  const triggerClick = (localX: number, localY: number) => {
    const { shardsEarned, isCrit } = clickStar();

    setIsPressed(true);
    if (pressTimerRef.current !== null) {
      window.clearTimeout(pressTimerRef.current);
    }
    pressTimerRef.current = window.setTimeout(() => {
      setIsPressed(false);
    }, 95);

    nextIdRef.current += 1;
    const id = nextIdRef.current;
    const jitterX = (Math.random() - 0.5) * 26;
    setGains((prev) => [...prev.slice(-12), { id, x: localX + jitterX, y: localY - 12, amount: shardsEarned, isCrit }]);
    window.setTimeout(() => {
      setGains((prev) => prev.filter((g) => g.id !== id));
    }, 650);
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    let localX = 56;
    let localY = 48;
    if (btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      localX = Math.max(12, Math.min(rect.width - 12, e.clientX - rect.left));
      localY = Math.max(12, Math.min(rect.height - 12, e.clientY - rect.top));
    }
    triggerClick(localX, localY);
  };

  return (
    <div
      className="pixel-inset star-clicker-box"
      style={{
        padding: '12px 16px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        position: 'relative',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
        <span style={{ fontSize: 11, color: 'var(--px-accent-gold)', fontWeight: 700, letterSpacing: '0.04em' }}>
          ✦ ÉTOILE STELLAIRE
        </span>
        <span className="pixel-badge" style={{ color: 'var(--px-accent-primary)', fontSize: 10 }}>
          +{formatNumber(stats.normalShards)} ◆ / clic
        </span>
        {stats.critChance > 0 && (
          <span className="pixel-badge" style={{ color: '#f97316', fontSize: 10 }}>
            Crit {Math.round(stats.critChance * 100)}% (×{stats.critMultiplier})
          </span>
        )}
      </div>

      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '6px 0' }}>
        <button
          ref={btnRef}
          type="button"
          className={`star-clicker-btn${isPressed ? ' star-clicker-btn--pressed' : ''}`}
          onPointerDown={handlePointerDown}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              triggerClick(56, 40);
            }
          }}
          aria-label={`Cliquer sur l'Étoile Stellaire (+${formatNumber(stats.normalShards)} Éclats)`}
        >
          <svg
            width="84"
            height="84"
            viewBox="0 0 16 16"
            className="pixelated"
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            {/* Halo externe */}
            <rect x="7" y="0" width="2" height="2" fill="#f59e0b" />
            <rect x="7" y="14" width="2" height="2" fill="#f59e0b" />
            <rect x="0" y="7" width="2" height="2" fill="#f59e0b" />
            <rect x="14" y="7" width="2" height="2" fill="#f59e0b" />

            {/* Branches principales */}
            <rect x="7" y="2" width="2" height="12" fill="#fbbf24" />
            <rect x="2" y="7" width="12" height="2" fill="#fbbf24" />
            <rect x="6" y="4" width="4" height="8" fill="#fbbf24" />
            <rect x="4" y="6" width="8" height="4" fill="#fbbf24" />

            {/* Diagonales */}
            <rect x="4" y="4" width="2" height="2" fill="#f59e0b" />
            <rect x="10" y="4" width="2" height="2" fill="#f59e0b" />
            <rect x="4" y="10" width="2" height="2" fill="#f59e0b" />
            <rect x="10" y="10" width="2" height="2" fill="#f59e0b" />

            {/* Cœur lumineux */}
            <rect x="6" y="6" width="4" height="4" fill="#fef08a" />
            <rect x="7" y="7" width="2" height="2" fill="#ffffff" />
          </svg>
        </button>

        {gains.map((g) => (
          <span
            key={g.id}
            className={`star-click-float${g.isCrit ? ' star-click-float--crit' : ''}`}
            style={{ left: g.x, top: g.y }}
            aria-hidden="true"
          >
            {g.isCrit ? `CRIT +${formatNumber(g.amount)} ◆!` : `+${formatNumber(g.amount)} ◆`}
          </span>
        ))}
      </div>
    </div>
  );
}
