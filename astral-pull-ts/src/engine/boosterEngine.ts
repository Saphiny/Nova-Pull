import type {
  BoosterTierId,
  CardRarity,
  DrawnCard,
  GameState,
  PackOpenResult,
} from '../types/game';
import { RARITY_METADATA } from '../types/game';
import { BOOSTER_CONFIGS } from '../config/balance';
import { getCardsByBoosterTier } from '../data/cards';

/**
 * Moteur pur d'ouverture de boosters (sans dépendance React).
 */

export function isBoosterVisible(state: GameState, boosterId: BoosterTierId): boolean {
  const cfg = BOOSTER_CONFIGS[boosterId];
  const { minLifetimeShards, minAscensions, requiredUpgradeId } = cfg.unlockCondition;
  if (state.unlockedTiers.includes(boosterId)) return true;
  const hasUpgrade = !requiredUpgradeId || (state.upgrades[requiredUpgradeId] ?? 0) > 0;
  return (
    state.lifetimeShards >= minLifetimeShards &&
    state.prestige.ascensionCount >= minAscensions &&
    hasUpgrade
  );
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

export function resolveBoosterPull(
  state: GameState,
  boosterId: BoosterTierId,
  isAuto = false
): PackOpenResult | null {
  const cfg = BOOSTER_CONFIGS[boosterId];
  if (!cfg || state.shards < cfg.costShards) return null;

  const pool = getCardsByBoosterTier(boosterId);
  if (pool.length === 0) return null;

  const drawnCards: DrawnCard[] = [];
  let totalShardsEarned = 0;

  for (let i = 0; i < cfg.cardCount; i++) {
    const rarity = rollRarityFromTable(cfg.dropTable);
    const candidates = pool.filter((c) => c.rarity === rarity);
    const chosen =
      candidates.length > 0
        ? candidates[Math.floor(Math.random() * candidates.length)]
        : pool[Math.floor(Math.random() * pool.length)];

    const existing = state.collection[chosen.id];
    const isNew = !existing || !existing.discovered;
    const prevCount = existing?.count ?? 0;
    const isCappedDuplicate = prevCount >= chosen.duplicateCap;
    const newCount = isCappedDuplicate ? prevCount : prevCount + 1;
    const shardsEarned = isCappedDuplicate ? Math.max(1, Math.floor(cfg.costShards * 0.05)) : 0;
    totalShardsEarned += shardsEarned;

    const meta = RARITY_METADATA[chosen.rarity];
    drawnCards.push({
      definition: chosen,
      isNew,
      isFirstRarityDiscovery: !state.discoveredRarities.includes(chosen.rarity),
      isCappedDuplicate,
      newCount,
      shardsEarned,
      edgePeekColor: meta.color,
      anticipationLevel: meta.anticipationLevel,
    });
  }

  return {
    boosterId,
    openedAt: Date.now(),
    drawnCards,
    totalShardsEarned,
    wasAutoOpened: isAuto,
  };
}
