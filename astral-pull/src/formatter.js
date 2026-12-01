/**
 * Formateur de grands nombres et de durées.
 * Utilise des suffixes lisibles (K, M, B, T) puis la notation scientifique (1.50e15).
 */

const SUFFIXES = [
  { threshold: 1e15, suffix: null }, // Passage en notation scientifique à partir de 1e15
  { threshold: 1e12, suffix: 'T' },
  { threshold: 1e9, suffix: 'B' },
  { threshold: 1e6, suffix: 'M' },
  { threshold: 1e3, suffix: 'K' },
];

/**
 * Formate un nombre arbitrairement grand de façon stable et lisible.
 * @param {number} value
 * @param {number} decimals
 * @returns {string}
 */
export function formatNumber(value, decimals = 2) {
  if (!Number.isFinite(value)) return '∞';
  if (value === 0) return '0';

  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);

  if (abs < 1000) {
    if (Number.isInteger(abs)) return `${sign}${abs}`;
    if (abs < 10) return `${sign}${abs.toFixed(decimals)}`;
    if (abs < 100) return `${sign}${abs.toFixed(Math.min(1, decimals))}`;
    return `${sign}${Math.floor(abs)}`;
  }

  if (abs >= 1e15) {
    return `${sign}${abs.toExponential(decimals).replace('+', '')}`;
  }

  for (const { threshold, suffix } of SUFFIXES) {
    if (suffix && abs >= threshold) {
      const scaled = abs / threshold;
      return `${sign}${scaled.toFixed(decimals)} ${suffix}`;
    }
  }

  return `${sign}${abs.toFixed(decimals)}`;
}

/**
 * Formate un pourcentage (ex: +25 %, +120 %).
 * @param {number} ratio - ex: 0.25 pour 25%
 */
export function formatPercent(ratio) {
  const pct = ratio * 100;
  if (pct >= 1000) return `${formatNumber(pct, 1)} %`;
  if (Number.isInteger(pct)) return `${pct} %`;
  return `${pct.toFixed(1)} %`;
}

/**
 * Formate une durée en secondes vers une chaîne lisible.
 * @param {number} totalSeconds
 */
export function formatDuration(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const remS = s % 60;
  if (m < 60) return `${m}m ${remS}s`;
  const h = Math.floor(m / 60);
  const remM = m % 60;
  if (h < 24) return `${h}h ${remM}m`;
  const d = Math.floor(h / 24);
  const remH = h % 24;
  return `${d}j ${remH}h`;
}
