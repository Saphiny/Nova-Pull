/**
 * Configuration complète des données du jeu :
 * Raretés, Paliers de Boosters, Cartes, Améliorations et Arbre de Prestige.
 */

export const GAME_CONSTANTS = {
  SAVE_KEY: 'astral_pull_save_v1',
  STARTING_SHARDS: 10,
  BASE_MAX_CARD_LEVEL: 10,
  CARD_LEVEL_MULTIPLIER: 1.25, // +25 % par niveau (composé)
  BASE_CARDS_PER_BOOSTER: 3,
  MAX_CARDS_PER_BOOSTER: 10,
  PRESTIGE_THRESHOLD: 400_000, // 400 K Éclats totaux sur la partie pour 1er Prestige
  PRESTIGE_EXPONENT: 0.4,
  PRESTIGE_PASSIVE_BONUS_PER_POINT: 0.25, // +25 % de production globale par Point de Prestige
  MAX_OFFLINE_SECONDS: 8 * 3600, // 8h max de gains hors-ligne
  OFFLINE_EFFICIENCY: 0.75, // 75 % d'efficacité hors-ligne
  MAX_LEVEL_DUPLICATE_REFUND_RATIO: 0.15, // 15 % du coût du booster remboursé si carte au niv. max
};

export const RARITIES = {
  common: {
    id: 'common',
    name: 'Commune',
    color: '#94a3b8',
    glow: 'rgba(148, 163, 184, 0.28)',
    bgTint: 'rgba(148, 163, 184, 0.08)',
    order: 1,
    shake: false,
    flash: false,
    particles: 6,
  },
  rare: {
    id: 'rare',
    name: 'Rare',
    color: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.40)',
    bgTint: 'rgba(56, 189, 248, 0.10)',
    order: 2,
    shake: false,
    flash: false,
    particles: 12,
  },
  epic: {
    id: 'epic',
    name: 'Épique',
    color: '#34d399',
    glow: 'rgba(52, 211, 153, 0.45)',
    bgTint: 'rgba(52, 211, 153, 0.12)',
    order: 3,
    shake: false,
    flash: false,
    particles: 18,
  },
  legendary: {
    id: 'legendary',
    name: 'Légendaire',
    color: '#fbbf24',
    glow: 'rgba(251, 191, 36, 0.60)',
    bgTint: 'rgba(251, 191, 36, 0.14)',
    order: 4,
    shake: true,
    flash: 'gold',
    particles: 28,
  },
  mythic: {
    id: 'mythic',
    name: 'Mythique',
    color: '#f43f5e',
    secondaryColor: '#e879f9',
    glow: 'rgba(244, 63, 94, 0.72)',
    bgTint: 'rgba(244, 63, 94, 0.16)',
    order: 5,
    secret: true,
    shake: true,
    flash: 'crimson',
    particles: 44,
  },
  transcendent: {
    id: 'transcendent',
    name: 'Transcendante',
    color: '#fef08a',
    secondaryColor: '#ffffff',
    glow: 'rgba(254, 240, 138, 0.85)',
    bgTint: 'rgba(255, 255, 255, 0.18)',
    order: 6,
    secret: true,
    shake: true,
    flash: 'prism',
    particles: 64,
  },
};

/**
 * 6 Paliers de Boosters.
 * Les paliers 4, 5 et 6 exigent un nœud de l'Arbre de Prestige en plus d'un coût exponentiel.
 */
export const BOOSTERS = [
  {
    id: 'standard',
    tier: 1,
    name: 'Booster Standard',
    subtitle: 'Poussières et lunes errantes',
    cost: 10,
    accent: '#94a3b8',
    icon: '✦',
    unlockNode: null,
    unlockText: 'Disponible dès le départ',
    weights: {
      common: 62,
      rare: 26,
      epic: 9.5,
      legendary: 2.5,
    },
  },
  {
    id: 'silver',
    tier: 2,
    name: 'Booster Argent',
    subtitle: 'Nébuleuses et pulsars actifs',
    cost: 2_500,
    accent: '#38bdf8',
    icon: '✧',
    unlockNode: null,
    unlockText: 'Disponible dès le départ',
    weights: {
      common: 35,
      rare: 38,
      epic: 20,
      legendary: 7,
    },
  },
  {
    id: 'gold',
    tier: 3,
    name: 'Booster Or',
    subtitle: 'Supernovas et cœurs stellaires',
    cost: 2_500_000,
    accent: '#fbbf24',
    icon: '✵',
    unlockNode: null,
    unlockText: 'Disponible dès le départ (2.50 M Éclats)',
    weights: {
      rare: 38,
      epic: 40,
      legendary: 21.5,
      mythic: 0.5,
    },
  },
  {
    id: 'diamond',
    tier: 4,
    name: 'Booster Diamant',
    subtitle: 'Quasars et singularités cristallines',
    cost: 500_000_000,
    accent: '#60a5fa',
    icon: '❖',
    unlockNode: 'tier_diamond',
    unlockText: 'Requiert le nœud « Palier Diamant » (Ascension)',
    weights: {
      epic: 42,
      legendary: 57.2,
      mythic: 0.8,
    },
  },
  {
    id: 'astral',
    tier: 5,
    name: 'Booster Astral',
    subtitle: 'Constellations primordiales',
    cost: 300_000_000_000,
    accent: '#e879f9',
    icon: '✺',
    unlockNode: 'tier_astral',
    unlockText: 'Requiert le nœud « Palier Astral » (Ascension)',
    weights: {
      legendary: 55,
      mythic: 44.95,
      transcendent: 0.05,
    },
  },
  {
    id: 'divin',
    tier: 6,
    name: 'Booster Divin',
    subtitle: 'Architectes du multivers',
    cost: 250_000_000_000_000,
    accent: '#22d3ee',
    icon: '❂',
    unlockNode: 'tier_divin',
    unlockText: 'Requiert le nœud « Palier Divin » (Ascension)',
    weights: {
      legendary: 20,
      mythic: 79.9,
      transcendent: 0.1,
    },
  },
];

/**
 * Conditions de découverte secrète (Brouillard de Guerre) des paliers avancés.
 */
export const DISCOVERY_RULES = {
  diamond: {
    id: 'diamond',
    minLifetimeShards: 1e8, // 100 M Éclats cumulés
    minPrestiges: 1,
    requiredNode: null,
    title: 'ANOMALIE CRISTALLINE DETECTEE !',
    message:
      'Vos capteurs ont percé le voile au-delà de l’Or. Le Palier Diamant vient d’apparaître dans la Boutique, l’Album et l’Arbre d’Ascension !',
  },
  astral: {
    id: 'astral',
    minLifetimeShards: 1e15, // 1.00e15 Éclats cumulés
    minPrestiges: 3,
    requiredNode: 'tier_astral',
    title: 'CONVERGENCE ASTRALE REVELEE !',
    message:
      'Les constellations primordiales répondent à votre appel. Le Palier Astral est désormais accessible !',
  },
  divin: {
    id: 'divin',
    minLifetimeShards: 1e24, // 1.00e24 Éclats cumulés
    minPrestiges: 5,
    requiredNode: null,
    title: 'EVEIL DU MULTIVERS DIVIN !',
    message:
      'Vous avez transcendé les lois du cosmos. L’ultime Palier Divin s’ouvre devant vous !',
  },
};

/**
 * 84 Cartes uniques (14 par palier de booster).
 */
export const CARDS = [
  // =========================================================================
  // PALIER 1 : STANDARD (14 cartes)
  // =========================================================================
  { id: 'c1_1',  tier: 1, name: 'Poussière d’Étoile',    rarity: 'common',    baseEps: 0.4,  sprite: 'dust',    tint: '#cbd5e1', lore: 'Résidu lumineux d’une ancienne étoile.' },
  { id: 'c1_2',  tier: 1, name: 'Astéroïde Ferreux',     rarity: 'common',    baseEps: 0.6,  sprite: 'rock',    tint: '#94a3b8', lore: 'Bloc errant dérivant dans la ceinture.' },
  { id: 'c1_3',  tier: 1, name: 'Grain de Quartz',       rarity: 'common',    baseEps: 0.9,  sprite: 'crystal', tint: '#e2e8f0', lore: 'Éclat minéral reflétant la lumière solaire.' },
  { id: 'c1_4',  tier: 1, name: 'Météore Silencieux',    rarity: 'common',    baseEps: 1.1,  sprite: 'meteor',  tint: '#a8a29e', lore: 'Fend le vide sans laisser de trace.' },
  { id: 'c1_5',  tier: 1, name: 'Naine Brune',           rarity: 'common',    baseEps: 1.4,  sprite: 'orb',     tint: '#b45309', lore: 'Astre tiède n’ayant pas pu s’embraser.' },
  { id: 'c1_6',  tier: 1, name: 'Lune Cendrée',          rarity: 'rare',      baseEps: 2.2,  sprite: 'moon',    tint: '#38bdf8', lore: 'Satellite silencieux aux cratères argentés.' },
  { id: 'c1_7',  tier: 1, name: 'Comète de Glace',       rarity: 'rare',      baseEps: 3.0,  sprite: 'comet',   tint: '#7dd3fc', lore: 'Trace une traînée bleutée dans le vide.' },
  { id: 'c1_8',  tier: 1, name: 'Aurore Polaire',        rarity: 'rare',      baseEps: 3.8,  sprite: 'wave',    tint: '#60a5fa', lore: 'Voile magnétique dansant aux pôles.' },
  { id: 'c1_9',  tier: 1, name: 'Ceinture de Kuiper',    rarity: 'rare',      baseEps: 4.5,  sprite: 'ring',    tint: '#93c5fd', lore: 'Anneau glacé aux confins du système.' },
  { id: 'c1_10', tier: 1, name: 'Nébuleuse d’Émeraude',  rarity: 'epic',      baseEps: 8.5,  sprite: 'nebula',  tint: '#34d399', lore: 'Berceau gazeux de jeunes soleils.' },
  { id: 'c1_11', tier: 1, name: 'Étoile Émergente',      rarity: 'epic',      baseEps: 12,   sprite: 'spark',   tint: '#10b981', lore: 'Proto-étoile illuminant son cocon.' },
  { id: 'c1_12', tier: 1, name: 'Vents Solaires',        rarity: 'epic',      baseEps: 15,   sprite: 'flare',   tint: '#6ee7b7', lore: 'Flux continu de particules chargées.' },
  { id: 'c1_13', tier: 1, name: 'Naine Solaire',         rarity: 'legendary', baseEps: 28,   sprite: 'sun',     tint: '#fbbf24', lore: 'Un foyer stable brûlant d’un feu doré.' },
  { id: 'c1_14', tier: 1, name: 'Éclipse Dorée',         rarity: 'legendary', baseEps: 40,   sprite: 'eclipse', tint: '#fde047', lore: 'Alignement parfait couronné de flammes.' },

  // =========================================================================
  // PALIER 2 : ARGENT (14 cartes)
  // =========================================================================
  { id: 'c2_1',  tier: 2, name: 'Anneau de Glace',       rarity: 'common',    baseEps: 16,   sprite: 'ring',    tint: '#bae6fd', lore: 'Disque cristallin en orbite parfaite.' },
  { id: 'c2_2',  tier: 2, name: 'Lune Volcanique',       rarity: 'common',    baseEps: 22,   sprite: 'rock',    tint: '#fb7185', lore: 'Croûte fissurée par des marées internes.' },
  { id: 'c2_3',  tier: 2, name: 'Nuage d’Oort',          rarity: 'common',    baseEps: 28,   sprite: 'dust',    tint: '#cbd5e1', lore: 'Réservoir lointain de comètes endormies.' },
  { id: 'c2_4',  tier: 2, name: 'Géante Gazeuse',        rarity: 'rare',      baseEps: 42,   sprite: 'planet',  tint: '#38bdf8', lore: 'Tempêtes éternelles sous haute pression.' },
  { id: 'c2_5',  tier: 2, name: 'Étoile Binaire',        rarity: 'rare',      baseEps: 58,   sprite: 'binary',  tint: '#7dd3fc', lore: 'Deux astres liés par une danse gravitationnelle.' },
  { id: 'c2_6',  tier: 2, name: 'Comète d’Argent',       rarity: 'rare',      baseEps: 75,   sprite: 'comet',   tint: '#e0f2fe', lore: 'Fend les systèmes à vitesse vertigineuse.' },
  { id: 'c2_7',  tier: 2, name: 'Naine Blanche',         rarity: 'rare',      baseEps: 92,   sprite: 'orb',     tint: '#f8fafc', lore: 'Cœur dense d’une étoile éteinte.' },
  { id: 'c2_8',  tier: 2, name: 'Pulsar Magnétique',     rarity: 'epic',      baseEps: 145,  sprite: 'pulsar',  tint: '#34d399', lore: 'Émet des impulsions régulières dans la galaxie.' },
  { id: 'c2_9',  tier: 2, name: 'Nébuleuse du Voile',    rarity: 'epic',      baseEps: 195,  sprite: 'nebula',  tint: '#2dd4bf', lore: 'Dentelle cosmique issue d’une onde de choc.' },
  { id: 'c2_10', tier: 2, name: 'Orage Ionique',         rarity: 'epic',      baseEps: 250,  sprite: 'bolt',    tint: '#a7f3d0', lore: 'Éclairs géants traversant les nuages stellaires.' },
  { id: 'c2_11', tier: 2, name: 'Lune de Saphir',        rarity: 'epic',      baseEps: 310,  sprite: 'moon',    tint: '#10b981', lore: 'Océans gelés sous une atmosphère pure.' },
  { id: 'c2_12', tier: 2, name: 'Géante Bleue',          rarity: 'legendary', baseEps: 520,  sprite: 'sun',     tint: '#fbbf24', lore: 'Brille d’une intensité furieuse et brève.' },
  { id: 'c2_13', tier: 2, name: 'Nova Argentée',         rarity: 'legendary', baseEps: 680,  sprite: 'nova',    tint: '#fde047', lore: 'Explosion soudaine doublant l’éclat du ciel.' },
  { id: 'c2_14', tier: 2, name: 'Sceptre de Lumière',    rarity: 'legendary', baseEps: 850,  sprite: 'spire',   tint: '#f59e0b', lore: 'Jet relativiste perçant le bras spiral.' },

  // =========================================================================
  // PALIER 3 : OR (14 cartes)
  // =========================================================================
  { id: 'c3_1',  tier: 3, name: 'Amas Globulaire',       rarity: 'rare',      baseEps: 1_800,  sprite: 'cluster', tint: '#38bdf8', lore: 'Des centaines de milliers d’astres serrés.' },
  { id: 'c3_2',  tier: 3, name: 'Anneau Solaire',        rarity: 'rare',      baseEps: 2_400,  sprite: 'ring',    tint: '#7dd3fc', lore: 'Couronne de plasma orbitant un géant.' },
  { id: 'c3_3',  tier: 3, name: 'Étoile Wolf-Rayet',     rarity: 'rare',      baseEps: 3_100,  sprite: 'spark',   tint: '#bae6fd', lore: 'Astre massif soufflant ses couches externes.' },
  { id: 'c3_4',  tier: 3, name: 'Nébuleuse Carène',      rarity: 'epic',      baseEps: 4_800,  sprite: 'nebula',  tint: '#34d399', lore: 'Piliers de création sculptés par les vents.' },
  { id: 'c3_5',  tier: 3, name: 'Magnéstar',             rarity: 'epic',      baseEps: 6_500,  sprite: 'pulsar',  tint: '#10b981', lore: 'Champ magnétique capable de tordre l’espace.' },
  { id: 'c3_6',  tier: 3, name: 'Piliers d’Ambre',       rarity: 'epic',      baseEps: 8_200,  sprite: 'spire',   tint: '#6ee7b7', lore: 'Colonnes de gaz doré longues de plusieurs années-lumière.' },
  { id: 'c3_7',  tier: 3, name: 'Couronne d’Électrons',  rarity: 'epic',      baseEps: 10_500, sprite: 'crown',   tint: '#2dd4bf', lore: 'Halo incandescent autour d’un pulsar rapide.' },
  { id: 'c3_8',  tier: 3, name: 'Supernova Dorée',       rarity: 'legendary', baseEps: 18_000, sprite: 'nova',    tint: '#fbbf24', lore: 'Explosion cataclysmique forgeant les métaux lourds.' },
  { id: 'c3_9',  tier: 3, name: 'Disque d’Accrétion',    rarity: 'legendary', baseEps: 25_000, sprite: 'vortex',  tint: '#fde047', lore: 'Matière portée à incandescence avant le gouffre.' },
  { id: 'c3_10', tier: 3, name: 'Soleil d’Orichalque',   rarity: 'legendary', baseEps: 34_000, sprite: 'sun',     tint: '#f59e0b', lore: 'Étoile mythique rayonnant une chaleur éternelle.' },
  { id: 'c3_11', tier: 3, name: 'Étoile à Neutrons',     rarity: 'legendary', baseEps: 42_000, sprite: 'orb',     tint: '#fcd34d', lore: 'Une cuillère de sa matière pèse une montagne.' },
  { id: 'c3_12', tier: 3, name: 'Cœur de Galaxie',       rarity: 'mythic',    baseEps: 520_000, sprite: 'galaxy',  tint: '#f43f5e', lore: 'Noyau brillant autour duquel tout gravite.' },
  { id: 'c3_13', tier: 3, name: 'Vortex Solaire',        rarity: 'mythic',    baseEps: 720_000, sprite: 'vortex',  tint: '#e879f9', lore: 'Spirale de feu dévorant les astres voisins.' },
  { id: 'c3_14', tier: 3, name: 'Phénix Stellaire',      rarity: 'mythic',    baseEps: 950_000, sprite: 'wing',    tint: '#fb7185', lore: 'Renaît de ses cendres après chaque supernova.' },

  // =========================================================================
  // PALIER 4 : DIAMANT (14 cartes — SECRET)
  // =========================================================================
  { id: 'c4_1',  tier: 4, name: 'Lentille Gravitationnelle', rarity: 'epic',         baseEps: 200_000,    sprite: 'lens',    tint: '#34d399', lore: 'Courbe la lumière des mondes lointains.' },
  { id: 'c4_2',  tier: 4, name: 'Prisme Orbital',            rarity: 'epic',         baseEps: 280_000,    sprite: 'crystal', tint: '#6ee7b7', lore: 'Décompose les rayons gamma en arc-en-ciel.' },
  { id: 'c4_3',  tier: 4, name: 'Miroir de Diamant',         rarity: 'epic',         baseEps: 360_000,    sprite: 'diamond', tint: '#2dd4bf', lore: 'Planète cristalline reflétant mille soleils.' },
  { id: 'c4_4',  tier: 4, name: 'Quasar Diamant',            rarity: 'legendary',    baseEps: 550_000,    sprite: 'spark',   tint: '#fbbf24', lore: 'Phare cosmique visible aux confins de l’univers.' },
  { id: 'c4_5',  tier: 4, name: 'Singularité Nue',           rarity: 'legendary',    baseEps: 780_000,    sprite: 'orb',     tint: '#fde047', lore: 'Point de densité infinie sans horizon.' },
  { id: 'c4_6',  tier: 4, name: 'Étoile de Cristal',         rarity: 'legendary',    baseEps: 1_050_000,  sprite: 'crystal', tint: '#f59e0b', lore: 'Son cœur de carbone pur a cristallisé.' },
  { id: 'c4_7',  tier: 4, name: 'Anneau de Bose',            rarity: 'legendary',    baseEps: 1_350_000,  sprite: 'ring',    tint: '#fcd34d', lore: 'Condensat quantique à l’échelle stellaire.' },
  { id: 'c4_8',  tier: 4, name: 'Trou Blanc',                rarity: 'mythic',       baseEps: 18_000_000, sprite: 'vortex',  tint: '#f43f5e', lore: 'Fontaine inversée jaillissant de matière pure.' },
  { id: 'c4_9',  tier: 4, name: 'Hypernova Prismatique',     rarity: 'mythic',       baseEps: 24_000_000, sprite: 'nova',    tint: '#e879f9', lore: 'Sursaut gamma illuminant mille systèmes.' },
  { id: 'c4_10', tier: 4, name: 'Réacteur de Schwarzschild', rarity: 'mythic',       baseEps: 30_000_000, sprite: 'matrix',  tint: '#fb7185', lore: 'Extrait l’énergie rotative d’un trou noir.' },
  { id: 'c4_11', tier: 4, name: 'Citadelle de Quartz',       rarity: 'mythic',       baseEps: 38_000_000, sprite: 'spire',   tint: '#f472b6', lore: 'Forteresse ancienne taillée dans un astéroïde.' },
  { id: 'c4_12', tier: 4, name: 'Matrice de Dyson',          rarity: 'mythic',       baseEps: 46_000_000, sprite: 'matrix',  tint: '#e11d48', lore: 'Mégastructure captant toute l’énergie d’un soleil.' },
  { id: 'c4_13', tier: 4, name: 'Diamant d’Éternité',        rarity: 'mythic',       baseEps: 55_000_000, sprite: 'diamond', tint: '#f43f5e', lore: 'Gemme cosmique née au cœur d’un quasar.' },
  { id: 'c4_14', tier: 4, name: 'Cœur de Singularité',       rarity: 'mythic',       baseEps: 68_000_000, sprite: 'eye',     tint: '#e879f9', lore: 'Point focal où convergent toutes les trajectoires.' },

  // =========================================================================
  // PALIER 5 : ASTRAL (14 cartes — SECRET)
  // =========================================================================
  { id: 'c5_1',  tier: 5, name: 'Filament Cosmique',         rarity: 'legendary',    baseEps: 28_000_000,      sprite: 'wave',    tint: '#fbbf24', lore: 'Pont de matière noire reliant les superamas.' },
  { id: 'c5_2',  tier: 5, name: 'Étoile Fantôme',            rarity: 'legendary',    baseEps: 40_000_000,      sprite: 'moon',    tint: '#fde047', lore: 'Lumière fossile d’un astre déjà disparu.' },
  { id: 'c5_3',  tier: 5, name: 'Pont d’Einstein',           rarity: 'legendary',    baseEps: 55_000_000,      sprite: 'lens',    tint: '#f59e0b', lore: 'Raccourci pliant deux régions de la galaxie.' },
  { id: 'c5_4',  tier: 5, name: 'Constellation Vivante',     rarity: 'mythic',       baseEps: 650_000_000,     sprite: 'cluster', tint: '#f43f5e', lore: 'Motif sacré tracé par des astres conscients.' },
  { id: 'c5_5',  tier: 5, name: 'Horloge de Neutrons',       rarity: 'mythic',       baseEps: 820_000_000,     sprite: 'clock',   tint: '#e879f9', lore: 'Mesure le battement primordial du temps.' },
  { id: 'c5_6',  tier: 5, name: 'Voile d’Antimatière',       rarity: 'mythic',       baseEps: 1_050_000_000,   sprite: 'nebula',  tint: '#fb7185', lore: 'Annihilation pure convertie en lumière.' },
  { id: 'c5_7',  tier: 5, name: 'Harpe Gravitationnelle',    rarity: 'mythic',       baseEps: 1_300_000_000,   sprite: 'wave',    tint: '#e11d48', lore: 'Fait vibrer la trame de l’espace-temps.' },
  { id: 'c5_8',  tier: 5, name: 'Souverain des Nébuleuses',  rarity: 'mythic',       baseEps: 1_600_000_000,   sprite: 'crown',   tint: '#f472b6', lore: 'Couronne gazeuse visible à travers l’univers.' },
  { id: 'c5_9',  tier: 5, name: 'Gardien du Zodiaque',       rarity: 'mythic',       baseEps: 2_000_000_000,   sprite: 'wing',    tint: '#e879f9', lore: 'Veille sur les douze maisons célestes.' },
  { id: 'c5_10', tier: 5, name: 'Astrolabe Éternel',         rarity: 'transcendent', baseEps: 85_000_000_000,  sprite: 'clock',   tint: '#fef08a', lore: 'Cartographie les dimensions parallèles.' },
  { id: 'c5_11', tier: 5, name: 'Écho du Big Bang',          rarity: 'transcendent', baseEps: 110_000_000_000, sprite: 'nova',    tint: '#ffffff', lore: 'Première étincelle figée dans l’éther.' },
  { id: 'c5_12', tier: 5, name: 'Mer de Quanta',             rarity: 'transcendent', baseEps: 145_000_000_000, sprite: 'binary',  tint: '#a5f3fc', lore: 'Océan de probabilités en perpétuelle ébullition.' },
  { id: 'c5_13', tier: 5, name: 'Tour d’Éther',              rarity: 'transcendent', baseEps: 185_000_000_000, sprite: 'spire',   tint: '#fde047', lore: 'Aiguille dimensionnelle perçant le vide.' },
  { id: 'c5_14', tier: 5, name: 'Atlas Stellaire',           rarity: 'transcendent', baseEps: 240_000_000_000, sprite: 'galaxy',  tint: '#ffffff', lore: 'Mémoire vivante de chaque étoile allumée.' },

  // =========================================================================
  // PALIER 6 : DIVIN (14 cartes — SECRET)
  // =========================================================================
  { id: 'c6_1',  tier: 6, name: 'Héraut des Astres',         rarity: 'legendary',    baseEps: 3_000_000_000,     sprite: 'spark',   tint: '#fbbf24', lore: 'Annonce l’avènement des ères cosmiques.' },
  { id: 'c6_2',  tier: 6, name: 'Trône des Étoiles',         rarity: 'mythic',       baseEps: 45_000_000_000,    sprite: 'crown',   tint: '#f43f5e', lore: 'Siège d’où s’orchestrent les marées célestes.' },
  { id: 'c6_3',  tier: 6, name: 'Tisserand du Vide',         rarity: 'mythic',       baseEps: 62_000_000_000,    sprite: 'matrix',  tint: '#e879f9', lore: 'File la trame même de l’espace-temps.' },
  { id: 'c6_4',  tier: 6, name: 'Chœur des Séraphins',       rarity: 'mythic',       baseEps: 85_000_000_000,    sprite: 'wing',    tint: '#fb7185', lore: 'Harmoniques de lumière pure résonnant sans fin.' },
  { id: 'c6_5',  tier: 6, name: 'Forgeron d’Univers',        rarity: 'mythic',       baseEps: 115_000_000_000,   sprite: 'pulsar',  tint: '#e11d48', lore: 'Martèle des galaxies entières sur son enclume.' },
  { id: 'c6_6',  tier: 6, name: 'Sceau de l’Origine',        rarity: 'mythic',       baseEps: 150_000_000_000,   sprite: 'lens',    tint: '#f472b6', lore: 'Verrou primordial retenant le chaos.' },
  { id: 'c6_7',  tier: 6, name: 'Soleil Primordial',         rarity: 'transcendent', baseEps: 6_500_000_000_000, sprite: 'sun',     tint: '#fef08a', lore: 'Astre originel antérieur à toute galaxie.' },
  { id: 'c6_8',  tier: 6, name: 'Œil de l’Infini',           rarity: 'transcendent', baseEps: 9_000_000_000_000, sprite: 'eye',     tint: '#ffffff', lore: 'Contemple simultanément chaque ligne temporelle.' },
  { id: 'c6_9',  tier: 6, name: 'Couronne du Multivers',     rarity: 'transcendent', baseEps: 12_500_000_000_000,sprite: 'crown',   tint: '#a5f3fc', lore: 'Relie d’innombrables réalités en harmonie.' },
  { id: 'c6_10', tier: 6, name: 'Sablier d’Éons',            rarity: 'transcendent', baseEps: 17_000_000_000_000,sprite: 'clock',   tint: '#fde047', lore: 'Chaque grain de sable est un millénaire.' },
  { id: 'c6_11', tier: 6, name: 'Ailes de l’Éther',          rarity: 'transcendent', baseEps: 23_000_000_000_000,sprite: 'wing',    tint: '#ffffff', lore: 'Envergure couvrant des millions d’années-lumière.' },
  { id: 'c6_12', tier: 6, name: 'Cœur du Cosmos',            rarity: 'transcendent', baseEps: 32_000_000_000_000,sprite: 'diamond', tint: '#5eead4', lore: 'Pulsation unique animant toutes les dimensions.' },
  { id: 'c6_13', tier: 6, name: 'Genèse Infinie',            rarity: 'transcendent', baseEps: 45_000_000_000_000,sprite: 'nova',    tint: '#fef08a', lore: 'Explosion créatrice renouvelée à chaque instant.' },
  { id: 'c6_14', tier: 6, name: 'Architecte Astral',         rarity: 'transcendent', baseEps: 70_000_000_000_000,sprite: 'eye',     tint: '#ffffff', lore: 'L’entité qui allume la première lumière.' },
];

/**
 * Améliorations de partie (achetées en Éclats).
 */
export const UPGRADES = {
  luck: {
    id: 'luck',
    name: 'Chance Cosmique',
    description: 'Augmente les chances d’obtenir des cartes rares et supérieures (+18 % de poids par niveau).',
    baseCost: 75,
    costGrowth: 2.35,
    maxLevel: 20,
    effectLabel: (lvl) => `+${lvl * 18} % chance`,
  },
  capacity: {
    id: 'capacity',
    name: 'Capacité du Booster',
    description: 'Augmente le nombre de cartes tirées par booster (de 3 jusqu’à 10 cartes).',
    baseCost: 250,
    costGrowth: 5.5,
    maxLevel: 7, // 3 + 7 = 10 cartes
    effectLabel: (lvl) => `${3 + lvl} cartes / booster`,
  },
  autoOpener: {
    id: 'autoOpener',
    name: 'Ouverture Automatique',
    description: 'Ouvre automatiquement le booster sélectionné à intervalle régulier.',
    baseCost: 1_200,
    costGrowth: 3.2,
    maxLevel: 10,
    effectLabel: (lvl) => {
      if (lvl === 0) return 'Inactif';
      const interval = Math.max(0.8, 8.0 - (lvl - 1) * 0.8);
      return `1 booster / ${interval.toFixed(1)}s`;
    },
  },
  instantOpen: {
    id: 'instantOpen',
    name: 'Ouverture Instantanée',
    description: 'Débloque le mode sans animation pour ouvrir les boosters à vitesse maximale.',
    baseCost: 45_000,
    costGrowth: 1,
    maxLevel: 1,
    effectLabel: (lvl) => (lvl >= 1 ? 'Débloqué' : 'Verrouillé'),
  },
  resonance: {
    id: 'resonance',
    name: 'Résonance d’Éclats',
    description: 'Multiplie la production de toutes vos cartes par ×1.25 par niveau.',
    baseCost: 300,
    costGrowth: 2.6,
    maxLevel: 35,
    effectLabel: (lvl) => `×${Math.pow(1.25, lvl).toFixed(2)}`,
  },
};

/**
 * Arbre d'Améliorations Permanentes (dépense des Points de Prestige).
 */
export const PRESTIGE_TREE = [
  // Racine
  {
    id: 'cosmic_awakening',
    branch: 'root',
    name: 'Éveil Cosmique',
    description: 'Multiplie la production totale d’Éclats par ×1.5 de façon permanente.',
    cost: 1,
    requires: [],
    icon: '✦',
    badge: '+50 % EPS',
  },

  // Branche 1 : Bris de Limite (Hard Cap)
  {
    id: 'limit_1',
    branch: 'limit',
    name: 'Bris de Limite I',
    description: 'Repousse le niveau maximum des cartes de 10 à 25.',
    cost: 2,
    requires: ['cosmic_awakening'],
    icon: '🔓',
    badge: 'Cap Niv. 25',
  },
  {
    id: 'limit_2',
    branch: 'limit',
    name: 'Bris de Limite II',
    description: 'Repousse le niveau maximum des cartes de 25 à 50.',
    cost: 10,
    requires: ['limit_1'],
    icon: '🔓',
    badge: 'Cap Niv. 50',
  },
  {
    id: 'limit_3',
    branch: 'limit',
    name: 'Bris de Limite III',
    description: 'Repousse le niveau maximum des cartes de 50 à 100.',
    cost: 35,
    requires: ['limit_2'],
    icon: '🔓',
    badge: 'Cap Niv. 100',
  },
  {
    id: 'limit_4',
    branch: 'limit',
    name: 'Bris de Limite IV',
    description: 'Repousse le niveau maximum des cartes de 100 à 250.',
    cost: 120,
    requires: ['limit_3'],
    icon: '🔓',
    badge: 'Cap Niv. 250',
  },

  // Branche 2 : Accès aux Paliers
  {
    id: 'tier_diamond',
    branch: 'tiers',
    name: 'Palier Diamant',
    description: 'Débloque l’achat du Booster Diamant (Palier 4) dans la boutique.',
    cost: 5,
    requires: ['cosmic_awakening'],
    icon: '❖',
    badge: 'Palier 4',
  },
  {
    id: 'tier_astral',
    branch: 'tiers',
    name: 'Palier Astral',
    description: 'Débloque l’achat du Booster Astral (Palier 5) dans la boutique.',
    cost: 20,
    requires: ['tier_diamond'],
    icon: '✺',
    badge: 'Palier 5',
  },
  {
    id: 'tier_divin',
    branch: 'tiers',
    name: 'Palier Divin',
    description: 'Débloque l’achat du Booster Divin (Palier 6) dans la boutique.',
    cost: 80,
    requires: ['tier_astral'],
    icon: '❂',
    badge: 'Palier 6',
  },

  // Branche 3 : Mémoire Musculaire
  {
    id: 'memory_1',
    branch: 'memory',
    name: 'Mémoire Musculaire I',
    description: 'Démarre chaque partie avec 500 Éclats et conserve 3 niveaux d’Auto-Ouverture.',
    cost: 1,
    requires: ['cosmic_awakening'],
    icon: '⚡',
    badge: '500 Éclats + Auto',
  },
  {
    id: 'memory_2',
    branch: 'memory',
    name: 'Mémoire Musculaire II',
    description: 'Démarre avec 50 K Éclats, conserve 6 niveaux d’Auto-Ouverture et l’Ouverture Instantanée.',
    cost: 8,
    requires: ['memory_1'],
    icon: '⚡',
    badge: '50 K + Instant',
  },
  {
    id: 'memory_3',
    branch: 'memory',
    name: 'Mémoire Musculaire III',
    description: 'Démarre avec 5 M Éclats et conserve le niveau maximal d’Auto-Ouverture (10).',
    cost: 30,
    requires: ['memory_2'],
    icon: '⚡',
    badge: '5 M + Auto Max',
  },

  // Branche 4 : Synergie d'Album
  {
    id: 'synergy_1',
    branch: 'synergy',
    name: 'Synergie d’Album I',
    description: '+5 % de production totale par carte unique découverte dans l’Album.',
    cost: 3,
    requires: ['cosmic_awakening'],
    icon: '📖',
    badge: '+5 % / carte',
  },
  {
    id: 'synergy_2',
    branch: 'synergy',
    name: 'Synergie d’Album II',
    description: '+15 % supplémentaires par carte unique découverte dans l’Album.',
    cost: 15,
    requires: ['synergy_1'],
    icon: '📖',
    badge: '+15 % / carte',
  },
  {
    id: 'synergy_3',
    branch: 'synergy',
    name: 'Synergie d’Album III',
    description: '+35 % supplémentaires par carte unique découverte dans l’Album.',
    cost: 55,
    requires: ['synergy_2'],
    icon: '📖',
    badge: '+35 % / carte',
  },
];
