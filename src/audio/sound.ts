import type { ThemeId } from '../levels/schema';
import { loadMuted, saveMuted } from '../ui/settings';

export type SoundName =
  | 'step'
  | 'blocked'
  | 'gate'
  | 'bridge'
  | 'unlock'
  | 'echo'
  | 'collapse'
  | 'win'
  | 'undo'
  | 'tap';

interface Tone {
  readonly frequency: number;
  /** Glide to this frequency over the tone. */
  readonly to?: number;
  readonly duration: number;
  readonly gain: number;
  readonly delay?: number;
  readonly type?: OscillatorType;
}

// One mono file holds three equal-length spoon taps, each with a faded tail.
const STEP_COUNT = 3;

// Keep the original step as an immediate fallback while loading or if decoding fails.
const TONES: Readonly<Record<SoundName, readonly Tone[]>> = {
  step: [{ frequency: 620, to: 520, duration: 0.07, gain: 0.06, type: 'triangle' }],
  blocked: [{ frequency: 160, to: 120, duration: 0.14, gain: 0.1, type: 'sawtooth' }],
  bridge: [
    { frequency: 88, to: 185, duration: 0.24, gain: 0.055, type: 'triangle' },
    { frequency: 360, to: 82, duration: 0.08, gain: 0.04, type: 'triangle', delay: 0.19 },
  ],
  gate: [
    { frequency: 880, duration: 0.5, gain: 0.08 },
    { frequency: 1320, duration: 0.6, gain: 0.05, delay: 0.05 },
  ],
  unlock: [523, 659, 784].map((frequency, index) => ({
    frequency,
    duration: 0.7,
    gain: 0.07,
    delay: index * 0.08,
  })),
  echo: [{ frequency: 520, to: 1040, duration: 0.45, gain: 0.05 }],
  // A slab letting go: a low sweep with a short rattle on top.
  collapse: [
    { frequency: 140, to: 42, duration: 0.6, gain: 0.14, type: 'sawtooth' },
    { frequency: 330, to: 210, duration: 0.12, gain: 0.05, type: 'square' },
    { frequency: 260, to: 170, duration: 0.1, gain: 0.04, type: 'square', delay: 0.13 },
  ],
  win: [523, 659, 784, 1047].map((frequency, index) => ({
    frequency,
    duration: 0.9,
    gain: 0.08,
    delay: index * 0.11,
  })),
  undo: [{ frequency: 420, to: 300, duration: 0.12, gain: 0.06, type: 'triangle' }],
  tap: [{ frequency: 300, duration: 0.05, gain: 0.04, type: 'triangle' }],
};

// A quiet drone per scene: two or three barely detuned sine tones.
const AMBIENCE: Readonly<Record<ThemeId, readonly number[]>> = {
  'dusk-corridor': [110, 165],
  'twin-belfry': [98, 147, 588],
  'crumbling-halls': [104, 156],
  'sunken-maze': [87, 131, 494],
  'tidal-clock': [98, 147, 588],
  'mirror-lake': [110, 165],
  'tidal-mirror': [98, 147, 588],
  'star-dial': [110, 165],
  'twin-echoes': [110, 165],
  'clockwork-abyss': [87, 131, 494],
};

interface Ambience {
  readonly gain: GainNode;
  readonly sources: OscillatorNode[];
}

/** Sampled steps and synthesised cues share the same master volume. */
export class Sound {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private steps: AudioBuffer | null = null;
  private nextStep = 0;
  private ambience: Ambience | null = null;
  private wantedAmbience: ThemeId | null = null;
  private muted = loadMuted();

  get isMuted(): boolean {
    return this.muted;
  }

  unlock(): void {
    if (!this.context) {
      const Context =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Context) return;

      this.context = new Context();
      this.master = this.context.createGain();
      this.master.gain.value = this.muted ? 0 : 1;
      this.master.connect(this.context.destination);
      void this.loadSteps(this.context);
      if (this.wantedAmbience) this.startAmbience(this.wantedAmbience);
    }
    if (this.context.state === 'suspended') void this.context.resume();
  }

  private async loadSteps(context: AudioContext): Promise<void> {
    try {
      const response = await fetch(new URL('./spoon-steps.wav', import.meta.url));
      if (response.ok) this.steps = await context.decodeAudioData(await response.arrayBuffer());
    } catch {
      // Stay on the synthesised step. Never replay a late footfall.
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    saveMuted(muted);
    if (this.context && this.master) {
      this.master.gain.setTargetAtTime(muted ? 0 : 1, this.context.currentTime, 0.04);
    }
  }

  play(name: SoundName): void {
    const context = this.context;
    const master = this.master;
    if (this.muted || !context || !master || context.state !== 'running') return;

    if (name === 'step' && this.steps) {
      const source = context.createBufferSource();
      source.buffer = this.steps;
      source.connect(master);
      const duration = this.steps.duration / STEP_COUNT;
      source.start(0, this.nextStep * duration, duration);
      this.nextStep = (this.nextStep + 1) % STEP_COUNT;
      return;
    }

    for (const tone of TONES[name]) {
      const start = context.currentTime + (tone.delay ?? 0);
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = tone.type ?? 'sine';
      oscillator.frequency.setValueAtTime(tone.frequency, start);
      if (tone.to) oscillator.frequency.exponentialRampToValueAtTime(tone.to, start + tone.duration);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(tone.gain, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + tone.duration);
      oscillator.connect(gain);
      gain.connect(master);
      oscillator.start(start);
      oscillator.stop(start + tone.duration + 0.05);
    }
  }

  /** Fades to the drone of a scene, or to silence. */
  setAmbience(theme: ThemeId | null): void {
    this.wantedAmbience = theme;
    if (!this.context || !this.master) return;

    this.stopAmbience();
    if (theme) this.startAmbience(theme);
  }

  private startAmbience(theme: ThemeId): void {
    const context = this.context;
    const master = this.master;
    if (!context || !master) return;

    const gain = context.createGain();
    gain.gain.value = 0;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 700;
    const tones = AMBIENCE[theme].map((frequency, index) => {
      const oscillator = context.createOscillator();
      oscillator.frequency.value = frequency;
      oscillator.detune.value = index % 2 === 0 ? -4 : 4;
      oscillator.connect(filter);
      oscillator.start();
      return oscillator;
    });
    // A very slow swell keeps the drone from sounding like a flat hum.
    const swell = context.createOscillator();
    swell.frequency.value = 0.07;
    const swellDepth = context.createGain();
    swellDepth.gain.value = 0.012;
    swell.connect(swellDepth);
    swellDepth.connect(gain.gain);
    swell.start();

    filter.connect(gain);
    gain.connect(master);
    gain.gain.setTargetAtTime(0.035, context.currentTime, 1.2);
    this.ambience = { gain, sources: [...tones, swell] };
  }

  private stopAmbience(): void {
    const context = this.context;
    const ambience = this.ambience;
    if (!context || !ambience) return;

    ambience.gain.gain.setTargetAtTime(0, context.currentTime, 0.3);
    for (const source of ambience.sources) source.stop(context.currentTime + 1.5);
    this.ambience = null;
  }
}
