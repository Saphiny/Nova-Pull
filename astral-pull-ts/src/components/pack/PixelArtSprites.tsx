import type { BoosterTierId, CardDefinition } from '../../types/game';

export interface BoosterArtworkProps {
  boosterId: BoosterTierId;
  accentColor: string;
}

export interface CardBackArtworkProps {
  edgePeekColor: string;
}

export interface CardIllustrationProps {
  definition: CardDefinition;
  fullArt?: boolean;
}

const BOOSTER_PALETTES: Record<
  BoosterTierId,
  { shell: string; mid: string; dark: string; trim: string; glow: string }
> = {
  standard: { shell: '#334155', mid: '#1e293b', dark: '#0f172a', trim: '#94a3b8', glow: '#e2e8f0' },
  silver: { shell: '#1e3a5f', mid: '#172554', dark: '#0b152b', trim: '#38bdf8', glow: '#bae6fd' },
  gold: { shell: '#92400e', mid: '#78350f', dark: '#451a03', trim: '#fbbf24', glow: '#fef08a' },
  diamond: { shell: '#1d4ed8', mid: '#1e3a8a', dark: '#0f1d4a', trim: '#60a5fa', glow: '#e0f2fe' },
  astral: { shell: '#6b21a8', mid: '#4c1d95', dark: '#2e1065', trim: '#e879f9', glow: '#fae8ff' },
  divine: { shell: '#0e7490', mid: '#155e75', dark: '#083344', trim: '#22d3ee', glow: '#ffffff' },
};

/**
 * Haut détachable du booster en pixel art détaillé (48x12).
 */
export function BoosterTopSvg({ boosterId, accentColor }: BoosterArtworkProps) {
  const p = BOOSTER_PALETTES[boosterId];
  return (
    <svg
      width="192"
      height="48"
      viewBox="0 0 48 12"
      className="px-pixelated"
      shapeRendering="crispEdges"
      style={{ display: 'block' }}
    >
      {/* Contour noir */}
      <rect x="1" y="0" width="46" height="12" fill="#000000" />
      {/* Dents de scellement métalliques */}
      <rect x="2" y="1" width="44" height="3" fill={p.trim} />
      {Array.from({ length: 11 }).map((_, idx) => (
        <rect key={idx} x={3 + idx * 4} y="1" width="2" height="3" fill={p.dark} />
      ))}
      <rect x="2" y="4" width="44" height="1" fill={p.glow} />
      {/* Bande supérieure */}
      <rect x="2" y="5" width="44" height="6" fill={p.shell} />
      <rect x="4" y="6" width="40" height="4" fill={p.mid} />
      {/* Reflet diagonal pixelisé */}
      <rect x="7" y="6" width="3" height="1" fill={accentColor} />
      <rect x="6" y="7" width="3" height="1" fill={p.glow} />
      <rect x="5" y="8" width="3" height="1" fill={accentColor} />
      <rect x="38" y="7" width="4" height="2" fill={p.trim} />
      {/* Ligne de découpe pointillée */}
      <rect x="2" y="11" width="44" height="1" fill="#000000" />
      {Array.from({ length: 8 }).map((_, idx) => (
        <rect key={idx} x={3 + idx * 5 + 1} y="11" width="3" height="1" fill="#ffffff" />
      ))}
    </svg>
  );
}

/**
 * Corps du booster en pixel art haute précision (48x52) avec artwork distinct par palier.
 */
export function BoosterBodySvg({ boosterId, accentColor }: BoosterArtworkProps) {
  const p = BOOSTER_PALETTES[boosterId];
  return (
    <svg
      width="192"
      height="208"
      viewBox="0 0 48 52"
      className="px-pixelated"
      shapeRendering="crispEdges"
      style={{ display: 'block' }}
    >
      {/* Cadre externe noir + coque */}
      <rect x="0" y="0" width="48" height="52" fill="#000000" />
      <rect x="1" y="0" width="46" height="51" fill={p.shell} />
      {/* Biseaux latéraux pixelisés */}
      <rect x="2" y="1" width="2" height="45" fill={p.trim} />
      <rect x="44" y="1" width="2" height="45" fill={p.dark} />
      {/* Fenêtre centrale sombre */}
      <rect x="5" y="2" width="38" height="42" fill="#000000" />
      <rect x="6" y="3" width="36" height="40" fill={p.dark} />
      <rect x="7" y="4" width="34" height="38" fill="#090d16" />

      {/* Rivets d'angle */}
      <rect x="7" y="4" width="2" height="2" fill={p.trim} />
      <rect x="39" y="4" width="2" height="2" fill={p.trim} />
      <rect x="7" y="34" width="2" height="2" fill={p.trim} />
      <rect x="39" y="34" width="2" height="2" fill={p.trim} />

      {/* Étoiles de fond */}
      <rect x="11" y="7" width="1" height="1" fill="#ffffff" />
      <rect x="35" y="9" width="1" height="1" fill={p.glow} />
      <rect x="10" y="29" width="1" height="1" fill={accentColor} />
      <rect x="36" y="27" width="1" height="1" fill="#ffffff" />

      {/* Artwork spécifique au palier */}
      {boosterId === 'standard' && (
        <>
          {/* Capsule d'étoile & poussières orbitales */}
          <rect x="23" y="8" width="2" height="20" fill={p.trim} />
          <rect x="14" y="17" width="20" height="2" fill={p.trim} />
          <rect x="19" y="13" width="10" height="10" fill={p.shell} />
          <rect x="20" y="14" width="8" height="8" fill={accentColor} />
          <rect x="22" y="16" width="4" height="4" fill="#ffffff" />
          <rect x="13" y="11" width="2" height="2" fill={p.glow} />
          <rect x="33" y="24" width="2" height="2" fill={p.glow} />
        </>
      )}

      {boosterId === 'silver' && (
        <>
          {/* Croissant lunaire argenté & anneau nébuleux */}
          <rect x="17" y="9" width="14" height="16" fill={p.trim} />
          <rect x="15" y="11" width="18" height="12" fill={p.trim} />
          <rect x="21" y="11" width="12" height="12" fill="#090d16" />
          <rect x="18" y="12" width="2" height="10" fill="#ffffff" />
          <rect x="11" y="21" width="26" height="2" fill={p.glow} />
          <rect x="13" y="23" width="22" height="1" fill={accentColor} />
          <rect x="28" y="14" width="3" height="3" fill="#ffffff" />
        </>
      )}

      {boosterId === 'gold' && (
        <>
          {/* Supernova dorée couronnée */}
          <rect x="23" y="6" width="2" height="24" fill={p.glow} />
          <rect x="12" y="17" width="24" height="2" fill={p.glow} />
          <rect x="16" y="10" width="2" height="2" fill={accentColor} />
          <rect x="30" y="10" width="2" height="2" fill={accentColor} />
          <rect x="16" y="24" width="2" height="2" fill={accentColor} />
          <rect x="30" y="24" width="2" height="2" fill={accentColor} />
          <rect x="18" y="12" width="12" height="12" fill={accentColor} />
          <rect x="20" y="14" width="8" height="8" fill={p.glow} />
          <rect x="22" y="16" width="4" height="4" fill="#ffffff" />
        </>
      )}

      {boosterId === 'diamond' && (
        <>
          {/* Cristal diamant facetté */}
          <rect x="22" y="7" width="4" height="2" fill="#ffffff" />
          <rect x="19" y="9" width="10" height="3" fill={p.glow} />
          <rect x="16" y="12" width="16" height="5" fill={accentColor} />
          <rect x="19" y="17" width="10" height="4" fill={p.shell} />
          <rect x="21" y="21" width="6" height="4" fill={accentColor} />
          <rect x="23" y="25" width="2" height="3" fill="#ffffff" />
          {/* Facette interne brillante */}
          <rect x="20" y="12" width="4" height="5" fill="#ffffff" />
          <rect x="24" y="12" width="4" height="5" fill={p.glow} />
        </>
      )}

      {boosterId === 'astral' && (
        <>
          {/* Astrolabe & oeil cosmique */}
          <rect x="15" y="9" width="18" height="18" fill="none" stroke={accentColor} strokeWidth="2" />
          <rect x="18" y="12" width="12" height="12" fill={p.mid} />
          <rect x="14" y="17" width="20" height="2" fill={p.glow} />
          <rect x="23" y="8" width="2" height="20" fill={p.glow} />
          <rect x="20" y="15" width="8" height="6" fill="#ffffff" />
          <rect x="22" y="16" width="4" height="4" fill={accentColor} />
          <rect x="23" y="17" width="2" height="2" fill="#000000" />
        </>
      )}

      {boosterId === 'divine' && (
        <>
          {/* Halo sacré & ailes de l'Architecte */}
          <rect x="19" y="6" width="10" height="2" fill="#ffffff" />
          <rect x="17" y="8" width="2" height="2" fill={accentColor} />
          <rect x="29" y="8" width="2" height="2" fill={accentColor} />
          {/* Ailes pixelisées */}
          <rect x="10" y="13" width="6" height="2" fill={p.glow} />
          <rect x="12" y="15" width="6" height="2" fill={accentColor} />
          <rect x="14" y="17" width="5" height="2" fill={p.trim} />
          <rect x="32" y="13" width="6" height="2" fill={p.glow} />
          <rect x="30" y="15" width="6" height="2" fill={accentColor} />
          <rect x="29" y="17" width="5" height="2" fill={p.trim} />
          {/* Noyau divin */}
          <rect x="20" y="12" width="8" height="12" fill={accentColor} />
          <rect x="22" y="14" width="4" height="8" fill="#ffffff" />
          <rect x="23" y="25" width="2" height="4" fill={p.glow} />
        </>
      )}

      {/* Crimp bas métallique */}
      <rect x="1" y="47" width="46" height="4" fill={p.trim} />
      {Array.from({ length: 11 }).map((_, idx) => (
        <rect key={idx} x={3 + idx * 4} y="48" width="2" height="3" fill={p.dark} />
      ))}
    </svg>
  );
}

/**
 * Dos de carte pixel art façon grimoire astral (46x68).
 */
export function CardBackArtworkSvg({ edgePeekColor }: CardBackArtworkProps) {
  return (
    <svg
      width="184"
      height="272"
      viewBox="0 0 46 68"
      className="px-pixelated"
      shapeRendering="crispEdges"
      style={{ display: 'block' }}
    >
      {/* Bordure noire & cadre or/acier */}
      <rect x="0" y="0" width="46" height="68" fill="#000000" />
      <rect x="1" y="1" width="44" height="66" fill="#1e293b" />
      {/* Tranche colorée révélatrice à gauche */}
      <rect x="1" y="1" width="2" height="66" fill={edgePeekColor} />
      {/* Cadre intérieur doré/bleu */}
      <rect x="4" y="3" width="38" height="62" fill="#0b1120" />
      <rect x="5" y="4" width="36" height="60" fill="#172554" />
      <rect x="6" y="5" width="34" height="58" fill="#090d16" />

      {/* Filigranes d'angles pixelisés */}
      <rect x="6" y="5" width="5" height="2" fill="#fbbf24" />
      <rect x="6" y="5" width="2" height="5" fill="#fbbf24" />
      <rect x="35" y="5" width="5" height="2" fill="#fbbf24" />
      <rect x="38" y="5" width="2" height="5" fill="#fbbf24" />
      <rect x="6" y="61" width="5" height="2" fill="#fbbf24" />
      <rect x="6" y="58" width="2" height="5" fill="#fbbf24" />
      <rect x="35" y="61" width="5" height="2" fill="#fbbf24" />
      <rect x="38" y="58" width="2" height="5" fill="#fbbf24" />

      {/* Étoiles d'arrière-plan */}
      <rect x="10" y="12" width="1" height="1" fill="#94a3b8" />
      <rect x="35" y="14" width="1" height="1" fill="#ffffff" />
      <rect x="12" y="53" width="1" height="1" fill="#ffffff" />
      <rect x="33" y="51" width="1" height="1" fill="#94a3b8" />
      <rect x="22" y="9" width="2" height="2" fill="#38bdf8" />
      <rect x="22" y="57" width="2" height="2" fill="#38bdf8" />

      {/* Rose des vents / Astrolabe central */}
      <rect x="22" y="16" width="2" height="36" fill="#38bdf8" />
      <rect x="10" y="33" width="26" height="2" fill="#38bdf8" />
      <rect x="14" y="24" width="18" height="20" fill="#1e293b" />
      <rect x="16" y="26" width="14" height="16" fill="#0f172a" />
      {/* Diagonales de l'astrolabe */}
      <rect x="15" y="25" width="2" height="2" fill="#fbbf24" />
      <rect x="29" y="25" width="2" height="2" fill="#fbbf24" />
      <rect x="15" y="41" width="2" height="2" fill="#fbbf24" />
      <rect x="29" y="41" width="2" height="2" fill="#fbbf24" />
      {/* Cristal central */}
      <rect x="19" y="29" width="8" height="10" fill={edgePeekColor} />
      <rect x="20" y="30" width="6" height="8" fill="#ffffff" />
      <rect x="21" y="32" width="4" height="4" fill={edgePeekColor} />
    </svg>
  );
}

/**
 * Illustrations pixel art détaillées (40x30) pour chaque carte du catalogue,
 * avec générateur multi-archétypes déterministe pour les futures cartes.
 */
export function CardIllustrationSvg({ definition, fullArt = false }: CardIllustrationProps) {
  const { id, palette, rarity } = definition;
  const seed = id.split('').reduce((acc, ch, idx) => acc + ch.charCodeAt(0) * (idx + 1), 0);
  const archetype = seed % 6;

  return (
    <svg
      width={fullArt ? '180' : '160'}
      height={fullArt ? '270' : '116'}
      viewBox="0 0 40 29"
      preserveAspectRatio={fullArt ? 'xMidYMid slice' : 'xMidYMid meet'}
      className="px-pixelated"
      shapeRendering="crispEdges"
      style={{
        display: 'block',
        border: fullArt ? 'none' : '3px solid #000000',
        backgroundColor: palette.background,
      }}
    >
      {/* Dithering 16-bit en damier dans le ciel */}
      <rect x="0" y="23" width="40" height="6" fill="#000000" opacity="0.28" />
      {Array.from({ length: 10 }).map((_, i) => (
        <rect
          key={`d-${i}`}
          x={i * 4 + (i % 2)}
          y="22"
          width="2"
          height="1"
          fill="#000000"
          opacity="0.22"
        />
      ))}

      {/* Étoiles scintillantes animées */}
      <rect x="3" y="3" width="1" height="1" fill="#ffffff" className="px-sprite-blink" />
      <rect x="34" y="4" width="1" height="1" fill={palette.secondary} />
      <rect
        x="7"
        y="22"
        width="1"
        height="1"
        fill={palette.secondary}
        className="px-sprite-blink"
        style={{ animationDelay: '0.4s' }}
      />
      <rect x="31" y="24" width="1" height="1" fill="#ffffff" />
      <rect
        x="19"
        y="2"
        width="1"
        height="1"
        fill="#ffffff"
        className="px-sprite-blink"
        style={{ animationDelay: '0.7s' }}
      />

      {/* Illustrations dédiées aux cartes du catalogue */}
      {id === 'std_01' && (
        <>
          <rect x="12" y="11" width="16" height="8" fill={palette.primary} opacity="0.4" />
          <rect x="15" y="9" width="10" height="12" fill={palette.primary} opacity="0.6" />
          <g className="px-sprite-pulse">
            <rect x="18" y="12" width="4" height="5" fill={palette.secondary} />
            <rect x="19" y="13" width="2" height="3" fill="#ffffff" />
          </g>
          <rect x="9" y="14" width="2" height="2" fill={palette.secondary} className="px-sprite-blink" />
          <rect x="29" y="12" width="2" height="2" fill={palette.secondary} className="px-sprite-blink" />
          <rect x="14" y="7" width="2" height="1" fill="#ffffff" />
          <rect x="24" y="21" width="2" height="1" fill="#ffffff" />
        </>
      )}

      {id === 'std_02' && (
        <>
          <rect x="13" y="6" width="14" height="17" fill={palette.primary} />
          <rect x="11" y="8" width="18" height="13" fill={palette.primary} />
          <rect x="12" y="8" width="8" height="13" fill={palette.secondary} />
          <rect x="15" y="10" width="3" height="3" fill={palette.background} opacity="0.55" />
          <rect x="22" y="14" width="4" height="4" fill={palette.background} opacity="0.7" />
          <rect x="17" y="17" width="2" height="2" fill={palette.background} opacity="0.5" />
          <g className="px-sprite-blink">
            <rect x="31" y="7" width="3" height="3" fill="#ffffff" />
            <rect x="32" y="8" width="1" height="1" fill={palette.primary} />
          </g>
        </>
      )}

      {id === 'sil_01' && (
        <>
          <rect x="4" y="15" width="32" height="2" fill={palette.secondary} opacity="0.5" />
          <rect x="13" y="6" width="14" height="17" fill={palette.primary} />
          <rect x="11" y="8" width="18" height="13" fill={palette.primary} />
          <rect x="11" y="10" width="18" height="2" fill={palette.secondary} />
          <rect x="11" y="15" width="18" height="2" fill={palette.background} opacity="0.45" />
          <rect x="21" y="12" width="4" height="3" fill="#ffffff" className="px-sprite-blink" />
          <rect x="5" y="16" width="30" height="2" fill="#ffffff" />
          <rect x="8" y="18" width="24" height="1" fill={palette.secondary} />
        </>
      )}

      {id === 'gld_01' && (
        <>
          <rect x="19" y="2" width="2" height="25" fill={palette.secondary} className="px-sprite-blink" />
          <rect x="6" y="14" width="28" height="2" fill={palette.secondary} className="px-sprite-blink" />
          <rect x="11" y="6" width="3" height="3" fill={palette.primary} />
          <rect x="26" y="6" width="3" height="3" fill={palette.primary} />
          <rect x="11" y="20" width="3" height="3" fill={palette.primary} />
          <rect x="26" y="20" width="3" height="3" fill={palette.primary} />
          <g className="px-sprite-pulse">
            <rect x="14" y="9" width="12" height="11" fill={palette.primary} />
            <rect x="16" y="11" width="8" height="7" fill={palette.secondary} />
            <rect x="18" y="13" width="4" height="3" fill="#ffffff" />
          </g>
        </>
      )}

      {id === 'dia_01' && (
        <>
          <rect x="19" y="1" width="2" height="27" fill="#ffffff" className="px-sprite-blink" />
          <rect x="18" y="3" width="4" height="23" fill={palette.secondary} opacity="0.6" />
          <rect x="8" y="14" width="24" height="2" fill={palette.primary} />
          <g className="px-sprite-pulse">
            <rect x="15" y="8" width="10" height="13" fill={palette.primary} />
            <rect x="17" y="10" width="6" height="9" fill={palette.secondary} />
            <rect x="18" y="12" width="4" height="5" fill="#ffffff" />
          </g>
        </>
      )}

      {id === 'ast_01' && (
        <>
          <rect x="11" y="5" width="18" height="19" fill="none" stroke={palette.primary} strokeWidth="2" />
          <rect x="14" y="8" width="12" height="13" fill="none" stroke={palette.secondary} strokeWidth="1" />
          <rect x="8" y="14" width="24" height="1" fill={palette.primary} />
          <rect x="19" y="3" width="2" height="23" fill={palette.primary} />
          <g className="px-sprite-pulse">
            <rect x="17" y="12" width="6" height="5" fill="#ffffff" />
            <rect x="18" y="13" width="4" height="3" fill={palette.primary} />
          </g>
          <rect x="10" y="4" width="2" height="2" fill="#ffffff" className="px-sprite-blink" />
          <rect x="28" y="23" width="2" height="2" fill="#ffffff" className="px-sprite-blink" />
        </>
      )}

      {id === 'div_01' && (
        <>
          <rect x="15" y="3" width="10" height="2" fill={palette.primary} className="px-sprite-blink" />
          <rect x="5" y="9" width="8" height="2" fill={palette.secondary} />
          <rect x="7" y="11" width="8" height="2" fill={palette.primary} />
          <rect x="9" y="13" width="7" height="2" fill={palette.secondary} />
          <rect x="27" y="9" width="8" height="2" fill={palette.secondary} />
          <rect x="25" y="11" width="8" height="2" fill={palette.primary} />
          <rect x="24" y="13" width="7" height="2" fill={palette.secondary} />
          <g className="px-sprite-pulse">
            <rect x="16" y="7" width="8" height="15" fill={palette.secondary} />
            <rect x="18" y="9" width="4" height="11" fill={palette.primary} />
            <rect x="19" y="10" width="2" height="2" fill="#000000" />
          </g>
          <rect x="17" y="23" width="6" height="3" fill={palette.secondary} />
        </>
      )}

      {/* Fallback déterministe riche pour toute nouvelle carte ajoutée au catalogue */}
      {!['std_01', 'std_02', 'sil_01', 'gld_01', 'dia_01', 'ast_01', 'div_01'].includes(id) && (
        <>
          {archetype % 3 === 0 && (
            <g className="px-sprite-pulse">
              <rect x="13" y="7" width="14" height="15" fill={palette.primary} />
              <rect x="11" y="9" width="18" height="11" fill={palette.primary} />
              <rect x="14" y="10" width="8" height="8" fill={palette.secondary} />
              <rect x="16" y="12" width="3" height="3" fill="#ffffff" />
            </g>
          )}
          {archetype % 3 === 1 && (
            <>
              <rect x="19" y="3" width="2" height="23" fill={palette.primary} className="px-sprite-blink" />
              <rect x="9" y="14" width="22" height="2" fill={palette.primary} className="px-sprite-blink" />
              <rect x="14" y="9" width="12" height="11" fill={palette.secondary} />
              <rect x="18" y="12" width="4" height="5" fill="#ffffff" />
            </>
          )}
          {archetype % 3 === 2 && (
            <g className="px-sprite-pulse">
              <rect x="15" y="6" width="10" height="17" fill={palette.primary} />
              <rect x="6" y="14" width="28" height="2" fill={palette.secondary} />
              <rect x="17" y="10" width="6" height="9" fill="#ffffff" />
            </g>
          )}
        </>
      )}

      {/* Couronne / Aura pixelisée pour raretés élevées */}
      {(rarity === 'legendary' || rarity === 'mythic' || rarity === 'transcendent') && (
        <g className="px-sprite-blink">
          <rect x="1" y="1" width="3" height="1" fill="#fbbf24" />
          <rect x="1" y="1" width="1" height="3" fill="#fbbf24" />
          <rect x="36" y="1" width="3" height="1" fill="#fbbf24" />
          <rect x="38" y="1" width="1" height="3" fill="#fbbf24" />
        </g>
      )}
    </svg>
  );
}
