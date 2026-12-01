import type { GameState } from '../types/game';
import { ECONOMY_CONSTANTS, UPGRADE_NODES } from '../config/balance';
import { CARD_CATALOG } from '../data/cards';

/**
 * Moteur pur d'économie : calcul de production d'Éclats/seconde et coûts d'améliorations.
 */

export function getUpgradeCost(upgradeId: string, currentLevel: number): number {
  const node = UPGRADE_NODES.find((u) => u.id === upgradeId);
  if (!node || currentLevel >= node.maxLevel) return Infinity;
  return Math.floor(node.baseCost * Math.pow(node.costMultiplier, currentLevel));
}

export function calculateShardsPerSecond(state: GameState): number {
  let baseEps = 0;
  for (const card of CARD_CATALOG) {
    const entry = state.collection[card.id];
    if (!entry || !entry.discovered || entry.count <= 0) continue;
    const levelMult = Math.pow(1 + ECONOMY_CONSTANTS.DUPLICATE_BONUS_PER_LEVEL, entry.count - 1);
    baseEps += card.baseShardValue * levelMult;
  }

  const resonanceLvl = state.upgrades['shard_multiplier'] ?? 0;
  const resonanceMult = Math.pow(1.25, resonanceLvl);

  return baseEps * resonanceMult * state.prestige.globalMultiplier;
}
