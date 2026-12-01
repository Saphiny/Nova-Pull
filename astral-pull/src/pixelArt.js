/**
 * Générateur de sprites Pixel Art SVG (shape-rendering="crispEdges")
 * pour les 6 paliers de boosters et les 36 cartes de la collection.
 */

import { RARITIES } from './gameConfig.js';

const BOOSTER_PALETTES = {
  standard: { main: '#475569', light: '#94a3b8', dark: '#1e293b', trim: '#cbd5e1', gem: '#38bdf8' },
  silver:   { main: '#0284c7', light: '#7dd3fc', dark: '#0c4a6e', trim: '#e0f2fe', gem: '#fbbf24' },
  gold:     { main: '#d97706', light: '#fde047', dark: '#78350f', trim: '#fef08a', gem: '#f43f5e' },
  diamond:  { main: '#2563eb', light: '#93c5fd', dark: '#1e3a8a', trim: '#dbeafe', gem: '#22d3ee' },
  astral:   { main: '#9333ea', light: '#f0abfc', dark: '#4c1d95', trim: '#fae8ff', gem: '#fde047' },
  divin:    { main: '#0891b2', light: '#67e8f9', dark: '#164e63', trim: '#fef08a', gem: '#ffffff' },
};

/**
 * Génère le SVG Pixel Art d'un paquet de booster (32x44 grille).
 * @param {object} booster
 * @param {boolean} sliced - Si vrai, le haut du paquet est déchiré.
 */
export function renderBoosterSvg(booster, sliced = false) {
  const pal = BOOSTER_PALETTES[booster.id] || BOOSTER_PALETTES.standard;
  const tier = booster.tier || 1;

  // Crénelage haut et bas (dents de 2px de large)
  let topCrimp = '';
  if (!sliced) {
    for (let x = 3; x < 29; x += 2) {
      topCrimp += `<rect x="${x}" y="1" width="1" height="2" fill="#000"/>`;
      topCrimp += `<rect x="${x}" y="2" width="1" height="2" fill="${pal.trim}"/>`;
    }
    topCrimp += `<rect x="3" y="4" width="26" height="2" fill="${pal.dark}"/>`;
    topCrimp += `<rect x="4" y="4" width="24" height="1" fill="${pal.light}"/>`;
  } else {
    // Bord déchiré en dents irrégulières
    const jagged = [8, 7, 9, 8, 7, 10, 8, 7, 9, 8, 9, 7, 8];
    jagged.forEach((y, i) => {
      const x = 3 + i * 2;
      topCrimp += `<rect x="${x}" y="${y}" width="2" height="${12 - y}" fill="${pal.dark}"/>`;
      topCrimp += `<rect x="${x}" y="${y}" width="2" height="1" fill="${pal.trim}"/>`;
    });
  }

  let bottomCrimp = '';
  for (let x = 3; x < 29; x += 2) {
    bottomCrimp += `<rect x="${x}" y="41" width="1" height="2" fill="#000"/>`;
    bottomCrimp += `<rect x="${x}" y="40" width="1" height="2" fill="${pal.trim}"/>`;
  }

  // Emblème central pixel art selon le palier
  const emblemRects = getBoosterEmblemRects(tier, pal.trim, pal.gem);

  return `
    <svg class="pixel-svg booster-svg" viewBox="0 0 32 44" shape-rendering="crispEdges" aria-hidden="true">
      <!-- Ombre dure pixel -->
      <rect x="4" y="${sliced ? 9 : 4}" width="26" height="${sliced ? 33 : 38}" fill="#000"/>
      <!-- Corps principal -->
      <rect x="3" y="${sliced ? 8 : 3}" width="26" height="${sliced ? 32 : 37}" fill="#000"/>
      <rect x="4" y="${sliced ? 9 : 6}" width="24" height="${sliced ? 30 : 33}" fill="${pal.main}"/>
      <!-- Reflets métallisés en pixels -->
      <rect x="5" y="${sliced ? 10 : 7}" width="2" height="${sliced ? 28 : 31}" fill="${pal.light}"/>
      <rect x="8" y="${sliced ? 10 : 7}" width="1" height="${sliced ? 28 : 31}" fill="${pal.trim}"/>
      <rect x="25" y="${sliced ? 10 : 7}" width="2" height="${sliced ? 28 : 31}" fill="${pal.dark}"/>
      <!-- Cadre central -->
      <rect x="7" y="13" width="18" height="18" fill="#000"/>
      <rect x="8" y="14" width="16" height="16" fill="${pal.dark}"/>
      <rect x="9" y="15" width="14" height="14" fill="${pal.main}"/>
      <!-- Bandeau bas -->
      <rect x="6" y="34" width="20" height="3" fill="#000"/>
      <rect x="7" y="35" width="18" height="1" fill="${pal.trim}"/>
      ${emblemRects}
      ${topCrimp}
      ${bottomCrimp}
    </svg>
  `;
}

function getBoosterEmblemRects(tier, c1, c2) {
  // Grille 16x16 centrée à (8, 14) -> offset x=8, y=14
  const sprites = {
    1: [ // Étoile 4 branches
      '........',
      '...11...',
      '...11...',
      '.112211.',
      '.112211.',
      '...11...',
      '...11...',
      '........',
    ],
    2: [ // Croissant / Éclat
      '..1111..',
      '.112211.',
      '112..11.',
      '11....1.',
      '11....1.',
      '112..11.',
      '.112211.',
      '..1111..',
    ],
    3: [ // Soleil couronné
      '1..11..1',
      '.1.22.1.',
      '..2222..',
      '12211221',
      '12211221',
      '..2222..',
      '.1.22.1.',
      '1..11..1',
    ],
    4: [ // Diamant
      '...11...',
      '..1221..',
      '.122221.',
      '12211221',
      '12211221',
      '.122221.',
      '..1221..',
      '...11...',
    ],
    5: [ // Constellation
      '1......2',
      '.1..22..',
      '..12..1.',
      '..2....1',
      '.2..11..',
      '2..1..1.',
      '..1....2',
      '.2......',
    ],
    6: [ // Oeil Divin
      '..1111..',
      '.122221.',
      '12111121',
      '12122121',
      '12122121',
      '12111121',
      '.122221.',
      '..1111..',
    ],
  };

  const grid = sprites[tier] || sprites[1];
  let out = '';
  grid.forEach((row, ry) => {
    for (let rx = 0; rx < row.length; rx++) {
      const ch = row[rx];
      if (ch === '.') continue;
      const color = ch === '1' ? c1 : c2;
      out += `<rect x="${12 + rx}" y="${18 + ry}" width="1" height="1" fill="${color}"/>`;
    }
  });
  return out;
}

/**
 * Bibliothèque étendue de motifs 12x12 pixel art pour les 84 cartes.
 */
const CARD_SPRITES_12 = {
  dust: [
    '............',
    '..1.........',
    '........2...',
    '....11......',
    '...1221...1.',
    '....11......',
    '.2......22..',
    '.......2112.',
    '...1....22..',
    '............',
    '......1.....',
    '............',
  ],
  rock: [
    '............',
    '....1111....',
    '..11222211..',
    '.1222112221.',
    '.1221112221.',
    '.1222222121.',
    '.1212221121.',
    '..12222221..',
    '...112211...',
    '.....11.....',
    '............',
    '............',
  ],
  crystal: [
    '.....11.....',
    '....1221....',
    '...122221...',
    '..12211221..',
    '..12122121..',
    '..12122121..',
    '..12211221..',
    '...122221...',
    '....1221....',
    '.....11.....',
    '............',
    '............',
  ],
  meteor: [
    '..........1.',
    '........121.',
    '......1221..',
    '....1221....',
    '..11221.....',
    '.12221......',
    '12221.......',
    '1221........',
    '.11.........',
    '............',
    '............',
    '............',
  ],
  orb: [
    '............',
    '....1111....',
    '..11222211..',
    '.1222222221.',
    '.1221122221.',
    '.1221122221.',
    '.1222222221.',
    '..11222211..',
    '....1111....',
    '............',
    '............',
    '............',
  ],
  moon: [
    '............',
    '....1111....',
    '..112221....',
    '.122211.....',
    '.1221.......',
    '.1221.......',
    '.1221.......',
    '.122211.....',
    '..112221....',
    '....1111....',
    '............',
    '............',
  ],
  comet: [
    '............',
    '........111.',
    '.......1221.',
    '......12221.',
    '....112211..',
    '...12211....',
    '..1211......',
    '.121........',
    '.11.........',
    '............',
    '............',
    '............',
  ],
  wave: [
    '............',
    '..11....11..',
    '.1221..1221.',
    '12..2112..21',
    '....1221....',
    '..11....11..',
    '.1221..1221.',
    '12..2112..21',
    '............',
    '............',
    '............',
    '............',
  ],
  ring: [
    '............',
    '....1111....',
    '..11222211..',
    '.1221111221.',
    '121......121',
    '121.2222.121',
    '121.2222.121',
    '121......121',
    '.1221111221.',
    '..11222211..',
    '....1111....',
    '............',
  ],
  nebula: [
    '............',
    '...11..22...',
    '..12211221..',
    '.1221221221.',
    '.1212222121.',
    '..12211221..',
    '.1221221221.',
    '.1221..1221.',
    '..11....11..',
    '............',
    '............',
    '............',
  ],
  spark: [
    '.....2......',
    '.....1......',
    '....121.....',
    '..1.121.1...',
    '...12221....',
    '21122222112.',
    '...12221....',
    '..1.121.1...',
    '....121.....',
    '.....1......',
    '.....2......',
    '............',
  ],
  flare: [
    '....1..1....',
    '..1.2112.1..',
    '...122221...',
    '.1122112211.',
    '..22122122..',
    '...122221...',
    '..1.2112.1..',
    '....1..1....',
    '............',
    '............',
    '............',
    '............',
  ],
  sun: [
    '.....11.....',
    '.1...22...1.',
    '..1.1221.1..',
    '...122221...',
    '.1122112211.',
    '122211112221',
    '122211112221',
    '.1122112211.',
    '...122221...',
    '..1.1221.1..',
    '.1...22...1.',
    '.....11.....',
  ],
  eclipse: [
    '....2222....',
    '..22111122..',
    '.211....112.',
    '.21......12.',
    '21........12',
    '21........12',
    '.21......12.',
    '.211....112.',
    '..22111122..',
    '....2222....',
    '............',
    '............',
  ],
  planet: [
    '..........11',
    '....1111.121',
    '..112222121.',
    '.122222121..',
    '.12221121...',
    '.121122221..',
    '.122222221..',
    '..1222221...',
    '.1211111....',
    '121.........',
    '11..........',
    '............',
  ],
  binary: [
    '............',
    '..111.......',
    '.12221......',
    '.12221......',
    '..111...22..',
    '.......2112.',
    '..22...2112.',
    '.2112...22..',
    '.2112.......',
    '..22........',
    '............',
    '............',
  ],
  pulsar: [
    '.....2......',
    '.....2......',
    '....121.....',
    '..1.121.1...',
    '...12221....',
    '222221222222',
    '...12221....',
    '..1.121.1...',
    '....121.....',
    '.....2......',
    '.....2......',
    '............',
  ],
  bolt: [
    '......111...',
    '.....1221...',
    '....1221....',
    '...1221.....',
    '..12222221..',
    '.....1221...',
    '....1221....',
    '...1221.....',
    '..1221......',
    '..11........',
    '............',
    '............',
  ],
  nova: [
    '1..........1',
    '.2..1111..2.',
    '..11222211..',
    '..12211221..',
    '.1221221221.',
    '.1221221221.',
    '..12211221..',
    '..11222211..',
    '.2..1111..2.',
    '1..........1',
    '............',
    '............',
  ],
  spire: [
    '.....22.....',
    '.....11.....',
    '....1221....',
    '....1221....',
    '...121121...',
    '...121121...',
    '..12211221..',
    '..12211221..',
    '.1222112221.',
    '.1111111111.',
    '............',
    '............',
  ],
  cluster: [
    '..1......2..',
    '.121..1.....',
    '..1..121..1.',
    '......1..121',
    '..2......1..',
    '.212..11....',
    '..2..1221...',
    '......11..2.',
    '.1.......212',
    '121.......2.',
    '.1..........',
    '............',
  ],
  crown: [
    '............',
    '.1...22...1.',
    '.11..22..11.',
    '.121.11.121.',
    '.1221221221.',
    '.1222222221.',
    '.1111111111.',
    '.1222222221.',
    '.1111111111.',
    '............',
    '............',
    '............',
  ],
  vortex: [
    '...111111...',
    '.11......11.',
    '1...2222...1',
    '1..21..12..1',
    '1.21.22.12.1',
    '1.21.22.12.1',
    '1..21..12..1',
    '1...2222...1',
    '.11......11.',
    '...111111...',
    '............',
    '............',
  ],
  galaxy: [
    '....11111...',
    '..11.....1..',
    '.1..111.....',
    '1..12221..1.',
    '1.1221221.1.',
    '.1.12221..1.',
    '....111..1..',
    '..1.....11..',
    '...11111....',
    '............',
    '............',
    '............',
  ],
  wing: [
    '11........11',
    '121......121',
    '1221....1221',
    '.1221..1221.',
    '.1222112221.',
    '..12222221..',
    '...121121...',
    '....1221....',
    '.....11.....',
    '............',
    '............',
    '............',
  ],
  lens: [
    '....1111....',
    '..11....11..',
    '.1...22...1.',
    '1...2112...1',
    '1..21..12..1',
    '1..21..12..1',
    '1...2112...1',
    '.1...22...1.',
    '..11....11..',
    '....1111....',
    '............',
    '............',
  ],
  diamond: [
    '....1111....',
    '..11222211..',
    '.1222112221.',
    '122112211221',
    '.1221221221.',
    '..12211221..',
    '...122221...',
    '....1221....',
    '.....11.....',
    '............',
    '............',
    '............',
  ],
  matrix: [
    '1111....1111',
    '1..1.22.1..1',
    '1.21211212.1',
    '111112211111',
    '....2112....',
    '....2112....',
    '111112211111',
    '1.21211212.1',
    '1..1.22.1..1',
    '1111....1111',
    '............',
    '............',
  ],
  clock: [
    '...111111...',
    '..12222221..',
    '.1211221121.',
    '.121.22.121.',
    '.121.222121.',
    '.121..11121.',
    '.1211111121.',
    '..12222221..',
    '...111111...',
    '............',
    '............',
    '............',
  ],
  eye: [
    '............',
    '...111111...',
    '..12222221..',
    '.1211221121.',
    '121.1221.121',
    '121.1221.121',
    '.1211221121.',
    '..12222221..',
    '...111111...',
    '............',
    '............',
    '............',
  ],
};

/**
 * Génère l'illustration Pixel Art SVG unique d'une carte (16x16 avec fond étoilé et teinte propre).
 */
export function renderCardPixelSvg(card) {
  const rarity = RARITIES[card.rarity] || RARITIES.common;
  const grid = CARD_SPRITES_12[card.sprite] || CARD_SPRITES_12.sun;

  const primary = card.tint || rarity.color;
  const secondary = '#ffffff';

  // Calcul d'un seed unique par carte pour varier les étoiles de fond et les coins
  const numPart = parseInt((card.id.split('_')[1] || '1'), 10);
  const seed = card.tier * 31 + numPart * 17;

  let rects = '';
  // Coins pixelisés selon la rareté
  if (rarity.order >= 3) {
    rects += `<rect x="0" y="0" width="2" height="1" fill="${rarity.color}"/><rect x="0" y="1" width="1" height="1" fill="${rarity.color}"/>`;
    rects += `<rect x="14" y="0" width="2" height="1" fill="${rarity.color}"/><rect x="15" y="1" width="1" height="1" fill="${rarity.color}"/>`;
    rects += `<rect x="0" y="15" width="2" height="1" fill="${rarity.color}"/><rect x="0" y="14" width="1" height="1" fill="${rarity.color}"/>`;
    rects += `<rect x="14" y="15" width="2" height="1" fill="${rarity.color}"/><rect x="15" y="14" width="1" height="1" fill="${rarity.color}"/>`;
  }

  // Étoiles de fond déterministes uniques à la carte
  const s1x = (seed % 12) + 2;
  const s2x = ((seed * 3) % 12) + 2;
  const s3y = ((seed * 5) % 12) + 2;
  const s4y = ((seed * 7) % 12) + 2;
  rects += `<rect x="${s1x}" y="1" width="1" height="1" fill="#334155"/>`;
  rects += `<rect x="${s2x}" y="14" width="1" height="1" fill="#475569"/>`;
  rects += `<rect x="1" y="${s3y}" width="1" height="1" fill="#334155"/>`;
  rects += `<rect x="14" y="${s4y}" width="1" height="1" fill="#475569"/>`;

  grid.forEach((row, ry) => {
    for (let rx = 0; rx < row.length; rx++) {
      const ch = row[rx];
      if (ch === '.') continue;
      const fill = ch === '1' ? primary : secondary;
      rects += `<rect x="${rx + 2}" y="${ry + 2}" width="1" height="1" fill="${fill}"/>`;
    }
  });

  return `
    <svg class="pixel-svg card-art-svg" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
      <rect x="0" y="0" width="16" height="16" fill="#0b101b"/>
      ${rects}
    </svg>
  `;
}

/**
 * Génère le SVG Pixel Art du dos de carte.
 */
export function renderCardBackSvg(booster) {
  const pal = BOOSTER_PALETTES[booster?.id] || BOOSTER_PALETTES.standard;
  return `
    <svg class="pixel-svg card-back-svg" viewBox="0 0 16 22" shape-rendering="crispEdges" aria-hidden="true">
      <rect x="0" y="0" width="16" height="22" fill="${pal.dark}"/>
      <rect x="1" y="1" width="14" height="20" fill="#0f172a"/>
      <rect x="2" y="2" width="12" height="18" fill="${pal.main}"/>
      <rect x="3" y="3" width="10" height="16" fill="#0f172a"/>
      <!-- Losange central pixelisé -->
      <rect x="7" y="7" width="2" height="2" fill="${pal.trim}"/>
      <rect x="6" y="9" width="4" height="4" fill="${pal.gem}"/>
      <rect x="7" y="13" width="2" height="2" fill="${pal.trim}"/>
      <rect x="5" y="10" width="1" height="2" fill="${pal.light}"/>
      <rect x="10" y="10" width="1" height="2" fill="${pal.light}"/>
    </svg>
  `;
}
