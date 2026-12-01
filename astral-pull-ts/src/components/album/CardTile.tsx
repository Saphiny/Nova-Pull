import { BOOSTER_CONFIGS, ECONOMY_CONSTANTS } from '../../config/balance';
import { RARITY_METADATA, type CardCollectionEntry, type CardDefinition } from '../../types/game';
import { formatNumber } from '../ui/HeaderHud';

interface PixelCardArtworkProps {
  card: CardDefinition;
  discovered: boolean;
  size?: number;
}

function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function getArchetypePixels(card: CardDefinition, seed: number): { x: number; y: number; fill: string }[] {
  const { primary, secondary } = card.palette;
  const px: { x: number; y: number; fill: string }[] = [];

  if (card.boosterTier === 'silver') {
    // Planète avec anneau pixelisé (12x12)
    for (let y = 3; y <= 8; y++) {
      for (let x = 3; x <= 8; x++) {
        const isCorner = (x === 3 || x === 8) && (y === 3 || y === 8);
        if (!isCorner) {
          const band = (y + (seed & 1)) % 2 === 0;
          px.push({ x, y, fill: band ? primary : secondary });
        }
      }
    }
    // Anneau diagonal
    const ringCoords = [
      [1, 7], [2, 6], [9, 5], [10, 4],
      [2, 7], [3, 6], [8, 5], [9, 4],
    ];
    for (const [x, y] of ringCoords) {
      px.push({ x, y, fill: secondary });
    }
    return px;
  }

  if (card.boosterTier === 'gold') {
    // Supernova / Étoile rayonnante
    for (let i = 1; i <= 10; i++) {
      px.push({ x: 5, y: i, fill: secondary });
      px.push({ x: 6, y: i, fill: secondary });
      px.push({ x: i, y: 5, fill: primary });
      px.push({ x: i, y: 6, fill: primary });
    }
    for (let y = 3; y <= 8; y++) {
      for (let x = 3; x <= 8; x++) {
        if ((x === 3 || x === 8) && (y === 3 || y === 8)) continue;
        px.push({ x, y, fill: x >= 5 && x <= 6 && y >= 5 && y <= 6 ? '#ffffff' : primary });
      }
    }
    return px;
  }

  if (card.boosterTier === 'diamond') {
    // Prisme / Quasar losange
    for (let y = 1; y <= 10; y++) {
      const dist = Math.abs(y - 5.5);
      const halfW = Math.max(1, Math.floor(5.5 - dist));
      for (let x = 6 - halfW; x < 6 + halfW; x++) {
        const inner = dist < 2 && x >= 4 && x <= 7;
        px.push({ x, y, fill: inner ? secondary : primary });
      }
    }
    return px;
  }

  if (card.boosterTier === 'astral' || card.boosterTier === 'divine') {
    // Astrolabe / Entité cosmique symétrique 12x12
    for (let y = 1; y <= 10; y++) {
      for (let x = 1; x <= 5; x++) {
        const dx = Math.abs(x - 5.5);
        const dy = Math.abs(y - 5.5);
        const ring = Math.abs(dx * dx + dy * dy - 16) < 4.5;
        const core = dx < 2 && dy < 2;
        if (ring || core || ((seed >> ((x + y) % 16)) & 1 && dx < 4 && dy < 4)) {
          const fill = core ? '#ffffff' : ring ? secondary : primary;
          px.push({ x, y, fill });
          px.push({ x: 11 - x, y, fill });
        }
      }
    }
    return px;
  }

  // Standard : amas stellaire symétrique 12x12
  for (let y = 2; y < 10; y++) {
    for (let x = 2; x < 6; x++) {
      const bitIndex = (y * 4 + x) % 31;
      const bit = (seed >> bitIndex) & 1;
      const altBit = (seed >> ((bitIndex + 5) % 31)) & 1;
      const isCore = x >= 4 && y >= 4 && y <= 7;
      if (bit === 1 || isCore) {
        const fill = altBit === 1 && !isCore ? secondary : primary;
        px.push({ x, y, fill });
        px.push({ x: 11 - x, y, fill });
      }
    }
  }
  return px;
}

export function PixelCardArtwork({ card, discovered, size = 72 }: PixelCardArtworkProps) {
  if (!discovered) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 12 12"
        className="pixelated"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <rect width="12" height="12" fill="#070b12" />
        <rect x="4" y="2" width="4" height="1" fill="#334155" />
        <rect x="7" y="3" width="1" height="2" fill="#334155" />
        <rect x="5" y="5" width="2" height="2" fill="#334155" />
        <rect x="5" y="8" width="2" height="1" fill="#334155" />
      </svg>
    );
  }

  const seed = hashId(card.id);
  const cells = getArchetypePixels(card, seed);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      className="pixelated"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect width="12" height="12" fill={card.palette.background} />
      <rect x="1" y="1" width="1" height="1" fill={card.palette.secondary} opacity="0.5" />
      <rect x="10" y="1" width="1" height="1" fill={card.palette.secondary} opacity="0.35" />
      <rect x="1" y="10" width="1" height="1" fill={card.palette.secondary} opacity="0.35" />
      <rect x="10" y="10" width="1" height="1" fill={card.palette.secondary} opacity="0.5" />
      {cells.map((c, idx) => (
        <rect key={idx} x={c.x} y={c.y} width="1" height="1" fill={c.fill} />
      ))}
    </svg>
  );
}

interface CardTileProps {
  card: CardDefinition;
  entry?: CardCollectionEntry;
  onSelect: (card: CardDefinition) => void;
}

export function CardTile({ card, entry, onSelect }: CardTileProps) {
  const discovered = Boolean(entry?.discovered);
  const count = entry?.count ?? 0;
  const rarityMeta = RARITY_METADATA[card.rarity];
  const tierName = BOOSTER_CONFIGS[card.boosterTier]?.name ?? card.boosterTier;
  const capPct = Math.min(100, Math.round((count / card.duplicateCap) * 100));

  const rarityFrameClass =
    discovered && card.rarity === 'legendary'
      ? 'rarity-frame-legendary'
      : discovered && card.rarity === 'mythic'
        ? 'rarity-frame-mythic'
        : discovered && card.rarity === 'transcendent'
          ? 'rarity-frame-transcendent'
          : '';

  return (
    <button
      type="button"
      onClick={() => discovered && onSelect(card)}
      disabled={!discovered}
      className={`pixel-box-alt album-card-tile ${rarityFrameClass}`}
      style={{
        padding: 12,
        minWidth: 0,
        maxWidth: '100%',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        gap: 8,
        textAlign: 'left',
        cursor: discovered ? 'pointer' : 'default',
        borderColor: discovered ? '#000000' : '#1e293b',
        opacity: discovered ? 1 : 0.72,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4, minWidth: 0 }}>
        <span
          className="pixel-badge"
          style={{
            color: discovered ? rarityMeta.color : 'var(--px-text-muted)',
          }}
        >
          {discovered ? rarityMeta.label : '???'}
        </span>
        <span style={{ fontSize: 10, color: 'var(--px-text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {tierName.replace('Booster ', '')}
        </span>
      </div>

      <div
        className="pixel-inset"
        style={{
          padding: 8,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          borderColor: discovered ? rarityMeta.color : '#000000',
        }}
      >
        <PixelCardArtwork card={card} discovered={discovered} size={76} />
      </div>

      <div style={{ fontSize: 12, fontWeight: 700, wordBreak: 'break-word', color: discovered ? 'var(--px-text-primary)' : 'var(--px-text-muted)' }}>
        {discovered ? card.name : 'Carte Inconnue'}
      </div>

      {/* Jauge de doublons */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--px-text-secondary)' }}>
          <span>Doublons</span>
          <span>
            {count} / {card.duplicateCap}
          </span>
        </div>
        <div className="pixel-progress-track">
          <div
            className="pixel-progress-fill"
            style={{
              width: `${capPct}%`,
              backgroundColor: count >= card.duplicateCap ? 'var(--px-accent-gold)' : rarityMeta.color,
            }}
          />
        </div>
      </div>

      <div style={{ fontSize: 11, color: discovered ? 'var(--px-accent-green)' : 'var(--px-text-muted)' }}>
        {discovered
          ? `+${formatNumber(card.baseShardValue * ECONOMY_CONSTANTS.PASSIVE_PRODUCTION_RATE)} ◆/s base`
          : 'Non découverte'}
      </div>
    </button>
  );
}
