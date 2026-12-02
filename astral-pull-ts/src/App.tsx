import { useEffect, useState } from 'react';
import { GameProvider, useGameStore } from './store/gameState';
import { HeaderHud, formatNumber, type ActiveTab } from './components/ui/HeaderHud';
import { BoosterShop } from './components/ui/BoosterShop';
import { UpgradesPanel } from './components/ui/UpgradesPanel';
import { PrestigeTree } from './components/ui/PrestigeTree';
import { AutomationPanel } from './components/ui/AutomationPanel';
import { SettingsModal } from './components/ui/SettingsModal';
import { CardAlbum } from './components/album/CardAlbum';
import { PackOpeningStage } from './components/pack/PackOpeningStage';
import { BOOSTER_CONFIGS } from './config/balance';
import { getEffectiveBoosterCost } from './engine/economyEngine';
import type { PackOpenResult } from './types/game';
import {
  isMuted as isSoundMuted,
  setMuted as setSoundMuted,
  subscribeMuteChange,
} from './audio/soundEngine';

function PackResultModal({
  result,
  onClose,
  onReopen,
}: {
  result: PackOpenResult;
  onClose: () => void;
  onReopen: (next: PackOpenResult) => void;
}) {
  const { state, actions } = useGameStore();
  const cfg = BOOSTER_CONFIGS[result.boosterId];
  const unitCost = getEffectiveBoosterCost(state, cfg.costShards);
  const canAffordAgain = state.shards >= unitCost;

  const handleReopen = () => {
    const next = actions.buyAndOpenBooster(result.boosterId, false);
    if (next) {
      onReopen(next);
    }
  };

  return (
    <div className="pixel-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="pixel-box pixel-modal"
        style={{ maxWidth: 820, display: 'flex', flexDirection: 'column', gap: 16 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ fontSize: 13, color: cfg.accentColor }}>
            OUVERTURE — {cfg.name.toUpperCase()}
          </h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className={`pixel-btn pixel-btn-sm ${canAffordAgain ? 'pixel-btn-gold' : ''}`}
              disabled={!canAffordAgain}
              onClick={handleReopen}
            >
              ↻ Rouvrir (◆ {formatNumber(unitCost)})
            </button>
            <button
              type="button"
              className="pixel-btn pixel-btn-sm pixel-btn-primary"
              onClick={onClose}
            >
              ✕ Fermer
            </button>
          </div>
        </div>

        <PackOpeningStage
          initialBoosterId={result.boosterId}
          externalPackResult={result}
        />
      </div>
    </div>
  );
}

function AppContent() {
  const { state } = useGameStore();
  const [activeTab, setActiveTab] = useState<ActiveTab>('shop');
  const [activePackResult, setActivePackResult] = useState<PackOpenResult | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [muted, setMutedState] = useState<boolean>(() => isSoundMuted());

  const hasPrestiged = state.prestige.ascensionCount > 0;
  const effectiveTab: ActiveTab = activeTab === 'prestige' && !hasPrestiged ? 'shop' : activeTab;

  useEffect(() => {
    return subscribeMuteChange(setMutedState);
  }, []);

  const handleToggleMute = () => {
    const next = !muted;
    setMutedState(next);
    setSoundMuted(next);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if (e.key === 'Escape') {
        if (settingsOpen) setSettingsOpen(false);
        else if (activePackResult) setActivePackResult(null);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settingsOpen, activePackResult]);

  return (
    <>
      <div className="pixel-starfield" aria-hidden="true" />
      <main className="app-shell">
        <HeaderHud
          activeTab={effectiveTab}
          onSelectTab={setActiveTab}
          onOpenSettings={() => setSettingsOpen(true)}
          muted={muted}
          onToggleMute={handleToggleMute}
        />

        <div className="app-main-content">
          {effectiveTab === 'shop' && (
            <BoosterShop
              onPackOpened={(result) => setActivePackResult(result)}
              onPrestiged={() => setActiveTab('prestige')}
            />
          )}
          {effectiveTab === 'upgrades' && <UpgradesPanel />}
          {effectiveTab === 'album' && <CardAlbum />}
          {effectiveTab === 'prestige' && hasPrestiged && <PrestigeTree />}
          {effectiveTab === 'automation' && <AutomationPanel />}
        </div>

        {activePackResult && (
          <PackResultModal
            result={activePackResult}
            onClose={() => setActivePackResult(null)}
            onReopen={(next) => setActivePackResult(next)}
          />
        )}

        {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
      </main>
    </>
  );
}

export function App() {
  return (
    <GameProvider>
      <AppContent />
    </GameProvider>
  );
}

export default App;
