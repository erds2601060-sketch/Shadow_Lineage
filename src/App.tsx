import React, { useEffect, useRef } from 'react';
import { GameEngine } from './game/GameEngine';
import { useGameStore } from './store/useGameStore';
import { HeroesScreen } from './ui/HeroesScreen';
import { HUD } from './ui/HUD';
import { InventoryScreen } from './ui/InventoryScreen';
import { LineagesScreen } from './ui/LineagesScreen';
import { MapScreen } from './ui/MapScreen';
import { Navbar } from './ui/Navbar';
import { QuestsScreen } from './ui/QuestsScreen';
import { SettingsScreen } from './ui/SettingsScreen';
import { SkillsScreen } from './ui/SkillsScreen';

export const App: React.FC = () => {
  const { activeTab, toasts } = useGameStore();
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;
    const engine = new GameEngine(host);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setPaused(activeTab !== 'Play');
  }, [activeTab]);

  return (
    <div className="flex min-h-screen flex-col bg-[#09090f] text-[#eae8f5]">
      <Navbar />

      {/* Toast Notifications */}
      <div className="pointer-events-none fixed left-1/2 top-24 z-50 flex -translate-x-1/2 flex-col items-center gap-1.5">
        {toasts.map((t) => (
          <div
            key={t.id}
            style={{ borderColor: t.color || '#ffd45a', color: t.color || '#ffd45a' }}
            className="font-anime rounded-xl border bg-black/90 px-5 py-1.5 text-xl shadow-[0_0_20px_rgba(0,0,0,0.8)]"
          >
            {t.text}
          </div>
        ))}
      </div>

      {/* 3D Play Arena */}
      <div
        className={`relative flex-1 ${activeTab === 'Play' ? 'block' : 'hidden'}`}
        style={{ minHeight: 'calc(100vh - 104px)' }}
      >
        <div
          ref={canvasHostRef}
          className="h-[calc(100vh-104px)] w-full cursor-crosshair touch-none"
        />
        <HUD engineRef={engineRef} />
      </div>

      {/* Menu Screens */}
      {activeTab !== 'Play' && (
        <main className="flex-1 pb-10">
          {activeTab === 'Heroes' && <HeroesScreen />}
          {activeTab === 'Lineages' && <LineagesScreen />}
          {activeTab === 'Skills' && <SkillsScreen />}
          {activeTab === 'Inventory' && <InventoryScreen />}
          {activeTab === 'Quests' && <QuestsScreen />}
          {activeTab === 'Map' && <MapScreen />}
          {activeTab === 'Settings' && <SettingsScreen />}
        </main>
      )}
    </div>
  );
};

export default App;
