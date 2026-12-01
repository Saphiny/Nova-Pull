import { useEffect, useState } from 'react';
import { GameProvider, useGameStore } from './store/gameState';
import { HeaderHud, formatNumber, type ActiveTab } from './components/ui/HeaderHud';
import { BoosterShop } from './components/ui/BoosterShop';
import { PrestigeTree } from './components/ui/PrestigeTree';
import { AutomationPanel } from './components/ui/AutomationPanel';
import { SettingsModal } from './components/ui/SettingsModal';
import { CardAlbum } from './components/album/CardAlbum';
import { PackOpeningStage } from './components/pack/PackOpeningStage';
import { BOOSTER_CONFIGS } from './config/balance';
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
  const canAffordAgain = state.shards >= cfg.costShards;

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
              ↻ Rouvrir (◆ {formatNumber(cfg.costShards)})
            </button>
            <button
              type="button"
              className="pixel-btn pixel-btn-sm pixel-btn-primary"
              onClick={onClose}
            >
              ✕ Fermer [Échap]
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

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('shop');
  const [activePackResult, setActivePackResult] = useState<PackOpenResult | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [muted, setMutedState] = useState<boolean>(() => isSoundMuted());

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
        return;
      }

      if (settingsOpen || activePackResult) return;

      if (e.key === '1') setActiveTab('shop');
      else if (e.key === '2') setActiveTab('album');
      else if (e.key === '3') setActiveTab('prestige');
      else if (e.key === '4') setActiveTab('automation');
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settingsOpen, activePackResult]);

  return (
    <GameProvider>
      <div className="pixel-starfield" aria-hidden="true" />
      <main className="app-shell">
        <HeaderHud
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onOpenSettings={() => setSettingsOpen(true)}
          muted={muted}
          onToggleMute={handleToggleMute}
        />

        <div className="app-main-content">
          {activeTab === 'shop' && (
            <BoosterShop onPackOpened={(result) => setActivePackResult(result)} />
          )}
          {activeTab === 'album' && <CardAlbum />}
          {activeTab === 'prestige' && <PrestigeTree />}
          {activeTab === 'automation' && <AutomationPanel />}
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
    </GameProvider>
  );
}

export default App;
