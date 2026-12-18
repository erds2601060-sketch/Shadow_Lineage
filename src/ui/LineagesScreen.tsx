import React from 'react';
import { Check, Lock, Sparkles, X } from 'lucide-react';
import { LINEAGES } from '../data/lineages';
import { RARITY_COLORS, SUMMON_ODDS } from '../data/types';
import { useGameStore } from '../store/useGameStore';

export const LineagesScreen: React.FC = () => {
  const { save, summonLineage, equipLineage, lastSummon, clearLastSummon } = useGameStore();

  return (
    <div className="mx-auto max-w-7xl p-4">
      {/* Summon Shrine */}
      <div className="ninja-panel mb-6 border-purple-500/40 p-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h2 className="font-anime text-3xl text-purple-300">BLOODLINE SUMMON SHRINE</h2>
            <p className="text-sm text-slate-300">
              Awaken ancient lineages for glowing chakra auras, damage multipliers, and bonus chakra. Duplicates raise{' '}
              <span className="text-amber-300 font-semibold">Awakening Rank (+10% dmg each, max 5)</span> and grant +50 coins!
            </p>
            <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
              {SUMMON_ODDS.map((o) => (
                <span
                  key={o.rarity}
                  className="rounded-full border px-2.5 py-0.5"
                  style={{ color: RARITY_COLORS[o.rarity], borderColor: `${RARITY_COLORS[o.rarity]}66` }}
                >
                  {o.rarity}: {o.weight}%
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-col items-start md:items-end gap-2">
            <button
              onClick={() => summonLineage()}
              disabled={save.tokens < 1}
              className="ninja-btn flex items-center gap-2 px-6 py-3 text-base"
            >
              <Sparkles className="h-5 w-5 text-amber-300" />
              Summon Lineage (1 Token)
            </button>
            <span className="text-xs text-slate-400">
              Tokens available: <b className="text-purple-300">{save.tokens}</b> (Earn from bosses, quests & every 5 levels)
            </span>
          </div>
        </div>
      </div>

      {/* Animated Summon Reveal Modal */}
      {lastSummon && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div
            className="animate-reveal relative w-full max-w-md rounded-2xl border-2 bg-[#141421] p-6 text-center shadow-2xl"
            style={{
              borderColor: RARITY_COLORS[lastSummon.lineage.rarity],
              boxShadow: `0 0 45px ${lastSummon.lineage.auraColor}55`,
            }}
          >
            <button
              onClick={clearLastSummon}
              className="absolute right-3 top-3 rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <div
              className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full border-2"
              style={{
                borderColor: lastSummon.lineage.auraColor,
                background: `radial-gradient(circle, ${lastSummon.lineage.auraColor}66, transparent)`,
              }}
            >
              <Sparkles className="h-8 w-8" style={{ color: lastSummon.lineage.auraColor }} />
            </div>
            <div
              className="text-xs font-bold uppercase tracking-widest"
              style={{ color: RARITY_COLORS[lastSummon.lineage.rarity] }}
            >
              {lastSummon.lineage.rarity} Lineage Awakened
            </div>
            <h3 className="font-anime mt-1 text-4xl text-white">{lastSummon.lineage.name}</h3>
            <p className="mt-2 text-sm text-slate-300">{lastSummon.lineage.passiveDesc}</p>
            <div className="mt-3 flex justify-center gap-4 text-xs font-bold">
              <span className="text-amber-300">x{lastSummon.lineage.damageMult} Damage</span>
              <span className="text-cyan-300">+{lastSummon.lineage.chakraBonus} Chakra</span>
            </div>
            {lastSummon.isDuplicate && (
              <div className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-amber-200">
                Duplicate! Awakening Rank {lastSummon.awakeningRank}/5 &middot; +{lastSummon.bonusCoins} Coins
              </div>
            )}
            <button onClick={clearLastSummon} className="ninja-btn mt-5 w-full">
              Continue
            </button>
          </div>
        </div>
      )}

      {/* Lineage Collection Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {LINEAGES.map((ln) => {
          const count = save.ownedLineages[ln.id] || 0;
          const owned = count > 0;
          const rank = Math.min(5, Math.max(0, count - 1));
          const equipped = save.equippedLineage === ln.id;
          const levelOk = save.level >= ln.levelReq;
          const col = RARITY_COLORS[ln.rarity];

          return (
            <div
              key={ln.id}
              className={`ninja-panel flex flex-col justify-between p-4 transition ${
                owned ? 'opacity-100' : 'opacity-55'
              }`}
              style={{
                borderColor: equipped ? ln.auraColor : owned ? `${col}55` : undefined,
              }}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-anime text-xl leading-tight" style={{ color: col }}>
                    {ln.name}
                  </h4>
                  <span
                    className="rounded-full border px-2 py-0.5 text-[10px] font-bold"
                    style={{ color: col, borderColor: `${col}66` }}
                  >
                    {ln.rarity}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-300">{ln.passiveDesc}</p>
                <div className="mt-2 flex items-center gap-3 text-xs font-semibold">
                  <span className="text-amber-300">x{ln.damageMult} Dmg</span>
                  <span className="text-cyan-300">+{ln.chakraBonus} CK</span>
                </div>
                {owned && (
                  <div className="mt-1 text-[11px] text-purple-300">
                    Awakening Rank: {rank}/5 (+{rank * 10}% Dmg)
                  </div>
                )}
              </div>

              <div className="mt-3">
                {!owned ? (
                  <div className="rounded-lg border border-slate-800 bg-black/40 py-1.5 text-center text-xs text-slate-500">
                    Not Awakened
                  </div>
                ) : !levelOk ? (
                  <div className="flex items-center justify-center gap-1 rounded-lg border border-slate-800 bg-black/40 py-1.5 text-xs text-slate-400">
                    <Lock className="h-3.5 w-3.5" /> Needs Lv.{ln.levelReq}
                  </div>
                ) : (
                  <button
                    onClick={() => equipLineage(ln.id)}
                    disabled={equipped}
                    className="ninja-btn flex w-full items-center justify-center gap-1 text-xs"
                  >
                    {equipped ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" /> Equipped
                      </>
                    ) : (
                      'Equip Lineage'
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
