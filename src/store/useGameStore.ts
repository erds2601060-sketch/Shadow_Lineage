import { create } from 'zustand';
import { HEROES } from '../data/heroes';
import { GEAR_ITEMS } from '../data/items';
import { LINEAGES } from '../data/lineages';
import { MAPS } from '../data/maps';
import { QUESTS } from '../data/quests';
import { SKILLS } from '../data/skills';
import {
  DamageNumberEvent,
  GearSlot,
  GraphicsQuality,
  HudSnapshot,
  LineageDef,
  NavTab,
  Rarity,
  SaveData,
  SUMMON_ODDS,
} from '../data/types';

const SAVE_KEY = 'shadow_lineage_3d_save_v1';

export const xpNeededForLevel = (level: number) => 45 + level * level * 7;

const createDefaultSave = (): SaveData => ({
  level: 1,
  xp: 0,
  coins: 120,
  tokens: 3,
  selectedHero: 'kaito',
  equippedLineage: null,
  ownedLineages: {},
  statPoints: 0,
  stats: { health: 0, chakra: 0, attack: 0 },
  mastery: 0,
  equippedSkills: ['ember_orb', 'kunai_volley'],
  ownedGear: ['w_iron_kunai', 'a_cloth_vest', 'c_wooden_tag'],
  equippedGear: {
    weapon: 'w_iron_kunai',
    armor: 'a_cloth_vest',
    charm: 'c_wooden_tag',
  },
  gearUpgrades: {},
  selectedMapIndex: 0,
  quests: {
    kills: 0,
    bossKills: 0,
    summons: 0,
    claimed: {},
  },
  settings: {
    quality: 'medium',
    muted: false,
    mobileControls: 'auto',
  },
});

const loadSave = (): SaveData => {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const def = createDefaultSave();
    return {
      ...def,
      ...parsed,
      stats: { ...def.stats, ...(parsed.stats || {}) },
      equippedGear: { ...def.equippedGear, ...(parsed.equippedGear || {}) },
      quests: { ...def.quests, ...(parsed.quests || {}), claimed: { ...(parsed.quests?.claimed || {}) } },
      settings: { ...def.settings, ...(parsed.settings || {}) },
    };
  } catch {
    return createDefaultSave();
  }
};

const persistSave = (save: SaveData) => {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // ignore storage quota errors
  }
};

export interface ToastMessage {
  id: number;
  text: string;
  color?: string;
}

export interface SummonResult {
  lineage: LineageDef;
  isDuplicate: boolean;
  awakeningRank: number;
  bonusCoins: number;
}

interface GameStore {
  save: SaveData;
  activeTab: NavTab;
  hud: HudSnapshot;
  damageNumbers: DamageNumberEvent[];
  toasts: ToastMessage[];
  lastSummon: SummonResult | null;

  setTab: (tab: NavTab) => void;
  pushToast: (text: string, color?: string) => void;
  setHud: (hud: HudSnapshot) => void;
  pushDamageNumber: (ev: Omit<DamageNumberEvent, 'id'>) => void;
  clearDamageNumber: (id: number) => void;

  selectHero: (heroId: string) => void;
  selectMap: (index: number) => void;
  equipSkill: (skillId: string) => void;
  allocateStat: (stat: 'health' | 'chakra' | 'attack') => void;
  buyOrEquipGear: (gearId: string) => void;
  upgradeGear: (gearId: string) => void;
  summonLineage: () => SummonResult | null;
  clearLastSummon: () => void;
  equipLineage: (lineageId: string) => void;
  claimQuest: (questId: string) => void;

  grantCombatRewards: (xp: number, coins: number, isBoss?: boolean) => void;
  addMastery: (amount: number) => void;
  setQuality: (quality: GraphicsQuality) => void;
  toggleMute: () => void;
  setMobileControls: (mode: 'auto' | 'on' | 'off') => void;
  resetSave: () => void;
}

let nextToastId = 1;
let nextDmgId = 1;

function applyXpGain(save: SaveData, amount: number, onToast: (t: string, c?: string) => void): SaveData {
  let { level, xp, statPoints, tokens } = save;
  xp += amount;
  while (level < 100 && xp >= xpNeededForLevel(level)) {
    xp -= xpNeededForLevel(level);
    level += 1;
    statPoints += 3;
    onToast(`LEVEL UP! Shinobi Lv.${level}`, '#ffd45a');
    if (level % 5 === 0) {
      tokens += 1;
      onToast('+1 Lineage Token!', '#9b6bff');
    }
    const unlocked = SKILLS.filter((s) => s.unlockLevel === level);
    for (const sk of unlocked) {
      onToast(`Skill Unlocked: ${sk.name}`, sk.color);
    }
  }
  if (level >= 100) xp = 0;
  return { ...save, level, xp, statPoints, tokens };
}

export const useGameStore = create<GameStore>((set, get) => ({
  save: loadSave(),
  activeTab: 'Play',
  hud: {
    hp: 120,
    maxHp: 120,
    chakra: 70,
    maxChakra: 70,
    cooldowns: {},
    lockedEnemyName: null,
    boss: null,
    wave: 1,
    enemiesAlive: 0,
    comboStep: 0,
    isDead: false,
    respawnTimer: 0,
    fps: 60,
  },
  damageNumbers: [],
  toasts: [],
  lastSummon: null,

  setTab: (tab) => set({ activeTab: tab }),

  pushToast: (text, color = '#ffd45a') => {
    const id = nextToastId++;
    set((s) => ({ toasts: [...s.toasts.slice(-4), { id, text, color }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 2600);
  },

  setHud: (hud) => set({ hud }),

  pushDamageNumber: (ev) => {
    const id = nextDmgId++;
    set((s) => ({
      damageNumbers: [...s.damageNumbers.slice(-18), { ...ev, id }],
    }));
    setTimeout(() => {
      get().clearDamageNumber(id);
    }, 850);
  },

  clearDamageNumber: (id) =>
    set((s) => ({ damageNumbers: s.damageNumbers.filter((d) => d.id !== id) })),

  selectHero: (heroId) => {
    const hero = HEROES.find((h) => h.id === heroId);
    if (!hero) return;
    const { save, pushToast } = get();
    if (save.level < hero.unlockLevel) {
      pushToast(`Unlocks at Level ${hero.unlockLevel}`, '#ff4d6d');
      return;
    }
    const next = { ...save, selectedHero: heroId };
    persistSave(next);
    set({ save: next });
    pushToast(`Hero Selected: ${hero.name}`, hero.primaryColor);
  },

  selectMap: (index) => {
    const map = MAPS[index];
    if (!map) return;
    const { save, pushToast } = get();
    if (save.level < map.unlockLevel) {
      pushToast(`${map.name} unlocks at Level ${map.unlockLevel}`, '#ff4d6d');
      return;
    }
    const next = { ...save, selectedMapIndex: index };
    persistSave(next);
    set({ save: next });
    pushToast(`Traveled to ${map.name}`, map.accentColor);
  },

  equipSkill: (skillId) => {
    const { save, pushToast } = get();
    const sk = SKILLS.find((s) => s.id === skillId);
    if (!sk || save.level < sk.unlockLevel) return;
    const exists = save.equippedSkills.includes(skillId);
    let equippedSkills: string[];
    if (exists) {
      equippedSkills = save.equippedSkills.filter((id) => id !== skillId);
    } else {
      if (save.equippedSkills.length >= 4) {
        pushToast('Hotbar full (max 4 skills). Unequip one first.', '#ff4d6d');
        return;
      }
      equippedSkills = [...save.equippedSkills, skillId];
    }
    const next = { ...save, equippedSkills };
    persistSave(next);
    set({ save: next });
  },

  allocateStat: (stat) => {
    const { save } = get();
    if (save.statPoints < 1) return;
    const next: SaveData = {
      ...save,
      statPoints: save.statPoints - 1,
      stats: { ...save.stats, [stat]: save.stats[stat] + 1 },
    };
    persistSave(next);
    set({ save: next });
  },

  buyOrEquipGear: (gearId) => {
    const gear = GEAR_ITEMS.find((g) => g.id === gearId);
    if (!gear) return;
    const { save, pushToast } = get();
    const owned = save.ownedGear.includes(gearId);
    if (!owned) {
      if (save.coins < gear.cost) {
        pushToast('Not enough coins!', '#ff4d6d');
        return;
      }
      const next: SaveData = {
        ...save,
        coins: save.coins - gear.cost,
        ownedGear: [...save.ownedGear, gearId],
        equippedGear: { ...save.equippedGear, [gear.slot]: gearId },
      };
      persistSave(next);
      set({ save: next });
      pushToast(`Purchased & Equipped ${gear.name}`, '#ffd45a');
    } else {
      const next: SaveData = {
        ...save,
        equippedGear: { ...save.equippedGear, [gear.slot]: gearId },
      };
      persistSave(next);
      set({ save: next });
      pushToast(`Equipped ${gear.name}`, '#3fa0ff');
    }
  },

  upgradeGear: (gearId) => {
    const { save, pushToast } = get();
    if (!save.ownedGear.includes(gearId)) return;
    const tier = save.gearUpgrades[gearId] || 0;
    if (tier >= 5) return;
    const cost = 60 * (tier + 1) * (tier + 1);
    if (save.coins < cost) {
      pushToast(`Need ${cost} coins to upgrade`, '#ff4d6d');
      return;
    }
    const next: SaveData = {
      ...save,
      coins: save.coins - cost,
      gearUpgrades: { ...save.gearUpgrades, [gearId]: tier + 1 },
    };
    persistSave(next);
    set({ save: next });
    pushToast(`Upgraded to +${tier + 1}!`, '#ffd45a');
  },

  summonLineage: () => {
    const { save, pushToast } = get();
    if (save.tokens < 1) {
      pushToast('Not enough Lineage Tokens!', '#ff4d6d');
      return null;
    }

    const roll = Math.random() * 100;
    let acc = 0;
    let chosenRarity: Rarity = 'Common';
    for (const o of SUMMON_ODDS) {
      acc += o.weight;
      if (roll < acc) {
        chosenRarity = o.rarity;
        break;
      }
    }
    const pool = LINEAGES.filter((l) => l.rarity === chosenRarity);
    const lineage = pool[Math.floor(Math.random() * pool.length)] || LINEAGES[0];
    const prevCount = save.ownedLineages[lineage.id] || 0;
    const isDuplicate = prevCount > 0;
    const newCount = prevCount + 1;
    const awakeningRank = Math.min(5, newCount - 1);
    const bonusCoins = isDuplicate ? 50 : 0;

    let equippedLineage = save.equippedLineage;
    if (!equippedLineage && save.level >= lineage.levelReq) {
      equippedLineage = lineage.id;
    }

    const next: SaveData = {
      ...save,
      tokens: save.tokens - 1,
      coins: save.coins + bonusCoins,
      equippedLineage,
      ownedLineages: { ...save.ownedLineages, [lineage.id]: newCount },
      quests: { ...save.quests, summons: save.quests.summons + 1 },
    };
    persistSave(next);
    set({ save: next });

    const result: SummonResult = { lineage, isDuplicate, awakeningRank, bonusCoins };
    set({ lastSummon: result });
    return result;
  },

  clearLastSummon: () => set({ lastSummon: null }),

  equipLineage: (lineageId) => {
    const { save, pushToast } = get();
    const ln = LINEAGES.find((l) => l.id === lineageId);
    if (!ln || !save.ownedLineages[lineageId]) return;
    if (save.level < ln.levelReq) {
      pushToast(`Requires Level ${ln.levelReq}`, '#ff4d6d');
      return;
    }
    const next = { ...save, equippedLineage: lineageId };
    persistSave(next);
    set({ save: next });
    pushToast(`Lineage Equipped: ${ln.name}`, ln.auraColor);
  },

  claimQuest: (questId) => {
    const q = QUESTS.find((item) => item.id === questId);
    if (!q) return;
    const { save, pushToast } = get();
    if (save.quests.claimed[questId]) return;

    const progress = getQuestProgress(save, q.statKey);
    if (progress < q.target) return;

    let next: SaveData = {
      ...save,
      coins: save.coins + q.rewards.coins,
      tokens: save.tokens + q.rewards.tokens,
      quests: {
        ...save.quests,
        claimed: { ...save.quests.claimed, [questId]: true },
      },
    };
    next = applyXpGain(next, q.rewards.xp, pushToast);
    persistSave(next);
    set({ save: next });
    pushToast(`Quest Claimed: ${q.title}!`, '#ffd45a');
  },

  grantCombatRewards: (xp, coins, isBoss = false) => {
    const { save, pushToast } = get();
    let next: SaveData = {
      ...save,
      coins: save.coins + coins,
      mastery: save.mastery + (isBoss ? 15 : 3),
      quests: {
        ...save.quests,
        kills: save.quests.kills + 1,
        bossKills: save.quests.bossKills + (isBoss ? 1 : 0),
      },
    };
    next = applyXpGain(next, xp, pushToast);
    persistSave(next);
    set({ save: next });
  },

  addMastery: (amount) => {
    const { save } = get();
    const next = { ...save, mastery: save.mastery + amount };
    persistSave(next);
    set({ save: next });
  },

  setQuality: (quality) => {
    const { save } = get();
    const next = { ...save, settings: { ...save.settings, quality } };
    persistSave(next);
    set({ save: next });
  },

  toggleMute: () => {
    const { save } = get();
    const next = { ...save, settings: { ...save.settings, muted: !save.settings.muted } };
    persistSave(next);
    set({ save: next });
  },

  setMobileControls: (mobileControls) => {
    const { save } = get();
    const next = { ...save, settings: { ...save.settings, mobileControls } };
    persistSave(next);
    set({ save: next });
  },

  resetSave: () => {
    const fresh = createDefaultSave();
    persistSave(fresh);
    set({ save: fresh, lastSummon: null });
    get().pushToast('Save data reset.', '#ff4d6d');
  },
}));

export function getQuestProgress(save: SaveData, statKey: string): number {
  switch (statKey) {
    case 'kills':
      return save.quests.kills;
    case 'bossKills':
      return save.quests.bossKills;
    case 'summons':
      return save.quests.summons;
    case 'level':
      return save.level;
    case 'skillsUnlocked':
      return SKILLS.filter((s) => s.unlockLevel <= save.level).length;
    case 'mapsUnlocked':
      return MAPS.filter((m) => m.unlockLevel <= save.level).length;
    default:
      return 0;
  }
}

export function computePlayerStats(save: SaveData) {
  const hero = HEROES.find((h) => h.id === save.selectedHero) || HEROES[0];
  const lineage = LINEAGES.find((l) => l.id === save.equippedLineage) || null;
  const awakeningRank = lineage ? Math.min(5, (save.ownedLineages[lineage.id] || 1) - 1) : 0;
  const lineageMult = lineage ? lineage.damageMult * (1 + 0.1 * awakeningRank) : 1;

  let gearAtk = 0;
  let gearHp = 0;
  let gearChakra = 0;
  (['weapon', 'armor', 'charm'] as GearSlot[]).forEach((slot) => {
    const id = save.equippedGear[slot];
    const item = GEAR_ITEMS.find((g) => g.id === id);
    if (item) {
      const upg = 1 + (save.gearUpgrades[id] || 0) * 0.2;
      gearAtk += Math.round(item.atkBonus * upg);
      gearHp += Math.round(item.hpBonus * upg);
      gearChakra += Math.round(item.chakraBonus * upg);
    }
  });

  const masteryBonus = 1 + Math.min(0.5, save.mastery * 0.001);
  const maxHp = 110 + save.level * 14 + save.stats.health * 12 + gearHp;
  const maxChakra =
    65 + save.level * 4 + save.stats.chakra * 6 + gearChakra + (lineage ? lineage.chakraBonus : 0);
  const attack =
    (12 + save.level * 2.1 + save.stats.attack * 2.5 + gearAtk) *
    lineageMult *
    (hero.bonuses.damageMult || 1) *
    masteryBonus;
  const critChance = 0.08 + (hero.bonuses.critChance || 0);
  const moveSpeed = 10.5 * (hero.bonuses.speedMult || 1);
  const cooldownMult = hero.bonuses.cooldownMult || 1;
  const chakraRegen = 6.5 * (hero.bonuses.chakraRegenMult || 1);
  const hpRegen = hero.bonuses.hpRegenPerSec || 0;

  return {
    hero,
    lineage,
    awakeningRank,
    lineageMult,
    maxHp,
    maxChakra,
    attack,
    critChance,
    moveSpeed,
    cooldownMult,
    chakraRegen,
    hpRegen,
  };
}
