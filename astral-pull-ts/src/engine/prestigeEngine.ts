import type { GameState } from '../types/game';
import { ECONOMY_CONSTANTS } from '../config/balance';

/**
 * Moteur pur de Prestige / Ascension (sans dépendance React).
 */

export function calculatePendingAscensionPoints(state: GameState): number {
  if (state.runShards < ECONOMY_CONSTANTS.ASCENSION_THRESHOLD_SHARDS) return 0;
  return Math.floor(
    Math.pow(
      state.runShards / ECONOMY_CONSTANTS.ASCENSION_THRESHOLD_SHARDS,
      ECONOMY_CONSTANTS.ASCENSION_EXPONENT
    )
  );
}

export function calculateGlobalPrestigeMultiplier(totalAscensionPoints: number): number {
  return 1 + totalAscensionPoints * ECONOMY_CONSTANTS.ASCENSION_PASSIVE_BONUS_PER_POINT;
}
