import type { GameState } from '../types/game';
import { ECONOMY_CONSTANTS } from '../config/balance';

/**
 * Système pur de persistance localStorage, export/import JSON et réinitialisation.
 */

export function createInitialGameState(): GameState {
  return {
    version: 1,
    shards: ECONOMY_CONSTANTS.STARTING_SHARDS,
    lifetimeShards: 0,
    runShards: 0,
    prestige: {
      ascensionCount: 0,
      ascensionPoints: 0,
      totalAscensionPointsEarned: 0,
      globalMultiplier: 1,
    },
    collection: {},
    discoveredRarities: ['common', 'uncommon', 'rare', 'epic', 'legendary'],
    unlockedTiers: ['standard', 'silver', 'gold'],
    upgrades: {},
    automationSettings: {
      unlocked: false,
      enabled: false,
      targetBoosterId: 'standard',
      intervalMs: ECONOMY_CONSTANTS.DEFAULT_AUTO_INTERVAL_MS,
      instantMode: false,
    },
    stats: {
      totalBoostersOpened: 0,
      totalCardsDrawn: 0,
      totalPlayTimeMs: 0,
      lastSavedAt: Date.now(),
    },
  };
}

export function saveToLocalStorage(state: GameState): void {
  try {
    const payload: GameState = {
      ...state,
      stats: { ...state.stats, lastSavedAt: Date.now() },
    };
    localStorage.setItem(ECONOMY_CONSTANTS.SAVE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignorer si localStorage est indisponible
  }
}

export function loadFromLocalStorage(): GameState {
  try {
    const raw = localStorage.getItem(ECONOMY_CONSTANTS.SAVE_STORAGE_KEY);
    if (!raw) return createInitialGameState();
    const parsed = JSON.parse(raw) as Partial<GameState>;
    return { ...createInitialGameState(), ...parsed };
  } catch {
    return createInitialGameState();
  }
}

export function serializeSave(state: GameState): string {
  return JSON.stringify(state, null, 2);
}

export function deserializeSave(rawJson: string): GameState | null {
  try {
    const parsed = JSON.parse(rawJson) as Partial<GameState>;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.shards !== 'number') {
      return null;
    }
    return { ...createInitialGameState(), ...parsed };
  } catch {
    return null;
  }
}
