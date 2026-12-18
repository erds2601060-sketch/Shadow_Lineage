import { ElementType } from '../data/types';

class NinjaAudio {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(m: boolean) {
    this.muted = m;
  }

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.12
  ) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playSlash(comboStep = 1) {
    const base = 320 + comboStep * 70;
    this.tone(base, 110, 0.11, 'sawtooth', 0.08);
  }

  playHit(crit = false) {
    if (crit) {
      this.tone(520, 140, 0.14, 'square', 0.11);
      this.tone(880, 440, 0.1, 'triangle', 0.08);
    } else {
      this.tone(190, 65, 0.09, 'triangle', 0.1);
    }
  }

  playDodge() {
    this.tone(420, 180, 0.14, 'sine', 0.07);
  }

  playJump(doubleJump = false) {
    this.tone(doubleJump ? 340 : 240, doubleJump ? 620 : 440, 0.12, 'sine', 0.07);
  }

  playSkill(element: ElementType) {
    switch (element) {
      case 'fire':
        this.tone(240, 80, 0.28, 'sawtooth', 0.11);
        break;
      case 'lightning':
        this.tone(920, 220, 0.18, 'square', 0.09);
        break;
      case 'wind':
        this.tone(520, 260, 0.22, 'sine', 0.09);
        break;
      case 'water':
        this.tone(360, 160, 0.26, 'triangle', 0.1);
        break;
      case 'shadow':
        this.tone(180, 55, 0.32, 'sawtooth', 0.11);
        break;
      default:
        this.tone(300, 120, 0.2, 'triangle', 0.1);
        break;
    }
  }

  playLevelUp() {
    const notes = [440, 554, 659, 880];
    notes.forEach((n, idx) => {
      setTimeout(() => this.tone(n, n * 1.02, 0.2, 'triangle', 0.1), idx * 75);
    });
  }

  playBossWarning() {
    this.tone(140, 70, 0.45, 'sawtooth', 0.12);
  }
}

export const audio = new NinjaAudio();
