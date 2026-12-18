import React from 'react';
import { CheckCircle2, Gift } from 'lucide-react';
import { QUESTS } from '../data/quests';
import { getQuestProgress, useGameStore } from '../store/useGameStore';

export const QuestsScreen: React.FC = () => {
  const { save, claimQuest } = useGameStore();

  return (
    <div className="mx-auto max-w-4xl p-4">
      <div className="mb-4">
        <h2 className="font-anime text-3xl text-amber-300">SHINOBI MISSIONS &amp; QUESTS</h2>
        <p className="text-sm text-slate-400">Complete milestones to earn XP, coins, and Lineage Tokens.</p>
      </div>

      <div className="space-y-3">
        {QUESTS.map((q) => {
          const prog = Math.min(q.target, getQuestProgress(save, q.statKey));
          const claimed = !!save.quests.claimed[q.id];
          const ready = prog >= q.target && !claimed;
          const pct = Math.min(100, (prog / q.target) * 100);

          return (
            <div key={q.id} className="ninja-panel flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-anime text-2xl text-white">{q.title}</h3>
                  {claimed && (
                    <span className="flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Claimed
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-300">{q.description}</p>
                <div className="mt-2 flex items-center gap-3">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-black border border-slate-800">
                    <div
                      className="h-full bg-gradient-to-r from-purple-500 to-amber-400 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-xs font-bold text-slate-300">
                    {prog}/{q.target}
                  </span>
                </div>
                <div className="mt-1.5 text-[11px] font-semibold text-amber-300">
                  Rewards: +{q.rewards.xp} XP &middot; +{q.rewards.coins} Coins &middot; +{q.rewards.tokens} Tokens
                </div>
              </div>

              <button
                onClick={() => claimQuest(q.id)}
                disabled={!ready}
                className="ninja-btn flex shrink-0 items-center justify-center gap-1.5 px-5 py-2.5 text-sm"
              >
                <Gift className="h-4 w-4 text-amber-300" />
                {claimed ? 'Done' : ready ? 'Claim Reward' : 'In Progress'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
