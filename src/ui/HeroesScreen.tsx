import React from 'react';
import { Check, Lock, Sparkles } from 'lucide-react';
import { HEROES } from '../data/heroes';
import { useGameStore } from '../store/useGameStore';

const HeroPortrait: React.FC<{ color: string; eye: string; scarf: string }> = ({ color, eye, scarf }) => (
  <svg viewBox="0 0 80 80" className="h-16 w-16 shrink-0 rounded-xl border border-[#282840] bg-[#0b0b14] p-1">
    <path d="M16 74 Q40 58 64 74" fill={scarf} />
    <circle cx="40" cy="40" r="22" fill="#f5d0b5" />
    <path d="M18 35 L40 12 L62 35 Z" fill="#181826" />
    <rect x="16" y="25" width="48" height="9" rx="2" fill="#151522" />
    <rect x="30" y="26" width="20" height="7" rx="1" fill="#cbd5e1" />
    <rect x="27" y="42" width="8" height="4" rx="1" fill={eye} />
    <rect x="45" y="42" width="8" height="4" rx="1" fill={eye} />
    <circle cx="40" cy="40" r="36" fill="none" stroke={color} strokeWidth="2" strokeOpacity="0.4" />
  </svg>
);

export const HeroesScreen: React.FC = () => {
  const { save, selectHero } = useGameStore();

  return (
    <div className="mx-auto max-w-7xl p-4">
      <div className="mb-4">
        <h2 className="font-anime text-3xl text-amber-300">SHINOBI ROSTER</h2>
        <p className="text-sm text-slate-400">
          Choose your hero. Each shinobi brings a unique fighting style, passive trait, and Ultimate Jutsu.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {HEROES.map((hero) => {
          const unlocked = save.level >= hero.unlockLevel;
          const selected = save.selectedHero === hero.id;
          return (
            <div
              key={hero.id}
              className="ninja-panel flex flex-col justify-between p-4 transition hover:border-purple-500/60"
              style={{
                borderColor: selected ? hero.primaryColor : undefined,
                boxShadow: selected ? `0 0 20px ${hero.primaryColor}33` : undefined,
              }}
            >
              <div>
                <div className="flex items-center gap-3">
                  <HeroPortrait color={hero.primaryColor} eye={hero.eyeColor} scarf={hero.scarfColor} />
                  <div>
                    <h3 className="font-anime text-2xl leading-none" style={{ color: hero.primaryColor }}>
                      {hero.name}
                    </h3>
                    <div className="text-xs font-semibold text-slate-300">{hero.title}</div>
                    <div className="text-[11px] text-slate-400">{hero.style}</div>
                  </div>
                </div>

                <div className="mt-3 space-y-2 text-xs">
                  <div className="rounded-lg bg-black/40 p-2">
                    <span className="font-bold text-purple-300">Passive — {hero.passiveName}: </span>
                    <span className="text-slate-300">{hero.passiveDesc}</span>
                  </div>
                  <div className="rounded-lg bg-black/40 p-2">
                    <div className="flex items-center gap-1 font-bold text-amber-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      Ultimate: {hero.ultimate.name}
                    </div>
                    <p className="mt-0.5 text-slate-400">{hero.ultimate.description}</p>
                  </div>
                </div>
              </div>

              <div className="mt-4">
                {unlocked ? (
                  <button
                    onClick={() => selectHero(hero.id)}
                    disabled={selected}
                    className="ninja-btn flex w-full items-center justify-center gap-1.5 text-sm"
                  >
                    {selected ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-400" /> Selected
                      </>
                    ) : (
                      'Select Hero'
                    )}
                  </button>
                ) : (
                  <div className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-black/40 py-2 text-xs font-semibold text-slate-400">
                    <Lock className="h-3.5 w-3.5" /> Unlocks at Level {hero.unlockLevel}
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
