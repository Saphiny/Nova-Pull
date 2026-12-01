import {
  GAME_CONSTANTS,
  RARITIES,
  BOOSTERS,
  CARDS,
  UPGRADES,
  PRESTIGE_TREE,
  DISCOVERY_RULES,
} from './gameConfig.js';

function createDefaultState() {
  return {
    version: 2,
    shards: GAME_CONSTANTS.STARTING_SHARDS,
    runTotalShards: 0,
    lifetimeShards: 0,
    boostersOpened: 0,
    cards: {}, // { [cardId]: level }
    upgrades: {
      luck: 0,
      capacity: 0,
      autoOpener: 0,
      instantOpen: 0,
      resonance: 0,
    },
    autoBoosterId: 'standard',
    autoEnabled: true,
    instantMode: false,
    prestigePoints: 0,
    totalPrestigePoints: 0,
    prestigeCount: 0,
    prestigeNodes: [],
    discoveredTiers: ['standard', 'silver', 'gold'],
    discoveredRarities: ['common', 'rare', 'epic', 'legendary'],
    unseenDiscoveryTabs: [],
    lastSavedAt: Date.now(),
  };
}

export class GameEngine {
  constructor() {
    this.state = createDefaultState();
    this.listeners = new Set();
    this.rafId = null;
    this.lastTickTime = performance.now();
    this.autoTimer = 0;
    this.saveTimer = 0;
    this.offlineReport = null;

    this.load();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(eventType, payload = null) {
    for (const fn of this.listeners) {
      fn(eventType, payload, this.state);
    }
  }

  // --- BOUCLE DE JEU ---

  start() {
    if (this.rafId !== null) return;
    this.lastTickTime = performance.now();
    const loop = (now) => {
      const dt = Math.min((now - this.lastTickTime) / 1000, 1.0); // Cap dt à 1s pour éviter les sauts
      this.lastTickTime = now;
      this.tick(dt);
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  tick(dt) {
    const eps = this.getTotalEps();
    if (eps > 0) {
      const gained = eps * dt;
      this.state.shards += gained;
      this.state.runTotalShards += gained;
      this.state.lifetimeShards += gained;
    }

    // Gestion de l'ouverture automatique
    if (this.state.upgrades.autoOpener > 0 && this.state.autoEnabled) {
      const interval = this.getAutoInterval();
      this.autoTimer += dt;
      if (this.autoTimer >= interval) {
        this.autoTimer -= interval;
        const booster = BOOSTERS.find((b) => b.id === this.state.autoBoosterId);
        if (booster && this.isBoosterUnlocked(booster.id) && this.state.shards >= booster.cost) {
          this.openBooster(booster.id, true);
        }
      }
    } else {
      this.autoTimer = 0;
    }

    // Sauvegarde automatique toutes les 5 secondes
    this.saveTimer += dt;
    if (this.saveTimer >= 5) {
      this.saveTimer = 0;
      this.save();
    }

    this.checkDiscoveries();
    this.emit('tick', { dt, eps });
  }

  // --- DÉCOUVERTES SECRÈTES (BROUILLARD DE GUERRE) ---

  isTierDiscovered(boosterId) {
    return this.state.discoveredTiers.includes(boosterId);
  }

  isRarityDiscovered(rarityId) {
    return this.state.discoveredRarities.includes(rarityId);
  }

  getDiscoveredBoosters() {
    return BOOSTERS.filter((b) => this.isTierDiscovered(b.id));
  }

  getDiscoveredCards() {
    const discoveredTierNums = new Set(this.getDiscoveredBoosters().map((b) => b.tier));
    return CARDS.filter(
      (c) => discoveredTierNums.has(c.tier) && this.isRarityDiscovered(c.rarity)
    );
  }

  isPrestigeNodeVisible(nodeId) {
    if (nodeId === 'tier_diamond') return this.isTierDiscovered('diamond');
    if (nodeId === 'tier_astral') return this.hasNode('tier_diamond');
    if (nodeId === 'tier_divin') return this.isTierDiscovered('astral');
    return true;
  }

  markTabSeen(tabId) {
    const idx = this.state.unseenDiscoveryTabs.indexOf(tabId);
    if (idx !== -1) {
      this.state.unseenDiscoveryTabs.splice(idx, 1);
      this.save();
    }
  }

  checkDiscoveries() {
    for (const rule of Object.values(DISCOVERY_RULES)) {
      if (this.isTierDiscovered(rule.id)) continue;
      const meetsShards = this.state.lifetimeShards >= rule.minLifetimeShards;
      const meetsPrestiges = this.state.prestigeCount >= rule.minPrestiges;
      const meetsNode = !rule.requiredNode || this.hasNode(rule.requiredNode);

      if (meetsShards && meetsPrestiges && meetsNode) {
        this.state.discoveredTiers.push(rule.id);
        for (const tab of ['shop', 'album']) {
          if (!this.state.unseenDiscoveryTabs.includes(tab)) {
            this.state.unseenDiscoveryTabs.push(tab);
          }
        }
        this.save();
        const booster = BOOSTERS.find((b) => b.id === rule.id);
        this.emit('tierDiscovered', { booster, rule });
      }
    }
  }

  // --- CALCULS MATHÉMATIQUES ---

  hasNode(nodeId) {
    return this.state.prestigeNodes.includes(nodeId);
  }

  getMaxCardLevel() {
    if (this.hasNode('limit_4')) return 250;
    if (this.hasNode('limit_3')) return 100;
    if (this.hasNode('limit_2')) return 50;
    if (this.hasNode('limit_1')) return 25;
    return GAME_CONSTANTS.BASE_MAX_CARD_LEVEL;
  }

  getCardProduction(cardId) {
    const level = this.state.cards[cardId] || 0;
    if (level <= 0) return 0;
    const card = CARDS.find((c) => c.id === cardId);
    if (!card) return 0;
    return card.baseEps * Math.pow(GAME_CONSTANTS.CARD_LEVEL_MULTIPLIER, level - 1);
  }

  getUniqueCardCount() {
    return Object.keys(this.state.cards).length;
  }

  getGlobalMultiplier() {
    let mult = 1;

    // Bonus passif des Points de Prestige (+25 % par PP total gagné)
    mult *= 1 + this.state.totalPrestigePoints * GAME_CONSTANTS.PRESTIGE_PASSIVE_BONUS_PER_POINT;

    // Amélioration de partie : Résonance
    mult *= Math.pow(1.25, this.state.upgrades.resonance);

    // Nœud racine : Éveil Cosmique
    if (this.hasNode('cosmic_awakening')) {
      mult *= 1.5;
    }

    // Synergie d'Album
    let synergyPerCard = 0;
    if (this.hasNode('synergy_1')) synergyPerCard += 0.05;
    if (this.hasNode('synergy_2')) synergyPerCard += 0.15;
    if (this.hasNode('synergy_3')) synergyPerCard += 0.35;
    if (synergyPerCard > 0) {
      mult *= 1 + this.getUniqueCardCount() * synergyPerCard;
    }

    return mult;
  }

  getTotalEps() {
    let rawEps = 0;
    for (const cardId of Object.keys(this.state.cards)) {
      rawEps += this.getCardProduction(cardId);
    }
    return rawEps * this.getGlobalMultiplier();
  }

  getCardsPerBooster() {
    return GAME_CONSTANTS.BASE_CARDS_PER_BOOSTER + this.state.upgrades.capacity;
  }

  getAutoInterval() {
    const lvl = this.state.upgrades.autoOpener;
    if (lvl <= 0) return Infinity;
    return Math.max(0.8, 8.0 - (lvl - 1) * 0.8);
  }

  getUpgradeCost(upgradeId) {
    const upg = UPGRADES[upgradeId];
    if (!upg) return Infinity;
    const lvl = this.state.upgrades[upgradeId] || 0;
    if (lvl >= upg.maxLevel) return Infinity;
    return Math.floor(upg.baseCost * Math.pow(upg.costGrowth, lvl));
  }

  canBuyUpgrade(upgradeId) {
    const upg = UPGRADES[upgradeId];
    if (!upg) return false;
    const lvl = this.state.upgrades[upgradeId] || 0;
    if (lvl >= upg.maxLevel) return false;
    return this.state.shards >= this.getUpgradeCost(upgradeId);
  }

  buyUpgrade(upgradeId) {
    if (!this.canBuyUpgrade(upgradeId)) return false;
    const cost = this.getUpgradeCost(upgradeId);
    this.state.shards -= cost;
    this.state.upgrades[upgradeId] += 1;
    if (upgradeId === 'instantOpen') {
      this.state.instantMode = true;
    }
    this.save();
    this.emit('upgrade', { upgradeId });
    return true;
  }

  // --- BOOSTERS & TIRAGES ---

  isBoosterUnlocked(boosterId) {
    const booster = BOOSTERS.find((b) => b.id === boosterId);
    if (!booster) return false;
    if (!booster.unlockNode) return true;
    return this.hasNode(booster.unlockNode);
  }

  getEffectiveProbabilities(boosterId) {
    const booster = BOOSTERS.find((b) => b.id === boosterId);
    if (!booster) return {};

    const luckLvl = this.state.upgrades.luck;
    const entries = Object.entries(booster.weights);
    const minOrder = Math.min(...entries.map(([r]) => RARITIES[r].order));

    const adjusted = {};
    let sum = 0;
    for (const [rarityId, baseWeight] of entries) {
      const orderDiff = RARITIES[rarityId].order - minOrder;
      const w = baseWeight * (1 + luckLvl * 0.18 * orderDiff);
      adjusted[rarityId] = w;
      sum += w;
    }

    const probs = {};
    for (const [rarityId, w] of Object.entries(adjusted)) {
      probs[rarityId] = w / sum;
    }
    return probs;
  }

  rollRarity(boosterId) {
    const probs = this.getEffectiveProbabilities(boosterId);
    const roll = Math.random();
    let acc = 0;
    const entries = Object.entries(probs);
    for (const [rarityId, p] of entries) {
      acc += p;
      if (roll <= acc) return rarityId;
    }
    return entries[entries.length - 1][0];
  }

  openBooster(boosterId, isAuto = false) {
    const booster = BOOSTERS.find((b) => b.id === boosterId);
    if (!booster || !this.isBoosterUnlocked(boosterId)) return null;
    if (this.state.shards < booster.cost) return null;

    this.state.shards -= booster.cost;
    this.state.boostersOpened += 1;

    const count = this.getCardsPerBooster();
    const maxLevel = this.getMaxCardLevel();
    const tierCards = CARDS.filter((c) => c.tier === booster.tier);
    const pulls = [];
    let totalRefund = 0;

    for (let i = 0; i < count; i++) {
      const rolledRarity = this.rollRarity(boosterId);
      let pool = tierCards.filter((c) => c.rarity === rolledRarity);
      if (pool.length === 0) pool = tierCards;
      const card = pool[Math.floor(Math.random() * pool.length)];

      const prevLevel = this.state.cards[card.id] || 0;
      let status = 'new';
      let newLevel = prevLevel;

      if (prevLevel === 0) {
        this.state.cards[card.id] = 1;
        newLevel = 1;
        status = 'new';
      } else if (prevLevel < maxLevel) {
        this.state.cards[card.id] = prevLevel + 1;
        newLevel = prevLevel + 1;
        status = 'levelup';
      } else {
        status = 'maxed';
        const refund = Math.max(1, (booster.cost * GAME_CONSTANTS.MAX_LEVEL_DUPLICATE_REFUND_RATIO) / count);
        totalRefund += refund;
      }

      let isFirstRarityDiscovery = false;
      if (!this.isRarityDiscovered(card.rarity)) {
        this.state.discoveredRarities.push(card.rarity);
        isFirstRarityDiscovery = true;
        for (const tab of ['shop', 'album']) {
          if (!this.state.unseenDiscoveryTabs.includes(tab)) {
            this.state.unseenDiscoveryTabs.push(tab);
          }
        }
      }

      pulls.push({
        card,
        rarity: RARITIES[card.rarity],
        status,
        prevLevel,
        newLevel,
        maxLevel,
        isFirstRarityDiscovery,
      });
    }

    if (totalRefund > 0) {
      this.state.shards += totalRefund;
      this.state.runTotalShards += totalRefund;
      this.state.lifetimeShards += totalRefund;
    }

    this.save();
    const result = { booster, pulls, totalRefund, isAuto };
    this.emit('boosterOpened', result);
    return result;
  }

  // --- CANALISATION MANUELLE (FALLBACK / ACTIF) ---

  manualChannel() {
    const gain = Math.max(1, this.getTotalEps() * 0.25);
    this.state.shards += gain;
    this.state.runTotalShards += gain;
    this.state.lifetimeShards += gain;
    this.emit('manualChannel', { gain });
    return gain;
  }

  // --- PRESTIGE / ASCENSION ---

  getPendingPrestigePoints() {
    if (this.state.runTotalShards < GAME_CONSTANTS.PRESTIGE_THRESHOLD) return 0;
    return Math.floor(
      Math.pow(
        this.state.runTotalShards / GAME_CONSTANTS.PRESTIGE_THRESHOLD,
        GAME_CONSTANTS.PRESTIGE_EXPONENT
      )
    );
  }

  getNextPrestigePointThreshold() {
    const currentPending = this.getPendingPrestigePoints();
    const targetPP = currentPending + 1;
    return (
      GAME_CONSTANTS.PRESTIGE_THRESHOLD *
      Math.pow(targetPP, 1 / GAME_CONSTANTS.PRESTIGE_EXPONENT)
    );
  }

  canPrestige() {
    return this.getPendingPrestigePoints() >= 1;
  }

  performPrestige() {
    const gainedPP = this.getPendingPrestigePoints();
    if (gainedPP < 1) return false;

    this.state.prestigePoints += gainedPP;
    this.state.totalPrestigePoints += gainedPP;
    this.state.prestigeCount += 1;

    // Réinitialisation de la partie en cours
    this.state.cards = {};
    this.state.runTotalShards = 0;

    let startShards = GAME_CONSTANTS.STARTING_SHARDS;
    let startAuto = 0;
    let startInstant = 0;

    if (this.hasNode('memory_1')) {
      startShards = Math.max(startShards, 500);
      startAuto = Math.max(startAuto, 3);
    }
    if (this.hasNode('memory_2')) {
      startShards = Math.max(startShards, 50_000);
      startAuto = Math.max(startAuto, 6);
      startInstant = 1;
    }
    if (this.hasNode('memory_3')) {
      startShards = Math.max(startShards, 5_000_000);
      startAuto = UPGRADES.autoOpener.maxLevel;
      startInstant = 1;
    }

    this.state.shards = startShards;
    this.state.upgrades = {
      luck: 0,
      capacity: 0,
      autoOpener: startAuto,
      instantOpen: startInstant,
      resonance: 0,
    };
    this.state.instantMode = startInstant > 0;
    this.autoTimer = 0;

    this.save();
    this.checkDiscoveries();
    this.emit('prestige', { gainedPP });
    return true;
  }

  canBuyPrestigeNode(nodeId) {
    if (!this.isPrestigeNodeVisible(nodeId)) return false;
    if (this.hasNode(nodeId)) return false;
    const node = PRESTIGE_TREE.find((n) => n.id === nodeId);
    if (!node) return false;
    const reqsMet = node.requires.every((req) => this.hasNode(req));
    if (!reqsMet) return false;
    return this.state.prestigePoints >= node.cost;
  }

  buyPrestigeNode(nodeId) {
    if (!this.canBuyPrestigeNode(nodeId)) return false;
    const node = PRESTIGE_TREE.find((n) => n.id === nodeId);
    this.state.prestigePoints -= node.cost;
    this.state.prestigeNodes.push(nodeId);
    this.save();
    this.checkDiscoveries();
    this.emit('prestigeNode', { nodeId });
    return true;
  }

  // --- SAUVEGARDE, EXPORT, IMPORT, HORS-LIGNE ---

  save() {
    try {
      this.state.lastSavedAt = Date.now();
      localStorage.setItem(GAME_CONSTANTS.SAVE_KEY, JSON.stringify(this.state));
      this.emit('saved');
    } catch (e) {
      console.error('Erreur lors de la sauvegarde :', e);
    }
  }

  load() {
    try {
      const raw = localStorage.getItem(GAME_CONSTANTS.SAVE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      this.applyImportedState(parsed, true);
    } catch (e) {
      console.error('Erreur lors du chargement de la sauvegarde :', e);
    }
  }

  applyImportedState(parsed, calculateOffline = false) {
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Format de sauvegarde invalide.');
    }
    const base = createDefaultState();
    this.state = {
      ...base,
      ...parsed,
      upgrades: {
        ...base.upgrades,
        ...(parsed.upgrades || {}),
      },
      cards: { ...(parsed.cards || {}) },
      prestigeNodes: Array.isArray(parsed.prestigeNodes) ? [...parsed.prestigeNodes] : [],
      discoveredTiers: Array.isArray(parsed.discoveredTiers)
        ? [...new Set([...base.discoveredTiers, ...parsed.discoveredTiers])]
        : [...base.discoveredTiers],
      discoveredRarities: Array.isArray(parsed.discoveredRarities)
        ? [...new Set([...base.discoveredRarities, ...parsed.discoveredRarities])]
        : [...base.discoveredRarities],
      unseenDiscoveryTabs: Array.isArray(parsed.unseenDiscoveryTabs)
        ? [...parsed.unseenDiscoveryTabs]
        : [],
    };

    if (calculateOffline && this.state.lastSavedAt) {
      const now = Date.now();
      const rawElapsed = Math.max(0, (now - this.state.lastSavedAt) / 1000);
      const effectiveSeconds = Math.min(rawElapsed, GAME_CONSTANTS.MAX_OFFLINE_SECONDS);
      const eps = this.getTotalEps();
      if (effectiveSeconds >= 5 && eps > 0) {
        const gainedShards = eps * effectiveSeconds * GAME_CONSTANTS.OFFLINE_EFFICIENCY;
        this.state.shards += gainedShards;
        this.state.runTotalShards += gainedShards;
        this.state.lifetimeShards += gainedShards;
        this.offlineReport = {
          elapsedSeconds: rawElapsed,
          cappedSeconds: effectiveSeconds,
          gainedShards,
        };
      }
    }
    this.state.lastSavedAt = Date.now();
  }

  exportSaveJson() {
    this.save();
    return JSON.stringify(this.state, null, 2);
  }

  importSaveJson(jsonString) {
    const parsed = JSON.parse(jsonString);
    this.applyImportedState(parsed, false);
    this.save();
    this.emit('imported');
  }

  hardReset() {
    localStorage.removeItem(GAME_CONSTANTS.SAVE_KEY);
    this.state = createDefaultState();
    this.autoTimer = 0;
    this.offlineReport = null;
    this.save();
    this.emit('reset');
  }
}
