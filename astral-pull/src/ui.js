import {
  GAME_CONSTANTS,
  RARITIES,
  BOOSTERS,
  CARDS,
  UPGRADES,
  PRESTIGE_TREE,
} from './gameConfig.js';
import { formatNumber, formatPercent, formatDuration } from './formatter.js';
import {
  spawnParticlesFromElement,
  triggerScreenJuice,
  triggerScreenShake,
  triggerScreenFlash,
  createPixelBeamsSvg,
} from './particles.js';
import { soundEngine } from './soundEngine.js';
import { renderBoosterSvg, renderCardPixelSvg, renderCardBackSvg } from './pixelArt.js';

export class GameUI {
  constructor(engine) {
    this.engine = engine;
    this.activeTab = 'shop';
    this.albumRarityFilter = 'all';
    this.currentPullResult = null;
    this.openingPhase = 'idle'; // 'idle' | 'pack' | 'stack' | 'summary'
    this.stackIndex = 0;
    this.topCardRevealed = false;
    this.isAnimatingCard = false;

    this.cacheDom();
    this.bindEvents();
    this.updateMuteButton();
    this.renderAll();

    this.engine.subscribe((eventType, payload) => {
      this.onEngineEvent(eventType, payload);
    });

    if (this.engine.offlineReport) {
      this.showOfflineModal(this.engine.offlineReport);
      this.engine.offlineReport = null;
    }
  }

  cacheDom() {
    this.dom = {
      hudShards: document.getElementById('hud-shards'),
      hudEps: document.getElementById('hud-eps'),
      hudPp: document.getElementById('hud-pp'),
      hudPpBonus: document.getElementById('hud-pp-bonus'),
      hudPendingPp: document.getElementById('hud-pending-pp'),
      btnChannel: document.getElementById('btn-channel'),
      channelAmount: document.getElementById('channel-amount'),
      btnQuickPrestige: document.getElementById('btn-quick-prestige'),
      btnToggleMute: document.getElementById('btn-toggle-mute'),

      btnExport: document.getElementById('btn-export-save'),
      btnImport: document.getElementById('btn-import-save'),
      btnHardReset: document.getElementById('btn-hard-reset'),

      tabButtons: document.querySelectorAll('.tab-btn'),
      tabPanels: document.querySelectorAll('.tab-panel'),
      badgeAlbum: document.getElementById('badge-album'),
      badgePrestige: document.getElementById('badge-prestige'),
      badgeNewShop: document.getElementById('badge-new-shop'),
      badgeNewAlbum: document.getElementById('badge-new-album'),

      // Shop
      boosterList: document.getElementById('booster-list'),
      cardsPerPackLabel: document.getElementById('cards-per-pack-label'),
      stageTitle: document.getElementById('stage-title'),
      stageSubtitle: document.getElementById('stage-subtitle'),
      stageArena: document.getElementById('stage-arena'),
      stageSummary: document.getElementById('stage-summary'),
      btnRevealAll: document.getElementById('btn-reveal-all'),
      instantToggleWrap: document.getElementById('instant-toggle-wrap'),
      toggleInstantMode: document.getElementById('toggle-instant-mode'),

      // Album
      albumCapLabel: document.getElementById('album-cap-label'),
      albumCountText: document.getElementById('album-count-text'),
      albumProgressFill: document.getElementById('album-progress-fill'),
      albumContainer: document.getElementById('album-container'),

      // Upgrades
      upgradesGrid: document.getElementById('upgrades-grid'),
      autoStatusBar: document.getElementById('auto-status-bar'),
      selectAutoBooster: document.getElementById('select-auto-booster'),
      btnToggleAuto: document.getElementById('btn-toggle-auto'),

      // Prestige
      prestigeRunShards: document.getElementById('prestige-run-shards'),
      prestigeNextThreshold: document.getElementById('prestige-next-threshold'),
      prestigeAvailablePp: document.getElementById('prestige-available-pp'),
      prestigeTotalBonus: document.getElementById('prestige-total-bonus'),
      prestigePendingBig: document.getElementById('prestige-pending-big'),
      btnPerformPrestige: document.getElementById('btn-perform-prestige'),
      prestigeReqNote: document.getElementById('prestige-req-note'),
      prestigeTreeContainer: document.getElementById('prestige-tree-container'),

      // Footer & Modal
      saveIndicator: document.getElementById('save-indicator'),
      footerStats: document.getElementById('footer-stats'),
      modalBackdrop: document.getElementById('modal-backdrop'),
      modalTitle: document.getElementById('modal-title'),
      modalBody: document.getElementById('modal-body'),
      modalFooter: document.getElementById('modal-footer'),
      modalClose: document.getElementById('modal-close'),
    };
  }

  bindEvents() {
    this.dom.tabButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        soundEngine.playClick();
        this.switchTab(btn.dataset.tab);
      });
    });

    this.dom.btnChannel.addEventListener('click', () => {
      soundEngine.playClick();
      this.engine.manualChannel();
    });

    this.dom.btnToggleMute.addEventListener('click', () => {
      soundEngine.toggleMute();
      this.updateMuteButton();
      if (!soundEngine.isMuted()) soundEngine.playClick();
    });

    this.dom.btnQuickPrestige.addEventListener('click', () => {
      soundEngine.playClick();
      this.confirmPrestige();
    });

    this.dom.btnPerformPrestige.addEventListener('click', () => {
      soundEngine.playClick();
      this.confirmPrestige();
    });

    this.dom.btnRevealAll.addEventListener('click', () => {
      soundEngine.playClick();
      this.skipToSummary();
    });

    this.dom.toggleInstantMode.addEventListener('change', (e) => {
      soundEngine.playClick();
      this.engine.state.instantMode = e.target.checked;
      this.engine.save();
    });

    this.dom.selectAutoBooster.addEventListener('change', (e) => {
      this.engine.state.autoBoosterId = e.target.value;
      this.engine.save();
    });

    this.dom.btnToggleAuto.addEventListener('click', () => {
      soundEngine.playClick();
      this.engine.state.autoEnabled = !this.engine.state.autoEnabled;
      this.engine.save();
      this.renderUpgrades();
    });

    this.dom.btnExport.addEventListener('click', () => {
      soundEngine.playClick();
      this.showExportModal();
    });
    this.dom.btnImport.addEventListener('click', () => {
      soundEngine.playClick();
      this.showImportModal();
    });
    this.dom.btnHardReset.addEventListener('click', () => {
      soundEngine.playClick();
      this.confirmHardReset();
    });

    this.dom.modalClose.addEventListener('click', () => this.closeModal());
    this.dom.modalBackdrop.addEventListener('click', (e) => {
      if (e.target === this.dom.modalBackdrop) this.closeModal();
    });
  }

  updateMuteButton() {
    const muted = soundEngine.isMuted();
    this.dom.btnToggleMute.textContent = muted ? '🔇 MUET' : '🔊 SON';
  }

  switchTab(tabId) {
    this.activeTab = tabId;
    this.engine.markTabSeen(tabId);
    this.dom.tabButtons.forEach((btn) => {
      const active = btn.dataset.tab === tabId;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    this.dom.tabPanels.forEach((panel) => {
      panel.classList.toggle('active', panel.id === `panel-${tabId}`);
    });
    this.updateHudAndButtons();
    this.renderActiveTab();
  }

  onEngineEvent(eventType, payload) {
    if (eventType === 'tick') {
      this.updateHudAndButtons();
      return;
    }

    if (eventType === 'tierDiscovered') {
      this.showDiscoveryModal(payload.booster, payload.rule);
      this.renderAll();
      return;
    }

    if (eventType === 'saved') {
      const now = new Date();
      this.dom.saveIndicator.textContent = `SAUVEGARDE ${now.toLocaleTimeString('fr-FR')}`;
      return;
    }

    if (eventType === 'boosterOpened') {
      this.handleBoosterOpened(payload);
      this.updateHudAndButtons();
      this.renderShop();
      if (this.activeTab === 'album') this.renderAlbum();
      return;
    }

    if (
      eventType === 'upgrade' ||
      eventType === 'prestige' ||
      eventType === 'prestigeNode' ||
      eventType === 'imported' ||
      eventType === 'reset'
    ) {
      if (eventType === 'upgrade' || eventType === 'prestigeNode') {
        soundEngine.playUpgrade();
      }
      if (eventType === 'prestige') {
        soundEngine.playPrestige();
      }
      if (eventType === 'prestige' || eventType === 'reset') {
        this.currentPullResult = null;
        this.openingPhase = 'idle';
        this.renderStageEmpty();
      }
      this.renderAll();
    }
  }

  renderAll() {
    this.updateHudAndButtons();
    this.renderShop();
    this.renderAlbum();
    this.renderUpgrades();
    this.renderPrestige();
  }

  renderActiveTab() {
    if (this.activeTab === 'shop') this.renderShop();
    else if (this.activeTab === 'album') this.renderAlbum();
    else if (this.activeTab === 'upgrades') this.renderUpgrades();
    else if (this.activeTab === 'prestige') this.renderPrestige();
  }

  // --- MISE À JOUR RAPIDE (CHAQUE TICK) ---

  updateHudAndButtons() {
    const { state } = this.engine;
    const eps = this.engine.getTotalEps();
    const pendingPP = this.engine.getPendingPrestigePoints();
    const passiveBonus = state.totalPrestigePoints * GAME_CONSTANTS.PRESTIGE_PASSIVE_BONUS_PER_POINT;

    this.dom.hudShards.textContent = formatNumber(state.shards);
    this.dom.hudEps.textContent = `${formatNumber(eps)} /s`;
    this.dom.hudPp.textContent = `${formatNumber(state.prestigePoints, 0)} PP`;
    this.dom.hudPpBonus.textContent = `+${formatPercent(passiveBonus)}`;

    const channelGain = Math.max(1, eps * 0.25);
    this.dom.channelAmount.textContent = `+${formatNumber(channelGain)}`;

    this.dom.hudPendingPp.textContent = `(+${formatNumber(pendingPP, 0)})`;
    this.dom.btnQuickPrestige.disabled = pendingPP < 1;
    this.dom.btnQuickPrestige.classList.toggle('ready-pulse', pendingPP >= 1);

    const uniqueCount = this.engine.getUniqueCardCount();
    const totalDiscoveredCards = this.engine.getDiscoveredCards().length;
    this.dom.badgeAlbum.textContent = `${uniqueCount}/${totalDiscoveredCards}`;
    this.dom.badgePrestige.textContent = `+${formatNumber(pendingPP, 0)}`;
    this.dom.badgePrestige.classList.toggle('hidden', pendingPP < 1);

    const unseen = state.unseenDiscoveryTabs || [];
    if (this.dom.badgeNewShop) {
      this.dom.badgeNewShop.classList.toggle('hidden', !unseen.includes('shop'));
    }
    if (this.dom.badgeNewAlbum) {
      this.dom.badgeNewAlbum.classList.toggle('hidden', !unseen.includes('album'));
    }

    this.dom.footerStats.textContent = `BOOSTERS : ${formatNumber(state.boostersOpened, 0)} · ASCENSIONS : ${state.prestigeCount}`;

    this.dom.boosterList.querySelectorAll('[data-open-booster]').forEach((btn) => {
      const id = btn.dataset.openBooster;
      const booster = BOOSTERS.find((b) => b.id === id);
      if (booster) {
        btn.disabled = !this.engine.isBoosterUnlocked(id) || state.shards < booster.cost;
      }
    });

    if (this.activeTab === 'upgrades') {
      this.dom.upgradesGrid.querySelectorAll('[data-buy-upgrade]').forEach((btn) => {
        btn.disabled = !this.engine.canBuyUpgrade(btn.dataset.buyUpgrade);
      });
    }

    if (this.activeTab === 'prestige') {
      this.dom.prestigeRunShards.textContent = formatNumber(state.runTotalShards);
      this.dom.prestigeNextThreshold.textContent = formatNumber(
        this.engine.getNextPrestigePointThreshold()
      );
      this.dom.prestigePendingBig.textContent = formatNumber(pendingPP, 0);
      this.dom.btnPerformPrestige.disabled = pendingPP < 1;
      this.dom.btnPerformPrestige.classList.toggle('ready-pulse', pendingPP >= 1);
    }
  }

  // --- ONGLET 1 : BOUTIQUE ---

  renderShop() {
    const { state } = this.engine;
    this.dom.cardsPerPackLabel.textContent = `${this.engine.getCardsPerBooster()} CARTES`;

    const hasInstant = state.upgrades.instantOpen >= 1;
    this.dom.instantToggleWrap.classList.toggle('hidden', !hasInstant);
    this.dom.toggleInstantMode.checked = state.instantMode;

    this.dom.boosterList.innerHTML = '';

    for (const booster of this.engine.getDiscoveredBoosters()) {
      const unlocked = this.engine.isBoosterUnlocked(booster.id);
      const canAfford = unlocked && state.shards >= booster.cost;
      const probs = this.engine.getEffectiveProbabilities(booster.id);

      const card = document.createElement('div');
      card.className = `booster-card ${unlocked ? '' : 'locked'}`;

      const probsHtml = Object.entries(probs)
        .filter(([rarityId]) => this.engine.isRarityDiscovered(rarityId))
        .map(([rarityId, p]) => {
          const r = RARITIES[rarityId];
          const pctText = p * 100 < 1 ? (p * 100).toFixed(2) : (p * 100).toFixed(0);
          return `<span class="prob-chip" style="color:${r.color}">${r.name} ${pctText}%</span>`;
        })
        .join('');

      card.innerHTML = `
        <div class="booster-top">
          <div class="booster-title-wrap">
            <div class="booster-mini-sprite">${renderBoosterSvg(booster, false)}</div>
            <div>
              <div class="booster-name" style="color:${booster.accent}">${booster.name}</div>
              <div class="booster-sub">${booster.subtitle}</div>
            </div>
          </div>
          <span class="muted-meta">N.${booster.tier}</span>
        </div>
        <div class="booster-probs">${probsHtml}</div>
        ${
          unlocked
            ? `<div class="booster-bottom">
                <span class="booster-cost tabular-nums">${formatNumber(booster.cost)} ECLATS</span>
                <button class="btn btn-primary btn-sm" data-open-booster="${booster.id}" ${
                  canAfford ? '' : 'disabled'
                }>OUVRIR</button>
              </div>`
            : `<div class="lock-banner">🔒 ${booster.unlockText}</div>`
        }
      `;

      const openBtn = card.querySelector('[data-open-booster]');
      if (openBtn) {
        openBtn.addEventListener('click', () => {
          soundEngine.playClick();
          this.engine.openBooster(booster.id, false);
        });
      }

      this.dom.boosterList.appendChild(card);
    }
  }

  renderStageEmpty() {
    this.dom.stageTitle.textContent = 'TABLE DE TIRAGE';
    this.dom.stageSubtitle.textContent = 'CHOISISSEZ UN BOOSTER A GAUCHE POUR COMMENCER.';
    this.dom.btnRevealAll.classList.add('hidden');
    this.dom.stageSummary.classList.add('hidden');
    this.dom.stageArena.innerHTML = `
      <div class="stage-empty-state">
        <div class="empty-orb pixel-box-sm">✦</div>
        <p class="pixel-h3">PRET POUR LE TIRAGE</p>
        <span class="muted-meta">
          VOUS AVEZ ASSEZ D'ECLATS POUR OUVRIR LE BOOSTER STANDARD.
        </span>
      </div>
    `;
  }

  // --- SÉQUENCE TACTILE EN 4 ÉTAPES FAÇON JCC POKÉMON POCKET ---

  handleBoosterOpened(result) {
    const { isAuto } = result;
    const isInstant = this.engine.state.instantMode || isAuto;

    // Ne jamais interrompre une ouverture manuelle en cours par l'auto-ouverture
    if (isAuto && (this.openingPhase === 'pack' || this.openingPhase === 'stack')) {
      return;
    }

    this.currentPullResult = result;
    this.stackIndex = 0;
    this.topCardRevealed = false;
    this.isAnimatingCard = false;

    if (isInstant) {
      this.skipToSummary(isAuto);
      return;
    }

    this.renderPackPresentationStage();
  }

  /**
   * ÉTAPES 1 & 2 : Présentation en gros plan + Inclinaison holo souris + Découpe (Drag/Swipe ou bouton)
   */
  renderPackPresentationStage() {
    const { booster } = this.currentPullResult;
    this.openingPhase = 'pack';

    this.dom.stageTitle.textContent = `${booster.name.toUpperCase()}`;
    this.dom.stageSubtitle.textContent =
      'GLISSEZ SUR LA LIGNE JAUNE POUR COUPER LE PAQUET (OU CLIQUEZ SUR COUPER).';
    this.dom.btnRevealAll.classList.remove('hidden');
    this.dom.stageSummary.classList.add('hidden');

    this.dom.stageArena.innerHTML = `
      <div class="pocket-pack-stage" id="pocket-pack-stage">
        <div class="pocket-pack-tilt" id="pocket-pack-tilt">
          ${renderBoosterSvg(booster, false)}
          <div class="pocket-holo-sheen" id="pocket-holo-sheen"></div>
          <div class="pocket-cut-zone" id="pocket-cut-zone" title="Glisser de gauche à droite pour couper">
            <div class="pocket-cut-line">
              <div class="pocket-cut-progress" id="pocket-cut-progress"></div>
            </div>
          </div>
        </div>
        <div class="pocket-cut-hint">✂ GLISSER POUR DECHIRER LE HAUT</div>
        <button id="btn-quick-slice" class="btn btn-primary btn-sm">✂ COUPER RAPIDE</button>
      </div>
    `;

    const packStage = document.getElementById('pocket-pack-stage');
    const packTilt = document.getElementById('pocket-pack-tilt');
    const holoSheen = document.getElementById('pocket-holo-sheen');
    const cutZone = document.getElementById('pocket-cut-zone');
    const cutProgress = document.getElementById('pocket-cut-progress');
    const quickSliceBtn = document.getElementById('btn-quick-slice');

    // Effet d'inclinaison 3D + brillance holographique pixelisée selon la souris
    this.dom.stageArena.onpointermove = (e) => {
      if (this.openingPhase !== 'pack' || !packTilt) return;
      const rect = packTilt.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, (e.clientX - (rect.left + rect.width / 2)) / 140));
      const ny = Math.max(-1, Math.min(1, (e.clientY - (rect.top + rect.height / 2)) / 180));
      packTilt.style.transform = `perspective(700px) rotateY(${nx * 14}deg) rotateX(${-ny * 10}deg)`;
      if (holoSheen) {
        holoSheen.style.setProperty('--holo-x', `${Math.round(nx * 24)}px`);
        holoSheen.style.setProperty('--holo-y', `${Math.round(ny * 24)}px`);
      }
    };

    let slicing = false;
    let maxProgress = 0;
    let slicedDone = false;

    const completeSlice = () => {
      if (slicedDone) return;
      slicedDone = true;
      slicing = false;
      this.dom.stageArena.onpointermove = null;

      if (cutProgress) cutProgress.style.width = '100%';
      soundEngine.playRip();
      triggerScreenJuice({ shake: true, flash: false });
      spawnParticlesFromElement(cutZone || packTilt, booster.accent, 22);

      if (packStage) {
        packStage.classList.add('pocket-pack-sliced');
      }
      if (packTilt) {
        packTilt.innerHTML = renderBoosterSvg(booster, true);
      }

      setTimeout(() => {
        if (this.openingPhase === 'pack') {
          this.renderCardStackStage();
        }
      }, 360);
    };

    cutZone.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      slicing = true;
      cutZone.setPointerCapture(e.pointerId);
    });

    cutZone.addEventListener('pointermove', (e) => {
      if (!slicing || slicedDone) return;
      const rect = cutZone.getBoundingClientRect();
      const pct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
      maxProgress = Math.max(maxProgress, pct);
      if (cutProgress) cutProgress.style.width = `${maxProgress}%`;
      if (maxProgress >= 75) {
        completeSlice();
      }
    });

    cutZone.addEventListener('pointerup', () => {
      slicing = false;
      if (!slicedDone && cutProgress) {
        maxProgress = 0;
        cutProgress.style.width = '0%';
      }
    });

    quickSliceBtn.addEventListener('click', () => {
      completeSlice();
    });
  }

  /**
   * ÉTAPES 3 & 4 : Pile de cartes avec "Edge Peek" + Révélation carte par carte avec tension.
   */
  renderCardStackStage() {
    const { booster, pulls } = this.currentPullResult;
    this.openingPhase = 'stack';
    this.topCardRevealed = false;
    this.isAnimatingCard = false;

    if (this.stackIndex >= pulls.length) {
      this.skipToSummary(false);
      return;
    }

    const pull = pulls[this.stackIndex];
    const nextPull = pulls[this.stackIndex + 1] || null;
    const remaining = pulls.length - this.stackIndex;

    this.dom.stageTitle.textContent = `${booster.name.toUpperCase()} (${this.stackIndex + 1}/${pulls.length})`;
    this.dom.stageSubtitle.textContent =
      'CLIQUEZ SUR LA CARTE POUR LA REVELER, PUIS CLIQUEZ POUR PASSER A LA SUIVANTE.';
    this.dom.btnRevealAll.classList.remove('hidden');

    // Edge Peek : tranche colorée de la carte suivante qui dépasse
    const peekColor1 = nextPull ? nextPull.rarity.color : '#1e293b';
    const hasSecondPeek = pulls.length - this.stackIndex >= 3;

    let statusHtml = '';
    if (pull.status === 'new') {
      statusHtml = `<span class="pull-card-status status-new">NOUVEAU !</span>`;
    } else if (pull.status === 'levelup') {
      statusHtml = `<span class="pull-card-status status-levelup tabular-nums">NIV. ${pull.newLevel}/${pull.maxLevel}</span>`;
    } else {
      statusHtml = `<span class="pull-card-status status-maxed tabular-nums">MAX (${pull.maxLevel})</span>`;
    }

    const frameClass =
      pull.rarity.id === 'transcendent'
        ? 'card-transcendent-frame'
        : pull.rarity.id === 'mythic'
        ? 'card-mythic-frame'
        : '';

    const firstBannerHtml = pull.isFirstRarityDiscovery
      ? `<div class="first-rarity-banner">★ NOUVELLE RARETE DECOUVERTE ! ★</div>`
      : '';

    this.dom.stageArena.innerHTML = `
      <div class="pocket-stack-stage">
        <div class="stack-counter tabular-nums">CARTE ${this.stackIndex + 1} / ${pulls.length}</div>
        <div class="stack-deck-wrapper" id="stack-deck-wrapper">
          ${hasSecondPeek ? `<div class="stack-edge-peek-2"></div>` : ''}
          ${
            nextPull
              ? `<div class="stack-edge-peek" style="background:${peekColor1};" title="Tranche de la carte suivante"></div>`
              : ''
          }
          <div class="stack-active-card" id="stack-active-card">
            <div class="pull-card-inner">
              <div class="pull-card-face pull-card-back">
                ${renderCardBackSvg(booster)}
              </div>
              <div class="pull-card-face pull-card-front ${frameClass}" style="border-color:${pull.rarity.color}; box-shadow: 0 0 0 2px #000, 6px 6px 0 #000;">
                <div class="pull-card-rarity-tag" style="color:${pull.rarity.color}">${pull.rarity.name}</div>
                ${firstBannerHtml}
                <div class="pull-card-art-frame" style="border-color:${pull.rarity.color}">
                  ${renderCardPixelSvg(pull.card)}
                </div>
                <div class="pull-card-name">${pull.card.name}</div>
                ${statusHtml}
              </div>
            </div>
          </div>
        </div>
        <div class="muted-meta" id="stack-hint">
          ${remaining > 1 ? '▲ CLIQUER POUR REVELER (APERCU DE TRANCHE VISIBLE)' : '▲ DERNIERE CARTE DU PAQUET'}
        </div>
      </div>
    `;

    const deckWrapper = document.getElementById('stack-deck-wrapper');
    const activeCard = document.getElementById('stack-active-card');
    const hint = document.getElementById('stack-hint');

    deckWrapper.addEventListener('click', () => {
      if (this.isAnimatingCard || this.openingPhase !== 'stack') return;

      if (!this.topCardRevealed) {
        this.isAnimatingCard = true;
        const rId = pull.rarity.id;

        const finishFlip = (extraPalette = null) => {
          if (this.openingPhase !== 'stack') return;
          activeCard.classList.remove('tension-vibrate', 'rare-blue-outline');
          activeCard.style.boxShadow = '';
          this.dom.stageArena.querySelectorAll('.anticipation-dim, .anticipation-dim-deep, .pixel-beams-wrap, .card-epic-flash').forEach((el) => el.remove());

          activeCard.classList.add('revealed');
          this.topCardRevealed = true;
          this.isAnimatingCard = false;

          soundEngine.playCardFlip(pull.rarity.order);
          spawnParticlesFromElement(activeCard, pull.rarity.color, pull.rarity.particles, extraPalette);

          if (pull.rarity.order >= RARITIES.legendary.order) {
            soundEngine.playRareArpeggio(pull.rarity.order);
            triggerScreenFlash(pull.rarity.flash);
          }

          if (hint) {
            hint.textContent =
              this.stackIndex + 1 < pulls.length
                ? '▶ CLIQUER POUR PASSER A LA CARTE SUIVANTE'
                : '▶ CLIQUER POUR VOIR LE BILAN';
          }
        };

        // 1. COMMUNE : retournement fluide et instantané sans effet particulier
        if (rId === 'common') {
          finishFlip();
          return;
        }

        // 2. RARE : micro screen-shake (2px, 150ms) + contour bleu pixelisé + bruit sourd
        if (rId === 'rare') {
          activeCard.classList.add('rare-blue-outline');
          soundEngine.playRareShake();
          triggerScreenShake('rare', 150);
          setTimeout(() => finishFlip(), 150);
          return;
        }

        // 3. ÉPIQUE : éclat violet/magenta centré + pixels scintillants + secousse 3px (200ms)
        if (rId === 'epic') {
          const flash = document.createElement('div');
          flash.className = 'card-epic-flash';
          activeCard.appendChild(flash);
          soundEngine.playEpicSparkle();
          spawnParticlesFromElement(activeCard, '#e879f9', 14, ['#e879f9', '#f0abfc', '#34d399']);
          triggerScreenShake('epic', 200);
          setTimeout(() => finishFlip(['#34d399', '#e879f9', '#ffffff']), 200);
          return;
        }

        // 4. LÉGENDAIRE (650ms / 6px), MYTHIQUE (1000ms / 10px), TRANSCENDANTE (1400ms / 14px)
        const holdMs = rId === 'transcendent' ? 1400 : rId === 'mythic' ? 1000 : 650;
        const dim = document.createElement('div');
        dim.className = rId === 'transcendent' ? 'anticipation-dim-deep' : 'anticipation-dim';
        const beams = document.createElement('div');
        beams.className = 'pixel-beams-wrap';
        beams.innerHTML = createPixelBeamsSvg(rId);

        this.dom.stageArena.appendChild(dim);
        this.dom.stageArena.appendChild(beams);

        activeCard.classList.add('tension-vibrate');
        activeCard.style.boxShadow = `0 0 0 4px ${pull.rarity.color}`;
        if (hint) {
          hint.textContent =
            rId === 'transcendent'
              ? '❂ TRANSCENDANCE COSMIQUE IMMINENTE...'
              : rId === 'mythic'
              ? '✺ ENERGIE MYTHIQUE DETECTEE...'
              : '✦ ENERGIE LEGENDAIRE DETECTEE...';
        }

        soundEngine.playLegendaryAnticipation(pull.rarity.order, holdMs);
        triggerScreenShake(rId, holdMs);

        const burstPalette =
          rId === 'transcendent'
            ? ['#fef08a', '#22d3ee', '#f472b6', '#ffffff']
            : rId === 'mythic'
            ? ['#f43f5e', '#e879f9', '#fde047', '#ffffff']
            : ['#fbbf24', '#fde047', '#f59e0b', '#ffffff'];

        this.pendingFlipTimeout = setTimeout(() => {
          this.pendingFlipTimeout = null;
          finishFlip(burstPalette);
        }, holdMs);
      } else {
        // Éjection de la carte révélée vers la suivante
        this.isAnimatingCard = true;
        soundEngine.playClick();
        activeCard.classList.add('ejecting');
        setTimeout(() => {
          this.stackIndex += 1;
          this.renderCardStackStage();
        }, 210);
      }
    });
  }

  /**
   * Vue finale récapitulative (utilisée après la dernière carte, "Tout passer", ou mode Instant).
   */
  skipToSummary(isAuto = false) {
    if (!this.currentPullResult) return;
    if (this.pendingFlipTimeout) {
      clearTimeout(this.pendingFlipTimeout);
      this.pendingFlipTimeout = null;
    }
    const { booster, pulls, totalRefund } = this.currentPullResult;
    this.openingPhase = 'summary';
    this.dom.stageArena.onpointermove = null;

    this.dom.stageTitle.textContent = `${booster.name.toUpperCase()} — BILAN`;
    this.dom.stageSubtitle.textContent = `${pulls.length} ASTRES OBTENUS.`;
    this.dom.btnRevealAll.classList.add('hidden');

    const grid = document.createElement('div');
    grid.className = 'pull-summary-grid';

    pulls.forEach((pull) => {
      const scene = document.createElement('div');
      scene.className = 'pull-card-scene revealed';

      let statusHtml = '';
      if (pull.status === 'new') {
        statusHtml = `<span class="pull-card-status status-new">NOUVEAU</span>`;
      } else if (pull.status === 'levelup') {
        statusHtml = `<span class="pull-card-status status-levelup tabular-nums">NIV.${pull.newLevel}</span>`;
      } else {
        statusHtml = `<span class="pull-card-status status-maxed tabular-nums">MAX</span>`;
      }

      scene.innerHTML = `
        <div class="pull-card-inner">
          <div class="pull-card-face pull-card-front" style="border-color:${pull.rarity.color}; box-shadow: 4px 4px 0 #000;">
            <div class="pull-card-rarity-tag" style="color:${pull.rarity.color}">${pull.rarity.name}</div>
            <div class="pull-card-art-frame" style="border-color:${pull.rarity.color}">
              ${renderCardPixelSvg(pull.card)}
            </div>
            <div class="pull-card-name">${pull.card.name}</div>
            ${statusHtml}
          </div>
        </div>
      `;
      grid.appendChild(scene);
    });

    this.dom.stageArena.innerHTML = '';
    this.dom.stageArena.appendChild(grid);
    this.updatePullSummary(totalRefund, true);

    if (!isAuto) {
      const best = pulls.reduce(
        (acc, p) => (p.rarity.order > acc.order ? p.rarity : acc),
        RARITIES.common
      );
      if (best.order >= RARITIES.legendary.order) {
        soundEngine.playRareArpeggio(best.order);
        triggerScreenJuice(best);
      }
    }
  }

  updatePullSummary(totalRefund, show) {
    if (!show || !this.currentPullResult) {
      this.dom.stageSummary.classList.add('hidden');
      return;
    }
    const newCount = this.currentPullResult.pulls.filter((p) => p.status === 'new').length;
    const lvlCount = this.currentPullResult.pulls.filter((p) => p.status === 'levelup').length;
    const maxCount = this.currentPullResult.pulls.filter((p) => p.status === 'maxed').length;

    const parts = [];
    if (newCount > 0) parts.push(`${newCount} NOUVELLE(S)`);
    if (lvlCount > 0) parts.push(`${lvlCount} AMELIOREE(S)`);
    if (maxCount > 0) parts.push(`${maxCount} MAX (+${formatNumber(totalRefund)} ECLATS)`);

    this.dom.stageSummary.innerHTML = `
      <span>BILAN : <strong>${parts.join(' · ')}</strong></span>
      <span class="muted-meta tabular-nums">PROD : ${formatNumber(this.engine.getTotalEps())} /s</span>
    `;
    this.dom.stageSummary.classList.remove('hidden');
  }

  // --- ONGLET 2 : ALBUM / COLLECTION ---

  renderAlbum() {
    const { state } = this.engine;
    const maxLevel = this.engine.getMaxCardLevel();
    const uniqueCount = this.engine.getUniqueCardCount();
    const discoveredCards = this.engine.getDiscoveredCards();
    const totalDiscovered = discoveredCards.length;
    const globalMult = this.engine.getGlobalMultiplier();

    this.dom.albumCapLabel.textContent = `NIV. ${maxLevel}`;
    this.dom.albumCountText.textContent = `${uniqueCount} / ${totalDiscovered}`;
    this.dom.albumProgressFill.style.width = `${(uniqueCount / Math.max(1, totalDiscovered)) * 100}%`;

    this.dom.albumContainer.innerHTML = '';

    // Barre de filtres par rareté (uniquement les raretés déjà découvertes)
    const filterBar = document.createElement('div');
    filterBar.className = 'album-filters';
    const filterOptions = [
      { id: 'all', label: 'TOUTES', color: '#f8fafc' },
      ...Object.values(RARITIES)
        .filter((r) => this.engine.isRarityDiscovered(r.id))
        .map((r) => ({ id: r.id, label: r.name.toUpperCase(), color: r.color })),
    ];

    for (const opt of filterOptions) {
      const btn = document.createElement('button');
      btn.className = `filter-btn ${this.albumRarityFilter === opt.id ? 'active' : ''}`;
      btn.style.color = this.albumRarityFilter === opt.id ? '#ffffff' : opt.color;
      btn.textContent = opt.label;
      btn.addEventListener('click', () => {
        soundEngine.playClick();
        this.albumRarityFilter = opt.id;
        this.renderAlbum();
      });
      filterBar.appendChild(btn);
    }
    this.dom.albumContainer.appendChild(filterBar);

    for (const booster of this.engine.getDiscoveredBoosters()) {
      const visibleTierCards = CARDS.filter(
        (c) => c.tier === booster.tier && this.engine.isRarityDiscovered(c.rarity)
      );
      const filteredCards =
        this.albumRarityFilter === 'all'
          ? visibleTierCards
          : visibleTierCards.filter((c) => c.rarity === this.albumRarityFilter);

      if (filteredCards.length === 0) continue;

      const ownedInTier = visibleTierCards.filter((c) => (state.cards[c.id] || 0) > 0).length;

      const section = document.createElement('section');
      section.className = 'album-tier-section pixel-box';
      section.innerHTML = `
        <h3 class="album-tier-title">
          <span style="color:${booster.accent}">${booster.name.toUpperCase()}</span>
          <span class="muted-meta tabular-nums">${ownedInTier} / ${visibleTierCards.length}</span>
        </h3>
        <div class="album-grid"></div>
      `;

      const grid = section.querySelector('.album-grid');
      for (const card of filteredCards) {
        const level = state.cards[card.id] || 0;
        const owned = level > 0;
        const rarity = RARITIES[card.rarity];
        const cardEps = owned ? this.engine.getCardProduction(card.id) * globalMult : 0;
        const frameClass =
          owned && rarity.id === 'transcendent'
            ? 'card-transcendent-frame'
            : owned && rarity.id === 'mythic'
            ? 'card-mythic-frame'
            : '';

        const el = document.createElement('div');
        el.className = `album-card ${owned ? '' : 'silhouette'} ${frameClass}`;
        if (owned && !frameClass) {
          el.style.borderColor = rarity.color;
        }

        el.innerHTML = `
          <div class="album-card-head">
            <span style="color:${rarity.color}">${rarity.name}</span>
            <span class="tabular-nums">${owned ? `N.${level}/${maxLevel}` : '???'}</span>
          </div>
          <div class="album-card-body">
            <div class="album-art-box">${renderCardPixelSvg(card)}</div>
            <div>
              <div class="album-card-name">${owned ? card.name : 'ASTRE INCONNU'}</div>
              <div class="album-card-lore">${owned ? card.lore : 'Ouvrez des boosters pour le découvrir.'}</div>
            </div>
          </div>
          <div class="album-card-foot">
            <span class="muted-meta">PROD</span>
            <span class="tabular-nums" style="color:${owned ? 'var(--accent-success)' : 'var(--text-muted)'}">
              ${owned ? `${formatNumber(cardEps)} /s` : '---'}
            </span>
          </div>
        `;
        grid.appendChild(el);
      }

      this.dom.albumContainer.appendChild(section);
    }
  }

  // --- ONGLET 3 : AMÉLIORATIONS ---

  renderUpgrades() {
    const { state } = this.engine;
    const hasAuto = state.upgrades.autoOpener > 0;
    this.dom.autoStatusBar.classList.toggle('hidden', !hasAuto);

    if (hasAuto) {
      this.dom.selectAutoBooster.innerHTML = '';
      for (const booster of BOOSTERS) {
        if (!this.engine.isBoosterUnlocked(booster.id)) continue;
        const opt = document.createElement('option');
        opt.value = booster.id;
        opt.textContent = `${booster.name} (${formatNumber(booster.cost)})`;
        if (state.autoBoosterId === booster.id) opt.selected = true;
        this.dom.selectAutoBooster.appendChild(opt);
      }
      this.dom.btnToggleAuto.textContent = state.autoEnabled ? 'ACTIF' : 'PAUSE';
      const dot = this.dom.autoStatusBar.querySelector('.auto-dot');
      if (dot) dot.classList.toggle('paused', !state.autoEnabled);
    }

    this.dom.upgradesGrid.innerHTML = '';

    for (const upg of Object.values(UPGRADES)) {
      const lvl = state.upgrades[upg.id] || 0;
      const isMax = lvl >= upg.maxLevel;
      const cost = this.engine.getUpgradeCost(upg.id);
      const canBuy = this.engine.canBuyUpgrade(upg.id);

      const card = document.createElement('div');
      card.className = 'upgrade-card pixel-box';
      card.innerHTML = `
        <div>
          <div class="upgrade-top">
            <div class="upgrade-name">${upg.name.toUpperCase()}</div>
            <span class="upgrade-lvl tabular-nums">N.${lvl}/${upg.maxLevel}</span>
          </div>
          <p class="upgrade-desc">${upg.description}</p>
        </div>
        <div class="upgrade-foot">
          <span class="upgrade-effect tabular-nums">${upg.effectLabel(lvl)}</span>
          <button class="btn btn-primary btn-sm tabular-nums" data-buy-upgrade="${upg.id}" ${
            canBuy ? '' : 'disabled'
          }>
            ${isMax ? 'MAX' : `${formatNumber(cost)}`}
          </button>
        </div>
      `;

      const buyBtn = card.querySelector('[data-buy-upgrade]');
      buyBtn.addEventListener('click', () => {
        this.engine.buyUpgrade(upg.id);
      });

      this.dom.upgradesGrid.appendChild(card);
    }
  }

  // --- ONGLET 4 : ASCENSION (PRESTIGE) ---

  renderPrestige() {
    const { state } = this.engine;
    const pendingPP = this.engine.getPendingPrestigePoints();
    const passiveBonus = state.totalPrestigePoints * GAME_CONSTANTS.PRESTIGE_PASSIVE_BONUS_PER_POINT;

    this.dom.prestigeRunShards.textContent = formatNumber(state.runTotalShards);
    this.dom.prestigeNextThreshold.textContent = formatNumber(
      this.engine.getNextPrestigePointThreshold()
    );
    this.dom.prestigeAvailablePp.textContent = formatNumber(state.prestigePoints, 0);
    this.dom.prestigeTotalBonus.textContent = `+${formatPercent(passiveBonus)}`;
    this.dom.prestigePendingBig.textContent = formatNumber(pendingPP, 0);
    this.dom.btnPerformPrestige.disabled = pendingPP < 1;

    this.dom.prestigeTreeContainer.innerHTML = '';

    for (const node of PRESTIGE_TREE) {
      if (!this.engine.isPrestigeNodeVisible(node.id)) continue;
      const purchased = this.engine.hasNode(node.id);
      const reqsMet = node.requires.every((r) => this.engine.hasNode(r));
      const canBuy = this.engine.canBuyPrestigeNode(node.id);

      const reqNames = node.requires
        .map((reqId) => PRESTIGE_TREE.find((n) => n.id === reqId)?.name || reqId)
        .join(', ');

      const card = document.createElement('div');
      card.className = `tree-node ${purchased ? 'purchased' : ''} ${!reqsMet && !purchased ? 'locked' : ''}`;
      card.innerHTML = `
        <div>
          <div class="tree-node-head">
            <div class="tree-node-title">${node.icon} ${node.name}</div>
            <span class="tree-node-badge">${node.badge}</span>
          </div>
          <p class="tree-node-desc">${node.description}</p>
          ${
            !reqsMet && !purchased
              ? `<p class="muted-meta" style="margin:6px 0 0;color:var(--accent-gold)">Requiert : ${reqNames}</p>`
              : ''
          }
        </div>
        <div class="tree-node-foot">
          <span class="muted-meta tabular-nums">${node.cost} PP</span>
          ${
            purchased
              ? `<span style="color:var(--accent-success);font-family:var(--font-title);font-size:9px">✓ ACQUIS</span>`
              : `<button class="btn btn-prestige btn-sm tabular-nums" data-buy-node="${node.id}" ${
                  canBuy ? '' : 'disabled'
                }>DEBLOQUER</button>`
          }
        </div>
      `;

      const buyBtn = card.querySelector('[data-buy-node]');
      if (buyBtn) {
        buyBtn.addEventListener('click', () => {
          this.engine.buyPrestigeNode(node.id);
        });
      }

      this.dom.prestigeTreeContainer.appendChild(card);
    }
  }

  // --- MODALES ---

  openModal(title, bodyHtml, footerButtons = []) {
    this.dom.modalTitle.textContent = title.toUpperCase();
    this.dom.modalBody.innerHTML = bodyHtml;
    this.dom.modalFooter.innerHTML = '';

    for (const btnCfg of footerButtons) {
      const btn = document.createElement('button');
      btn.className = btnCfg.className || 'btn';
      btn.textContent = btnCfg.label.toUpperCase();
      btn.addEventListener('click', () => btnCfg.onClick());
      this.dom.modalFooter.appendChild(btn);
    }

    this.dom.modalBackdrop.classList.remove('hidden');
  }

  closeModal() {
    this.dom.modalBackdrop.classList.add('hidden');
  }

  showOfflineModal(report) {
    this.openModal(
      'Bon retour parmi les étoiles',
      `<p>Absence : <strong>${formatDuration(report.elapsedSeconds)}</strong></p>
       <p>Gains hors-ligne (75 %, max 8h) :</p>
       <p style="font-size:18px;color:var(--accent-primary)" class="tabular-nums">
         +${formatNumber(report.gainedShards)} ECLATS
       </p>`,
      [{ label: 'Récolter', className: 'btn btn-primary', onClick: () => this.closeModal() }]
    );
  }

  showDiscoveryModal(booster, rule) {
    soundEngine.playDiscovery();
    triggerScreenJuice({ shake: true, flash: 'prism' });
    this.openModal(
      'NOUVEAU PALIER DECOUVERT !',
      `<div class="discovery-modal-hero pixel-inset">
         <div class="discovery-modal-sprite">${renderBoosterSvg(booster, false)}</div>
         <div>
           <p style="margin:0 0 6px;font-family:var(--font-title);font-size:11px;color:${booster.accent}">
             ${booster.name.toUpperCase()}
           </p>
           <p style="margin:0;font-size:11px;color:#fde047">${rule.title}</p>
         </div>
       </div>
       <p>${rule.message}</p>`,
      [
        {
          label: 'Explorer !',
          className: 'btn btn-prestige',
          onClick: () => this.closeModal(),
        },
      ]
    );
    const hero = this.dom.modalBody.querySelector('.discovery-modal-sprite');
    if (hero) {
      setTimeout(() => spawnParticlesFromElement(hero, booster.accent, 36), 60);
    }
  }

  confirmPrestige() {
    const pending = this.engine.getPendingPrestigePoints();
    if (pending < 1) return;
    this.openModal(
      'Confirmer Ascension',
      `<p>Réinitialise Éclats, cartes et améliorations pour obtenir :</p>
       <p style="font-size:20px;color:var(--accent-gold)" class="tabular-nums">+${formatNumber(
         pending,
         0
       )} PP</p>
       <p class="muted-meta">L'Arbre de Prestige et le bonus passif sont conservés.</p>`,
      [
        { label: 'Annuler', className: 'btn', onClick: () => this.closeModal() },
        {
          label: 'Ascension',
          className: 'btn btn-prestige',
          onClick: () => {
            this.engine.performPrestige();
            this.closeModal();
            this.switchTab('prestige');
          },
        },
      ]
    );
  }

  showExportModal() {
    const json = this.engine.exportSaveJson();
    this.openModal(
      'Exporter Sauvegarde',
      `<p class="muted-meta">Copiez ce JSON :</p>
       <textarea id="export-textarea" readonly>${json}</textarea>`,
      [
        {
          label: 'Copier',
          className: 'btn btn-primary',
          onClick: () => {
            const ta = document.getElementById('export-textarea');
            if (ta) {
              ta.select();
              navigator.clipboard?.writeText(ta.value);
            }
          },
        },
        { label: 'Fermer', className: 'btn', onClick: () => this.closeModal() },
      ]
    );
  }

  showImportModal() {
    this.openModal(
      'Importer Sauvegarde',
      `<p class="muted-meta">Collez votre JSON :</p>
       <textarea id="import-textarea" placeholder='{"version": 1, ...}'></textarea>
       <p id="import-error" class="muted-meta" style="color:var(--accent-danger)"></p>`,
      [
        { label: 'Annuler', className: 'btn', onClick: () => this.closeModal() },
        {
          label: 'Importer',
          className: 'btn btn-primary',
          onClick: () => {
            const ta = document.getElementById('import-textarea');
            const err = document.getElementById('import-error');
            try {
              this.engine.importSaveJson(ta.value);
              this.closeModal();
            } catch (e) {
              if (err) err.textContent = 'JSON invalide : ' + e.message;
            }
          },
        },
      ]
    );
  }

  confirmHardReset() {
    this.openModal(
      'Réinitialisation Totale',
      `<p>Effacer <strong>toute votre progression</strong> (Points de Prestige inclus) ?</p>`,
      [
        { label: 'Annuler', className: 'btn', onClick: () => this.closeModal() },
        {
          label: 'Tout effacer',
          className: 'btn btn-primary',
          onClick: () => {
            this.engine.hardReset();
            this.closeModal();
            this.switchTab('shop');
          },
        },
      ]
    );
  }
}
