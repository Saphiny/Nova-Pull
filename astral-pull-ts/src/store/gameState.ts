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
  consumeOfflineReport,
  loadBackup,
  type OfflineReport,
} from '../engine/saveSystem';
import { claimDailyReward, claimQuestReward, refreshQuests } from '../engine/questEngine';
import { ACHIEVEMENT_DEFINITIONS, ECONOMY_CONSTANTS } from '../config/balance';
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

export interface ToastMessage {
  id: number;
  title: string;
  subtitle?: string;
  color?: string;
}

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
  clickStar: () => { shardsEarned: number; isCrit: boolean; isFever: boolean };
  claimShootingStar: () => { shardsEarned: number };
  claimDaily: () => boolean;
  claimQuest: (questId: string) => boolean;
  toggleFavorite: (cardId: string) => void;
  restoreBackup: (slot: number) => boolean;
  offlineReport: OfflineReport | null;
  dismissOfflineReport: () => void;
  feverCharge: number;
  feverEndsAt: number;
  cometBoostEndsAt: number;
  toasts: ToastMessage[];
  dismissToast: (id: number) => void;
  exportSaveUrl: () => string;
  downloadSaveFile: () => void;
}

const PASSIVE_TICK_MS = 250;
const AUTO_SAVE_INTERVAL_MS = 10_000;
const FEVER_DURATION_MS = 10_000;
const COMET_DURATION_MS = 30_000;

const GameStoreContext = createContext<GameStoreContextValue | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GameState>(() => loadFromLocalStorage());
  const stateRef = useRef<GameState>(state);
  const [feverCharge, setFeverCharge] = useState<number>(0);
  const [feverEndsAt, setFeverEndsAt] = useState<number>(0);
  const feverEndsAtRef = useRef<number>(0);
  const lastStarClickAtRef = useRef<number>(0);
  const [cometBoostEndsAt, setCometBoostEndsAt] = useState<number>(0);
  const cometBoostEndsAtRef = useRef<number>(0);
  const [cometActive, setCometActive] = useState<boolean>(false);
  const [offlineReport, setOfflineReport] = useState<OfflineReport | null>(() => consumeOfflineReport());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastIdRef = useRef<number>(0);

  const pushToast = useCallback((title: string, subtitle?: string, color?: string) => {
    toastIdRef.current += 1;
    const id = toastIdRef.current;
    setToasts((prev) => [...prev.slice(-3), { id, title, subtitle, color }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const commitState = useCallback(
    (nextState: GameState, persist = true): void => {
      const prevAch = new Set(stateRef.current.unlockedAchievements ?? []);
      const nextAch = nextState.unlockedAchievements ?? [];
      for (const achId of nextAch) {
        if (!prevAch.has(achId)) {
          const def = ACHIEVEMENT_DEFINITIONS.find((a) => a.id === achId);
          if (def) {
            pushToast(
              `★ Succès : ${def.name}`,
              def.rewardAscensionPoints > 0
                ? `${def.description} (+${def.rewardAscensionPoints} PP)`
                : def.description,
              '#fbbf24'
            );
          }
        }
      }

      stateRef.current = nextState;
      setState(nextState);
      if (persist) {
        saveToLocalStorage(nextState);
      }
    },
    [pushToast]
  );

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

  const clickStar = useCallback((): { shardsEarned: number; isCrit: boolean; isFever: boolean } => {
    const now = Date.now();
    lastStarClickAtRef.current = now;
    const current = stateRef.current;
    const stats = getStarClickStats(current);
    const isCrit = stats.critChance > 0 && Math.random() < stats.critChance;
    const isFever = now < feverEndsAtRef.current;
    const feverMult = isFever ? 1.75 : 1;
    const shardsEarned =
      (isCrit ? stats.normalShards * stats.critMultiplier : stats.normalShards) * feverMult;

    if (!isFever) {
      setFeverCharge((prev) => {
        const next = prev + 5;
        if (next >= 100) {
          const end = now + FEVER_DURATION_MS;
          feverEndsAtRef.current = end;
          setFeverEndsAt(end);
          pushToast('🔥 FIÈVRE STELLAIRE !', 'Clics sur l’Étoile ×1.75 pendant 10 secondes !', '#f97316');
          return 0;
        }
        return next;
      });
    }

    const nextState: GameState = {
      ...current,
      shards: current.shards + shardsEarned,
      lifetimeShards: current.lifetimeShards + shardsEarned,
      runShards: current.runShards + shardsEarned,
      stats: {
        ...current.stats,
        totalStarClicks: (current.stats.totalStarClicks ?? 0) + 1,
      },
    };
    commitState(nextState, false);
    playStarClick(isCrit || isFever);
    return { shardsEarned, isCrit, isFever };
  }, [commitState, pushToast]);

  const claimShootingStar = useCallback((): { shardsEarned: number } => {
    const now = Date.now();
    const current = stateRef.current;
    const eps = calculateShardsPerSecond(current);
    const clickStats = getStarClickStats(current);
    const shardsEarned = Math.max(25, Math.round(eps * 15 + clickStats.normalShards * 10));

    const end = now + COMET_DURATION_MS;
    cometBoostEndsAtRef.current = end;
    setCometBoostEndsAt(end);
    setCometActive(true);
    window.setTimeout(() => {
      if (Date.now() >= cometBoostEndsAtRef.current) setCometActive(false);
    }, COMET_DURATION_MS + 50);

    const nextState: GameState = {
      ...current,
      shards: current.shards + shardsEarned,
      lifetimeShards: current.lifetimeShards + shardsEarned,
      runShards: current.runShards + shardsEarned,
    };
    commitState(nextState, true);
    playStarClick(true);
    pushToast(
      '☄️ COMÈTE CAPTURÉE !',
      `+${Math.round(shardsEarned)} ◆ et Production ×2 pendant 30s !`,
      '#38bdf8'
    );
    return { shardsEarned };
  }, [commitState, pushToast]);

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

  const claimDaily = useCallback((): boolean => {
    const outcome = claimDailyReward(stateRef.current);
    if (!outcome) return false;
    commitState(outcome.next, true);
    playStarClick(true);
    pushToast(
      `🎁 Récompense quotidienne — jour ${outcome.streak}`,
      `+${Math.round(outcome.reward)} ◆`,
      '#34d399'
    );
    return true;
  }, [commitState, pushToast]);

  const claimQuest = useCallback(
    (questId: string): boolean => {
      const outcome = claimQuestReward(stateRef.current, questId);
      if (!outcome) return false;
      commitState(outcome.next, true);
      playUpgrade();
      pushToast('✔ Quête terminée !', `+${Math.round(outcome.reward)} ◆`, '#34d399');
      return true;
    },
    [commitState, pushToast]
  );

  const toggleFavorite = useCallback(
    (cardId: string): void => {
      const current = stateRef.current;
      const fav = new Set(current.favorites ?? []);
      if (fav.has(cardId)) fav.delete(cardId);
      else fav.add(cardId);
      commitState({ ...current, favorites: [...fav] }, true);
    },
    [commitState]
  );

  const restoreBackup = useCallback(
    (slot: number): boolean => {
      const loaded = loadBackup(slot);
      if (!loaded) return false;
      commitState(loaded, true);
      return true;
    },
    [commitState]
  );

  const dismissOfflineReport = useCallback(() => setOfflineReport(null), []);

  // Renouvellement des quêtes (au lancement puis chaque minute)
  useEffect(() => {
    const tick = () => {
      const refreshed = refreshQuests(stateRef.current);
      if (refreshed !== stateRef.current) commitState(refreshed, true);
    };
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, [commitState]);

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
      const baseEps = calculateShardsPerSecond(current);
      const cometActive = now < cometBoostEndsAtRef.current;
      const effectiveEps = cometActive ? baseEps * 2 : baseEps;
      const earned = effectiveEps * (dtMs / 1000);

      if (now >= feverEndsAtRef.current && now - lastStarClickAtRef.current > 1500) {
        setFeverCharge((prev) => (prev > 0 ? Math.max(0, prev - 2) : 0));
      }

      const nextBase: GameState = {
        ...current,
        shards: current.shards + earned,
        lifetimeShards: current.lifetimeShards + earned,
        runShards: current.runShards + earned,
        stats: {
          ...current.stats,
          totalPlayTimeMs: current.stats.totalPlayTimeMs + dtMs,
          bestShardsPerSecond: Math.max(current.stats.bestShardsPerSecond ?? 0, effectiveEps),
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

  const baseShardsPerSecond = useMemo(() => calculateShardsPerSecond(state), [state]);
  const shardsPerSecond = cometActive ? baseShardsPerSecond * 2 : baseShardsPerSecond;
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
      claimShootingStar,
      claimDaily,
      claimQuest,
      toggleFavorite,
      restoreBackup,
      offlineReport,
      dismissOfflineReport,
      feverCharge,
      feverEndsAt,
      cometBoostEndsAt,
      toasts,
      dismissToast,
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
      claimShootingStar,
      claimDaily,
      claimQuest,
      toggleFavorite,
      restoreBackup,
      offlineReport,
      dismissOfflineReport,
      feverCharge,
      feverEndsAt,
      cometBoostEndsAt,
      toasts,
      dismissToast,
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
