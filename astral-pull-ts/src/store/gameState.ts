import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { BoosterTierId, GameActions, GameState, PackOpenResult } from '../types/game';
import {
  buildShareableSaveUrl,
  createInitialGameState,
  deserializeSave,
  downloadSaveAsFile,
  extractSaveFromCurrentUrl,
  loadFromLocalStorage,
  saveToLocalStorage,
  serializeSave,
} from '../engine/saveSystem';
import { ECONOMY_CONSTANTS } from '../config/balance';
import {
  getBestAffordableBooster,
  getUnlockedBoosterTiers,
  openBoosterAndApply,
  openMultipleBoosters,
} from '../engine/boosterEngine';
import {
  buyUpgradeInState,
  calculateSetCompletionBonus,
  calculateShardsPerSecond,
  getStarClickStats,
} from '../engine/economyEngine';
import {
  applyAscension,
  applyCosmicAscension,
  calculatePendingAscensionPoints,
} from '../engine/prestigeEngine';
import {
  playAscension,
  playShardGain,
  playStarClick,
  playUpgrade,
  shouldSilenceAutoOpen,
} from '../audio/soundEngine';

export interface GameStoreContextValue {
  state: GameState;
  shardsPerSecond: number;
  pendingAscensionPoints: number;
  setCompletion: ReturnType<typeof calculateSetCompletionBonus>;
  actions: GameActions;
  buyMultipleBoosters: (boosterId: BoosterTierId, count: number) => PackOpenResult[];
  setAutomationTarget: (target: BoosterTierId | 'auto') => void;
  setAutomationInstantMode: (instantMode: boolean) => void;
  triggerCosmicAscension: () => boolean;
  clickStar: () => { shardsEarned: number; isCrit: boolean };
  exportSaveUrl: () => string;
  downloadSaveFile: () => void;
}

const PASSIVE_TICK_MS = 250;
const AUTO_SAVE_INTERVAL_MS = 10_000;

const GameStoreContext = createContext<GameStoreContextValue | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GameState>(() => loadFromLocalStorage());
  const stateRef = useRef<GameState>(state);

  const commitState = useCallback((nextState: GameState, persist = true): void => {
    stateRef.current = nextState;
    setState(nextState);
    if (persist) {
      saveToLocalStorage(nextState);
    }
  }, []);

  const buyAndOpenBooster = useCallback(
    (boosterId: BoosterTierId, isAuto = false): PackOpenResult | null => {
      const outcome = openBoosterAndApply(stateRef.current, boosterId, isAuto);
      if (!outcome) return null;
      commitState(outcome.nextState, true);
      return outcome.result;
    },
    [commitState]
  );

  const buyMultipleBoosters = useCallback(
    (boosterId: BoosterTierId, count: number): PackOpenResult[] => {
      const outcome = openMultipleBoosters(stateRef.current, boosterId, count, false);
      if (outcome.results.length === 0) return [];
      commitState(outcome.nextState, true);
      return outcome.results;
    },
    [commitState]
  );

  const buyUpgrade = useCallback(
    (upgradeId: string): boolean => {
      const nextState = buyUpgradeInState(stateRef.current, upgradeId);
      if (!nextState) return false;
      commitState(nextState, true);
      playUpgrade();
      return true;
    },
    [commitState]
  );

  const triggerAscension = useCallback((): boolean => {
    const nextState = applyAscension(stateRef.current);
    if (!nextState) return false;
    commitState(nextState, true);
    playAscension();
    return true;
  }, [commitState]);

  const triggerCosmicAscension = useCallback((): boolean => {
    const nextState = applyCosmicAscension(stateRef.current);
    if (!nextState) return false;
    commitState(nextState, true);
    playAscension();
    return true;
  }, [commitState]);

  const clickStar = useCallback((): { shardsEarned: number; isCrit: boolean } => {
    const current = stateRef.current;
    const stats = getStarClickStats(current);
    const isCrit = stats.critChance > 0 && Math.random() < stats.critChance;
    const shardsEarned = isCrit ? stats.normalShards * stats.critMultiplier : stats.normalShards;

    const nextState: GameState = {
      ...current,
      shards: current.shards + shardsEarned,
      lifetimeShards: current.lifetimeShards + shardsEarned,
      runShards: current.runShards + shardsEarned,
    };
    commitState(nextState, false);
    playStarClick(isCrit);
    return { shardsEarned, isCrit };
  }, [commitState]);

  const toggleAutomation = useCallback(
    (enabled?: boolean): void => {
      const current = stateRef.current;
      if (!current.automationSettings.unlocked) return;

      const nextEnabled = enabled ?? !current.automationSettings.enabled;
      const nextState: GameState = {
        ...current,
        automationSettings: {
          ...current.automationSettings,
          enabled: nextEnabled,
        },
      };
      commitState(nextState, true);
    },
    [commitState]
  );

  const setAutomationTarget = useCallback(
    (target: BoosterTierId | 'auto'): void => {
      const current = stateRef.current;
      const nextState: GameState = {
        ...current,
        automationSettings: {
          ...current.automationSettings,
          autoTargetBest: target === 'auto',
          targetBoosterId: target === 'auto' ? current.automationSettings.targetBoosterId : target,
        },
      };
      commitState(nextState, true);
    },
    [commitState]
  );

  const setAutomationInstantMode = useCallback(
    (instantMode: boolean): void => {
      const current = stateRef.current;
      const nextState: GameState = {
        ...current,
        automationSettings: {
          ...current.automationSettings,
          instantMode,
        },
      };
      commitState(nextState, true);
    },
    [commitState]
  );

  const exportSave = useCallback((): string => {
    return serializeSave(stateRef.current);
  }, []);

  const exportSaveUrl = useCallback((): string => {
    return buildShareableSaveUrl(stateRef.current);
  }, []);

  const downloadSaveFile = useCallback((): void => {
    downloadSaveAsFile(stateRef.current);
  }, []);

  const importSave = useCallback(
    (rawJson: string): boolean => {
      const parsed = deserializeSave(rawJson);
      if (!parsed) return false;
      commitState(parsed, true);
      return true;
    },
    [commitState]
  );

  const resetSave = useCallback((): void => {
    const fresh = createInitialGameState();
    commitState(fresh, true);
  }, [commitState]);

  // Synchronisation multi-onglets & import automatique si un lien #save= est ouvert
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== ECONOMY_CONSTANTS.SAVE_STORAGE_KEY || !event.newValue) return;
      const synced = deserializeSave(event.newValue);
      if (synced) {
        commitState(synced, false);
      }
    };

    const handleHashChange = () => {
      const fromUrl = extractSaveFromCurrentUrl();
      if (fromUrl) {
        commitState(fromUrl, true);
      }
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, [commitState]);

  // Boucle de production passive d'Éclats + sauvegarde périodique
  useEffect(() => {
    let lastTick = Date.now();
    let lastAutoSave = lastTick;

    const tickId = window.setInterval(() => {
      const now = Date.now();
      const dtMs = Math.max(0, now - lastTick);
      lastTick = now;

      const current = stateRef.current;
      const eps = calculateShardsPerSecond(current);
      const earned = eps * (dtMs / 1000);

      const nextBase: GameState = {
        ...current,
        shards: current.shards + earned,
        lifetimeShards: current.lifetimeShards + earned,
        runShards: current.runShards + earned,
        stats: {
          ...current.stats,
          totalPlayTimeMs: current.stats.totalPlayTimeMs + dtMs,
        },
      };

      const nextUnlocked = getUnlockedBoosterTiers(nextBase);
      const nextState: GameState =
        nextUnlocked.length !== current.unlockedTiers.length
          ? { ...nextBase, unlockedTiers: nextUnlocked }
          : nextBase;

      const shouldAutoSave = now - lastAutoSave >= AUTO_SAVE_INTERVAL_MS;
      if (shouldAutoSave) {
        lastAutoSave = now;
      }

      commitState(nextState, shouldAutoSave);
    }, PASSIVE_TICK_MS);

    const handleBeforeUnload = () => {
      saveToLocalStorage(stateRef.current);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.clearInterval(tickId);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [commitState]);

  // Boucle d'automatisation (auto-achat et auto-ouverture de boosters)
  const { unlocked, enabled, intervalMs, targetBoosterId, autoTargetBest } =
    state.automationSettings;
  useEffect(() => {
    if (!unlocked || !enabled) return;

    const autoId = window.setInterval(() => {
      const current = stateRef.current;
      const effectiveTarget = autoTargetBest
        ? getBestAffordableBooster(current)
        : targetBoosterId;
      const outcome = openBoosterAndApply(current, effectiveTarget, true);
      if (outcome) {
        commitState(outcome.nextState, true);
        if (!shouldSilenceAutoOpen(true) && outcome.result.totalShardsEarned > 0) {
          playShardGain(outcome.result.drawnCards.some((c) => c.isCappedDuplicate));
        }
      }
    }, Math.max(100, intervalMs));

    return () => {
      window.clearInterval(autoId);
    };
  }, [unlocked, enabled, intervalMs, targetBoosterId, autoTargetBest, commitState]);

  const actions = useMemo<GameActions>(
    () => ({
      buyAndOpenBooster,
      buyUpgrade,
      triggerAscension,
      toggleAutomation,
      exportSave,
      importSave,
      resetSave,
    }),
    [
      buyAndOpenBooster,
      buyUpgrade,
      triggerAscension,
      toggleAutomation,
      exportSave,
      importSave,
      resetSave,
    ]
  );

  const shardsPerSecond = useMemo(() => calculateShardsPerSecond(state), [state]);
  const pendingAscensionPoints = useMemo(() => calculatePendingAscensionPoints(state), [state]);
  const setCompletion = useMemo(() => calculateSetCompletionBonus(state), [state]);

  const value = useMemo<GameStoreContextValue>(
    () => ({
      state,
      shardsPerSecond,
      pendingAscensionPoints,
      setCompletion,
      actions,
      buyMultipleBoosters,
      setAutomationTarget,
      setAutomationInstantMode,
      triggerCosmicAscension,
      clickStar,
      exportSaveUrl,
      downloadSaveFile,
    }),
    [
      state,
      shardsPerSecond,
      pendingAscensionPoints,
      setCompletion,
      actions,
      buyMultipleBoosters,
      setAutomationTarget,
      setAutomationInstantMode,
      triggerCosmicAscension,
      clickStar,
      exportSaveUrl,
      downloadSaveFile,
    ]
  );

  return createElement(GameStoreContext.Provider, { value }, children);
}

export function useGameStore(): GameStoreContextValue {
  const ctx = useContext(GameStoreContext);
  if (!ctx) {
    throw new Error('useGameStore doit être utilisé à l’intérieur de <GameProvider>.');
  }
  return ctx;
}
