import { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/gameState';

interface ActiveComet {
  id: number;
  topPct: number;
  fromLeft: boolean;
}

export function ShootingStar() {
  const { claimShootingStar } = useGameStore();
  const [comet, setComet] = useState<ActiveComet | null>(null);
  const idRef = useRef(0);
  const despawnRef = useRef<number | null>(null);

  useEffect(() => {
    let spawnTimer: number | null = null;

    const scheduleNext = () => {
      const delayMs = 45_000 + Math.random() * 35_000;
      spawnTimer = window.setTimeout(() => {
        idRef.current += 1;
        const id = idRef.current;
        setComet({
          id,
          topPct: 12 + Math.round(Math.random() * 38),
          fromLeft: Math.random() < 0.5,
        });

        despawnRef.current = window.setTimeout(() => {
          setComet((cur) => (cur?.id === id ? null : cur));
          scheduleNext();
        }, 6500);
      }, delayMs);
    };

    scheduleNext();

    return () => {
      if (spawnTimer !== null) window.clearTimeout(spawnTimer);
      if (despawnRef.current !== null) window.clearTimeout(despawnRef.current);
    };
  }, []);

  if (!comet) return null;

  const handleCatch = () => {
    if (despawnRef.current !== null) {
      window.clearTimeout(despawnRef.current);
      despawnRef.current = null;
    }
    setComet(null);
    claimShootingStar();
  };

  return (
    <button
      key={comet.id}
      type="button"
      className={`shooting-star-btn ${comet.fromLeft ? 'shooting-star--ltr' : 'shooting-star--rtl'}`}
      style={{ top: `${comet.topPct}%` }}
      onPointerDown={handleCatch}
      onClick={handleCatch}
      aria-label="Attraper la comète bonus"
      title="Cliquez pour attraper la comète (◆ + Production ×2) !"
    >
      <svg
        width="44"
        height="24"
        viewBox="0 0 22 12"
        className="pixelated"
        shapeRendering="crispEdges"
        aria-hidden="true"
        style={{ transform: comet.fromLeft ? undefined : 'scaleX(-1)' }}
      >
        {/* Traînée */}
        <rect x="0" y="5" width="6" height="2" fill="#38bdf8" opacity="0.55" />
        <rect x="5" y="4" width="6" height="4" fill="#60a5fa" opacity="0.8" />
        <rect x="10" y="3" width="4" height="6" fill="#fde047" />
        {/* Noyau */}
        <rect x="14" y="2" width="4" height="8" fill="#fbbf24" />
        <rect x="15" y="4" width="4" height="4" fill="#ffffff" />
        <rect x="19" y="5" width="2" height="2" fill="#fef08a" />
      </svg>
    </button>
  );
}
