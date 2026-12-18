import React from 'react';
import { Compass, Lock, MapPin, Skull } from 'lucide-react';
import { MAPS } from '../data/maps';
import { useGameStore } from '../store/useGameStore';

export const MapScreen: React.FC = () => {
  const { save, selectMap, setTab } = useGameStore();

  const handleTravel = (index: number) => {
    selectMap(index);
    setTab('Play');
  };

  return (
    <div className="mx-auto max-w-7xl p-4">
      <div className="mb-4">
        <h2 className="font-anime text-3xl text-emerald-300">REALM WORLD MAP</h2>
        <p className="text-sm text-slate-400">
          Each 3D realm features unique skyboxes, lighting, props, enemies, and multi-phase bosses.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {MAPS.map((m) => {
          const unlocked = save.level >= m.unlockLevel;
          const active = save.selectedMapIndex === m.index;

          return (
            <div
              key={m.id}
              className="ninja-panel flex flex-col justify-between overflow-hidden p-4 transition"
              style={{
                borderColor: active ? m.accentColor : undefined,
                opacity: unlocked ? 1 : 0.65,
              }}
            >
              <div>
                <div
                  className="mb-3 flex h-20 items-end justify-between rounded-lg p-3 border border-white/10"
                  style={{
                    background: `linear-gradient(180deg, ${m.skyTop}, ${m.skyBottom})`,
                  }}
                >
                  <span className="font-anime text-2xl text-white drop-shadow">{m.name}</span>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase text-black"
                    style={{ backgroundColor: m.accentColor }}
                  >
                    Lv.{m.unlockLevel}+
                  </span>
                </div>

                <p className="text-xs text-slate-300">{m.description}</p>
                <div className="mt-2 space-y-1 text-xs">
                  <div className="text-slate-400">
                    Enemies: <span className="text-slate-200 font-semibold">{m.enemyName}</span> &amp;{' '}
                    <span className="text-amber-300 font-semibold">{m.eliteName}</span>
                  </div>
                  <div className="flex items-center gap-1 text-rose-300 font-semibold">
                    <Skull className="h-3.5 w-3.5" /> Boss: {m.bossName}
                  </div>
                </div>
              </div>

              <div className="mt-4">
                {unlocked ? (
                  <button
                    onClick={() => handleTravel(m.index)}
                    className="ninja-btn flex w-full items-center justify-center gap-1.5 text-sm"
                  >
                    {active ? (
                      <>
                        <MapPin className="h-4 w-4 text-amber-300" /> Return to Arena
                      </>
                    ) : (
                      <>
                        <Compass className="h-4 w-4 text-emerald-300" /> Travel Here
                      </>
                    )}
                  </button>
                ) : (
                  <div className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-black/40 py-2 text-xs font-semibold text-slate-400">
                    <Lock className="h-3.5 w-3.5" /> Locked until Level {m.unlockLevel}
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
