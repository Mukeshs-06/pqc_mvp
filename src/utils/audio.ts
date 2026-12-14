class LabAudioEngine {
  private ctx: AudioContext | null = null;
  public enabled = false;

  // Ambient music synthesis nodes
  private musicMasterGain: GainNode | null = null;
  private musicOscs: OscillatorNode[] = [];
  private lfoOsc: OscillatorNode | null = null;
  public musicEnabled = true;
  public musicVolume = 0.35;
  private isDucked = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private getSfxCtx(): AudioContext | null {
    if (!this.enabled) return null;
    return this.ensureContext();
  }

  private targetMusicGain(): number {
    if (!this.musicEnabled) return 0;
    const base = Math.max(0, Math.min(1, this.musicVolume)) * 0.14;
    return this.isDucked ? base * 0.28 : base;
  }

  public startAmbientMusic(): void {
    if (!this.musicEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.musicMasterGain) {
      this.musicMasterGain.gain.setTargetAtTime(this.targetMusicGain(), ctx.currentTime, 0.35);
      return;
    }

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.setTargetAtTime(this.targetMusicGain(), ctx.currentTime, 0.8);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, ctx.currentTime);
    filter.Q.setValueAtTime(1.2, ctx.currentTime);

    // Slow breathing filter sweep
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.11, ctx.currentTime);
    lfoGain.gain.setValueAtTime(180, ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    filter.connect(master);
    master.connect(ctx.destination);

    // Warm futuristic Cmaj9 ambient pad frequencies (Hz)
    const freqs = [65.41, 98.0, 146.83, 246.94];
    const oscs: OscillatorNode[] = freqs.map((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, ctx.currentTime);
      osc.detune.setValueAtTime((idx - 1.5) * 4, ctx.currentTime);
      g.gain.setValueAtTime(idx === 0 ? 0.45 : 0.2, ctx.currentTime);
      osc.connect(g);
      g.connect(filter);
      osc.start();
      return osc;
    });

    this.musicMasterGain = master;
    this.musicOscs = oscs;
    this.lfoOsc = lfo;
  }

  public stopAmbientMusic(): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicMasterGain) return;
    const now = ctx.currentTime;
    this.musicMasterGain.gain.setTargetAtTime(0.0001, now, 0.2);

    const oscs = this.musicOscs;
    const lfo = this.lfoOsc;
    this.musicMasterGain = null;
    this.musicOscs = [];
    this.lfoOsc = null;

    window.setTimeout(() => {
      oscs.forEach((o) => {
        try {
          o.stop();
          o.disconnect();
        } catch {
          // ignore already stopped
        }
      });
      if (lfo) {
        try {
          lfo.stop();
          lfo.disconnect();
        } catch {
          // ignore
        }
      }
    }, 450);
  }

  public setMusicVolume(vol: number): void {
    this.musicVolume = Math.max(0, Math.min(1, vol));
    if (this.ctx && this.musicMasterGain) {
      this.musicMasterGain.gain.setTargetAtTime(this.targetMusicGain(), this.ctx.currentTime, 0.15);
    }
  }

  public setMusicEnabled(next: boolean): void {
    this.musicEnabled = next;
    if (!next) {
      this.stopAmbientMusic();
    }
  }

  public setDucking(duck: boolean): void {
    this.isDucked = duck;
    if (this.ctx && this.musicMasterGain) {
      this.musicMasterGain.gain.setTargetAtTime(this.targetMusicGain(), this.ctx.currentTime, 0.25);
    }
  }

  public click(): void {
    const ctx = this.getSfxCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.035);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.045);
  }

  public transitionWhoosh(): void {
    const ctx = this.getSfxCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.035, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.21);
  }

  public pulseSuccess(): void {
    const ctx = this.getSfxCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, ctx.currentTime);
    osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.07);
    gain.gain.setValueAtTime(0.07, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.19);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.2);
  }

  public alertBreach(): void {
    const ctx = this.getSfxCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(170, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.17);
  }
}

export const labAudio = new LabAudioEngine();
