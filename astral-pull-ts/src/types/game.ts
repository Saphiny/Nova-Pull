/**
 * Source de vérité unique : Types, Enums et Interfaces du jeu.
 * Toute modification doit préserver la rétrocompatibilité des signatures.
 */

// ============================================================================
// 1. RARETÉS & MÉTADONNÉES
// ============================================================================

export type CardRarity =
  | 'common'
  | 'uncommon'
  | 'rare'
  | 'epic'
  | 'legendary'
  | 'mythic'
  | 'transcendent';

export type AnticipationLevel = 0 | 1 | 2 | 3;

export interface RarityMetadata {
  id: CardRarity;
  label: string;
  order: number;
  color: string;
  secondaryColor?: string;
  /** Si true, la rareté est masquée dans l'UI tant qu'aucune carte n'a été découverte. */
  isSecret: boolean;
  /** 0 = aucune, 1 = micro (uncommon/rare), 2 = moyenne (epic), 3 = majeure (legendary/mythic/transcendent) */
  anticipationLevel: AnticipationLevel;
}

export const RARITY_METADATA: Record<CardRarity, RarityMetadata> = {
  common: {
    id: 'common',
    label: 'Commune',
    order: 1,
    color: '#94a3b8',
    isSecret: false,
    anticipationLevel: 0,
  },
  uncommon: {
    id: 'uncommon',
    label: 'Inhabituelle',
    order: 2,
    color: '#4ade80',
    isSecret: false,
    anticipationLevel: 1,
  },
  rare: {
    id: 'rare',
    label: 'Rare',
    order: 3,
    color: '#38bdf8',
    isSecret: false,
    anticipationLevel: 1,
  },
  epic: {
    id: 'epic',
    label: 'Épique',
    order: 4,
    color: '#e879f9',
    isSecret: true,
    anticipationLevel: 2,
  },
  legendary: {
    id: 'legendary',
    label: 'Légendaire',
    order: 5,
    color: '#fbbf24',
    isSecret: true,
    anticipationLevel: 3,
  },
  mythic: {
    id: 'mythic',
    label: 'Mythique',
    order: 6,
    color: '#f43f5e',
    secondaryColor: '#e879f9',
    isSecret: true,
    anticipationLevel: 3,
  },
  transcendent: {
    id: 'transcendent',
    label: 'Transcendante',
    order: 7,
    color: '#fef08a',
    secondaryColor: '#ffffff',
    isSecret: true,
    anticipationLevel: 3,
  },
};

// ============================================================================
// 2. PALIERS DE BOOSTERS
// ============================================================================

export type BoosterTierId =
  | 'standard'
  | 'silver'
  | 'gold'
  | 'diamond'
  | 'astral'
  | 'divine';

export interface BoosterUnlockCondition {
  /** Éclats cumulés requis pour découvrir/afficher le palier dans la boutique */
  minLifetimeShards: number;
  /** Nombre minimum d'Ascensions (Prestiges) requis */
  minAscensions: number;
  /** ID d'un nœud d'amélioration/prestige requis (optionnel) */
  requiredUpgradeId?: string;
}

export interface BoosterConfig {
  id: BoosterTierId;
  tierIndex: number;
  name: string;
  description: string;
  costShards: number;
  cardCount: number;
  accentColor: string;
  dropTable: Partial<Record<CardRarity, number>>;
  unlockCondition: BoosterUnlockCondition;
}

// ============================================================================
// 3. CARTES & COLLECTION
// ============================================================================

export interface CardPalette {
  primary: string;
  secondary: string;
  background: string;
}

export interface CardDefinition {
  id: string;
  name: string;
  rarity: CardRarity;
  boosterTier: BoosterTierId;
  baseShardValue: number;
  /** Plafond de doublons conservables avant conversion en Éclats */
  duplicateCap: number;
  palette: CardPalette;
  flavorText: string;
}

export type StarRank = 1 | 2 | 3 | 4 | 5;

export interface CardCollectionEntry {
  count: number;
  discovered: boolean;
  firstDiscoveredAt: number | null;
  stars?: StarRank;
}

// ============================================================================
// 4. RÉSULTAT D'OUVERTURE DE BOOSTER (SCÈNE POCKET)
// ============================================================================

export interface DrawnCard {
  definition: CardDefinition;
  isNew: boolean;
  isFirstRarityDiscovery: boolean;
  isCappedDuplicate: boolean;
  newCount: number;
  shardsEarned: number;
  /** Couleur de la tranche visible sur la carte suivante de la pile (Edge Peek) */
  edgePeekColor: string;
  /** Intensité de l'effet d'anticipation avant retournement */
  anticipationLevel: AnticipationLevel;
  /** Rang d'étoiles (1 à 5) débloqué après l'Ascension Cosmique */
  stars?: StarRank;
  isStarUpgrade?: boolean;
}

export interface PackOpenResult {
  boosterId: BoosterTierId;
  openedAt: number;
  drawnCards: DrawnCard[];
  totalShardsEarned: number;
  wasAutoOpened: boolean;
}

// ============================================================================
// 5. AMÉLIORATIONS, PRESTIGE & AUTOMATISATION
// ============================================================================

export type UpgradeCategory = 'economy' | 'luck' | 'cap' | 'automation' | 'prestige';

export interface UpgradeNode {
  id: string;
  name: string;
  description: string;
  category: UpgradeCategory;
  currency: 'shards' | 'ascensionPoints';
  baseCost: number;
  costMultiplier: number;
  maxLevel: number;
  requires: string[];
  effectPerLevel: number;
  /** Nombre minimum d'Ascensions pour rendre le nœud visible et achetable */
  minAscensions?: number;
  /** ID d'un nœud de Prestige requis pour faire apparaître cette amélioration */
  requiredPrestigeId?: string;
}

export interface PrestigeState {
  ascensionCount: number;
  ascensionPoints: number;
  totalAscensionPointsEarned: number;
  /** Multiplicateur global passif dérivé des Points d'Ascension */
  globalMultiplier: number;
}

export interface AutomationSettings {
  unlocked: boolean;
  enabled: boolean;
  targetBoosterId: BoosterTierId;
  /** Si true, cible automatiquement le palier débloqué le plus élevé achetable */
  autoTargetBest?: boolean;
  /** Intervalle d'ouverture automatique en millisecondes */
  intervalMs: number;
  instantMode: boolean;
}

// ============================================================================
// 6. ÉTAT GLOBAL & ACTIONS EXPOSÉES
// ============================================================================

export interface GameStats {
  totalBoostersOpened: number;
  totalCardsDrawn: number;
  totalPlayTimeMs: number;
  lastSavedAt: number;
  totalStarClicks?: number;
  totalHighRarityCards?: number;
  bestShardsPerSecond?: number;
}

export interface GameState {
  version: number;
  shards: number;
  lifetimeShards: number;
  runShards: number;
  prestige: PrestigeState;
  collection: Record<string, CardCollectionEntry>;
  discoveredRarities: CardRarity[];
  unlockedTiers: BoosterTierId[];
  upgrades: Record<string, number>;
  automationSettings: AutomationSettings;
  stats: GameStats;
  /** Compteurs de garantie (Pity) par palier de booster */
  pityCounters?: Partial<Record<BoosterTierId, number>>;
  /** IDs des succès débloqués */
  unlockedAchievements?: string[];
  /** Nombre d'Ascensions Cosmiques effectuées (débloque les raretés 1 à 5 étoiles) */
  cosmicAscensionCount?: number;
  /** Récompense quotidienne : dernier jour réclamé (AAAA-MM-JJ) et série de jours consécutifs */
  daily?: { lastClaimDay: string; streak: number };
  /** Quêtes quotidiennes / hebdomadaires */
  quests?: QuestState;
  /** IDs des cartes favorites */
  favorites?: string[];
}

/** Instantané des stats servant de base de calcul pour la progression des quêtes */
export interface QuestSnapshot {
  opened: number;
  cards: number;
  clicks: number;
  shards: number;
}

export interface QuestState {
  dayKey: string;
  weekKey: string;
  dayBase: QuestSnapshot;
  weekBase: QuestSnapshot;
  /** IDs des quêtes déjà réclamées pour la période en cours */
  claimed: string[];
}

export interface GameActions {
  buyAndOpenBooster: (boosterId: BoosterTierId, isAuto?: boolean) => PackOpenResult | null;
  buyUpgrade: (upgradeId: string) => boolean;
  triggerAscension: () => boolean;
  toggleAutomation: (enabled?: boolean) => void;
  exportSave: () => string;
  importSave: (rawJson: string) => boolean;
  resetSave: () => void;
}
