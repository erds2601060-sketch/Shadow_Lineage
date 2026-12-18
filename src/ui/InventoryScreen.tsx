import React from 'react';
import { ArrowUpCircle, Check, Coins, Shield, Sparkles, Swords } from 'lucide-react';
import { GEAR_ITEMS } from '../data/items';
import { GearSlot, RARITY_COLORS } from '../data/types';
import { computePlayerStats, useGameStore } from '../store/useGameStore';

export const InventoryScreen: React.FC = () => {
  const { save, allocateStat, buyOrEquipGear, upgradeGear } = useGameStore();
  const stats = computePlayerStats(save);

  const slots: { slot: GearSlot; label: string; icon: React.ReactNode }[] = [
    { slot: 'weapon', label: 'Weapons', icon: <Swords className="h-4 w-4 text-rose-400" /> },
    { slot: 'armor', label: 'Armor', icon: <Shield className="h-4 w-4 text-blue-400" /> },
    { slot: 'charm', label: 'Charms', icon: <Sparkles className="h-4 w-4 text-purple-400" /> },
  ];

  return (
    <div className="mx-auto max-w-7xl p-4 space-y-6">
      {/* Stat Points & Mastery */}
      <div className="ninja-panel p-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h2 className="font-anime text-3xl text-amber-300">
              SHINOBI STATS &amp; MASTERY
            </h2>
            <p className="text-sm text-slate-300">
              Available Stat Points: <b className="text-amber-300">{save.statPoints}</b> &middot; Combat Mastery:{' '}
              <b className="text-purple-300">{save.mastery}</b> (+{Math.min(50, Math.floor(save.mastery * 0.1))}% dmg)
            </p>
            <div className="mt-2 flex flex-wrap gap-4 text-xs font-semibold text-slate-300">
              <span>Max HP: <b className="text-rose-400">{stats.maxHp}</b></span>
              <span>Max Chakra: <b className="text-cyan-400">{stats.maxChakra}</b></span>
              <span>Attack Power: <b className="text-amber-300">{stats.attack.toFixed(1)}</b></span>
              <span>Crit Chance: <b className="text-purple-300">{Math.round(stats.critChance * 100)}%</b></span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                ['health', '+12 Max HP'],
                ['chakra', '+6 Max Chakra'],
                ['attack', '+2.5 Attack'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => allocateStat(key)}
                disabled={save.statPoints < 1}
                className="ninja-btn text-xs"
              >
                {label} ({save.stats[key]})
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Gear Sections */}
      {slots.map(({ slot, label, icon }) => (
        <div key={slot}>
          <h3 className="mb-3 flex items-center gap-2 font-anime text-2xl text-white">
            {icon}
            {label}
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {GEAR_ITEMS.filter((g) => g.slot === slot).map((gear) => {
              const owned = save.ownedGear.includes(gear.id);
              const equipped = save.equippedGear[slot] === gear.id;
              const tier = save.gearUpgrades[gear.id] || 0;
              const upgCost = 60 * (tier + 1) * (tier + 1);
              const rCol = RARITY_COLORS[gear.rarity];

              return (
                <div
                  key={gear.id}
                  className="ninja-panel flex flex-col justify-between p-3.5"
                  style={{ borderColor: equipped ? rCol : undefined }}
                >
                  <div>
                    <div className="flex items-start justify-between gap-1">
                      <h4 className="font-bold text-sm" style={{ color: rCol }}>
                        {gear.name} {tier > 0 ? `+${tier}` : ''}
                      </h4>
                      <span
                        className="rounded-full border px-1.5 py-0.5 text-[10px] font-bold"
                        style={{ color: rCol, borderColor: `${rCol}66` }}
                      >
                        {gear.rarity}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">{gear.description}</p>
                    <div className="mt-2 space-y-0.5 text-xs text-slate-200">
                      {gear.atkBonus > 0 && <div>+{Math.round(gear.atkBonus * (1 + tier * 0.2))} Attack</div>}
                      {gear.hpBonus > 0 && <div>+{Math.round(gear.hpBonus * (1 + tier * 0.2))} Max HP</div>}
                      {gear.chakraBonus > 0 && <div>+{Math.round(gear.chakraBonus * (1 + tier * 0.2))} Chakra</div>}
                    </div>
                  </div>

                  <div className="mt-3 space-y-1.5">
                    <button
                      onClick={() => buyOrEquipGear(gear.id)}
                      disabled={equipped || (!owned && save.coins < gear.cost)}
                      className="ninja-btn flex w-full items-center justify-center gap-1 text-xs"
                    >
                      {equipped ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" /> Equipped
                        </>
                      ) : owned ? (
                        'Equip'
                      ) : (
                        <>
                          <Coins className="h-3.5 w-3.5 text-amber-300" /> Buy ({gear.cost})
                        </>
                      )}
                    </button>

                    {owned && (
                      <button
                        onClick={() => upgradeGear(gear.id)}
                        disabled={tier >= 5 || save.coins < upgCost}
                        className="flex w-full items-center justify-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 py-1.5 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/20 disabled:opacity-40"
                      >
                        <ArrowUpCircle className="h-3.5 w-3.5" />
                        {tier >= 5 ? 'Maxed (+5)' : `Upgrade (${upgCost} coins)`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};
