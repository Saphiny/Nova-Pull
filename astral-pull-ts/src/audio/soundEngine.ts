import type { AnticipationLevel, CardRarity } from '../types/game';
import { RARITY_METADATA } from '../types/game';

/**
 * Moteur audio 8-bit synthétique (Web Audio API pure, zéro fichier externe).
 * Utilise des oscillateurs square, triangle, sawtooth et du bruit blanc filtré.
 */

const MUTE_STORAGE_KEY = 'astral_pull_ui_muted';
const MUTE_FAST_AUTO_STORAGE_KEY = 'astral_pull_mute_fast_auto';

let sharedCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

let audioMuted: boolean = (() => {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(MUTE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
})();

let muteDuringFastAuto: boolean = (() => {
  try {
    if (typeof localStorage === 'undefined') return true;
    const raw = localStorage.getItem(MUTE_FAST_AUTO_STORAGE_KEY);
    return raw === null ? true : raw === '1';
  } catch {
    return true;
  }
})();

const muteListeners = new Set<(muted: boolean) => void>();

function ensureUnlockListeners(): void {
  if (typeof window === 'undefined') return;
  const unlock = () => {
    if (sharedCtx && sharedCtx.state === 'suspended') {
      void sharedCtx.resume();
    }
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };
  window.addEventListener('pointerdown', unlock, { once: true, passive: true });
  window.addEventListener('keydown', unlock, { once: true, passive: true });
}

ensureUnlockListeners();

function getAudioContext(): AudioContext | null {
  if (audioMuted || typeof window === 'undefined') return null;
  try {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!sharedCtx) {
      sharedCtx = new Ctor();
    }
    if (sharedCtx.state === 'suspended') {
      void sharedCtx.resume();
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.5);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

export function isMuted(): boolean {
  return audioMuted;
}

export function setMuted(muted: boolean): void {
  audioMuted = muted;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(MUTE_STORAGE_KEY, muted ? '1' : '0');
    }
  } catch {
    // Ignorer si localStorage indisponible
  }
  for (const listener of muteListeners) {
    listener(muted);
  }
}

export function subscribeMuteChange(listener: (muted: boolean) => void): () => void {
  muteListeners.add(listener);
  return () => {
    muteListeners.delete(listener);
  };
}

export function isMuteDuringFastAuto(): boolean {
  return muteDuringFastAuto;
}

export function setMuteDuringFastAuto(value: boolean): void {
  muteDuringFastAuto = value;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(MUTE_FAST_AUTO_STORAGE_KEY, value ? '1' : '0');
    }
  } catch {
    // Ignorer si localStorage indisponible
  }
}

export function shouldSilenceAutoOpen(isFastAuto: boolean): boolean {
  return audioMuted || (isFastAuto && muteDuringFastAuto);
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = 'square',
  gainPeak = 0.06,
  delaySec = 0,
  endFreq?: number
): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(gainPeak, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + durationSec + 0.02);
  } catch {
    // Ignorer si l'audio est bloqué avant interaction utilisateur
  }
}

function playFilteredNoise(
  durationSec: number,
  filterType: BiquadFilterType,
  startFreq: number,
  endFreq: number,
  gainPeak = 0.08,
  delaySec = 0
): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + delaySec;
    const source = ctx.createBufferSource();
    source.buffer = getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(startFreq, start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + durationSec);
    filter.Q.setValueAtTime(1.8, start);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(gainPeak, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(start);
    source.stop(start + durationSec + 0.02);
  } catch {
    // Ignorer si l'audio est bloqué
  }
}

/**
 * Friction légère pendant le glissement sur le haut du booster.
 */
export function playSliceTick(progressPct: number): void {
  const freq = 340 + Math.min(100, progressPct) * 4.5;
  playTone(freq, 0.035, 'triangle', 0.03);
}

/**
 * Bruit blanc filtré + glissando descendant pour le déchirement du haut du booster.
 */
export function playPackSlice(): void {
  playFilteredNoise(0.22, 'bandpass', 2400, 520, 0.09, 0);
  playTone(620, 0.16, 'sawtooth', 0.055, 0, 140);
  playTone(440, 0.09, 'square', 0.045, 0.08, 660);
}

/**
 * Montée de fréquence pulsée / arpège de tension avant le retournement d'une carte rare.
 */
export function playAnticipation(level: AnticipationLevel | 1 | 2 | 3): void {
  if (level === 0) return;
  if (level === 1) {
    playTone(523.25, 0.09, 'triangle', 0.045);
  } else if (level === 2) {
    playTone(440, 0.08, 'square', 0.05, 0);
    playTone(587.33, 0.12, 'square', 0.05, 0.08);
  } else {
    playTone(392, 0.1, 'sawtooth', 0.055, 0);
    playTone(523.25, 0.1, 'sawtooth', 0.055, 0.11);
    playTone(659.25, 0.12, 'square', 0.06, 0.22);
    playTone(783.99, 0.18, 'square', 0.065, 0.34);
  }
}

/**
 * Impulsion nette au retournement, enrichie d'un accord chiptune ascendant
 * pour `legendary`, `mythic` et `transcendent`, et d'une fanfare lors d'une première découverte (`isNew`).
 */
export function playCardFlip(rarity: CardRarity, isNew = false): void {
  const order = RARITY_METADATA[rarity].order;
  playTone(330 + order * 45, 0.06, 'triangle', 0.055, 0);

  if (rarity === 'legendary' || rarity === 'mythic' || rarity === 'transcendent') {
    const baseBoost = rarity === 'transcendent' ? 1.25 : rarity === 'mythic' ? 1.12 : 1;
    playTone(523.25 * baseBoost, 0.09, 'square', 0.06, 0.04);
    playTone(659.25 * baseBoost, 0.09, 'square', 0.06, 0.12);
    playTone(783.99 * baseBoost, 0.11, 'square', 0.06, 0.2);
    playTone(1046.5 * baseBoost, 0.24, 'square', 0.07, 0.29);
    if (isNew) {
      playTone(1318.5 * baseBoost, 0.28, 'triangle', 0.06, 0.42);
    }
  } else if (isNew) {
    // Fanfare spécifique de première découverte
    playTone(587.33, 0.07, 'square', 0.05, 0.05);
    playTone(739.99, 0.07, 'square', 0.05, 0.12);
    playTone(880, 0.16, 'square', 0.055, 0.19);
  }
}

/**
 * Son cristallin court type pièce rétro lors du recyclage de doublons
 * (plus aigu si le plafond est atteint).
 */
export function playShardGain(isCapped: boolean): void {
  if (isCapped) {
    playTone(1174.66, 0.06, 'square', 0.045, 0);
    playTone(1567.98, 0.12, 'square', 0.05, 0.06);
  } else {
    playTone(880, 0.05, 'triangle', 0.045, 0);
    playTone(1174.66, 0.09, 'triangle', 0.045, 0.05);
  }
}

/**
 * Arpège de montée en puissance lors de l'achat d'une amélioration.
 */
export function playUpgrade(): void {
  playTone(440, 0.06, 'square', 0.045, 0);
  playTone(554.37, 0.06, 'square', 0.045, 0.06);
  playTone(659.25, 0.08, 'square', 0.05, 0.12);
  playTone(880, 0.14, 'triangle', 0.055, 0.19);
}

/**
 * Arpège majestueux lors du déclenchement d'une Ascension.
 */
export function playAscension(): void {
  const notes = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, idx) => {
    playTone(freq, idx === notes.length - 1 ? 0.38 : 0.09, idx % 2 === 0 ? 'sawtooth' : 'square', 0.055, idx * 0.075);
  });
  playTone(523.25, 0.42, 'triangle', 0.06, 0.52);
}

/**
 * Tintement court et brillant lors du clic sur l'Étoile Centrale.
 */
export function playStarClick(isCrit: boolean): void {
  if (isCrit) {
    playTone(987.77, 0.05, 'square', 0.05, 0);
    playTone(1318.51, 0.07, 'square', 0.055, 0.045);
    playTone(1760, 0.12, 'triangle', 0.05, 0.09);
  } else {
    playTone(659.25, 0.045, 'triangle', 0.04, 0);
    playTone(880, 0.065, 'triangle', 0.035, 0.035);
  }
}
