import type {
  BoosterTierId,
  CardRarity,
  DrawnCard,
  GameState,
  PackOpenResult,
  StarRank,
} from '../types/game';
import { RARITY_METADATA } from '../types/game';
import { BOOSTER_CONFIGS, BOOSTER_ORDER, ECONOMY_CONSTANTS } from '../config/balance';
import { getCardsByBoosterTier } from '../data/cards';
import {
  calculateDuplicateShardValue,
  evaluateAchievements,
  getEffectiveBoosterCost,
  getEffectiveDuplicateCap,
} from './economyEngine';
import { getThresholdMultiplier } from './prestigeEngine';

/**
 * Moteur pur d'ouverture de boosters (sans dépendance React) :
 * - Visibilité progressive
 * - Chance & tables de drop
 * - Système de garantie (Pity)
 * - Ouverture unitaire & en masse (×N)
 * - Auto-ciblage du meilleur palier
 */

export function isBoosterVisible(state: GameState, boosterId: BoosterTierId): boolean {
  const cfg = BOOSTER_CONFIGS[boosterId];
  if (!cfg) return false;

  const { minLifetimeShards, minAscensions, requiredUpgradeId } = cfg.unlockCondition;
  const effectiveMinShards = minLifetimeShards * getThresholdMultiplier(state);
  const hasUpgrade = !requiredUpgradeId || (state.upgrades[requiredUpgradeId] ?? 0) > 0;

  if (!hasUpgrade) return false;

  return (
    state.lifetimeShards >= effectiveMinShards &&
    state.prestige.ascensionCount >= minAscensions
  );
}

export function getUnlockedBoosterTiers(state: GameState): BoosterTierId[] {
  return BOOSTER_ORDER.filter((tierId) => isBoosterVisible(state, tierId));
}

export function getBestAffordableBooster(state: GameState): BoosterTierId {
  const unlocked = getUnlockedBoosterTiers(state);
  for (let i = unlocked.length - 1; i >= 0; i--) {
    const tierId = unlocked[i];
    if (state.shards >= getEffectiveBoosterCost(state, BOOSTER_CONFIGS[tierId].costShards)) {
      return tierId;
    }
  }
  return unlocked[0] ?? 'standard';
}

export function getLuckBonus(state: GameState): number {
  const cosmicLvl = state.upgrades['cosmic_luck'] ?? 0;
  const prestigeLuckLvl = state.upgrades['prestige_luck'] ?? 0;
  return cosmicLvl * 0.1 + prestigeLuckLvl * 0.35;
}

export function getEffectiveDropTable(
  state: GameState,
  boosterId: BoosterTierId
): Partial<Record<CardRarity, number>> {
  const cfg = BOOSTER_CONFIGS[boosterId];
  const luckBonus = getLuckBonus(state);
  if (luckBonus <= 0) return cfg.dropTable;

  const entries = Object.entries(cfg.dropTable) as [CardRarity, number][];
  if (entries.length <= 1) return cfg.dropTable;

  const minOrder = Math.min(...entries.map(([r]) => RARITY_METADATA[r].order));
  const boosted: Partial<Record<CardRarity, number>> = {};

  for (const [rarity, weight] of entries) {
    const orderDiff = RARITY_METADATA[rarity].order - minOrder;
    boosted[rarity] = orderDiff > 0 ? weight * (1 + luckBonus * orderDiff * 0.35) : weight;
  }

  return boosted;
}

export function rollRarityFromTable(dropTable: Partial<Record<CardRarity, number>>): CardRarity {
  const entries = Object.entries(dropTable) as [CardRarity, number][];
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = Math.random() * total;
  for (const [rarity, weight] of entries) {
    roll -= weight;
    if (roll <= 0) return rarity;
  }
  return entries[entries.length - 1][0];
}

export function getPityCount(state: GameState, boosterId: BoosterTierId): number {
  return state.pityCounters?.[boosterId] ?? 0;
}

function getGuaranteedPityRarity(
  pityCount: number,
  dropTable: Partial<Record<CardRarity, number>>,
  pityReduction = 0
): CardRarity | null {
  const mythicReq = Math.max(10, ECONOMY_CONSTANTS.PITY_MYTHIC_THRESHOLD - pityReduction);
  const legReq = Math.max(5, ECONOMY_CONSTANTS.PITY_LEGENDARY_THRESHOLD - pityReduction);
  const epicReq = Math.max(3, ECONOMY_CONSTANTS.PITY_EPIC_THRESHOLD - pityReduction);

  if (pityCount >= mythicReq && (dropTable.mythic ?? 0) > 0) {
    return 'mythic';
  }
  if (pityCount >= legReq && (dropTable.legendary ?? 0) > 0) {
    return 'legendary';
  }
  if (pityCount >= epicReq && (dropTable.epic ?? 0) > 0) {
    return 'epic';
  }
  return null;
}

function rollStarRank(cosmicCount: number): StarRank {
  const bonus = Math.min(0.15, (cosmicCount - 1) * 0.03);
  const r = Math.random();
  if (r < 0.02 + bonus * 0.3) return 5;
  if (r < 0.08 + bonus * 0.6) return 4;
  if (r < 0.22 + bonus) return 3;
  if (r < 0.50 + bonus) return 2;
  return 1;
}

export function resolveBoosterPull(
  state: GameState,
  boosterId: BoosterTierId,
  isAuto = false
): PackOpenResult | null {
  const cfg = BOOSTER_CONFIGS[boosterId];
  const effectiveCost = cfg ? getEffectiveBoosterCost(state, cfg.costShards) : 0;
  if (!cfg || !isBoosterVisible(state, boosterId) || state.shards < effectiveCost) {
    return null;
  }

  const pool = getCardsByBoosterTier(boosterId);
  if (pool.length === 0) return null;

  const dropTable = getEffectiveDropTable(state, boosterId);
  const pityCount = getPityCount(state, boosterId);
  const pityAccelLvl = state.upgrades['pity_accelerator'] ?? 0;
  const guaranteedRarity = getGuaranteedPityRarity(pityCount, cfg.dropTable, pityAccelLvl * 2);
  const cosmicCount = state.cosmicAscensionCount ?? 0;
  const hasStars = cosmicCount >= 1;

  const drawnCards: DrawnCard[] = [];
  let totalShardsEarned = 0;

  const workingCounts: Record<string, number> = {};
  const workingStars: Record<string, StarRank> = {};
  const workingDiscovered = new Set<string>();
  for (const [cardId, entry] of Object.entries(state.collection)) {
    workingCounts[cardId] = entry.count;
    if (entry.stars) {
      workingStars[cardId] = entry.stars;
    }
    if (entry.discovered) {
      workingDiscovered.add(cardId);
    }
  }

  const workingRarities = new Set<CardRarity>(state.discoveredRarities);
  let hitHighRarity = false;

  for (let i = 0; i < cfg.cardCount; i++) {
    const isLastCard = i === cfg.cardCount - 1;
    const rarity =
      isLastCard && guaranteedRarity && !hitHighRarity
        ? guaranteedRarity
        : rollRarityFromTable(dropTable);

    if (RARITY_METADATA[rarity].order >= RARITY_METADATA.epic.order) {
      hitHighRarity = true;
    }

    const candidates = pool.filter((c) => c.rarity === rarity);
    const chosen =
      candidates.length > 0
        ? candidates[Math.floor(Math.random() * candidates.length)]
        : pool[Math.floor(Math.random() * pool.length)];

    const prevCount = workingCounts[chosen.id] ?? 0;
    const isNew = !workingDiscovered.has(chosen.id);
    const effectiveCap = getEffectiveDuplicateCap(state, chosen);
    const isCappedDuplicate = !isNew && prevCount >= effectiveCap;
    const newCount = isCappedDuplicate ? prevCount : prevCount + 1;

    workingCounts[chosen.id] = newCount;
    workingDiscovered.add(chosen.id);

    let rolledStars: StarRank | undefined;
    let isStarUpgrade = false;
    if (hasStars) {
      rolledStars = rollStarRank(cosmicCount);
      const prevBest = workingStars[chosen.id];
      if (!prevBest || rolledStars > prevBest) {
        workingStars[chosen.id] = rolledStars;
        isStarUpgrade = !isNew && Boolean(prevBest);
      }
    }

    const shardsEarned = isNew
      ? 0
      : calculateDuplicateShardValue(state, chosen, effectiveCost, isCappedDuplicate);
    totalShardsEarned += shardsEarned;

    const isFirstRarityDiscovery = !workingRarities.has(chosen.rarity);
    if (isFirstRarityDiscovery) {
      workingRarities.add(chosen.rarity);
    }

    const meta = RARITY_METADATA[chosen.rarity];
    drawnCards.push({
      definition: chosen,
      isNew,
      isFirstRarityDiscovery,
      isCappedDuplicate,
      newCount,
      shardsEarned,
      edgePeekColor: meta.color,
      anticipationLevel: meta.anticipationLevel,
      stars: rolledStars,
      isStarUpgrade,
    });
  }

  const doubleChanceLvl = state.upgrades['double_shard_chance'] ?? 0;
  if (totalShardsEarned > 0 && doubleChanceLvl > 0 && Math.random() < doubleChanceLvl * 0.05) {
    totalShardsEarned *= 2;
  }

  return {
    boosterId,
    openedAt: Date.now(),
    drawnCards,
    totalShardsEarned,
    wasAutoOpened: isAuto,
  };
}

export function openBoosterAndApply(
  state: GameState,
  boosterId: BoosterTierId,
  isAuto = false
): { nextState: GameState; result: PackOpenResult } | null {
  const result = resolveBoosterPull(state, boosterId, isAuto);
  if (!result) return null;

  const cfg = BOOSTER_CONFIGS[boosterId];
  const effectiveCost = getEffectiveBoosterCost(state, cfg.costShards);
  const nextCollection = { ...state.collection };
  const nextRarities = new Set<CardRarity>(state.discoveredRarities);

  let hitEpicOrHigher = false;
  let highRarityPulled = 0;
  for (const drawn of result.drawnCards) {
    const prev = nextCollection[drawn.definition.id];
    const prevStars = prev?.stars;
    const nextStars =
      drawn.stars && (!prevStars || drawn.stars > prevStars) ? drawn.stars : prevStars;
    nextCollection[drawn.definition.id] = {
      count: drawn.newCount,
      discovered: true,
      firstDiscoveredAt: prev?.firstDiscoveredAt ?? result.openedAt,
      ...(nextStars ? { stars: nextStars } : {}),
    };
    nextRarities.add(drawn.definition.rarity);
    const order = RARITY_METADATA[drawn.definition.rarity].order;
    if (order >= RARITY_METADATA.epic.order) {
      hitEpicOrHigher = true;
    }
    if (order >= RARITY_METADATA.legendary.order) {
      highRarityPulled += 1;
    }
  }

  const nextPityCounters: Partial<Record<BoosterTierId, number>> = {
    ...(state.pityCounters ?? {}),
    [boosterId]: hitEpicOrHigher ? 0 : getPityCount(state, boosterId) + 1,
  };

  const nextShards = state.shards - effectiveCost + result.totalShardsEarned;
  const nextLifetimeShards = state.lifetimeShards + result.totalShardsEarned;
  const nextRunShards = state.runShards + result.totalShardsEarned;

  const updatedState: GameState = {
    ...state,
    shards: nextShards,
    lifetimeShards: nextLifetimeShards,
    runShards: nextRunShards,
    collection: nextCollection,
    discoveredRarities: Array.from(nextRarities),
    pityCounters: nextPityCounters,
    stats: {
      ...state.stats,
      totalBoostersOpened: state.stats.totalBoostersOpened + 1,
      totalCardsDrawn: state.stats.totalCardsDrawn + result.drawnCards.length,
      totalHighRarityCards: (state.stats.totalHighRarityCards ?? 0) + highRarityPulled,
    },
  };

  const withTiers: GameState = {
    ...updatedState,
    unlockedTiers: getUnlockedBoosterTiers(updatedState),
  };

  return {
    nextState: evaluateAchievements(withTiers).nextState,
    result,
  };
}

export function openMultipleBoosters(
  state: GameState,
  boosterId: BoosterTierId,
  count: number,
  isAuto = false
): { nextState: GameState; results: PackOpenResult[] } {
  const safeCount = Math.max(0, Math.min(100, Math.floor(count)));
  let current = state;
  const results: PackOpenResult[] = [];

  for (let i = 0; i < safeCount; i++) {
    const outcome = openBoosterAndApply(current, boosterId, isAuto);
    if (!outcome) break;
    current = outcome.nextState;
    results.push(outcome.result);
  }

  return { nextState: current, results };
}
