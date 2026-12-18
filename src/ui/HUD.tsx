import React, { useRef } from 'react';
import { Crosshair, ShieldAlert, Skull, Sparkles, Swords } from 'lucide-react';
import { MAPS } from '../data/maps';
import { QUESTS } from '../data/quests';
import { SKILLS } from '../data/skills';
import { GameEngine } from '../game/GameEngine';
import { computePlayerStats, getQuestProgress, useGameStore, xpNeededForLevel } from '../store/useGameStore';

interface HUDProps {
  engineRef: React.MutableRefObject<GameEngine | null>;
}

export const HUD: React.FC<HUDProps> = ({ engineRef }) => {
  const { save, hud, damageNumbers } = useGameStore();
  const stats = computePlayerStats(save);
  const map = MAPS[save.selectedMapIndex] || MAPS[0];
  const needXp = xpNeededForLevel(save.level);
  const xpPct = save.level >= 100 ? 100 : Math.min(100, (save.xp / needXp) * 100);
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const chPct = Math.max(0, Math.min(100, (hud.chakra / Math.max(1, hud.maxChakra)) * 100));

  const activeQuest = QUESTS.find((q) => !save.quests.claimed[q.id]) || QUESTS[0];
  const questProg = Math.min(activeQuest.target, getQuestProgress(save, activeQuest.statKey));

  // Mobile Virtual Joystick state
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const showMobile =
    save.settings.mobileControls === 'on' ||
    (save.settings.mobileControls === 'auto' &&
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0));

  const handleJoyMove = (e: React.TouchEvent) => {
    const base = joyBaseRef.current;
    if (!base || !engineRef.current) return;
    const rect = base.getBoundingClientRect();
    const touch = e.touches[0];
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = (touch.clientX - cx) / (rect.width / 2);
    const dy = (touch.clientY - cy) / (rect.height / 2);
    const mag = Math.hypot(dx, dy);
    const clampedX = mag > 1 ? dx / mag : dx;
    const clampedY = mag > 1 ? dy / mag : dy;
    engineRef.current.input.setJoystick(clampedX, clampedY);
  };

  const handleJoyEnd = () => {
    engineRef.current?.input.setJoystick(0, 0);
  };

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      {/* Floating 3D-projected Damage Numbers */}
      {damageNumbers.map((d) => (
        <div
          key={d.id}
          style={{
            left: `${d.x * 100}%`,
            top: `${d.y * 100}%`,
            color: d.color,
          }}
          className={`damage-num font-anime absolute z-20 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] ${
            d.crit ? 'text-2xl' : 'text-lg'
          }`}
        >
          {d.heal ? `+${d.amount}` : d.amount}
          {d.crit ? '!' : ''}
        </div>
      ))}

      {/* Top-Left: Hero Portrait, HP, Chakra, XP, Level */}
      <div className="absolute left-3 top-3 flex items-center gap-3 rounded-xl border border-[#282840] bg-[#0d0d17]/85 p-2.5 backdrop-blur-md">
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border-2 font-anime text-xl text-white shadow-inner"
          style={{
            borderColor: stats.lineage?.auraColor || stats.hero.primaryColor,
            background: `radial-gradient(circle, ${stats.hero.primaryColor}55, #141421)`,
          }}
        >
          {stats.hero.name.slice(0, 2).toUpperCase()}
        </div>

        <div className="w-44 sm:w-56">
          <div className="mb-1 flex items-center justify-between text-xs font-bold">
            <span className="text-white">
              {stats.hero.name}{' '}
              <span className="text-amber-300">Lv.{save.level}</span>
            </span>
            <span className="text-[11px] text-slate-400">{hud.fps} FPS</span>
          </div>

          {/* HP Bar */}
          <div className="relative h-3 w-full overflow-hidden rounded-full bg-black/80 border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-rose-600 to-red-400 transition-all duration-100"
              style={{ width: `${hpPct}%` }}
            />
            <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold text-white drop-shadow">
              HP {hud.hp}/{hud.maxHp}
            </span>
          </div>

          {/* Chakra Bar */}
          <div className="relative mt-1 h-2.5 w-full overflow-hidden rounded-full bg-black/80 border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-blue-600 to-cyan-400 transition-all duration-100"
              style={{ width: `${chPct}%` }}
            />
            <span className="absolute inset-0 flex items-center justify-center text-[8px] font-bold text-white drop-shadow">
              CK {hud.chakra}/{hud.maxChakra}
            </span>
          </div>

          {/* XP Bar */}
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-black/80">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-200"
              style={{ width: `${xpPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Top-Center: Boss Bar & Wave Info */}
      <div className="absolute left-1/2 top-3 -translate-x-1/2 flex flex-col items-center gap-1.5 w-[min(92vw,420px)]">
        <div className="rounded-full border border-purple-500/40 bg-[#0d0d17]/85 px-4 py-1 text-xs font-semibold text-slate-200 backdrop-blur-md">
          <span className="text-amber-300">{map.name}</span> &middot; Wave {hud.wave} &middot; Foes:{' '}
          {hud.enemiesAlive}
        </div>

        {hud.boss && (
          <div className="w-full rounded-xl border border-rose-500/60 bg-[#140b16]/90 p-2 backdrop-blur-md shadow-[0_0_20px_rgba(255,77,109,0.3)]">
            <div className="mb-1 flex items-center justify-between text-xs font-bold">
              <span className="flex items-center gap-1 text-rose-300">
                <Skull className="h-3.5 w-3.5" />
                {hud.boss.name}
              </span>
              <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] text-rose-200">
                Phase {hud.boss.phase}
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-black border border-rose-900/60">
              <div
                className="h-full bg-gradient-to-r from-rose-600 via-red-500 to-amber-400 transition-all duration-100"
                style={{ width: `${Math.max(0, (hud.boss.hp / hud.boss.maxHp) * 100)}%` }}
              />
            </div>
            {hud.boss.telegraph && (
              <div className="mt-1 flex items-center justify-center gap-1 text-[11px] font-bold text-amber-300 animate-pulse">
                <ShieldAlert className="h-3.5 w-3.5" />
                INCOMING: {hud.boss.telegraph} — DODGE!
              </div>
            )}
          </div>
        )}
      </div>

      {/* Top-Right: Quest Tracker & Lock-on */}
      <div className="absolute right-3 top-3 hidden sm:flex flex-col items-end gap-2">
        <div className="w-56 rounded-xl border border-[#282840] bg-[#0d0d17]/85 p-2.5 text-xs backdrop-blur-md">
          <div className="font-bold text-amber-300">Quest: {activeQuest.title}</div>
          <div className="text-[11px] text-slate-300">{activeQuest.description}</div>
          <div className="mt-1 flex items-center justify-between text-[11px] text-purple-300">
            <span>Progress</span>
            <span>
              {questProg}/{activeQuest.target}
            </span>
          </div>
        </div>

        {hud.lockedEnemyName && (
          <div className="flex items-center gap-1.5 rounded-lg border border-cyan-400/50 bg-[#0d0d17]/85 px-3 py-1 text-xs font-semibold text-cyan-300">
            <Crosshair className="h-3.5 w-3.5" />
            Locked: {hud.lockedEnemyName}
          </div>
        )}
      </div>

      {/* Respawn Overlay */}
      {hud.isDead && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/70 backdrop-blur-sm">
          <h2 className="font-anime text-4xl text-rose-500">SHINOBI FALLEN</h2>
          <p className="mt-1 text-sm text-slate-200">
            Respawning in <span className="font-bold text-amber-300">{hud.respawnTimer}s</span>...
          </p>
        </div>
      )}

      {/* Bottom-Center: Skill Hotbar + Ultimate + Controls hint */}
      <div className="pointer-events-auto absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5">
        <div className="flex items-center gap-2">
          {[0, 1, 2, 3].map((slot) => {
            const skId = save.equippedSkills[slot];
            const sk = SKILLS.find((s) => s.id === skId);
            const cd = sk ? hud.cooldowns[sk.id] || 0 : 0;
            const noChakra = sk ? hud.chakra < sk.chakraCost : false;
            return (
              <button
                key={slot}
                onClick={() => engineRef.current?.input.triggerSkill(slot)}
                disabled={!sk}
                className="relative flex h-14 w-16 flex-col items-center justify-center overflow-hidden rounded-xl border bg-[#121220]/90 p-1 text-center transition hover:scale-105 active:scale-95 disabled:opacity-40"
                style={{ borderColor: sk ? sk.color : '#282840' }}
              >
                <span className="absolute left-1.5 top-0.5 text-[10px] font-bold text-slate-400">
                  {slot + 1}
                </span>
                {sk ? (
                  <>
                    <span
                      className="line-clamp-2 text-[10px] font-bold leading-tight"
                      style={{ color: sk.color }}
                    >
                      {sk.name}
                    </span>
                    <span className="text-[9px] text-cyan-300">{sk.chakraCost} CK</span>
                  </>
                ) : (
                  <span className="text-[10px] text-slate-500">Empty</span>
                )}
                {(cd > 0 || noChakra) && sk && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/75 text-xs font-bold text-white">
                    {cd > 0 ? `${cd.toFixed(1)}s` : 'LOW CK'}
                  </div>
                )}
              </button>
            );
          })}

          {/* Ultimate R */}
          <button
            onClick={() => engineRef.current?.input.triggerUltimate()}
            className="relative flex h-14 w-20 flex-col items-center justify-center overflow-hidden rounded-xl border-2 bg-gradient-to-b from-purple-900/80 to-[#121220]/95 p-1 text-center transition hover:scale-105 active:scale-95"
            style={{ borderColor: stats.hero.ultimate.color }}
          >
            <span className="absolute left-1.5 top-0.5 text-[10px] font-bold text-amber-300">R</span>
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            <span className="line-clamp-1 text-[10px] font-bold text-white">
              {stats.hero.ultimate.name}
            </span>
            <span className="text-[9px] text-cyan-300">{stats.hero.ultimate.chakraCost} CK</span>
            {(hud.cooldowns['ultimate'] || 0) > 0 && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/75 text-xs font-bold text-white">
                {hud.cooldowns['ultimate'].toFixed(1)}s
              </div>
            )}
          </button>
        </div>

        <div className="hidden md:block rounded-full bg-black/60 px-3 py-0.5 text-[11px] text-slate-300">
          WASD Move &middot; Drag Mouse Look &middot; LMB/J Attack &middot; 1-4 Skills &middot; R Ult &middot; Space Jump/Double-Jump &middot; Q/RMB Dodge &middot; Shift Sprint &middot; E/Tab Lock-On
        </div>
      </div>

      {/* Mobile Touch Controls */}
      {showMobile && (
        <>
          <div
            ref={joyBaseRef}
            onTouchStart={handleJoyMove}
            onTouchMove={handleJoyMove}
            onTouchEnd={handleJoyEnd}
            className="pointer-events-auto absolute bottom-20 left-4 flex h-28 w-28 items-center justify-center rounded-full border-2 border-purple-500/40 bg-black/40 backdrop-blur-sm touch-none"
          >
            <div className="h-10 w-10 rounded-full bg-purple-500/50 border border-purple-300/60" />
          </div>

          <div className="pointer-events-auto absolute bottom-20 right-4 grid grid-cols-2 gap-2">
            <button
              onTouchStart={() => engineRef.current?.input.triggerAttack()}
              onClick={() => engineRef.current?.input.triggerAttack()}
              className="flex h-14 w-14 items-center justify-center rounded-full border border-rose-400 bg-rose-600/40 text-white active:scale-90"
            >
              <Swords className="h-6 w-6" />
            </button>
            <button
              onTouchStart={() => engineRef.current?.input.triggerDodge()}
              onClick={() => engineRef.current?.input.triggerDodge()}
              className="flex h-14 w-14 items-center justify-center rounded-full border border-purple-400 bg-purple-600/40 text-xs font-bold text-white active:scale-90"
            >
              DODGE
            </button>
            <button
              onTouchStart={() => engineRef.current?.input.triggerJump()}
              onClick={() => engineRef.current?.input.triggerJump()}
              className="flex h-12 w-14 items-center justify-center rounded-full border border-cyan-400 bg-cyan-600/40 text-xs font-bold text-white active:scale-90"
            >
              JUMP
            </button>
            <button
              onTouchStart={() => engineRef.current?.input.triggerLockOn()}
              onClick={() => engineRef.current?.input.triggerLockOn()}
              className="flex h-12 w-14 items-center justify-center rounded-full border border-amber-400 bg-amber-600/40 text-xs font-bold text-white active:scale-90"
            >
              LOCK
            </button>
          </div>
        </>
      )}
    </div>
  );
};
