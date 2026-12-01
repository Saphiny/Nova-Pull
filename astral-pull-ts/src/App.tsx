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
import { RARITY_METADATA, type PackOpenResult } from './types/game';

const MUTE_STORAGE_KEY = 'astral_pull_ui_muted';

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
        style={{ maxWidth: 760, display: 'flex', flexDirection: 'column', gap: 16 }}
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

        <PackOpeningStage />

        <div className="pixel-inset" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
            <span style={{ color: 'var(--px-text-secondary)' }}>
              Cartes tirées ({result.drawnCards.length})
            </span>
            {result.totalShardsEarned > 0 && (
              <span style={{ color: 'var(--px-accent-gold)', fontWeight: 700 }}>
                +{formatNumber(result.totalShardsEarned)} ◆ (doublons)
              </span>
            )}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {result.drawnCards.map((drawn, idx) => {
              const meta = RARITY_METADATA[drawn.definition.rarity];
              return (
                <div
                  key={`${drawn.definition.id}-${idx}`}
                  className="pixel-box-alt"
                  style={{ padding: '6px 10px', fontSize: 11, borderColor: meta.color }}
                >
                  <span style={{ color: meta.color, fontWeight: 700 }}>
                    [{meta.label}]
                  </span>{' '}
                  <span>{drawn.definition.name}</span>
                  {drawn.isNew && (
                    <span style={{ color: 'var(--px-accent-gold)', marginLeft: 6 }}>NEW!</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('shop');
  const [activePackResult, setActivePackResult] = useState<PackOpenResult | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [muted, setMuted] = useState<boolean>(() => {
    try {
      return localStorage.getItem(MUTE_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  const handleToggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(MUTE_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Ignorer si localStorage indisponible
      }
      return next;
    });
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

        {activeTab === 'shop' && (
          <BoosterShop onPackOpened={(result) => setActivePackResult(result)} />
        )}
        {activeTab === 'album' && <CardAlbum />}
        {activeTab === 'prestige' && <PrestigeTree />}
        {activeTab === 'automation' && <AutomationPanel />}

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
