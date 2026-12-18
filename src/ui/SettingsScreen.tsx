import React, { useState } from 'react';
import { AlertTriangle, Monitor, RotateCcw, Smartphone, Volume2, VolumeX } from 'lucide-react';
import { GraphicsQuality } from '../data/types';
import { useGameStore } from '../store/useGameStore';

export const SettingsScreen: React.FC = () => {
  const { save, setQuality, toggleMute, setMobileControls, resetSave } = useGameStore();
  const [confirmingReset, setConfirmingReset] = useState(false);

  return (
    <div className="mx-auto max-w-3xl p-4 space-y-5">
      <div>
        <h2 className="font-anime text-3xl text-slate-100">SETTINGS &amp; CONTROLS</h2>
        <p className="text-sm text-slate-400">
          Progress saves automatically to your browser&apos;s localStorage.
        </p>
      </div>

      {/* Graphics Quality */}
      <div className="ninja-panel p-5 space-y-3">
        <div className="flex items-center gap-2 font-bold text-white">
          <Monitor className="h-5 w-5 text-purple-400" />
          Graphics Quality (Target 60 FPS)
        </div>
        <p className="text-xs text-slate-400">
          Use Low on school Chromebooks or integrated graphics (disables bloom &amp; shadows). Medium/High enables cel-shaded shadows and UnrealBloom glow.
        </p>
        <div className="flex gap-2">
          {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
            <button
              key={q}
              onClick={() => setQuality(q)}
              className={`rounded-lg border px-4 py-2 text-xs font-bold uppercase transition ${
                save.settings.quality === q
                  ? 'border-purple-400 bg-purple-600/30 text-white shadow-[0_0_12px_rgba(155,107,255,0.4)]'
                  : 'border-[#282840] bg-[#10101a] text-slate-400 hover:text-white'
              }`}
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Audio & Mobile Controls */}
      <div className="ninja-panel p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-white">
            {save.settings.muted ? (
              <VolumeX className="h-5 w-5 text-rose-400" />
            ) : (
              <Volume2 className="h-5 w-5 text-emerald-400" />
            )}
            Sound Effects
          </div>
          <button onClick={toggleMute} className="ninja-btn text-xs">
            {save.settings.muted ? 'Muted (Click to Enable)' : 'Enabled (Click to Mute)'}
          </button>
        </div>

        <div className="border-t border-[#282840] pt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 font-bold text-white">
            <Smartphone className="h-5 w-5 text-cyan-400" />
            Mobile Touch Controls
          </div>
          <div className="flex gap-2">
            {(['auto', 'on', 'off'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMobileControls(m)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-bold uppercase ${
                  save.settings.mobileControls === m
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                    : 'border-[#282840] bg-[#10101a] text-slate-400'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Controls Reference */}
      <div className="ninja-panel p-5">
        <h3 className="font-anime text-xl text-amber-300 mb-2">CONTROLS</h3>
        <div className="grid grid-cols-1 gap-2 text-xs text-slate-300 sm:grid-cols-2">
          <div><b className="text-white">W A S D / Arrows:</b> Move</div>
          <div><b className="text-white">Drag Mouse:</b> Orbit Camera</div>
          <div><b className="text-white">Scroll Wheel:</b> Camera Zoom</div>
          <div><b className="text-white">Left Click / J:</b> 3-Hit Combo Attack</div>
          <div><b className="text-white">Keys 1 – 4:</b> Cast Equipped Skills</div>
          <div><b className="text-white">Key R:</b> Cast Hero Ultimate</div>
          <div><b className="text-white">Space:</b> Jump &amp; Double-Jump</div>
          <div><b className="text-white">Q / C / Right Click:</b> Dodge-Roll</div>
          <div><b className="text-white">Shift:</b> Sprint</div>
          <div><b className="text-white">E / Tab:</b> Lock-On Nearest Enemy</div>
        </div>
      </div>

      {/* Reset Save with In-Page Confirmation */}
      <div className="ninja-panel border-rose-500/30 p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-anime text-xl text-rose-400">DANGER ZONE</h3>
            <p className="text-xs text-slate-400">Erase all local progress and start over from Level 1.</p>
          </div>
          {!confirmingReset ? (
            <button
              onClick={() => setConfirmingReset(true)}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-rose-500/60 bg-rose-950/50 px-4 py-2 text-xs font-bold text-rose-200 hover:bg-rose-900/60"
            >
              <RotateCcw className="h-4 w-4" /> Reset Game
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-rose-500 bg-rose-950/80 p-2">
              <AlertTriangle className="h-4 w-4 text-amber-300 shrink-0" />
              <span className="text-xs font-semibold text-white">Are you sure?</span>
              <button
                onClick={() => {
                  resetSave();
                  setConfirmingReset(false);
                }}
                className="rounded bg-rose-600 px-3 py-1 text-xs font-bold text-white hover:bg-rose-500"
              >
                Confirm Reset
              </button>
              <button
                onClick={() => setConfirmingReset(false)}
                className="rounded bg-slate-700 px-3 py-1 text-xs font-bold text-slate-200 hover:bg-slate-600"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
