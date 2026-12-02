import { useGameStore } from '../../store/gameState';
import {
  QUEST_DEFINITIONS,
  canClaimDaily,
  getDailyReward,
  getNextDailyStreak,
  getQuestProgress,
  getQuestReward,
} from '../../engine/questEngine';
import { formatNumber } from './HeaderHud';

export function DailyModal({ onClose }: { onClose: () => void }) {
  const { state, claimDaily, claimQuest } = useGameStore();
  const claimable = canClaimDaily(state);
  const nextStreak = getNextDailyStreak(state);
  const reward = getDailyReward(state, nextStreak);
  const claimed = state.quests?.claimed ?? [];

  const renderQuests = (period: 'daily' | 'weekly') =>
    QUEST_DEFINITIONS.filter((q) => q.period === period).map((q) => {
      const progress = getQuestProgress(state, q);
      const done = progress >= q.target;
      const isClaimed = claimed.includes(q.id);
      return (
        <div key={q.id} className="pixel-inset" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, fontWeight: 700 }}>{q.label}</span>
            <button
              type="button"
              className={`pixel-btn pixel-btn-sm ${done && !isClaimed ? 'pixel-btn-primary' : ''}`}
              disabled={!done || isClaimed}
              onClick={() => claimQuest(q.id)}
            >
              {isClaimed ? '✔ Réclamée' : `Réclamer +${formatNumber(getQuestReward(state, q))} ◆`}
            </button>
          </div>
          <div style={{ height: 8, background: '#0b111b', border: '2px solid #334155' }}>
            <div
              style={{
                height: '100%',
                width: `${(progress / q.target) * 100}%`,
                background: done ? '#34d399' : 'var(--px-accent-primary)',
              }}
            />
          </div>
          <div style={{ fontSize: 10, color: 'var(--px-text-secondary)' }}>
            {formatNumber(progress)} / {formatNumber(q.target)}
          </div>
        </div>
      );
    });

  return (
    <div className="pixel-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="pixel-box pixel-modal"
        style={{ maxWidth: 520, maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontSize: 14, color: 'var(--px-accent-gold)' }}>🎁 QUÊTES &amp; RÉCOMPENSES</h2>
          <button type="button" className="pixel-btn pixel-btn-sm" onClick={onClose}>
            ✕ Fermer
          </button>
        </div>

        <div className="pixel-inset" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 12, fontWeight: 700 }}>
            Récompense quotidienne — série : {state.daily?.streak ?? 0} jour(s)
          </div>
          <div style={{ fontSize: 11, color: 'var(--px-text-secondary)' }}>
            Connectez-vous chaque jour pour augmenter votre bonus (+10 %/jour, ×2 tous les 7 jours).
          </div>
          <button
            type="button"
            className={`pixel-btn ${claimable ? 'pixel-btn-primary' : ''}`}
            disabled={!claimable}
            onClick={claimDaily}
          >
            {claimable ? `Récupérer jour ${nextStreak} : +${formatNumber(reward)} ◆` : 'Déjà récupérée — revenez demain'}
          </button>
        </div>

        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--px-accent-primary)' }}>QUÊTES DU JOUR</div>
        {renderQuests('daily')}
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--px-accent-primary)' }}>QUÊTES DE LA SEMAINE</div>
        {renderQuests('weekly')}
      </div>
    </div>
  );
}
