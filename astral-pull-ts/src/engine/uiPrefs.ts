const REDUCE_MOTION_KEY = 'astral_pull_reduce_motion';

export function getReduceMotion(): boolean {
  try {
    const stored = localStorage.getItem(REDUCE_MOTION_KEY);
    if (stored !== null) return stored === '1';
  } catch {
    // ignore
  }
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

export function applyReduceMotion(enabled: boolean): void {
  document.documentElement.classList.toggle('reduce-motion', enabled);
}

export function setReduceMotion(enabled: boolean): void {
  try {
    localStorage.setItem(REDUCE_MOTION_KEY, enabled ? '1' : '0');
  } catch {
    // ignore
  }
  applyReduceMotion(enabled);
}
