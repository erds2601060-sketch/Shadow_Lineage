import { LINEAGE_LEVEL_REQ, LineageDef } from './types';

const makeLineage = (
  id: string,
  name: string,
  rarity: LineageDef['rarity'],
  auraColor: string,
  damageMult: number,
  chakraBonus: number,
  passiveDesc: string
): LineageDef => ({
  id,
  name,
  rarity,
  auraColor,
  damageMult,
  chakraBonus,
  passiveDesc,
  levelReq: LINEAGE_LEVEL_REQ[rarity],
});

export const LINEAGES: LineageDef[] = [
  // Common (5)
  makeLineage('spark_core', 'Spark Core', 'Common', '#ff9b54', 1.06, 8, 'Steady ember chakra sharpens every strike.'),
  makeLineage('mist_pulse', 'Mist Pulse', 'Common', '#6cc4ff', 1.08, 10, 'Cool mist steadies breathing and chakra flow.'),
  makeLineage('gale_feather', 'Gale Feather', 'Common', '#8ff0c8', 1.1, 10, 'Wind currents quicken your blade arcs.'),
  makeLineage('pebble_shell', 'Pebble Shell', 'Common', '#c2a378', 1.07, 12, 'Earthen density reinforces your stance.'),
  makeLineage('dusk_spark', 'Dusk Spark', 'Common', '#9e8fb2', 1.09, 9, 'Faint twilight resonance empowers strikes.'),

  // Rare (5)
  makeLineage('storm_vein', 'Stormvein', 'Rare', '#ffe14a', 1.16, 16, 'Crackling lightning courses through your meridians.'),
  makeLineage('frost_gaze', 'Frostgaze', 'Rare', '#7fe3ff', 1.18, 18, 'Crystalline focus heightens lethal precision.'),
  makeLineage('iron_lotus', 'Iron Lotus', 'Rare', '#d69e66', 1.2, 16, 'Unbreakable petal posture amplifies impact.'),
  makeLineage('tide_crest', 'Tidecrest', 'Rare', '#3fa0ff', 1.19, 20, 'Surging ocean chakra expands your reserves.'),
  makeLineage('ember_fang', 'Ember Fang', 'Rare', '#ff6e3a', 1.22, 15, 'Fierce flame fangs sear through armor.'),

  // Epic (5)
  makeLineage('crimson_iris', 'Crimson Iris', 'Epic', '#ff3b6b', 1.32, 26, 'Glowing crimson eyes read enemy openings.'),
  makeLineage('magma_heart', 'Magma Heart', 'Epic', '#ff5e1a', 1.36, 28, 'Molten chakra erupts on every combo.'),
  makeLineage('jade_crystal', 'Jade Crystal', 'Epic', '#4dffb8', 1.38, 30, 'Refracting crystal veins multiply jutsu force.'),
  makeLineage('thunder_oni', 'Thunder Oni', 'Epic', '#ffd633', 1.4, 28, 'Fierce storm spirit surges through your limbs.'),
  makeLineage('veil_phantom', 'Veil Phantom', 'Epic', '#b06bff', 1.42, 32, 'Ghostly shadow aura bends strikes around you.'),

  // Ultra (4)
  makeLineage('eternal_phoenix', 'Eternal Phoenix', 'Ultra', '#ff6a33', 1.6, 42, 'Undying solar flames empower all jutsu.'),
  makeLineage('sage_halo', 'Verdant Sage Halo', 'Ultra', '#66ffaa', 1.65, 48, 'Natural energy forms a radiant halo behind you.'),
  makeLineage('void_walker', 'Voidwalker Crest', 'Ultra', '#8b5cf6', 1.72, 46, 'Rifts in space amplify lethal strikes.'),
  makeLineage('abyssal_leviathan', 'Abyssal Leviathan', 'Ultra', '#2575fc', 1.68, 52, 'Deep-sea pressure crushes all resistance.'),

  // Legendary (3)
  makeLineage('astral_rift', 'Astral Rift', 'Legendary', '#ffd45a', 2.15, 70, 'Tears open starlit fractures with every attack.'),
  makeLineage('nine_moon_beast', 'Nine-Moon Spirit', 'Legendary', '#ff4d88', 2.35, 80, 'An ancient nine-tailed moon spirit lends its wrath.'),
  makeLineage('sunforged_sovereign', 'Sunforged Sovereign', 'Legendary', '#fff07a', 2.55, 95, 'Near-limitless golden sun chakra radiates from you.'),
];
