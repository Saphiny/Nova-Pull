import type { BoosterTierId, GameState } from '../types/game';
import { BOOSTER_CONFIGS, BOOSTER_ORDER, ECONOMY_CONSTANTS, UPGRADE_NODES } from '../config/balance';
import { evaluateAchievements } from './economyEngine';

/**
 * Moteur pur de Prestige / Ascension (sans dépendance React).
 */

export function getThresholdMultiplier(state: GameState): number {
  const reductionLvl = state.upgrades['prestige_threshold_reduction'] ?? 0;
  if (reductionLvl <= 0) return 1;
  return Math.pow(1 - ECONOMY_CONSTANTS.THRESHOLD_REDUCTION_PER_LEVEL, reductionLvl);
}

export function getEffectiveAscensionThreshold(state: GameState): number {
  return Math.max(
    10_000,
    Math.floor(ECONOMY_CONSTANTS.ASCENSION_THRESHOLD_SHARDS * getThresholdMultiplier(state))
  );
}

export function calculatePendingAscensionPoints(state: GameState): number {
  const threshold = getEffectiveAscensionThreshold(state);
  if (state.runShards < threshold) return 0;

  const rawPoints = Math.floor(
    Math.pow(state.runShards / threshold, ECONOMY_CONSTANTS.ASCENSION_EXPONENT)
  );
  if (rawPoints <= 0) return 0;

  const ppBoostLvl = state.upgrades['prestige_pp_boost'] ?? 0;
  return Math.max(1, Math.floor(rawPoints * (1 + ppBoostLvl * 0.2)));
}

export function calculateGlobalPrestigeMultiplier(totalAscensionPoints: number): number {
  return 1 + totalAscensionPoints * ECONOMY_CONSTANTS.ASCENSION_PASSIVE_BONUS_PER_POINT;
}

export function applyAscension(state: GameState): GameState | null {
  const pendingPoints = calculatePendingAscensionPoints(state);
  if (pendingPoints <= 0) return null;

  const nextTotalAP = state.prestige.totalAscensionPointsEarned + pendingPoints;
  const nextAscensionCount = state.prestige.ascensionCount + 1;

  // Conserver uniquement les améliorations permanentes (payées en Points d'Ascension)
  const keptUpgrades: Record<string, number> = {};
  for (const node of UPGRADE_NODES) {
    if (node.currency === 'ascensionPoints') {
      const lvl = state.upgrades[node.id] ?? 0;
      if (lvl > 0) {
        keptUpgrades[node.id] = lvl;
      }
    }
  }

  const keepAuto = (keptUpgrades['prestige_keep_auto'] ?? 0) > 0;
  if (keepAuto) {
    keptUpgrades['shard_multiplier'] = Math.max(1, keptUpgrades['shard_multiplier'] ?? 0);
    keptUpgrades['reveal_all_skill'] = 1;
    keptUpgrades['auto_opener'] = Math.max(1, keptUpgrades['auto_opener'] ?? 0);
  }

  const starterLvl = keptUpgrades['prestige_starter_shards'] ?? 0;
  const startingShards = Math.floor(ECONOMY_CONSTANTS.STARTING_SHARDS * Math.pow(4, starterLvl));

  const nextStateBase: GameState = {
    ...state,
    shards: startingShards,
    runShards: 0,
    prestige: {
      ascensionCount: nextAscensionCount,
      ascensionPoints: state.prestige.ascensionPoints + pendingPoints,
      totalAscensionPointsEarned: nextTotalAP,
      globalMultiplier: calculateGlobalPrestigeMultiplier(nextTotalAP),
    },
    collection: {},
    upgrades: keptUpgrades,
    automationSettings: {
      ...state.automationSettings,
      unlocked: keepAuto,
      enabled: false,
      targetBoosterId: 'standard',
      intervalMs: ECONOMY_CONSTANTS.DEFAULT_AUTO_INTERVAL_MS,
    },
  };

  const thresholdMult = getThresholdMultiplier(nextStateBase);
  const nextUnlockedTiers: BoosterTierId[] = BOOSTER_ORDER.filter((tierId) => {
    const cond = BOOSTER_CONFIGS[tierId].unlockCondition;
    const hasUpgrade = !cond.requiredUpgradeId || (keptUpgrades[cond.requiredUpgradeId] ?? 0) > 0;
    return (
      nextStateBase.lifetimeShards >= cond.minLifetimeShards * thresholdMult &&
      nextAscensionCount >= cond.minAscensions &&
      hasUpgrade
    );
  });

  return evaluateAchievements({
    ...nextStateBase,
    pityCounters: {},
    unlockedTiers: nextUnlockedTiers,
  }).nextState;
}

export function getPrestigeMaxedProgress(state: GameState): {
  maxed: number;
  total: number;
  allMaxed: boolean;
} {
  const prestigeNodes = UPGRADE_NODES.filter((n) => n.currency === 'ascensionPoints');
  const maxed = prestigeNodes.filter(
    (n) => (state.upgrades[n.id] ?? 0) >= n.maxLevel
  ).length;
  return {
    maxed,
    total: prestigeNodes.length,
    allMaxed: prestigeNodes.length > 0 && maxed === prestigeNodes.length,
  };
}

export function canTriggerCosmicAscension(state: GameState): boolean {
  return getPrestigeMaxedProgress(state).allMaxed;
}

export function applyCosmicAscension(state: GameState): GameState | null {
  if (!canTriggerCosmicAscension(state)) return null;

  const nextCosmicCount = (state.cosmicAscensionCount ?? 0) + 1;

  return {
    ...state,
    shards: ECONOMY_CONSTANTS.STARTING_SHARDS,
    lifetimeShards: 0,
    runShards: 0,
    cosmicAscensionCount: nextCosmicCount,
    prestige: {
      ascensionCount: 0,
      ascensionPoints: 0,
      totalAscensionPointsEarned: 0,
      globalMultiplier: 1,
    },
    collection: {},
    discoveredRarities: ['common', 'uncommon', 'rare', 'epic', 'legendary'],
    unlockedTiers: ['standard'],
    upgrades: {},
    pityCounters: {},
    automationSettings: {
      ...state.automationSettings,
      unlocked: false,
      enabled: false,
      targetBoosterId: 'standard',
      autoTargetBest: false,
      intervalMs: ECONOMY_CONSTANTS.DEFAULT_AUTO_INTERVAL_MS,
    },
  };
}
