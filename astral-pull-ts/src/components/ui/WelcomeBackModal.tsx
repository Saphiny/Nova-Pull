import { useGameStore } from '../../store/gameState';
import { formatNumber } from './HeaderHud';

function formatDuration(ms: number): string {
  const totalMin = Math.floor(ms / 60_000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h >= 24) return `${Math.floor(h / 24)} j ${h % 24} h`;
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
}

export function WelcomeBackModal() {
  const { offlineReport, dismissOfflineReport } = useGameStore();
  if (!offlineReport) return null;
  return (
    <div className="pixel-modal-backdrop" onClick={dismissOfflineReport} role="dialog" aria-modal="true">
      <div
        className="pixel-box pixel-modal"
        style={{ maxWidth: 380, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 12 }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 style={{ fontSize: 14, color: 'var(--px-accent-primary)' }}>BON RETOUR !</h2>
        <div style={{ fontSize: 12, color: 'var(--px-text-secondary)' }}>
          Vous étiez absent {formatDuration(offlineReport.elapsedMs)}. Vos étoiles ont continué de produire :
        </div>
        <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--px-accent-gold)' }}>
          +◆ {formatNumber(offlineReport.shards)}
        </div>
        <button type="button" className="pixel-btn pixel-btn-primary" onClick={dismissOfflineReport}>
          Super !
        </button>
      </div>
    </div>
  );
}
