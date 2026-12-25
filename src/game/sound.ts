class MagicSoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  constructor() {
    try {
      const saved = window.localStorage.getItem('magic_adventure_muted');
      if (saved === 'true') {
        this.muted = true;
      }
    } catch {
      // Ignore storage access errors in restricted iframes.
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(value: boolean): void {
    this.muted = value;
    try {
      window.localStorage.setItem('magic_adventure_muted', String(value));
    } catch {
      // Ignore storage access errors.
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.unlock();
      this.playButton();
    }
    return this.muted;
  }

  public unlock(): void {
    if (this.muted) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay: number = 0
  ): void {
    if (this.muted) return;
    this.unlock();
    const ctx = this.ctx;
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.02, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playButton(): void {
    this.tone(520, 680, 0.09, 'sine', 0.08);
  }

  public playJump(isDouble: boolean): void {
    if (isDouble) {
      this.tone(420, 760, 0.14, 'triangle', 0.09);
      this.tone(660, 990, 0.16, 'sine', 0.06, 0.04);
    } else {
      this.tone(290, 520, 0.13, 'triangle', 0.09);
    }
  }

  public playCrystal(isGold: boolean, combo: number): void {
    const pitchScale = Math.pow(1.06, Math.min(combo, 8));
    if (isGold) {
      this.tone(660 * pitchScale, 880 * pitchScale, 0.14, 'sine', 0.1);
      this.tone(880 * pitchScale, 1175 * pitchScale, 0.18, 'triangle', 0.09, 0.06);
      this.tone(1320, 1568, 0.26, 'sine', 0.08, 0.12);
    } else {
      this.tone(587 * pitchScale, 880 * pitchScale, 0.12, 'sine', 0.09);
      this.tone(880 * pitchScale, 1175 * pitchScale, 0.16, 'sine', 0.06, 0.05);
    }
  }

  public playBounce(): void {
    this.tone(300, 680, 0.14, 'sine', 0.11);
    this.tone(680, 960, 0.14, 'triangle', 0.08, 0.05);
  }

  public playHurt(): void {
    this.tone(240, 110, 0.22, 'sawtooth', 0.06);
    this.tone(190, 95, 0.26, 'triangle', 0.09, 0.02);
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.tone(freq, freq * 1.01, 0.26, 'triangle', 0.1, i * 0.1);
      this.tone(freq * 1.5, freq * 1.5, 0.22, 'sine', 0.04, i * 0.1 + 0.04);
    });
    this.tone(1046.5, 1318.5, 0.48, 'sine', 0.09, 0.42);
  }

  public playGameOver(): void {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((freq, i) => {
      this.tone(freq, freq * 0.96, 0.28, 'triangle', 0.08, i * 0.12);
    });
  }

  public playCast(): void {
    this.tone(680, 320, 0.14, 'triangle', 0.09);
    this.tone(1120, 640, 0.1, 'sine', 0.06, 0.02);
  }

  public playDash(): void {
    this.tone(240, 560, 0.12, 'sine', 0.08);
    this.tone(420, 180, 0.16, 'triangle', 0.06, 0.03);
  }

  public playBeacon(): void {
    const chord = [261.63, 329.63, 392.0, 523.25, 659.25];
    chord.forEach((f, i) => {
      this.tone(f, f * 1.01, 0.45, 'triangle', 0.08, i * 0.06);
    });
  }

  public playHeal(): void {
    this.tone(523.25, 659.25, 0.14, 'sine', 0.09);
    this.tone(659.25, 880, 0.2, 'sine', 0.08, 0.07);
    this.tone(880, 1174.6, 0.28, 'triangle', 0.07, 0.14);
  }
}

export const sound = new MagicSoundEngine();
