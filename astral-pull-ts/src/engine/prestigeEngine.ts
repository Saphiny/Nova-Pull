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

  return Math.floor(
    Math.pow(state.runShards / threshold, ECONOMY_CONSTANTS.ASCENSION_EXPONENT)
  );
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

  const nextStateBase: GameState = {
    ...state,
    shards: ECONOMY_CONSTANTS.STARTING_SHARDS,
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
      unlocked: false,
      enabled: false,
      targetBoosterId: 'standard',
      intervalMs: ECONOMY_CONSTANTS.DEFAULT_AUTO_INTERVAL_MS,
    },
  };

  const thresholdMult = getThresholdMultiplier(nextStateBase);
  const nextUnlockedTiers: BoosterTierId[] = BOOSTER_ORDER.filter((tierId) => {
    if (state.unlockedTiers.includes(tierId)) return true;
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
