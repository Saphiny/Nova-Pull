/**
 * Système Pixel Art de particules, rayons lumineux SVG nets et secousses d'écran ("Juice").
 */

const SHAKE_CLASSES = [
  'juice-shake',
  'shake-rare',
  'shake-epic',
  'shake-legendary',
  'shake-mythic',
  'shake-transcendent',
];

export function spawnParticlesFromElement(element, color, count = 16, palette = null) {
  if (!element) return;
  const rect = element.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;

  const container = document.getElementById('particle-layer');
  if (!container) return;

  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    p.className = 'burst-particle';

    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const distance = 45 + Math.random() * 115;
    const tx = Math.round(Math.cos(angle) * distance);
    const ty = Math.round(Math.sin(angle) * distance);
    const size = Math.random() > 0.5 ? 6 : 4;
    const duration = 380 + Math.random() * 320;
    const fill = palette ? palette[i % palette.length] : color;

    p.style.left = `${Math.round(cx)}px`;
    p.style.top = `${Math.round(cy)}px`;
    p.style.width = `${size}px`;
    p.style.height = `${size}px`;
    p.style.backgroundColor = fill;
    p.style.setProperty('--tx', `${tx}px`);
    p.style.setProperty('--ty', `${ty}px`);
    p.style.animationDuration = `${duration}ms`;

    container.appendChild(p);
    setTimeout(() => p.remove(), duration + 40);
  }
}

/**
 * Déclenche une secousse d'écran pixelisée en escalier (valeurs entières)
 * et garantit le retour propre à transform: none.
 */
export function triggerScreenShake(level = 'rare', durationMs = 200) {
  const app = document.getElementById('app-shell');
  if (!app) return;

  const cls = `shake-${level}`;
  app.classList.remove(...SHAKE_CLASSES);
  app.style.transform = '';
  void app.offsetWidth;
  app.classList.add(cls);

  setTimeout(() => {
    app.classList.remove(cls);
    app.style.transform = 'none';
  }, durationMs + 30);
}

export function triggerScreenFlash(flashType) {
  if (!flashType) return;
  const flashEl = document.getElementById('screen-flash');
  if (!flashEl) return;
  flashEl.className = `screen-flash flash-${flashType}`;
  void flashEl.offsetWidth;
  flashEl.classList.add('active');
  setTimeout(() => {
    flashEl.classList.remove('active');
  }, 360);
}

export function triggerScreenJuice(rarity) {
  if (!rarity) return;
  if (rarity.shake) {
    const level =
      rarity.id === 'transcendent'
        ? 'transcendent'
        : rarity.id === 'mythic'
        ? 'mythic'
        : rarity.id === 'legendary'
        ? 'legendary'
        : 'epic';
    const dur = level === 'transcendent' ? 420 : level === 'mythic' ? 380 : 300;
    triggerScreenShake(level, dur);
  }
  if (rarity.flash) {
    triggerScreenFlash(rarity.flash);
  }
}

/**
 * Génère des faisceaux de lumière pixelisés (SVG crispEdges) rayonnant derrière la carte.
 */
export function createPixelBeamsSvg(rarityId = 'legendary') {
  const palettes = {
    legendary: ['#fbbf24', '#fde047', '#f59e0b'],
    mythic: ['#e879f9', '#f0abfc', '#fde047'],
    transcendent: ['#22d3ee', '#fde047', '#f472b6', '#4ade80'],
  };
  const pal = palettes[rarityId] || palettes.legendary;

  // Rayons pixelisés en escalier (8 directions depuis le centre 32,32 sur grille 64x64)
  let rects = '';
  for (let i = 0; i < 12; i++) {
    const angle = (Math.PI * 2 * i) / 12;
    const color = pal[i % pal.length];
    for (let step = 8; step < 30; step += 2) {
      const x = Math.round(32 + Math.cos(angle) * step);
      const y = Math.round(32 + Math.sin(angle) * step);
      const w = step > 18 ? 3 : 2;
      rects += `<rect x="${x}" y="${y}" width="${w}" height="${w}" fill="${color}"/>`;
    }
  }

  return `
    <svg class="pixel-svg pixel-beams-svg" viewBox="0 0 64 64" shape-rendering="crispEdges" aria-hidden="true">
      ${rects}
    </svg>
  `;
}
