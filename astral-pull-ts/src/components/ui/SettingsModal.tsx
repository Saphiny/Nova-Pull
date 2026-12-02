import { useEffect, useState } from 'react';
import { useGameStore } from '../../store/gameState';
import {
  isMuted as isSoundMuted,
  setMuted as setSoundMuted,
  subscribeMuteChange,
} from '../../audio/soundEngine';
import { getReduceMotion, setReduceMotion } from '../../engine/uiPrefs';
import { listBackups } from '../../engine/saveSystem';
import { formatNumber } from './HeaderHud';

interface SettingsModalProps {
  onClose: () => void;
}

export function SettingsModal({ onClose }: SettingsModalProps) {
  const { state, actions, exportSaveUrl, restoreBackup } = useGameStore();
  const [reduceMotion, setReduceMotionState] = useState<boolean>(() => getReduceMotion());
  const [backups] = useState(() => listBackups());
  const [exportText, setExportText] = useState<string>('');
  const [importText, setImportText] = useState<string>('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [muted, setMutedState] = useState<boolean>(() => isSoundMuted());

  useEffect(() => {
    return subscribeMuteChange(setMutedState);
  }, []);

  const handleToggleSfx = () => {
    const next = !muted;
    setMutedState(next);
    setSoundMuted(next);
  };

  const handleExport = () => {
    const raw = actions.exportSave();
    setExportText(raw);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(raw).catch(() => {});
    }
    setFeedback({ type: 'ok', msg: 'Sauvegarde exportée (et copiée si autorisé).' });
  };

  const handleCopyTransferLink = () => {
    const url = exportSaveUrl();
    setExportText(url);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    setFeedback({
      type: 'ok',
      msg: 'Lien de transfert copié ! Ouvrez ce lien sur un autre appareil pour reprendre votre partie.',
    });
  };

  const handleImport = () => {
    if (!importText.trim()) {
      setFeedback({ type: 'err', msg: 'Collez un JSON de sauvegarde valide.' });
      return;
    }
    const ok = actions.importSave(importText.trim());
    if (ok) {
      setFeedback({ type: 'ok', msg: 'Sauvegarde importée avec succès !' });
      setImportText('');
    } else {
      setFeedback({ type: 'err', msg: 'Échec : format de sauvegarde invalide.' });
    }
  };

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    actions.resetSave();
    setConfirmReset(false);
    setFeedback({ type: 'ok', msg: 'Sauvegarde réinitialisée.' });
  };

  return (
    <div className="pixel-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="pixel-box pixel-modal"
        style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontSize: 14, color: 'var(--px-accent-primary)' }}>PARAMÈTRES & SAUVEGARDE</h2>
          <button type="button" className="pixel-btn pixel-btn-sm" onClick={onClose}>
            ✕ Fermer
          </button>
        </div>

        {/* Audio / SFX */}
        <div
          className="pixel-inset"
          style={{
            padding: '10px 12px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <div>
            <div style={{ fontSize: 12, fontWeight: 700 }}>Son &amp; Effets Sonores (SFX 8-bit)</div>
            <div style={{ fontSize: 11, color: 'var(--px-text-secondary)' }}>
              Active ou coupe le son lors des tirages et améliorations.
            </div>
          </div>
          <button
            type="button"
            className={`pixel-btn pixel-btn-sm ${muted ? '' : 'pixel-btn-primary'}`}
            onClick={handleToggleSfx}
            aria-pressed={!muted}
          >
            {muted ? 'Son : Muet' : 'Son : ON'}
          </button>
        </div>

        {/* Animations réduites */}
        <div
          className="pixel-inset"
          style={{ padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}
        >
          <div>
            <div style={{ fontSize: 12, fontWeight: 700 }}>Réduire les animations</div>
            <div style={{ fontSize: 11, color: 'var(--px-text-secondary)' }}>
              Désactive les effets animés (confort visuel / économie de batterie).
            </div>
          </div>
          <button
            type="button"
            className={`pixel-btn pixel-btn-sm ${reduceMotion ? 'pixel-btn-primary' : ''}`}
            aria-pressed={reduceMotion}
            onClick={() => {
              const next = !reduceMotion;
              setReduceMotionState(next);
              setReduceMotion(next);
            }}
          >
            {reduceMotion ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* Sauvegardes automatiques locales */}
        {backups.length > 0 && (
          <div className="pixel-inset" style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: 12, fontWeight: 700 }}>Sauvegardes automatiques (3 dernières)</div>
            {backups.map((b) => (
              <div key={b.slot} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 11, color: 'var(--px-text-secondary)' }}>
                  {new Date(b.savedAt).toLocaleString('fr-FR')} — ◆ {formatNumber(b.lifetimeShards)}
                </span>
                <button
                  type="button"
                  className="pixel-btn pixel-btn-sm"
                  onClick={() => {
                    const ok = window.confirm('Restaurer cette sauvegarde ? La progression actuelle sera remplacée.');
                    if (!ok) return;
                    setFeedback(
                      restoreBackup(b.slot)
                        ? { type: 'ok', msg: 'Sauvegarde restaurée.' }
                        : { type: 'err', msg: 'Restauration impossible.' }
                    );
                  }}
                >
                  Restaurer
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Statistiques enrichies */}
        <div
          className="pixel-inset"
          style={{
            padding: 12,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: 10,
          }}
        >
          <div>
            <div style={{ fontSize: 10, color: 'var(--px-text-secondary)' }}>BOOSTERS OUVERTS</div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>{formatNumber(state.stats.totalBoostersOpened)}</div>
          </div>
          <div>
            <div style={{ fontSize: 10, color: 'var(--px-text-secondary)' }}>CARTES TIRÉES</div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>{formatNumber(state.stats.totalCardsDrawn)}</div>
          </div>
          <div>
            <div style={{ fontSize: 10, color: 'var(--px-text-secondary)' }}>ÉCLATS CUMULÉS</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--px-accent-gold)' }}>
              ◆ {formatNumber(state.lifetimeShards)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 10, color: 'var(--px-text-secondary)' }}>CLICS ÉTOILE</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#fde047' }}>
              {formatNumber(state.stats.totalStarClicks ?? 0)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 10, color: 'var(--px-text-secondary)' }}>LÉGENDAIRE+ TIRÉES</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#fbbf24' }}>
              {formatNumber(state.stats.totalHighRarityCards ?? 0)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 10, color: 'var(--px-text-secondary)' }}>RECORD PROD./S</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--px-accent-green)' }}>
              +{formatNumber(state.stats.bestShardsPerSecond ?? 0)}/s
            </div>
          </div>
        </div>

        {feedback && (
          <div
            className="pixel-inset"
            style={{
              padding: 10,
              borderColor: feedback.type === 'ok' ? 'var(--px-accent-green)' : 'var(--px-accent-red)',
              color: feedback.type === 'ok' ? 'var(--px-accent-green)' : 'var(--px-accent-red)',
              fontSize: 12,
            }}
          >
            {feedback.msg}
          </div>
        )}

        {/* Export & Transfert multi-appareils */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700 }}>Exporter / Transférer la sauvegarde</span>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button type="button" className="pixel-btn pixel-btn-sm pixel-btn-gold" onClick={handleCopyTransferLink}>
                🔗 Lien de transfert
              </button>
              <button type="button" className="pixel-btn pixel-btn-sm pixel-btn-primary" onClick={handleExport}>
                Générer JSON
              </button>
            </div>
          </div>
          {exportText && (
            <textarea
              className="pixel-textarea"
              rows={3}
              readOnly
              value={exportText}
              onClick={(e) => (e.target as HTMLTextAreaElement).select()}
            />
          )}
        </div>

        {/* Import */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 700 }}>Importer une sauvegarde</span>
          <textarea
            className="pixel-textarea"
            rows={3}
            placeholder="Collez ici votre JSON de sauvegarde..."
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
          />
          <div>
            <button type="button" className="pixel-btn pixel-btn-sm pixel-btn-green" onClick={handleImport}>
              Importer
            </button>
          </div>
        </div>

        {/* Réinitialisation */}
        <div
          className="pixel-inset"
          style={{
            padding: 12,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            borderColor: 'var(--px-accent-red)',
          }}
        >
          <span style={{ fontSize: 12, color: 'var(--px-text-secondary)' }}>
            Zone dangereuse : effacer toute progression locale.
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            {confirmReset && (
              <button type="button" className="pixel-btn pixel-btn-sm" onClick={() => setConfirmReset(false)}>
                Annuler
              </button>
            )}
            <button type="button" className="pixel-btn pixel-btn-sm pixel-btn-danger" onClick={handleReset}>
              {confirmReset ? 'Confirmer RAZ' : 'Réinitialiser'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
