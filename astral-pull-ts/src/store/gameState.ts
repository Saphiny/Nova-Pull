import { createContext, createElement, useCallback, useContext, useState, type ReactNode } from 'react';
import type { BoosterTierId, GameActions, GameState, PackOpenResult } from '../types/game';
import {
  createInitialGameState,
  deserializeSave,
  loadFromLocalStorage,
  saveToLocalStorage,
  serializeSave,
} from '../engine/saveSystem';
import { resolveBoosterPull } from '../engine/boosterEngine';
import { calculateShardsPerSecond } from '../engine/economyEngine';
import { calculatePendingAscensionPoints } from '../engine/prestigeEngine';

export interface GameStoreContextValue {
  state: GameState;
  shardsPerSecond: number;
  pendingAscensionPoints: number;
  actions: GameActions;
}

const GameStoreContext = createContext<GameStoreContextValue | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GameState>(() => loadFromLocalStorage());

  const buyAndOpenBooster = useCallback(
    (boosterId: BoosterTierId, isAuto = false): PackOpenResult | null => {
      // Implémentation stub typée : délègue au moteur pur
      const result = resolveBoosterPull(state, boosterId, isAuto);
      if (!result) return null;
      return result;
    },
    [state]
  );

  const buyUpgrade = useCallback((_upgradeId: string): boolean => {
    // Stub typé : à implémenter par l'agent Moteur / Économie
    return false;
  }, []);

  const triggerAscension = useCallback((): boolean => {
    // Stub typé : à implémenter par l'agent Moteur / Prestige
    return false;
  }, []);

  const toggleAutomation = useCallback((enabled?: boolean): void => {
    setState((prev) => {
      const next: GameState = {
        ...prev,
        automationSettings: {
          ...prev.automationSettings,
          enabled: enabled ?? !prev.automationSettings.enabled,
        },
      };
      saveToLocalStorage(next);
      return next;
    });
  }, []);

  const exportSave = useCallback((): string => {
    return serializeSave(state);
  }, [state]);

  const importSave = useCallback((rawJson: string): boolean => {
    const parsed = deserializeSave(rawJson);
    if (!parsed) return false;
    saveToLocalStorage(parsed);
    setState(parsed);
    return true;
  }, []);

  const resetSave = useCallback((): void => {
    const fresh = createInitialGameState();
    saveToLocalStorage(fresh);
    setState(fresh);
  }, []);

  const value: GameStoreContextValue = {
    state,
    shardsPerSecond: calculateShardsPerSecond(state),
    pendingAscensionPoints: calculatePendingAscensionPoints(state),
    actions: {
      buyAndOpenBooster,
      buyUpgrade,
      triggerAscension,
      toggleAutomation,
      exportSave,
      importSave,
      resetSave,
    },
  };

  return createElement(GameStoreContext.Provider, { value }, children);
}

export function useGameStore(): GameStoreContextValue {
  const ctx = useContext(GameStoreContext);
  if (!ctx) {
    throw new Error('useGameStore doit être utilisé à l’intérieur de <GameProvider>.');
  }
  return ctx;
}
