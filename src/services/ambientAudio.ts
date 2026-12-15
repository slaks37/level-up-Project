export type AmbientSoundscapeId = 'rain' | 'focus_drone' | 'forest_breeze' | 'breath_pacer';

interface ActiveSoundNodes {
  stop: () => void;
  setVolume: (volume: number) => void;
}

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private active: ActiveSoundNodes | null = null;
  private currentId: AmbientSoundscapeId | null = null;
  private volume = 0.35;

  isSupported(): boolean {
    if (typeof window === 'undefined') return false;
    return Boolean(window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext);
  }

  getActiveId(): AmbientSoundscapeId | null {
    return this.currentId;
  }

  private ensureContext(): AudioContext | null {
    if (!this.isSupported()) return null;
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctor();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  stop(): void {
    if (this.active) {
      try {
        this.active.stop();
      } catch {
        // Ignore already-stopped nodes
      }
      this.active = null;
    }
    this.currentId = null;
  }

  setVolume(nextVolume: number): void {
    this.volume = Math.max(0, Math.min(1, nextVolume));
    this.active?.setVolume(this.volume);
  }

  play(id: AmbientSoundscapeId, volume = this.volume): boolean {
    this.stop();
    this.volume = Math.max(0, Math.min(1, volume));
    const ctx = this.ensureContext();
    if (!ctx) return false;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
    masterGain.gain.exponentialRampToValueAtTime(Math.max(0.01, this.volume * 0.45), ctx.currentTime + 0.8);
    masterGain.connect(ctx.destination);

    const stoppers: Array<() => void> = [];

    if (id === 'rain' || id === 'forest_breeze') {
      const bufferSize = ctx.sampleRate * 3;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 2.8;
      }

      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = id === 'rain' ? 'lowpass' : 'bandpass';
      filter.frequency.value = id === 'rain' ? 780 : 420;
      filter.Q.value = id === 'rain' ? 0.7 : 1.4;

      source.connect(filter);
      filter.connect(masterGain);

      if (id === 'forest_breeze') {
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 0.14;
        lfoGain.gain.value = 180;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start();
        stoppers.push(() => lfo.stop());
      }

      source.start();
      stoppers.push(() => source.stop());
    } else if (id === 'focus_drone') {
      const freqs = [174.61, 261.63, 349.23];
      for (const freq of freqs) {
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        oscGain.gain.value = 0.22;
        osc.connect(oscGain);
        oscGain.connect(masterGain);
        osc.start();
        stoppers.push(() => osc.stop());
      }
    } else {
      // Guided calming 4-4-6 breathing harmonic pacer (14s cycle)
      const osc = ctx.createOscillator();
      const breathGain = ctx.createGain();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 216;
      breathGain.gain.value = 0.35;
      lfo.type = 'sine';
      lfo.frequency.value = 1 / 14;
      lfoGain.gain.value = 0.28;
      lfo.connect(lfoGain);
      lfoGain.connect(breathGain.gain);
      osc.connect(breathGain);
      breathGain.connect(masterGain);
      osc.start();
      lfo.start();
      stoppers.push(() => osc.stop());
      stoppers.push(() => lfo.stop());
    }

    this.active = {
      stop: () => {
        try {
          masterGain.gain.cancelScheduledValues(ctx.currentTime);
          masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
        } catch {
          // ignore
        }
        for (const fn of stoppers) {
          try {
            fn();
          } catch {
            // ignore
          }
        }
        try {
          masterGain.disconnect();
        } catch {
          // ignore
        }
      },
      setVolume: (nextVol: number) => {
        try {
          masterGain.gain.setTargetAtTime(Math.max(0.001, nextVol * 0.45), ctx.currentTime, 0.08);
        } catch {
          // ignore
        }
      },
    };
    this.currentId = id;
    return true;
  }
}

export const ambientAudio = new AmbientAudioEngine();
