import { BOOSTER_CONFIGS, ECONOMY_CONSTANTS, UPGRADE_NODES } from '../../config/balance';
import { isBoosterVisible } from '../../engine/boosterEngine';
import { getUpgradeCost, isUpgradeVisible } from '../../engine/economyEngine';
import { useGameStore } from '../../store/gameState';

export type ActiveTab = 'shop' | 'upgrades' | 'album' | 'prestige' | 'automation';

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return 'MAX';
  const abs = Math.abs(value);
  if (abs < 1000) {
    return Number.isInteger(value) ? String(value) : value.toFixed(1);
  }
  const suffixes = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
  const tier = Math.floor(Math.log10(abs) / 3);
  if (tier < suffixes.length) {
    const scaled = value / Math.pow(10, tier * 3);
    return `${scaled >= 100 ? scaled.toFixed(0) : scaled >= 10 ? scaled.toFixed(1) : scaled.toFixed(2)}${suffixes[tier]}`;
  }
  return value.toExponential(2);
}

interface HeaderHudProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenSettings: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

const TABS: { id: ActiveTab; label: string }[] = [
  { id: 'shop', label: 'Boutique' },
  { id: 'upgrades', label: 'Amélio.' },
  { id: 'album', label: 'Album' },
  { id: 'prestige', label: 'Prestige' },
  { id: 'automation', label: 'Auto' },
];

export function HeaderHud({
  activeTab,
  onSelectTab,
  onOpenSettings,
  muted,
  onToggleMute,
}: HeaderHudProps) {
  const { state, shardsPerSecond, pendingAscensionPoints } = useGameStore();

  const threshold = ECONOMY_CONSTANTS.ASCENSION_THRESHOLD_SHARDS;
  const ascensionPct = Math.min(100, Math.round((state.runShards / threshold) * 100));
  const hasPrestiged = state.prestige.ascensionCount > 0;

  const hasAffordableBooster = Object.values(BOOSTER_CONFIGS).some(
    (cfg) => isBoosterVisible(state, cfg.id) && state.shards >= cfg.costShards
  );

  const hasAffordableShardUpgrade = UPGRADE_NODES.some((node) => {
    if (node.currency !== 'shards' || !isUpgradeVisible(state, node)) return false;
    const lvl = state.upgrades[node.id] ?? 0;
    if (lvl >= node.maxLevel) return false;
    const reqsOk = node.requires.every((r) => (state.upgrades[r] ?? 0) > 0);
    if (!reqsOk) return false;
    return state.shards >= getUpgradeCost(node.id, lvl);
  });

  const hasAffordablePrestigeUpgrade = UPGRADE_NODES.some((node) => {
    if (node.currency !== 'ascensionPoints' || !isUpgradeVisible(state, node)) return false;
    const lvl = state.upgrades[node.id] ?? 0;
    if (lvl >= node.maxLevel) return false;
    const reqsOk = node.requires.every((r) => (state.upgrades[r] ?? 0) > 0);
    if (!reqsOk) return false;
    return state.prestige.ascensionPoints >= getUpgradeCost(node.id, lvl);
  });

  const visibleTabs = TABS.filter((tab) => tab.id !== 'prestige' || hasPrestiged);

  const showPrestigeHud = hasPrestiged || pendingAscensionPoints >= 1;

  return (
    <header className="pixel-box hud-header" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Ligne supérieure : Titre + Audio + Paramètres */}
      <div className="hud-top-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <svg
            width="28"
            height="28"
            viewBox="0 0 16 16"
            className="pixelated hud-logo"
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            <rect width="16" height="16" fill="#0b111b" />
            <rect x="7" y="1" width="2" height="14" fill="#fbbf24" />
            <rect x="1" y="7" width="14" height="2" fill="#fbbf24" />
            <rect x="5" y="5" width="6" height="6" fill="#fef08a" />
            <rect x="7" y="7" width="2" height="2" fill="#ffffff" />
          </svg>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <h1 className="hud-title" style={{ fontSize: 16, color: 'var(--px-accent-gold)' }}>ASTRAL PULL</h1>
              {(state.cosmicAscensionCount ?? 0) > 0 && (
                <span className="pixel-badge" style={{ color: '#e879f9', fontSize: 9 }}>
                  ✦ Cosmique {state.cosmicAscensionCount}
                </span>
              )}
            </div>
            <div className="hud-subtitle" style={{ fontSize: 11, color: 'var(--px-text-secondary)' }}>
              Collectionneur de Boosters Cosmiques
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <button
            type="button"
            className={`pixel-btn pixel-btn-sm ${muted ? '' : 'pixel-btn-primary'}`}
            onClick={onToggleMute}
            title={muted ? 'Activer le son' : 'Couper le son'}
            aria-label={muted ? 'Activer le son' : 'Couper le son'}
          >
            <svg width="14" height="14" viewBox="0 0 8 8" className="pixelated" shapeRendering="crispEdges">
              <rect x="1" y="3" width="2" height="2" fill="currentColor" />
              <rect x="3" y="2" width="1" height="4" fill="currentColor" />
              <rect x="4" y="1" width="1" height="6" fill="currentColor" />
              {muted ? (
                <>
                  <rect x="6" y="2" width="1" height="1" fill="#f43f5e" />
                  <rect x="7" y="3" width="1" height="2" fill="#f43f5e" />
                  <rect x="6" y="5" width="1" height="1" fill="#f43f5e" />
                </>
              ) : (
                <>
                  <rect x="6" y="2" width="1" height="4" fill="#4ade80" />
                  <rect x="7" y="1" width="1" height="6" fill="#4ade80" />
                </>
              )}
            </svg>
            {muted ? 'Muet' : 'Son'}
          </button>

          <button type="button" className="pixel-btn pixel-btn-sm" onClick={onOpenSettings}>
            ⚙ <span className="hud-settings-label">Paramètres</span>
          </button>
        </div>
      </div>

      {/* Compteurs permanents */}
      <div
        className="hud-stats-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 10,
        }}
      >
        <div className="pixel-inset hud-stat-card" style={{ padding: '8px 12px' }}>
          <div className="hud-stat-label" style={{ fontSize: 10, color: 'var(--px-text-secondary)', textTransform: 'uppercase' }}>
            Éclats Stellaires
          </div>
          <div className="hud-stat-value" style={{ fontSize: 18, fontWeight: 700, color: 'var(--px-accent-primary)' }}>
            ◆ {formatNumber(state.shards)}
          </div>
        </div>

        <div className="pixel-inset hud-stat-card" style={{ padding: '8px 12px' }}>
          <div className="hud-stat-label" style={{ fontSize: 10, color: 'var(--px-text-secondary)', textTransform: 'uppercase' }}>
            Production / sec
          </div>
          <div className="hud-stat-value" style={{ fontSize: 18, fontWeight: 700, color: 'var(--px-accent-green)' }}>
            +{formatNumber(shardsPerSecond)}/s
          </div>
        </div>

        {showPrestigeHud && (
          <>
            <div className="pixel-inset hud-stat-card" style={{ padding: '8px 12px' }}>
              <div className="hud-stat-label" style={{ fontSize: 10, color: 'var(--px-text-secondary)', textTransform: 'uppercase' }}>
                Ascensions
              </div>
              <div className="hud-stat-value" style={{ fontSize: 18, fontWeight: 700, color: 'var(--px-accent-purple)' }}>
                ★ {state.prestige.ascensionCount}
                <span style={{ fontSize: 11, color: 'var(--px-text-secondary)', marginLeft: 4 }}>
                  (×{state.prestige.globalMultiplier.toFixed(2)})
                </span>
              </div>
            </div>

            <div className="pixel-inset hud-stat-card" style={{ padding: '8px 12px' }}>
              <div className="hud-stat-label" style={{ fontSize: 10, color: 'var(--px-text-secondary)', textTransform: 'uppercase' }}>
                Points de Prestige
              </div>
              <div className="hud-stat-value" style={{ fontSize: 18, fontWeight: 700, color: 'var(--px-accent-gold)' }}>
                ✦ {formatNumber(state.prestige.ascensionPoints)}
                {pendingAscensionPoints > 0 && (
                  <span style={{ fontSize: 11, color: 'var(--px-accent-green)', marginLeft: 4 }}>
                    (+{formatNumber(pendingAscensionPoints)})
                  </span>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Jauge permanente de progression vers l'Ascension (masquée jusqu'au déblocage du Prestige) */}
      {showPrestigeHud && (
        <div className="hud-ascension-bar" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--px-text-secondary)' }}>
            <span>ASCENSION ({formatNumber(state.runShards)} / {formatNumber(threshold)} ◆)</span>
            <span style={{ color: pendingAscensionPoints > 0 ? 'var(--px-accent-gold)' : 'var(--px-text-muted)' }}>
              {pendingAscensionPoints > 0 ? `+${formatNumber(pendingAscensionPoints)} PP prêts !` : `${ascensionPct}%`}
            </span>
          </div>
          <div className="pixel-progress-track pixel-progress-track-sm">
            <div
              className="pixel-progress-fill"
              style={{
                width: `${ascensionPct}%`,
                backgroundColor: pendingAscensionPoints > 0 ? 'var(--px-accent-gold)' : 'var(--px-accent-purple)',
              }}
            />
          </div>
        </div>
      )}

      {/* Onglets de navigation */}
      <nav className="pixel-tabs" aria-label="Navigation principale">
        {visibleTabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              className={`pixel-tab ${isActive ? 'pixel-tab-active' : ''}`}
              onClick={() => onSelectTab(tab.id)}
            >
              {tab.label}
              {tab.id === 'shop' && hasAffordableBooster && (
                <span style={{ marginLeft: 5, color: '#4ade80' }}>◆</span>
              )}
              {tab.id === 'upgrades' && hasAffordableShardUpgrade && (
                <span style={{ marginLeft: 5, color: '#38bdf8' }}>!</span>
              )}
              {tab.id === 'prestige' && (pendingAscensionPoints > 0 || hasAffordablePrestigeUpgrade) && (
                <span style={{ marginLeft: 5, color: '#fef08a' }}>!</span>
              )}
              {tab.id === 'automation' && state.automationSettings.enabled && (
                <span style={{ marginLeft: 5, color: '#4ade80' }}>●</span>
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
