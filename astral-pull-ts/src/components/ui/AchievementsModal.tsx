import { ACHIEVEMENT_DEFINITIONS } from '../../config/balance';
import { getAchievementBonusMultiplier } from '../../engine/economyEngine';
import { useGameStore } from '../../store/gameState';

interface AchievementsModalProps {
  onClose: () => void;
}

export function AchievementsModal({ onClose }: AchievementsModalProps) {
  const { state } = useGameStore();
  const unlockedSet = new Set(state.unlockedAchievements ?? []);
  const unlockedCount = ACHIEVEMENT_DEFINITIONS.filter((a) => unlockedSet.has(a.id)).length;
  const bonusMult = getAchievementBonusMultiplier(state);

  return (
    <div className="pixel-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="pixel-box pixel-modal"
        style={{
          maxWidth: 560,
          maxHeight: '88vh',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div>
            <h2 style={{ fontSize: 14, color: 'var(--px-accent-gold)', margin: 0 }}>
              ★ SUCCÈS COSMIQUES
            </h2>
            <div style={{ fontSize: 11, color: 'var(--px-text-secondary)', marginTop: 2 }}>
              Débloqués : {unlockedCount} / {ACHIEVEMENT_DEFINITIONS.length} · Bonus prod. : ×{bonusMult.toFixed(2)}
            </div>
          </div>
          <button type="button" className="pixel-btn pixel-btn-sm" onClick={onClose}>
            ✕ Fermer
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {ACHIEVEMENT_DEFINITIONS.map((ach) => {
            const isUnlocked = unlockedSet.has(ach.id);
            return (
              <div
                key={ach.id}
                className="pixel-inset"
                style={{
                  padding: '10px 12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  borderColor: isUnlocked ? 'var(--px-accent-gold)' : 'var(--px-border-light)',
                  opacity: isUnlocked ? 1 : 0.65,
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: isUnlocked ? 'var(--px-accent-gold)' : 'var(--px-text-primary)',
                    }}
                  >
                    {isUnlocked ? '✓ ' : '🔒 '}
                    {ach.name}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--px-text-secondary)' }}>
                    {ach.description}
                  </div>
                </div>

                {ach.rewardAscensionPoints > 0 && (
                  <span
                    className="pixel-badge"
                    style={{
                      flexShrink: 0,
                      color: isUnlocked ? 'var(--px-accent-green)' : 'var(--px-text-muted)',
                    }}
                  >
                    +{ach.rewardAscensionPoints} PP
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
