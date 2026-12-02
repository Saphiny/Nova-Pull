import { useEffect, useState } from 'react';
import { GameProvider, useGameStore } from './store/gameState';
import { HeaderHud, type ActiveTab } from './components/ui/HeaderHud';
import { BoosterShop } from './components/ui/BoosterShop';
import { UpgradesPanel } from './components/ui/UpgradesPanel';
import { PrestigeTree } from './components/ui/PrestigeTree';
import { AutomationPanel } from './components/ui/AutomationPanel';
import { SettingsModal } from './components/ui/SettingsModal';
import { AchievementsModal } from './components/ui/AchievementsModal';
import { DailyModal } from './components/ui/DailyModal';
import { WelcomeBackModal } from './components/ui/WelcomeBackModal';
import { ShootingStar } from './components/ui/ShootingStar';
import { CardAlbum } from './components/album/CardAlbum';
import { PackOpeningStage, type PendingPackRequest } from './components/pack/PackOpeningStage';
import { BOOSTER_CONFIGS } from './config/balance';
import type { BoosterTierId } from './types/game';

function PackResultModal({
  pendingPack,
  onClose,
}: {
  pendingPack: PendingPackRequest;
  onClose: () => void;
}) {
  const cfg = BOOSTER_CONFIGS[pendingPack.boosterId];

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
          <button
            type="button"
            className="pixel-btn pixel-btn-sm pixel-btn-primary"
            onClick={onClose}
          >
            ✕ Fermer
          </button>
        </div>

        <PackOpeningStage
          initialBoosterId={pendingPack.boosterId}
          pendingPack={pendingPack}
        />
      </div>
    </div>
  );
}

function AppContent() {
  const { state, toasts, dismissToast } = useGameStore();
  const [activeTab, setActiveTab] = useState<ActiveTab>('shop');
  const [pendingPack, setPendingPack] = useState<PendingPackRequest | null>(null);
  const [sessionCounter, setSessionCounter] = useState<number>(1);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [dailyOpen, setDailyOpen] = useState(false);

  const hasPrestiged = state.prestige.ascensionCount > 0;
  const hasAuto = state.automationSettings.unlocked || (state.upgrades['auto_opener'] ?? 0) > 0;
  const effectiveTab: ActiveTab =
    (activeTab === 'prestige' && !hasPrestiged) || (activeTab === 'automation' && !hasAuto)
      ? 'shop'
      : activeTab;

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
        if (dailyOpen) setDailyOpen(false);
        else if (achievementsOpen) setAchievementsOpen(false);
        else if (settingsOpen) setSettingsOpen(false);
        else if (pendingPack) setPendingPack(null);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dailyOpen, achievementsOpen, settingsOpen, pendingPack]);

  return (
    <>
      <div className="pixel-starfield" aria-hidden="true" />
      <ShootingStar />
      <main className="app-shell">
        <HeaderHud
          activeTab={effectiveTab}
          onSelectTab={setActiveTab}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenAchievements={() => setAchievementsOpen(true)}
          onOpenDaily={() => setDailyOpen(true)}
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
          {effectiveTab === 'automation' && hasAuto && <AutomationPanel />}
        </div>

        {pendingPack && (
          <PackResultModal
            pendingPack={pendingPack}
            onClose={() => setPendingPack(null)}
          />
        )}

        {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
        {achievementsOpen && <AchievementsModal onClose={() => setAchievementsOpen(false)} />}
        {dailyOpen && <DailyModal onClose={() => setDailyOpen(false)} />}
        <WelcomeBackModal />
      </main>

      {toasts.length > 0 && (
        <div className="toast-stack" aria-live="polite">
          {toasts.map((t) => (
            <button
              key={t.id}
              type="button"
              className="pixel-box toast-card px-badge-pop"
              style={{ borderColor: t.color ?? 'var(--px-accent-gold)' }}
              onClick={() => dismissToast(t.id)}
            >
              <div style={{ fontSize: 11, fontWeight: 700, color: t.color ?? 'var(--px-accent-gold)' }}>
                {t.title}
              </div>
              {t.subtitle && (
                <div style={{ fontSize: 10, color: 'var(--px-text-secondary)', marginTop: 2 }}>
                  {t.subtitle}
                </div>
              )}
            </button>
          ))}
        </div>
      )}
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
