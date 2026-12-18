import React, { useState } from 'react';
import { Check, Lock } from 'lucide-react';
import { SKILLS } from '../data/skills';
import { ElementType, RARITY_COLORS } from '../data/types';
import { useGameStore } from '../store/useGameStore';

const ELEMENTS: ('all' | ElementType)[] = ['all', 'fire', 'wind', 'water', 'lightning', 'shadow', 'earth', 'physical'];

export const SkillsScreen: React.FC = () => {
  const { save, equipSkill } = useGameStore();
  const [filter, setFilter] = useState<'all' | ElementType>('all');

  const list = filter === 'all' ? SKILLS : SKILLS.filter((s) => s.element === filter);

  return (
    <div className="mx-auto max-w-7xl p-4">
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-anime text-3xl text-cyan-300">JUTSU ARCHIVE ({SKILLS.length} SKILLS)</h2>
          <p className="text-sm text-slate-400">
            Equip up to 4 skills to your combat hotbar (Keys 1–4). Equipped:{' '}
            <b className="text-white">{save.equippedSkills.length}/4</b>
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {ELEMENTS.map((el) => (
            <button
              key={el}
              onClick={() => setFilter(el)}
              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold capitalize transition ${
                filter === el
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                  : 'border-[#282840] bg-[#141421] text-slate-400 hover:text-white'
              }`}
            >
              {el}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {list.map((sk) => {
          const unlocked = save.level >= sk.unlockLevel;
          const equipped = save.equippedSkills.includes(sk.id);
          const rCol = RARITY_COLORS[sk.rarity];

          return (
            <div
              key={sk.id}
              className="ninja-panel flex flex-col justify-between p-3.5"
              style={{ borderColor: equipped ? sk.color : undefined }}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-anime text-xl leading-tight" style={{ color: sk.color }}>
                    {sk.name}
                  </h4>
                  <span
                    className="rounded-full border px-2 py-0.5 text-[10px] font-bold"
                    style={{ color: rCol, borderColor: `${rCol}66` }}
                  >
                    {sk.rarity}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] uppercase tracking-wider text-slate-400">
                  {sk.element} &middot; {sk.behavior}
                </div>
                <p className="mt-1.5 text-xs text-slate-300">{sk.description}</p>
                <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-semibold text-slate-300">
                  <span>Dmg: {sk.damage || 'Utility'}</span>
                  <span className="text-cyan-300">CK: {sk.chakraCost}</span>
                  <span className="text-purple-300">CD: {sk.cooldown}s</span>
                </div>
              </div>

              <div className="mt-3">
                {unlocked ? (
                  <button
                    onClick={() => equipSkill(sk.id)}
                    className={`ninja-btn flex w-full items-center justify-center gap-1 text-xs ${
                      equipped ? 'border-emerald-400/70' : ''
                    }`}
                  >
                    {equipped ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" /> Equipped (Click to Remove)
                      </>
                    ) : (
                      'Equip to Hotbar'
                    )}
                  </button>
                ) : (
                  <div className="flex items-center justify-center gap-1 rounded-lg border border-slate-800 bg-black/40 py-1.5 text-xs text-slate-400">
                    <Lock className="h-3.5 w-3.5" /> Unlocks at Level {sk.unlockLevel}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
