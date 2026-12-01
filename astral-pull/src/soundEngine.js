/**
 * Synthétiseur audio rétro 8-bit via la Web Audio API (aucun fichier externe requis).
 */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem('astral_pull_muted') === '1';
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem('astral_pull_muted', this.muted ? '1' : '0');
    return this.muted;
  }

  isMuted() {
    return this.muted;
  }

  playTone(freq, duration = 0.08, type = 'square', volume = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  playClick() {
    this.playTone(520, 0.045, 'square', 0.05);
  }

  playUpgrade() {
    this.playTone(440, 0.06, 'square', 0.06, 0);
    this.playTone(660, 0.09, 'square', 0.06, 0.05);
  }

  /**
   * Bruit de déchirure d'emballage : bruit blanc filtré par passe-bande glissant.
   */
  playRip() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const duration = 0.24;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(3400, ctx.currentTime + duration);
    filter.Q.value = 1.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.005, ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start();
    noise.stop(ctx.currentTime + duration);
  }

  /**
   * Bip aigu lors du retournement / éjection d'une carte.
   */
  playCardFlip(rarityOrder = 1) {
    const base = 640 + rarityOrder * 90;
    this.playTone(base, 0.05, 'square', 0.06, 0);
    this.playTone(base * 1.25, 0.06, 'triangle', 0.06, 0.035);
  }

  /**
   * Petit bruit sourd 8-bit pour la secousse d'une carte Rare.
   */
  playRareShake() {
    this.playTone(130, 0.08, 'triangle', 0.11, 0);
    this.playTone(95, 0.07, 'square', 0.06, 0.03);
  }

  /**
   * Scintillement aigu 8-bit pour l'éclat d'une carte Épique.
   */
  playEpicSparkle() {
    this.playTone(880, 0.06, 'square', 0.06, 0);
    this.playTone(1174.66, 0.06, 'square', 0.06, 0.045);
    this.playTone(1567.98, 0.09, 'triangle', 0.07, 0.09);
  }

  /**
   * Montée en fréquence 8-bit pendant l'anticipation Légendaire / Mythique / Transcendante.
   */
  playLegendaryAnticipation(rarityOrder = 4, durationMs = 680) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const dur = durationMs / 1000;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    const startFreq = rarityOrder >= 6 ? 220 : rarityOrder === 5 ? 196 : 164;
    const endFreq = rarityOrder >= 6 ? 1174 : rarityOrder === 5 ? 987 : 880;

    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);

    gain.gain.setValueAtTime(0.03, now);
    gain.gain.linearRampToValueAtTime(0.11, now + dur * 0.85);
    gain.gain.exponentialRampToValueAtTime(0.005, now + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  /**
   * Arpège 8-bit triomphant pour Légendaire, Mythique et Transcendante.
   */
  playRareArpeggio(rarityOrder = 4) {
    const notes =
      rarityOrder >= 6
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98] // Transcendante
        : rarityOrder === 5
        ? [493.88, 622.25, 739.99, 987.77, 1244.5] // Mythique
        : [440, 554.37, 659.25, 880]; // Légendaire

    notes.forEach((freq, idx) => {
      this.playTone(freq, 0.12, 'square', 0.075, idx * 0.065);
    });
  }

  playPrestige() {
    const notes = [392, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.playTone(freq, 0.16, 'square', 0.08, idx * 0.08);
    });
  }

  playDiscovery() {
    const notes = [392, 493.88, 587.33, 783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((freq, idx) => {
      this.playTone(freq, 0.14, 'square', 0.085, idx * 0.075);
      this.playTone(freq * 0.5, 0.14, 'triangle', 0.05, idx * 0.075);
    });
  }
}

export const soundEngine = new SoundEngine();
