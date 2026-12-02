import type { GameState, QuestSnapshot, QuestState } from '../types/game';
import { calculateShardsPerSecond } from './economyEngine';

export type QuestMetric = keyof QuestSnapshot;

export interface QuestDefinition {
  id: string;
  period: 'daily' | 'weekly';
  label: string;
  metric: QuestMetric;
  target: number;
  /** Récompense = max(minReward, production/s × secondsOfProduction) */
  secondsOfProduction: number;
  minReward: number;
}

export const QUEST_DEFINITIONS: QuestDefinition[] = [
  { id: 'd_open', period: 'daily', label: 'Ouvrir 15 boosters', metric: 'opened', target: 15, secondsOfProduction: 120, minReward: 150 },
  { id: 'd_click', period: 'daily', label: 'Cliquer 150 fois sur l\'étoile', metric: 'clicks', target: 150, secondsOfProduction: 120, minReward: 150 },
  { id: 'd_cards', period: 'daily', label: 'Tirer 100 cartes', metric: 'cards', target: 100, secondsOfProduction: 150, minReward: 200 },
  { id: 'w_open', period: 'weekly', label: 'Ouvrir 150 boosters', metric: 'opened', target: 150, secondsOfProduction: 900, minReward: 1500 },
  { id: 'w_click', period: 'weekly', label: 'Cliquer 1 500 fois sur l\'étoile', metric: 'clicks', target: 1500, secondsOfProduction: 900, minReward: 1500 },
  { id: 'w_shards', period: 'weekly', label: 'Gagner 50 000 éclats', metric: 'shards', target: 50000, secondsOfProduction: 1200, minReward: 2500 },
];

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function getDayKey(date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Clé de la semaine = date du lundi (heure locale) */
export function getWeekKey(date = new Date()): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - offset);
  return getDayKey(d);
}

export function snapshotOf(state: GameState): QuestSnapshot {
  return {
    opened: state.stats.totalBoostersOpened,
    cards: state.stats.totalCardsDrawn,
    clicks: state.stats.totalStarClicks ?? 0,
    shards: state.lifetimeShards,
  };
}

/** Démarre / renouvelle les périodes de quêtes si le jour ou la semaine a changé. */
export function refreshQuests(state: GameState, now = new Date()): GameState {
  const dayKey = getDayKey(now);
  const weekKey = getWeekKey(now);
  const q = state.quests;
  if (q && q.dayKey === dayKey && q.weekKey === weekKey) return state;

  const snap = snapshotOf(state);
  const dayChanged = !q || q.dayKey !== dayKey;
  const weekChanged = !q || q.weekKey !== weekKey;
  const claimed = (q?.claimed ?? []).filter((id) => {
    const period = QUEST_DEFINITIONS.find((d) => d.id === id)?.period;
    return !((period === 'daily' && dayChanged) || (period === 'weekly' && weekChanged));
  });

  const next: QuestState = {
    dayKey,
    weekKey,
    dayBase: dayChanged || !q ? snap : q.dayBase,
    weekBase: weekChanged || !q ? snap : q.weekBase,
    claimed,
  };
  return { ...state, quests: next };
}

export function getQuestProgress(state: GameState, def: QuestDefinition): number {
  const q = state.quests;
  if (!q) return 0;
  const base = def.period === 'daily' ? q.dayBase : q.weekBase;
  const now = snapshotOf(state);
  return Math.min(def.target, Math.max(0, now[def.metric] - base[def.metric]));
}

export function getQuestReward(state: GameState, def: QuestDefinition): number {
  return Math.round(Math.max(def.minReward, calculateShardsPerSecond(state) * def.secondsOfProduction));
}

export function claimQuestReward(
  state: GameState,
  questId: string
): { next: GameState; reward: number } | null {
  const def = QUEST_DEFINITIONS.find((d) => d.id === questId);
  const q = state.quests;
  if (!def || !q || q.claimed.includes(questId)) return null;
  if (getQuestProgress(state, def) < def.target) return null;
  const reward = getQuestReward(state, def);
  return {
    reward,
    next: {
      ...state,
      shards: state.shards + reward,
      lifetimeShards: state.lifetimeShards + reward,
      runShards: state.runShards + reward,
      quests: { ...q, claimed: [...q.claimed, questId] },
    },
  };
}

// ---------- Récompense quotidienne ----------

function previousDayKey(now: Date): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  return getDayKey(d);
}

export function canClaimDaily(state: GameState, now = new Date()): boolean {
  return state.daily?.lastClaimDay !== getDayKey(now);
}

/** Série qui serait atteinte en réclamant maintenant */
export function getNextDailyStreak(state: GameState, now = new Date()): number {
  if (state.daily?.lastClaimDay === previousDayKey(now)) return (state.daily?.streak ?? 0) + 1;
  return 1;
}

export function getDailyReward(state: GameState, streak: number): number {
  const base = Math.max(200, calculateShardsPerSecond(state) * 300);
  const streakBonus = 1 + 0.1 * Math.min(streak - 1, 29);
  const weekly = streak % 7 === 0 ? 2 : 1;
  return Math.round(base * streakBonus * weekly);
}

export function claimDailyReward(
  state: GameState,
  now = new Date()
): { next: GameState; reward: number; streak: number } | null {
  if (!canClaimDaily(state, now)) return null;
  const streak = getNextDailyStreak(state, now);
  const reward = getDailyReward(state, streak);
  return {
    reward,
    streak,
    next: {
      ...state,
      shards: state.shards + reward,
      lifetimeShards: state.lifetimeShards + reward,
      runShards: state.runShards + reward,
      daily: { lastClaimDay: getDayKey(now), streak },
    },
  };
}
