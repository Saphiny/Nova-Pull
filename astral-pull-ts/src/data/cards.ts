import type { BoosterTierId, CardDefinition } from '../types/game';

/**
 * Squelette typé du catalogue de cartes (prévu pour 75 à 90 cartes).
 * Contient une structure représentative par palier prête à être complétée.
 */
export const CARD_CATALOG: CardDefinition[] = [
  {
    id: 'std_01',
    name: 'Poussière d’Étoile',
    rarity: 'common',
    boosterTier: 'standard',
    baseShardValue: 1,
    duplicateCap: 10,
    palette: { primary: '#94a3b8', secondary: '#e2e8f0', background: '#0f172a' },
    flavorText: 'Résidu lumineux d’une ancienne étoile.',
  },
  {
    id: 'std_02',
    name: 'Lune Cendrée',
    rarity: 'rare',
    boosterTier: 'standard',
    baseShardValue: 4,
    duplicateCap: 10,
    palette: { primary: '#38bdf8', secondary: '#bae6fd', background: '#0c192c' },
    flavorText: 'Satellite silencieux aux cratères argentés.',
  },
  {
    id: 'sil_01',
    name: 'Géante Gazeuse',
    rarity: 'uncommon',
    boosterTier: 'silver',
    baseShardValue: 18,
    duplicateCap: 10,
    palette: { primary: '#4ade80', secondary: '#bbf7d0', background: '#0b1e16' },
    flavorText: 'Tempêtes éternelles sous haute pression.',
  },
  {
    id: 'gld_01',
    name: 'Supernova Dorée',
    rarity: 'legendary',
    boosterTier: 'gold',
    baseShardValue: 500,
    duplicateCap: 10,
    palette: { primary: '#fbbf24', secondary: '#fef08a', background: '#261a07' },
    flavorText: 'Explosion cataclysmique forgeant les métaux lourds.',
  },
  {
    id: 'dia_01',
    name: 'Quasar Diamant',
    rarity: 'mythic',
    boosterTier: 'diamond',
    baseShardValue: 25_000,
    duplicateCap: 10,
    palette: { primary: '#f43f5e', secondary: '#e879f9', background: '#240b18' },
    flavorText: 'Phare cosmique visible aux confins de l’univers.',
  },
  {
    id: 'ast_01',
    name: 'Astrolabe Éternel',
    rarity: 'transcendent',
    boosterTier: 'astral',
    baseShardValue: 2_500_000,
    duplicateCap: 10,
    palette: { primary: '#fef08a', secondary: '#ffffff', background: '#171726' },
    flavorText: 'Cartographie les dimensions parallèles.',
  },
  {
    id: 'div_01',
    name: 'Architecte Astral',
    rarity: 'transcendent',
    boosterTier: 'divine',
    baseShardValue: 250_000_000,
    duplicateCap: 10,
    palette: { primary: '#ffffff', secondary: '#22d3ee', background: '#0a1922' },
    flavorText: 'L’entité qui allume la première lumière.',
  },
];

export function getCardsByBoosterTier(tier: BoosterTierId): CardDefinition[] {
  return CARD_CATALOG.filter((card) => card.boosterTier === tier);
}
