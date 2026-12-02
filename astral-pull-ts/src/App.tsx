import { useEffect, useState } from 'react';
import { GameProvider, useGameStore } from './store/gameState';
import { HeaderHud, formatNumber, type ActiveTab } from './components/ui/HeaderHud';
import { BoosterShop } from './components/ui/BoosterShop';
import { UpgradesPanel } from './components/ui/UpgradesPanel';
import { PrestigeTree } from './components/ui/PrestigeTree';
import { AutomationPanel } from './components/ui/AutomationPanel';
import { SettingsModal } from './components/ui/SettingsModal';
import { CardAlbum } from './components/album/CardAlbum';
import { PackOpeningStage, type PendingPackRequest } from './components/pack/PackOpeningStage';
import { BOOSTER_CONFIGS } from './config/balance';
import { getEffectiveBoosterCost } from './engine/economyEngine';
import type { BoosterTierId } from './types/game';
import {
  isMuted as isSoundMuted,
  setMuted as setSoundMuted,
  subscribeMuteChange,
} from './audio/soundEngine';

function PackResultModal({
  pendingPack,
  onClose,
  onReopen,
}: {
  pendingPack: PendingPackRequest;
  onClose: () => void;
  onReopen: () => void;
}) {
  const { state } = useGameStore();
  const [isPurchased, setIsPurchased] = useState(false);
  const [prevSessionId, setPrevSessionId] = useState(pendingPack.sessionId);
  if (pendingPack.sessionId !== prevSessionId) {
    setPrevSessionId(pendingPack.sessionId);
    setIsPurchased(false);
  }

  const cfg = BOOSTER_CONFIGS[pendingPack.boosterId];
  const unitCost = getEffectiveBoosterCost(state, cfg.costShards);
  const totalCost = unitCost * pendingPack.pullQty;
  const canAffordAgain = state.shards >= totalCost;

  return (
    <div className="pixel-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="pixel-box pixel-modal"
        style={{ maxWidth: 820, display: 'flex', flexDirection: 'column', gap: 16 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ fontSize: 13, color: cfg.accentColor }}>
            OUVERTURE — {cfg.name.toUpperCase()} {pendingPack.pullQty > 1 ? `(×${pendingPack.pullQty})` : ''}
          </h2>
          <div style={{ display: 'flex', gap: 8 }}>
            {isPurchased && (
              <button
                type="button"
                className={`pixel-btn pixel-btn-sm ${canAffordAgain ? 'pixel-btn-gold' : ''}`}
                disabled={!canAffordAgain}
                onClick={onReopen}
              >
                ↻ Rouvrir {pendingPack.pullQty > 1 ? `×${pendingPack.pullQty}` : ''} (◆ {formatNumber(totalCost)})
              </button>
            )}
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
          initialBoosterId={pendingPack.boosterId}
          pendingPack={pendingPack}
          onPackPurchased={() => setIsPurchased(true)}
        />
      </div>
    </div>
  );
}

function AppContent() {
  const { state } = useGameStore();
  const [activeTab, setActiveTab] = useState<ActiveTab>('shop');
  const [pendingPack, setPendingPack] = useState<PendingPackRequest | null>(null);
  const [sessionCounter, setSessionCounter] = useState<number>(1);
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

  const startPackSession = (boosterId: BoosterTierId, pullQty: number) => {
    const nextId = sessionCounter + 1;
    setSessionCounter(nextId);
    setPendingPack({ boosterId, pullQty, sessionId: nextId });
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
        else if (pendingPack) setPendingPack(null);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settingsOpen, pendingPack]);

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
              onStartOpen={startPackSession}
              onPrestiged={() => setActiveTab('prestige')}
            />
          )}
          {effectiveTab === 'upgrades' && <UpgradesPanel />}
          {effectiveTab === 'album' && <CardAlbum />}
          {effectiveTab === 'prestige' && hasPrestiged && <PrestigeTree />}
          {effectiveTab === 'automation' && <AutomationPanel />}
        </div>

        {pendingPack && (
          <PackResultModal
            pendingPack={pendingPack}
            onClose={() => setPendingPack(null)}
            onReopen={() => startPackSession(pendingPack.boosterId, pendingPack.pullQty)}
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
