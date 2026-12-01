import type { AnticipationLevel } from '../../types/game';

/**
 * Synthétiseur audio rétro 8-bit/16-bit (Web Audio API, sans fichiers externes).
 */

let sharedCtx: AudioContext | null = null;
let audioMuted = false;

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

export function setRetroAudioMuted(muted: boolean): void {
  audioMuted = muted;
}

export function isRetroAudioMuted(): boolean {
  return audioMuted;
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = 'square',
  gainPeak = 0.06,
  delaySec = 0
): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(gainPeak, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + durationSec + 0.02);
  } catch {
    // Ignore audio errors when autoplay is blocked
  }
}

export function playSliceTick(progressPct: number): void {
  const freq = 320 + Math.min(100, progressPct) * 4.5;
  playTone(freq, 0.04, 'triangle', 0.035);
}

export function playPackTear(): void {
  playTone(220, 0.07, 'sawtooth', 0.06, 0);
  playTone(440, 0.08, 'square', 0.05, 0.05);
  playTone(660, 0.14, 'square', 0.06, 0.11);
}

export function playAnticipation(level: AnticipationLevel): void {
  if (level === 0) return;
  if (level === 1) {
    playTone(523.25, 0.09, 'triangle', 0.04);
  } else if (level === 2) {
    playTone(440, 0.08, 'square', 0.05, 0);
    playTone(587.33, 0.12, 'square', 0.05, 0.08);
  } else {
    playTone(392, 0.1, 'sawtooth', 0.06, 0);
    playTone(523.25, 0.1, 'sawtooth', 0.06, 0.12);
    playTone(659.25, 0.12, 'square', 0.06, 0.24);
    playTone(783.99, 0.18, 'square', 0.07, 0.36);
  }
}

export function playCardFlip(rarityOrder: number, isNew: boolean): void {
  playTone(340 + rarityOrder * 45, 0.06, 'triangle', 0.05, 0);

  if (rarityOrder >= 5) {
    // Fanfare Légendaire / Mythique / Transcendante
    playTone(523.25, 0.09, 'square', 0.06, 0.05);
    playTone(659.25, 0.09, 'square', 0.06, 0.14);
    playTone(783.99, 0.11, 'square', 0.06, 0.23);
    playTone(1046.5, 0.22, 'square', 0.07, 0.33);
  } else if (isNew) {
    // Arpège Nouveau !
    playTone(587.33, 0.08, 'square', 0.05, 0.05);
    playTone(880, 0.14, 'square', 0.05, 0.13);
  }
}
