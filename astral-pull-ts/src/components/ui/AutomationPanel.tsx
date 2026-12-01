import { useState } from 'react';
import { BOOSTER_CONFIGS } from '../../config/balance';
import { isBoosterVisible } from '../../engine/boosterEngine';
import { calculateAutoIntervalMs } from '../../engine/economyEngine';
import { isMuteDuringFastAuto, setMuteDuringFastAuto } from '../../audio/soundEngine';
import { useGameStore } from '../../store/gameState';
import type { BoosterTierId } from '../../types/game';
import { formatNumber } from './HeaderHud';

export function AutomationPanel() {
  const { state, actions, setAutomationTarget, setAutomationInstantMode } = useGameStore();
  const autoLevel = state.upgrades['auto_opener'] ?? 0;
  const isUnlocked = state.automationSettings.unlocked || autoLevel > 0;
  const [muteFastAuto, setMuteFastAuto] = useState<boolean>(() => isMuteDuringFastAuto());

  const visibleBoosters = Object.values(BOOSTER_CONFIGS)
    .filter((cfg) => isBoosterVisible(state, cfg.id))
    .sort((a, b) => a.tierIndex - b.tierIndex);

  const selectedValue: BoosterTierId | 'auto' = state.automationSettings.autoTargetBest
    ? 'auto'
    : state.automationSettings.targetBoosterId;
  const fastMode = state.automationSettings.instantMode;

  const effectiveIntervalMs =
    autoLevel > 0
      ? calculateAutoIntervalMs(autoLevel)
      : state.automationSettings.intervalMs;

  const targetCfg =
    selectedValue === 'auto'
      ? visibleBoosters[visibleBoosters.length - 1]
      : (BOOSTER_CONFIGS[selectedValue] ?? visibleBoosters[0]);

  const handleToggleMuteFastAuto = () => {
    const next = !muteFastAuto;
    setMuteFastAuto(next);
    setMuteDuringFastAuto(next);
  };

  return (
    <section className="pixel-box" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <h2 style={{ fontSize: 14, color: 'var(--px-accent-purple)' }}>AUTOMATISATION</h2>
        <span
          className="pixel-badge"
          style={{
            color: !isUnlocked
              ? 'var(--px-text-muted)'
              : state.automationSettings.enabled
                ? 'var(--px-accent-green)'
                : 'var(--px-accent-red)',
          }}
        >
          {!isUnlocked ? 'VERROUILLÉ' : state.automationSettings.enabled ? 'ACTIF' : 'EN PAUSE'}
        </span>
      </div>

      {!isUnlocked && (
        <div className="pixel-inset" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 12, color: 'var(--px-accent-gold)', fontWeight: 700 }}>
            Module d’Auto-Ouverture non débloqué
          </div>
          <p style={{ margin: 0, fontSize: 12, color: 'var(--px-text-secondary)' }}>
            Achetez au moins le niveau 1 de l’amélioration <strong>Ouverture Automatique</strong> dans l’onglet Prestige / Améliorations pour activer l’ouverture automatique de boosters.
          </p>
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: 14,
          opacity: isUnlocked ? 1 : 0.6,
        }}
      >
        {/* État & Interrupteur */}
        <div className="pixel-box-alt" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--px-text-primary)' }}>
            CONTRÔLE PRINCIPAL
          </div>
          <div className="pixel-inset" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
              <span style={{ color: 'var(--px-text-secondary)' }}>Intervalle actuel</span>
              <span style={{ color: 'var(--px-accent-primary)', fontWeight: 700 }}>
                {(effectiveIntervalMs / 1000).toFixed(1)} s
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
              <span style={{ color: 'var(--px-text-secondary)' }}>Niveau Ouverture Auto</span>
              <span>{autoLevel} / 10</span>
            </div>
          </div>

          <button
            type="button"
            className={`pixel-btn ${state.automationSettings.enabled ? 'pixel-btn-danger' : 'pixel-btn-green'}`}
            disabled={!isUnlocked}
            onClick={() => actions.toggleAutomation()}
          >
            {state.automationSettings.enabled ? 'Désactiver l’Auto-Ouverture' : 'Activer l’Auto-Ouverture'}
          </button>
        </div>

        {/* Sélecteur de palier cible & Mode rapide */}
        <div className="pixel-box-alt" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--px-text-primary)' }}>
            PARAMÈTRES DE TIRAGE
          </div>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
            <span style={{ color: 'var(--px-text-secondary)' }}>Palier cible :</span>
            <select
              className="pixel-select"
              disabled={!isUnlocked}
              value={selectedValue}
              onChange={(e) => setAutomationTarget(e.target.value as BoosterTierId | 'auto')}
            >
              <option value="auto">Meilleur palier achetable (Auto)</option>
              {visibleBoosters.map((cfg) => (
                <option key={cfg.id} value={cfg.id}>
                  {cfg.name} (◆ {formatNumber(cfg.costShards)})
                </option>
              ))}
            </select>
          </label>

          {targetCfg && (
            <div style={{ fontSize: 11, color: 'var(--px-text-secondary)' }}>
              {selectedValue === 'auto' ? 'Cible max actuelle' : 'Coût par cycle'} :{' '}
              <strong style={{ color: 'var(--px-accent-gold)' }}>◆ {formatNumber(targetCfg.costShards)}</strong> ({targetCfg.cardCount} cartes)
            </div>
          )}

          <div
            className="pixel-inset"
            style={{
              padding: 10,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <div>
              <div style={{ fontSize: 12, fontWeight: 700 }}>Mode Rapide (Instantané)</div>
              <div style={{ fontSize: 11, color: 'var(--px-text-secondary)' }}>
                Ignore l’animation d’ouverture en mode auto.
              </div>
            </div>
            <button
              type="button"
              className={`pixel-btn pixel-btn-sm ${fastMode ? 'pixel-btn-primary' : ''}`}
              disabled={!isUnlocked}
              onClick={() => setAutomationInstantMode(!fastMode)}
            >
              {fastMode ? 'ON' : 'OFF'}
            </button>
          </div>

          <div
            className="pixel-inset"
            style={{
              padding: 10,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <div>
              <div style={{ fontSize: 12, fontWeight: 700 }}>Silence en Auto-Ouverture Rapide</div>
              <div style={{ fontSize: 11, color: 'var(--px-text-secondary)' }}>
                Coupe automatiquement les bruitages pendant le mode rapide.
              </div>
            </div>
            <button
              type="button"
              className={`pixel-btn pixel-btn-sm ${muteFastAuto ? 'pixel-btn-primary' : ''}`}
              onClick={handleToggleMuteFastAuto}
            >
              {muteFastAuto ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
