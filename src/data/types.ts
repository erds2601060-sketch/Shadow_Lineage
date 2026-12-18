export type Rarity = 'Common' | 'Rare' | 'Epic' | 'Ultra' | 'Legendary';

export type ElementType = 'fire' | 'wind' | 'water' | 'lightning' | 'shadow' | 'earth' | 'physical';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type NavTab =
  | 'Play'
  | 'Heroes'
  | 'Lineages'
  | 'Skills'
  | 'Inventory'
  | 'Quests'
  | 'Map'
  | 'Settings';

export const RARITY_ORDER: Rarity[] = ['Common', 'Rare', 'Epic', 'Ultra', 'Legendary'];

export const RARITY_COLORS: Record<Rarity, string> = {
  Common: '#9aa0a6',
  Rare: '#3fa0ff',
  Epic: '#b06bff',
  Ultra: '#ff4d6d',
  Legendary: '#ffd45a',
};

export const LINEAGE_LEVEL_REQ: Record<Rarity, number> = {
  Common: 1,
  Rare: 5,
  Epic: 15,
  Ultra: 30,
  Legendary: 50,
};

export const SUMMON_ODDS: { rarity: Rarity; weight: number }[] = [
  { rarity: 'Common', weight: 55 },
  { rarity: 'Rare', weight: 28 },
  { rarity: 'Epic', weight: 12 },
  { rarity: 'Ultra', weight: 4 },
  { rarity: 'Legendary', weight: 1 },
];

export interface HeroDef {
  id: string;
  name: string;
  title: string;
  style: string;
  passiveName: string;
  passiveDesc: string;
  unlockLevel: number;
  primaryColor: string;
  scarfColor: string;
  eyeColor: string;
  weaponType: 'katana' | 'twin_daggers' | 'staff' | 'fan' | 'scythe' | 'gauntlets';
  bonuses: {
    damageMult?: number;
    speedMult?: number;
    hpRegenPerSec?: number;
    critChance?: number;
    chakraRegenMult?: number;
    cooldownMult?: number;
  };
  ultimate: {
    name: string;
    description: string;
    damage: number;
    chakraCost: number;
    cooldown: number;
    element: ElementType;
    color: string;
    radius: number;
  };
}

export interface LineageDef {
  id: string;
  name: string;
  rarity: Rarity;
  auraColor: string;
  damageMult: number;
  chakraBonus: number;
  passiveDesc: string;
  levelReq: number;
}

export type SkillBehavior = 'projectile' | 'aoe' | 'dash' | 'buff' | 'heal' | 'beam' | 'meteor';

export interface SkillDef {
  id: string;
  name: string;
  behavior: SkillBehavior;
  element: ElementType;
  damage: number;
  chakraCost: number;
  cooldown: number;
  unlockLevel: number;
  rarity: Rarity;
  color: string;
  description: string;
  radius: number;
  pierce?: boolean;
  stunSec?: number;
  buffMult?: number;
  buffDuration?: number;
  healPct?: number;
}

export type GearSlot = 'weapon' | 'armor' | 'charm';

export interface GearDef {
  id: string;
  name: string;
  slot: GearSlot;
  rarity: Rarity;
  atkBonus: number;
  hpBonus: number;
  chakraBonus: number;
  cost: number;
  description: string;
}

export interface QuestDef {
  id: string;
  title: string;
  description: string;
  target: number;
  statKey: 'kills' | 'bossKills' | 'summons' | 'level' | 'skillsUnlocked' | 'mapsUnlocked';
  rewards: {
    xp: number;
    coins: number;
    tokens: number;
  };
}

export type MapTheme = 'forest' | 'desert' | 'dojo' | 'hideout' | 'cave' | 'boss_arena' | 'summit';

export interface MapDef {
  id: string;
  index: number;
  name: string;
  theme: MapTheme;
  unlockLevel: number;
  description: string;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  fogDensity: number;
  groundColor: string;
  accentColor: string;
  ambientColor: string;
  sunColor: string;
  musicMood: 'bamboo' | 'dune' | 'dojo' | 'shadow' | 'crystal' | 'boss' | 'celestial';
  enemyName: string;
  enemyColor: string;
  eliteName: string;
  bossName: string;
  bossColor: string;
  bossScale: number;
  arenaRadius: number;
}

export interface SaveData {
  level: number;
  xp: number;
  coins: number;
  tokens: number;
  selectedHero: string;
  equippedLineage: string | null;
  ownedLineages: Record<string, number>; // lineageId -> count (1 = rank 0, 6 = rank 5)
  statPoints: number;
  stats: {
    health: number;
    chakra: number;
    attack: number;
  };
  mastery: number;
  equippedSkills: string[];
  ownedGear: string[];
  equippedGear: Record<GearSlot, string>;
  gearUpgrades: Record<string, number>; // gearId -> +0..+5
  selectedMapIndex: number;
  quests: {
    kills: number;
    bossKills: number;
    summons: number;
    claimed: Record<string, boolean>;
  };
  settings: {
    quality: GraphicsQuality;
    muted: boolean;
    mobileControls: 'auto' | 'on' | 'off';
  };
}

export interface DamageNumberEvent {
  id: number;
  x: number; // normalized screen 0..1
  y: number; // normalized screen 0..1
  amount: number;
  crit: boolean;
  heal?: boolean;
  color: string;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  chakra: number;
  maxChakra: number;
  cooldowns: Record<string, number>; // skillId or 'ultimate' -> remaining seconds
  lockedEnemyName: string | null;
  boss: {
    name: string;
    hp: number;
    maxHp: number;
    phase: number;
    telegraph: string | null;
  } | null;
  wave: number;
  enemiesAlive: number;
  comboStep: number;
  isDead: boolean;
  respawnTimer: number;
  fps: number;
}
