import type { BoosterTierId, CardRarity, GameState } from '../types/game';
import { ECONOMY_CONSTANTS } from '../config/balance';
import { CARD_CATALOG } from '../data/cards';
import { getUnlockedBoosterTiers } from './boosterEngine';
import { calculateOfflineShards } from './economyEngine';

/**
 * Système pur de persistance cross-device (PC <-> Téléphone) :
 * - Sauvegarde automatique dans localStorage
 * - Code de transfert compact URL-safe (préfixe NP1:)
 * - Lien de reprise partageable (#save=...) avec import automatique au démarrage
 * - Export / import fichier JSON et rétrocompatibilité Base64 / JSON brut
 */

const COMPACT_PREFIX = 'NP1:';
const URL_SAVE_PARAM = 'save';

interface CompactSavePayload {
  v: number;
  s: number;
  ls: number;
  rs: number;
  p: [number, number, number, number]; // [ascensionCount, ascensionPoints, totalAP, globalMultiplier]
  c: Record<string, [number, 0 | 1, number | null]>; // [count, discovered, firstDiscoveredAt]
  dr: CardRarity[];
  ut: BoosterTierId[];
  u: Record<string, number>;
  a: [0 | 1, 0 | 1, BoosterTierId, number, 0 | 1, (0 | 1)?]; // [unlocked, enabled, targetBoosterId, intervalMs, instantMode, autoTargetBest]
  st: [number, number, number, number]; // [totalBoostersOpened, totalCardsDrawn, totalPlayTimeMs, lastSavedAt]
  pc?: Partial<Record<BoosterTierId, number>>;
  ach?: string[];
  x?: {
    d?: GameState['daily'];
    q?: GameState['quests'];
    f?: string[];
    sc?: number;
    hr?: number;
  };
}

export interface OfflineReport {
  shards: number;
  elapsedMs: number;
}

let pendingOfflineReport: OfflineReport | null = null;

/** Récupère (une seule fois) le bilan des gains hors-ligne calculé au chargement. */
export function consumeOfflineReport(): OfflineReport | null {
  const report = pendingOfflineReport;
  pendingOfflineReport = null;
  return report;
}

export function createInitialGameState(): GameState {
  return {
    version: 2,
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
    discoveredRarities: ['common', 'uncommon', 'rare'],
    unlockedTiers: ['standard'],
    upgrades: {},
    automationSettings: {
      unlocked: false,
      enabled: false,
      targetBoosterId: 'standard',
      autoTargetBest: false,
      intervalMs: ECONOMY_CONSTANTS.DEFAULT_AUTO_INTERVAL_MS,
      instantMode: false,
    },
    stats: {
      totalBoostersOpened: 0,
      totalCardsDrawn: 0,
      totalPlayTimeMs: 0,
      lastSavedAt: Date.now(),
      totalStarClicks: 0,
      totalHighRarityCards: 0,
      bestShardsPerSecond: 0,
    },
    pityCounters: {},
    unlockedAchievements: [],
    cosmicAscensionCount: 0,
  };
}

function mergeWithInitialState(parsed: Partial<GameState>): GameState | null {
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    typeof parsed.shards !== 'number' ||
    !Number.isFinite(parsed.shards)
  ) {
    return null;
  }

  const base = createInitialGameState();
  const parsedVersion = typeof parsed.version === 'number' ? parsed.version : 1;
  const mergedCollection =
    parsed.collection && typeof parsed.collection === 'object' ? parsed.collection : base.collection;
  const mergedPrestige = {
    ...base.prestige,
    ...(parsed.prestige ?? {}),
  };

  let mergedDiscoveredRarities: CardRarity[] = Array.isArray(parsed.discoveredRarities)
    ? parsed.discoveredRarities
    : base.discoveredRarities;

  // Migration v1 -> v2 : Épique et Légendaire ne sont plus visibles par défaut avant découverte
  if (parsedVersion < 2 && mergedPrestige.ascensionCount === 0) {
    const discoveredFromCollection = new Set<CardRarity>();
    for (const card of CARD_CATALOG) {
      if (mergedCollection[card.id]?.discovered) {
        discoveredFromCollection.add(card.rarity);
      }
    }
    mergedDiscoveredRarities = mergedDiscoveredRarities.filter(
      (r) => (r !== 'epic' && r !== 'legendary') || discoveredFromCollection.has(r)
    );
  }

  const merged: GameState = {
    ...base,
    ...parsed,
    version: 2,
    shards: Math.max(0, parsed.shards),
    lifetimeShards:
      typeof parsed.lifetimeShards === 'number' && Number.isFinite(parsed.lifetimeShards)
        ? Math.max(0, parsed.lifetimeShards)
        : base.lifetimeShards,
    runShards:
      typeof parsed.runShards === 'number' && Number.isFinite(parsed.runShards)
        ? Math.max(0, parsed.runShards)
        : base.runShards,
    prestige: mergedPrestige,
    collection: mergedCollection,
    discoveredRarities: mergedDiscoveredRarities,
    unlockedTiers: Array.isArray(parsed.unlockedTiers) ? parsed.unlockedTiers : base.unlockedTiers,
    upgrades:
      parsed.upgrades && typeof parsed.upgrades === 'object' ? parsed.upgrades : base.upgrades,
    automationSettings: {
      ...base.automationSettings,
      ...(parsed.automationSettings ?? {}),
    },
    stats: {
      ...base.stats,
      ...(parsed.stats ?? {}),
    },
  };

  return {
    ...merged,
    unlockedTiers: getUnlockedBoosterTiers(merged),
  };
}

function encodeUtf8Base64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeUtf8Base64(input: string): string {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padLength);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function toCompactPayload(state: GameState): CompactSavePayload {
  const compactCollection: CompactSavePayload['c'] = {};
  for (const [id, entry] of Object.entries(state.collection)) {
    compactCollection[id] = [entry.count, entry.discovered ? 1 : 0, entry.firstDiscoveredAt];
  }

  return {
    v: state.version,
    s: Math.round(state.shards * 100) / 100,
    ls: Math.round(state.lifetimeShards * 100) / 100,
    rs: Math.round(state.runShards * 100) / 100,
    p: [
      state.prestige.ascensionCount,
      state.prestige.ascensionPoints,
      state.prestige.totalAscensionPointsEarned,
      state.prestige.globalMultiplier,
    ],
    c: compactCollection,
    dr: state.discoveredRarities,
    ut: state.unlockedTiers,
    u: state.upgrades,
    a: [
      state.automationSettings.unlocked ? 1 : 0,
      state.automationSettings.enabled ? 1 : 0,
      state.automationSettings.targetBoosterId,
      state.automationSettings.intervalMs,
      state.automationSettings.instantMode ? 1 : 0,
      state.automationSettings.autoTargetBest ? 1 : 0,
    ],
    st: [
      state.stats.totalBoostersOpened,
      state.stats.totalCardsDrawn,
      Math.round(state.stats.totalPlayTimeMs),
      state.stats.lastSavedAt,
    ],
    pc: state.pityCounters ?? {},
    ach: state.unlockedAchievements ?? [],
    x: {
      d: state.daily,
      q: state.quests,
      f: state.favorites,
      sc: state.stats.totalStarClicks,
      hr: state.stats.totalHighRarityCards,
    },
  };
}

function fromCompactPayload(compact: Partial<CompactSavePayload>): GameState | null {
  if (!compact || typeof compact.s !== 'number' || !Array.isArray(compact.p)) {
    return null;
  }

  const collection: GameState['collection'] = {};
  if (compact.c && typeof compact.c === 'object') {
    for (const [id, tuple] of Object.entries(compact.c)) {
      if (Array.isArray(tuple) && tuple.length >= 2) {
        collection[id] = {
          count: Number(tuple[0]) || 0,
          discovered: tuple[1] === 1,
          firstDiscoveredAt: typeof tuple[2] === 'number' ? tuple[2] : null,
        };
      }
    }
  }

  const partial: Partial<GameState> = {
    version: typeof compact.v === 'number' ? compact.v : 1,
    shards: compact.s,
    lifetimeShards: typeof compact.ls === 'number' ? compact.ls : 0,
    runShards: typeof compact.rs === 'number' ? compact.rs : 0,
    prestige: {
      ascensionCount: compact.p[0] ?? 0,
      ascensionPoints: compact.p[1] ?? 0,
      totalAscensionPointsEarned: compact.p[2] ?? 0,
      globalMultiplier: compact.p[3] ?? 1,
    },
    collection,
    discoveredRarities: Array.isArray(compact.dr) ? compact.dr : undefined,
    unlockedTiers: Array.isArray(compact.ut) ? compact.ut : undefined,
    upgrades: compact.u && typeof compact.u === 'object' ? compact.u : {},
    automationSettings: Array.isArray(compact.a)
      ? {
          unlocked: compact.a[0] === 1,
          enabled: compact.a[1] === 1,
          targetBoosterId: compact.a[2] ?? 'standard',
          intervalMs: compact.a[3] ?? ECONOMY_CONSTANTS.DEFAULT_AUTO_INTERVAL_MS,
          instantMode: compact.a[4] === 1,
          autoTargetBest: compact.a[5] === 1,
        }
      : undefined,
    stats: Array.isArray(compact.st)
      ? {
          totalBoostersOpened: compact.st[0] ?? 0,
          totalCardsDrawn: compact.st[1] ?? 0,
          totalPlayTimeMs: compact.st[2] ?? 0,
          lastSavedAt: compact.st[3] ?? Date.now(),
          totalStarClicks: compact.x?.sc ?? 0,
          totalHighRarityCards: compact.x?.hr ?? 0,
        }
      : undefined,
    pityCounters: compact.pc && typeof compact.pc === 'object' ? compact.pc : {},
    unlockedAchievements: Array.isArray(compact.ach) ? compact.ach : [],
    daily: compact.x?.d,
    quests: compact.x?.q,
    favorites: Array.isArray(compact.x?.f) ? compact.x?.f : undefined,
  };

  return mergeWithInitialState(partial);
}

function extractTransferCodeFromInput(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';

  // Si l'utilisateur colle un lien complet (ex: https://...?save=NP1:... ou #save=NP1:...)
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.includes(`${URL_SAVE_PARAM}=`)) {
    try {
      const url = trimmed.startsWith('http') ? new URL(trimmed) : new URL(`https://local.invalid/${trimmed.replace(/^[?#]/, '?')}`);
      const fromSearch = url.searchParams.get(URL_SAVE_PARAM);
      if (fromSearch) return decodeURIComponent(fromSearch);

      const hashParams = new URLSearchParams(url.hash.replace(/^#/, ''));
      const fromHash = hashParams.get(URL_SAVE_PARAM);
      if (fromHash) return decodeURIComponent(fromHash);
    } catch {
      // Poursuivre avec la chaîne brute
    }
  }

  return trimmed;
}

export function extractSaveFromCurrentUrl(): GameState | null {
  if (typeof window === 'undefined') return null;

  try {
    const searchParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const rawParam = hashParams.get(URL_SAVE_PARAM) ?? searchParams.get(URL_SAVE_PARAM);
    if (!rawParam) return null;

    const imported = deserializeSave(rawParam);
    if (!imported) return null;

    // Nettoyer l'URL pour éviter de ré-écraser la progression future au prochain rafraîchissement
    searchParams.delete(URL_SAVE_PARAM);
    hashParams.delete(URL_SAVE_PARAM);
    const nextSearch = searchParams.toString();
    const nextHash = hashParams.toString();
    const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${nextHash ? `#${nextHash}` : ''}`;
    window.history.replaceState(null, '', cleanUrl);

    return imported;
  } catch {
    return null;
  }
}

const BACKUP_PREFIX = `${ECONOMY_CONSTANTS.SAVE_STORAGE_KEY}_backup_`;
const BACKUP_COUNT = 3;
const BACKUP_INTERVAL_MS = 15 * 60 * 1000;

export interface SaveBackupInfo {
  slot: number;
  savedAt: number;
  lifetimeShards: number;
}

function readBackupMeta(slot: number): SaveBackupInfo | null {
  try {
    const raw = localStorage.getItem(`${BACKUP_PREFIX}${slot}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GameState>;
    return {
      slot,
      savedAt: parsed.stats?.lastSavedAt ?? 0,
      lifetimeShards: parsed.lifetimeShards ?? 0,
    };
  } catch {
    return null;
  }
}

/** Liste les sauvegardes automatiques (de la plus récente à la plus ancienne). */
export function listBackups(): SaveBackupInfo[] {
  const out: SaveBackupInfo[] = [];
  for (let i = 0; i < BACKUP_COUNT; i++) {
    const meta = readBackupMeta(i);
    if (meta) out.push(meta);
  }
  return out.sort((a, b) => b.savedAt - a.savedAt);
}

/** Conserve 3 sauvegardes tournantes, une toutes les 15 minutes maximum. */
function rotateBackups(json: string): void {
  const existing = listBackups();
  const newest = existing[0];
  const now = Date.now();
  if (newest && now - newest.savedAt < BACKUP_INTERVAL_MS) return;
  const used = new Set(existing.map((b) => b.slot));
  let slot = [...Array(BACKUP_COUNT).keys()].find((i) => !used.has(i));
  if (slot === undefined) slot = existing[existing.length - 1].slot;
  localStorage.setItem(`${BACKUP_PREFIX}${slot}`, json);
}

export function loadBackup(slot: number): GameState | null {
  try {
    const raw = localStorage.getItem(`${BACKUP_PREFIX}${slot}`);
    return raw ? mergeWithInitialState(JSON.parse(raw) as Partial<GameState>) : null;
  } catch {
    return null;
  }
}

export function saveToLocalStorage(state: GameState): void {
  try {
    const payload: GameState = {
      ...state,
      stats: { ...state.stats, lastSavedAt: Date.now() },
    };
    const json = JSON.stringify(payload);
    localStorage.setItem(ECONOMY_CONSTANTS.SAVE_STORAGE_KEY, json);
    rotateBackups(json);
  } catch {
    // Ignorer si localStorage est indisponible
  }
}

export function loadFromLocalStorage(): GameState {
  try {
    // Priorité au lien de transfert cross-device (#save=... ou ?save=...)
    const fromUrl = extractSaveFromCurrentUrl();
    if (fromUrl) {
      saveToLocalStorage(fromUrl);
      return fromUrl;
    }

    const raw = localStorage.getItem(ECONOMY_CONSTANTS.SAVE_STORAGE_KEY);
    if (!raw) return createInitialGameState();

    const parsed = JSON.parse(raw) as Partial<GameState>;
    const loaded = mergeWithInitialState(parsed);
    if (!loaded) return createInitialGameState();

    const now = Date.now();
    const elapsedMs = Math.max(0, now - loaded.stats.lastSavedAt);
    const offlineShards = calculateOfflineShards(loaded, elapsedMs);

    if (offlineShards > 0) {
      if (elapsedMs >= 60_000) {
        pendingOfflineReport = { shards: offlineShards, elapsedMs };
      }
      const withOffline: GameState = {
        ...loaded,
        shards: loaded.shards + offlineShards,
        lifetimeShards: loaded.lifetimeShards + offlineShards,
        runShards: loaded.runShards + offlineShards,
        stats: {
          ...loaded.stats,
          lastSavedAt: now,
        },
      };
      return {
        ...withOffline,
        unlockedTiers: getUnlockedBoosterTiers(withOffline),
      };
    }

    return loaded;
  } catch {
    return createInitialGameState();
  }
}

/**
 * Génère un code de transfert compact URL-safe (`NP1:...`) utilisable sur PC ou téléphone.
 */
export function serializeSave(state: GameState): string {
  const stamped: GameState = {
    ...state,
    stats: { ...state.stats, lastSavedAt: Date.now() },
  };
  const compact = toCompactPayload(stamped);
  return `${COMPACT_PREFIX}${encodeUtf8Base64Url(JSON.stringify(compact))}`;
}

/**
 * Génère un lien direct partageable (#save=NP1:...) pour ouvrir sa partie sur un autre appareil.
 */
export function buildShareableSaveUrl(state: GameState, baseUrl?: string): string {
  const code = serializeSave(state);
  const originAndPath =
    baseUrl ??
    (typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : '');
  return `${originAndPath}#${URL_SAVE_PARAM}=${code}`;
}

/**
 * Déclenche le téléchargement d'un fichier de sauvegarde `.json` portable.
 */
export function downloadSaveAsFile(state: GameState): void {
  if (typeof document === 'undefined') return;
  const content = JSON.stringify(
    {
      ...state,
      stats: { ...state.stats, lastSavedAt: Date.now() },
    },
    null,
    2
  );
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const dateTag = new Date().toISOString().slice(0, 10);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `astral-pull-save-${dateTag}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

/**
 * Importe une sauvegarde depuis :
 * - un lien complet (#save=... ou ?save=...)
 * - un code compact `NP1:...`
 * - du Base64 JSON classique
 * - du JSON brut
 */
export function deserializeSave(rawInput: string): GameState | null {
  const extracted = extractTransferCodeFromInput(rawInput);
  if (!extracted) return null;

  const tryParseJson = (jsonStr: string): GameState | null => {
    try {
      const parsed = JSON.parse(jsonStr) as Partial<GameState>;
      return mergeWithInitialState(parsed);
    } catch {
      return null;
    }
  };

  if (extracted.startsWith(COMPACT_PREFIX)) {
    try {
      const decoded = decodeUtf8Base64(extracted.slice(COMPACT_PREFIX.length));
      const compact = JSON.parse(decoded) as Partial<CompactSavePayload>;
      return fromCompactPayload(compact);
    } catch {
      return null;
    }
  }

  try {
    const decoded = decodeUtf8Base64(extracted);
    const fromBase64 = tryParseJson(decoded);
    if (fromBase64) return fromBase64;
  } catch {
    // Pas du Base64 valide, tenter JSON brut
  }

  return tryParseJson(extracted);
}
