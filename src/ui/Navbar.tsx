import React from 'react';
import {
  Backpack,
  Coins,
  Compass,
  Flame,
  ScrollText,
  Settings,
  Sparkles,
  Swords,
  Users,
  Zap,
} from 'lucide-react';
import { NavTab } from '../data/types';
import { useGameStore } from '../store/useGameStore';

const TABS: { id: NavTab; label: string; icon: React.ReactNode }[] = [
  { id: 'Play', label: 'Play 3D', icon: <Swords className="w-4 h-4" /> },
  { id: 'Heroes', label: 'Heroes', icon: <Users className="w-4 h-4" /> },
  { id: 'Lineages', label: 'Lineages', icon: <Sparkles className="w-4 h-4" /> },
  { id: 'Skills', label: 'Skills', icon: <Flame className="w-4 h-4" /> },
  { id: 'Inventory', label: 'Inventory', icon: <Backpack className="w-4 h-4" /> },
  { id: 'Quests', label: 'Quests', icon: <ScrollText className="w-4 h-4" /> },
  { id: 'Map', label: 'Map', icon: <Compass className="w-4 h-4" /> },
  { id: 'Settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
];

export const Navbar: React.FC = () => {
  const { save, activeTab, setTab } = useGameStore();

  return (
    <header className="sticky top-0 z-30 border-b border-[#282840] bg-[#0b0b14]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-purple-500/60 bg-gradient-to-br from-purple-700/40 to-red-600/30 shadow-[0_0_15px_rgba(155,107,255,0.4)]">
            <Zap className="h-5 w-5 text-amber-300" />
          </div>
          <div>
            <h1 className="font-anime text-2xl leading-none tracking-wider text-amber-300 drop-shadow-[0_0_10px_rgba(155,107,255,0.7)]">
              SHADOW LINEAGE 3D
            </h1>
            <p className="text-[11px] uppercase tracking-widest text-slate-400">
              Original Anime Ninja Action RPG
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-sm font-semibold">
          <div className="rounded-lg border border-slate-700/80 bg-[#141421] px-3 py-1 text-slate-200">
            Lv <span className="text-amber-300">{save.level}</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-[#141421] px-3 py-1 text-amber-300">
            <Coins className="h-4 w-4" />
            <span>{save.coins}</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg border border-purple-500/40 bg-[#141421] px-3 py-1 text-purple-300">
            <Sparkles className="h-4 w-4" />
            <span>{save.tokens} Tokens</span>
          </div>
        </div>
      </div>

      <nav className="mx-auto flex max-w-7xl gap-1.5 overflow-x-auto px-4 pb-2.5">
        {TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all duration-150 ${
                active
                  ? 'border-purple-400 bg-purple-600/30 text-white shadow-[0_0_14px_rgba(155,107,255,0.45)]'
                  : 'border-[#282840] bg-[#141421] text-slate-300 hover:border-purple-500/50 hover:text-white'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
};
