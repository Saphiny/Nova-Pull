import type { CSSProperties, ReactNode } from 'react';
import type { AnticipationLevel } from '../../types/game';

export interface AnticipationAuraProps {
  level: AnticipationLevel;
  color: string;
  secondaryColor?: string;
  active: boolean;
  isCharging?: boolean;
  children: ReactNode;
}

/**
 * Aura d'anticipation pixel art proportionnelle à `anticipationLevel` (0 à 3).
 * - 0 : aucun effet
 * - 1 : léger scintillement
 * - 2 : halo pixelisé vibrant + micro-tremblement
 * - 3 : flash chromatique intense, cadre énergétique et ralentissement dramatique
 */
export function AnticipationAura({
  level,
  color,
  secondaryColor,
  active,
  isCharging = false,
  children,
}: AnticipationAuraProps) {
  if (!active || level === 0) {
    return <div style={{ position: 'relative', display: 'inline-block' }}>{children}</div>;
  }

  const levelClass =
    level === 1
      ? 'px-anticipation-1'
      : level === 2
        ? 'px-anticipation-2'
        : 'px-anticipation-3';

  const cssVars = {
    '--px-ant-color': color,
    '--px-ant-secondary': secondaryColor ?? '#ffffff',
  } as CSSProperties;

  return (
    <div
      className={`${levelClass}${isCharging ? ' px-anticipation-charging' : ''}`}
      style={{
        position: 'relative',
        display: 'inline-block',
        ...cssVars,
      }}
    >
      {/* Scintillements de coins pour niveaux 1+ */}
      {level >= 1 && (
        <>
          <span
            className="px-ant-corner"
            style={{
              top: -4,
              left: -4,
              backgroundColor: color,
              border: '2px solid #000000',
            }}
          />
          <span
            className="px-ant-corner"
            style={{
              bottom: -4,
              right: -4,
              backgroundColor: color,
              border: '2px solid #000000',
              animationDelay: '0.2s',
            }}
          />
        </>
      )}

      {/* Coins énergétiques supplémentaires pour niveaux 2 et 3 */}
      {level >= 2 && (
        <>
          <span
            className="px-ant-corner"
            style={{
              top: -4,
              right: -4,
              backgroundColor: secondaryColor ?? '#ffffff',
              border: '2px solid #000000',
              animationDelay: '0.1s',
            }}
          />
          <span
            className="px-ant-corner"
            style={{
              bottom: -4,
              left: -4,
              backgroundColor: secondaryColor ?? '#ffffff',
              border: '2px solid #000000',
              animationDelay: '0.3s',
            }}
          />
        </>
      )}

      {/* Cadre énergétique pixelisé pour niveau 3 */}
      {level === 3 && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: -8,
            border: `2px dashed ${secondaryColor ?? color}`,
            pointerEvents: 'none',
            zIndex: 9,
          }}
        />
      )}

      {children}
    </div>
  );
}
