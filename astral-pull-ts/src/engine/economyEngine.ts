import type { BoosterTierId, CardDefinition, GameState, UpgradeNode } from '../types/game';
import {
  ACHIEVEMENT_DEFINITIONS,
  BASE_CLICKS_BY_TIER,
  BOOSTER_ORDER,
  ECONOMY_CONSTANTS,
  STAR_METADATA,
  UPGRADE_NODES,
} from '../config/balance';
import { CARD_CATALOG, getCardsByBoosterTier } from '../data/cards';

/**
 * Moteur pur d'économie : production d'Éclats, plafond de doublons,
 * recyclage, bonus de collection, succès et achat d'améliorations (sans dépendance React).
 */

export function getUpgradeNode(upgradeId: string): UpgradeNode | undefined {
  return UPGRADE_NODES.find((u) => u.id === upgradeId);
}

export function getUpgradeCost(upgradeId: string, currentLevel: number): number {
  const node = getUpgradeNode(upgradeId);
  if (!node || currentLevel >= node.maxLevel) return Infinity;
  return Math.floor(node.baseCost * Math.pow(node.costMultiplier, currentLevel));
}

export function areUpgradeRequirementsMet(state: GameState, node: UpgradeNode): boolean {
  return node.requires.every((reqId) => (state.upgrades[reqId] ?? 0) > 0);
}

export function isUpgradeVisible(state: GameState, node: UpgradeNode): boolean {
  if (node.minAscensions !== undefined && state.prestige.ascensionCount < node.minAscensions) {
    return false;
  }
  if (node.requiredPrestigeId && (state.upgrades[node.requiredPrestigeId] ?? 0) <= 0) {
    return false;
  }
  return true;
}

export function canBuyUpgrade(state: GameState, upgradeId: string): boolean {
  const node = getUpgradeNode(upgradeId);
  if (!node || !isUpgradeVisible(state, node)) return false;

  const currentLevel = state.upgrades[upgradeId] ?? 0;
  if (currentLevel >= node.maxLevel) return false;
  if (!areUpgradeRequirementsMet(state, node)) return false;

  const cost = getUpgradeCost(upgradeId, currentLevel);
  if (!Number.isFinite(cost)) return false;

  if (node.currency === 'shards') {
    return state.shards >= cost;
  }
  return state.prestige.ascensionPoints >= cost;
}

export function calculateAutoIntervalMs(autoOpenerLevel: number): number {
  if (autoOpenerLevel <= 0) return ECONOMY_CONSTANTS.DEFAULT_AUTO_INTERVAL_MS;
  const node = getUpgradeNode('auto_opener');
  const reductionPerLevel = node?.effectPerLevel ?? 400;
  const raw = ECONOMY_CONSTANTS.DEFAULT_AUTO_INTERVAL_MS - (autoOpenerLevel - 1) * reductionPerLevel;
  return Math.max(ECONOMY_CONSTANTS.MIN_AUTO_INTERVAL_MS, raw);
}

export function buyUpgradeInState(state: GameState, upgradeId: string): GameState | null {
  if (!canBuyUpgrade(state, upgradeId)) return null;

  const node = getUpgradeNode(upgradeId);
  if (!node) return null;

  const currentLevel = state.upgrades[upgradeId] ?? 0;
  const cost = getUpgradeCost(upgradeId, currentLevel);
  const nextLevel = currentLevel + 1;

  const nextUpgrades: Record<string, number> = {
    ...state.upgrades,
    [upgradeId]: nextLevel,
  };

  let nextShards = state.shards;
  let nextPrestige = state.prestige;

  if (node.currency === 'shards') {
    nextShards -= cost;
  } else {
    nextPrestige = {
      ...state.prestige,
      ascensionPoints: state.prestige.ascensionPoints - cost,
    };
  }

  let nextAutomation = state.automationSettings;
  if (upgradeId === 'auto_opener') {
    nextAutomation = {
      ...state.automationSettings,
      unlocked: true,
      intervalMs: calculateAutoIntervalMs(nextLevel),
    };
  }

  return evaluateAchievements({
    ...state,
    shards: nextShards,
    prestige: nextPrestige,
    upgrades: nextUpgrades,
    automationSettings: nextAutomation,
  }).nextState;
}

export function getEffectiveDuplicateCap(state: GameState, card: CardDefinition): number {
  const baseCap = card.duplicateCap > 0 ? card.duplicateCap : ECONOMY_CONSTANTS.BASE_DUPLICATE_CAP;
  let bonusCap = 0;

  for (const node of UPGRADE_NODES) {
    if (node.category === 'cap') {
      const level = state.upgrades[node.id] ?? 0;
      if (level > 0) {
        bonusCap += level * node.effectPerLevel;
      }
    }
  }

  return baseCap + Math.floor(bonusCap);
}

export function calculateSetCompletionBonus(state: GameState): {
  multiplier: number;
  completedTiers: BoosterTierId[];
  maxedTiers: BoosterTierId[];
} {
  const completedTiers: BoosterTierId[] = [];
  const maxedTiers: BoosterTierId[] = [];
  let bonus = 0;

  for (const tier of BOOSTER_ORDER) {
    const cards = getCardsByBoosterTier(tier);
    if (cards.length === 0) continue;

    const allDiscovered = cards.every((c) => state.collection[c.id]?.discovered);
    if (allDiscovered) {
      completedTiers.push(tier);
      bonus += ECONOMY_CONSTANTS.SET_DISCOVERY_BONUS;

      const allMaxed = cards.every(
        (c) => (state.collection[c.id]?.count ?? 0) >= getEffectiveDuplicateCap(state, c)
      );
      if (allMaxed) {
        maxedTiers.push(tier);
        bonus += ECONOMY_CONSTANTS.SET_MAXED_BONUS;
      }
    }
  }

  return {
    multiplier: 1 + bonus,
    completedTiers,
    maxedTiers,
  };
}

export function getAchievementBonusMultiplier(state: GameState): number {
  const count = state.unlockedAchievements?.length ?? 0;
  return 1 + count * ECONOMY_CONSTANTS.ACHIEVEMENT_SHARD_BONUS;
}

export function evaluateAchievements(state: GameState): {
  nextState: GameState;
  newlyUnlocked: string[];
} {
  const unlocked = new Set<string>(state.unlockedAchievements ?? []);
  const newlyUnlocked: string[] = [];

  const cappedCardCount = CARD_CATALOG.filter(
    (c) => (state.collection[c.id]?.count ?? 0) >= getEffectiveDuplicateCap(state, c)
  ).length;

  const hasDiscoveredRarity = (rarity: CardDefinition['rarity']): boolean =>
    CARD_CATALOG.some((c) => c.rarity === rarity && state.collection[c.id]?.discovered);

  const checks: Record<string, boolean> = {
    ach_first_pull: state.stats.totalBoostersOpened >= 1,
    ach_100_packs: state.stats.totalBoostersOpened >= 100,
    ach_first_legendary: hasDiscoveredRarity('legendary'),
    ach_first_mythic:
      state.discoveredRarities.includes('mythic') || hasDiscoveredRarity('mythic'),
    ach_first_transcendent:
      state.discoveredRarities.includes('transcendent') || hasDiscoveredRarity('transcendent'),
    ach_first_ascension: state.prestige.ascensionCount >= 1,
    ach_5_capped: cappedCardCount >= 5,
    ach_unlock_diamond: state.unlockedTiers.includes('diamond'),
    ach_unlock_astral: state.unlockedTiers.includes('astral'),
    ach_unlock_divine: state.unlockedTiers.includes('divine'),
  };

  let bonusAP = 0;
  for (const def of ACHIEVEMENT_DEFINITIONS) {
    if (!unlocked.has(def.id) && checks[def.id]) {
      unlocked.add(def.id);
      newlyUnlocked.push(def.id);
      bonusAP += def.rewardAscensionPoints;
    }
  }

  if (newlyUnlocked.length === 0) {
    return { nextState: state, newlyUnlocked: [] };
  }

  const nextTotalAP = state.prestige.totalAscensionPointsEarned + bonusAP;
  return {
    nextState: {
      ...state,
      unlockedAchievements: Array.from(unlocked),
      prestige:
        bonusAP > 0
          ? {
              ...state.prestige,
              ascensionPoints: state.prestige.ascensionPoints + bonusAP,
              totalAscensionPointsEarned: nextTotalAP,
              globalMultiplier:
                1 + nextTotalAP * ECONOMY_CONSTANTS.ASCENSION_PASSIVE_BONUS_PER_POINT,
            }
          : state.prestige,
    },
    newlyUnlocked,
  };
}

export function getEffectiveBoosterCost(state: GameState, baseCostShards: number): number {
  const discountLvl = state.upgrades['multi_pull_discount'] ?? 0;
  if (discountLvl <= 0) return baseCostShards;
  const discountRate = getUpgradeNode('multi_pull_discount')?.effectPerLevel ?? 0.04;
  const mult = Math.max(0.5, 1 - discountLvl * discountRate);
  return Math.max(1, Math.floor(baseCostShards * mult));
}

export function getRequiredPackClicks(state: GameState, boosterId: BoosterTierId): number {
  const baseClicks = BASE_CLICKS_BY_TIER[boosterId] ?? 10;
  const breakerLvl = state.upgrades['pack_breaker'] ?? 0;
  if (breakerLvl <= 0) return baseClicks;
  const reductionRate = getUpgradeNode('pack_breaker')?.effectPerLevel ?? 0.18;
  return Math.max(1, Math.ceil(baseClicks * Math.pow(1 - reductionRate, breakerLvl)));
}

export function getAutoTapRatePerSec(state: GameState): number {
  const lvl = state.upgrades['auto_tapper'] ?? 0;
  if (lvl <= 0) return 0;
  return 0.5 + lvl * 0.5;
}

export function getStarClickStats(state: GameState): {
  normalShards: number;
  critChance: number;
  critMultiplier: number;
} {
  const powerLvl = state.upgrades['click_power'] ?? 0;
  const critLvl = state.upgrades['click_crit'] ?? 0;
  const synergyLvl = state.upgrades['click_synergy'] ?? 0;

  const baseClick = (1 + powerLvl) * Math.max(1, state.prestige.globalMultiplier);
  const spsBonus = synergyLvl > 0 ? calculateShardsPerSecond(state) * (synergyLvl * 0.002) : 0;
  const normalShards = Math.max(1, baseClick + spsBonus);
  const critChance = Math.min(0.3, critLvl * 0.03);

  return {
    normalShards,
    critChance,
    critMultiplier: 2.5,
  };
}

export function getShardMultiplier(state: GameState): number {
  const resonanceLvl = state.upgrades['shard_multiplier'] ?? 0;
  const resonanceRate = getUpgradeNode('shard_multiplier')?.effectPerLevel ?? 0.15;
  const resonanceMult = Math.pow(1 + resonanceRate, resonanceLvl);

  const prestigeMultLvl = state.upgrades['prestige_shard_mult'] ?? 0;
  const prestigeRate = getUpgradeNode('prestige_shard_mult')?.effectPerLevel ?? 0.35;
  const prestigeNodeMult = Math.pow(1 + prestigeRate, prestigeMultLvl);

  const setSynergyLvl = state.upgrades['set_synergy'] ?? 0;
  let synergyMult = 1;
  if (setSynergyLvl > 0) {
    const discoveredCount = Object.values(state.collection).filter((e) => e.discovered).length;
    const synergyRate = getUpgradeNode('set_synergy')?.effectPerLevel ?? 0.12;
    synergyMult = 1 + (discoveredCount / 10) * setSynergyLvl * synergyRate;
  }

  const setMult = calculateSetCompletionBonus(state).multiplier;
  const achievementMult = getAchievementBonusMultiplier(state);

  const cosmicCount = state.cosmicAscensionCount ?? 0;
  const cosmicMult = 1 + cosmicCount * 0.5;

  return (
    resonanceMult *
    prestigeNodeMult *
    synergyMult *
    cosmicMult *
    state.prestige.globalMultiplier *
    setMult *
    achievementMult
  );
}

export function calculateDuplicateShardValue(
  state: GameState,
  card: CardDefinition,
  boosterCostShards: number,
  isCappedDuplicate: boolean
): number {
  const mult = getShardMultiplier(state);
  const recyclerLvl = state.upgrades['duplicate_recycler'] ?? 0;
  const recyclerRate = getUpgradeNode('duplicate_recycler')?.effectPerLevel ?? 0.15;
  const recyclerMult = 1 + recyclerLvl * recyclerRate;

  const rawBase = Math.max(0.25, card.baseShardValue * 0.2 + boosterCostShards * 0.008);
  const baseDuplicateShards = Math.max(1, Math.floor(rawBase * mult * recyclerMult * 0.25));

  if (!isCappedDuplicate) {
    return baseDuplicateShards;
  }

  return Math.max(
    baseDuplicateShards + 1,
    Math.floor(baseDuplicateShards * ECONOMY_CONSTANTS.CAPPED_DUPLICATE_BONUS_MULTIPLIER)
  );
}

export function getCompletedTierIds(state: GameState): BoosterTierId[] {
  return BOOSTER_ORDER.filter((tierId) => {
    const cards = getCardsByBoosterTier(tierId);
    return cards.length > 0 && cards.every((c) => Boolean(state.collection[c.id]?.discovered));
  });
}

export function calculateShardsPerSecond(state: GameState): number {
  const hasStars = (state.cosmicAscensionCount ?? 0) >= 1;
  const completedTiers = new Set(getCompletedTierIds(state));
  let baseEps = 0;
  for (const card of CARD_CATALOG) {
    const entry = state.collection[card.id];
    if (!entry || !entry.discovered || entry.count <= 0) continue;

    const effectiveCount = Math.min(entry.count, getEffectiveDuplicateCap(state, card));
    const levelMult = Math.pow(
      1 + ECONOMY_CONSTANTS.DUPLICATE_BONUS_PER_LEVEL,
      Math.max(0, effectiveCount - 1)
    );
    const starMult = hasStars ? STAR_METADATA[entry.stars ?? 1].multiplier : 1;
    const tierCompletionMult = completedTiers.has(card.boosterTier) ? 1.25 : 1;
    baseEps +=
      card.baseShardValue *
      ECONOMY_CONSTANTS.PASSIVE_PRODUCTION_RATE *
      levelMult *
      starMult *
      tierCompletionMult;
  }

  return baseEps * getShardMultiplier(state);
}

export function calculateOfflineShards(state: GameState, elapsedMs: number): number {
  if (elapsedMs <= 1000) return 0;
  const eps = calculateShardsPerSecond(state);
  if (eps <= 0) return 0;

  const cappedSeconds = Math.min(elapsedMs / 1000, ECONOMY_CONSTANTS.MAX_OFFLINE_SECONDS);
  return Math.floor(eps * cappedSeconds * ECONOMY_CONSTANTS.OFFLINE_EFFICIENCY);
}
