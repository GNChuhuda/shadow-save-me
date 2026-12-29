import { loadMusicMuted, saveMusicMuted } from '../ui/settings';

// First two night market pairs share music with the observatory and the tide maze.
const orbitTrack = new URL('./music/06-starlit-chord.mp3', import.meta.url).href;
const tideTrack = new URL('./music/03-mirror-tide.mp3', import.meta.url).href;

// Vite rewrites these URLs for the Pages base path without preloading the audio.
const tracks = [
  new URL('./music/01-afterimage.mp3', import.meta.url).href,
  new URL('./music/02-fault-lines.mp3', import.meta.url).href,
  tideTrack,
  new URL('./music/04-turning-sky.mp3', import.meta.url).href,
  new URL('./music/05-clockwork-bridge.mp3', import.meta.url).href,
  new URL('./music/06-first-echo.mp3', import.meta.url).href,
  new URL('./music/07-light-relay.mp3', import.meta.url).href,
  new URL('./music/08-approaching-tide.mp3', import.meta.url).href,
  new URL('./music/09-after-refraction.mp3', import.meta.url).href,
  new URL('./music/10-time-flows-back.mp3', import.meta.url).href,
  new URL('./music/11-first-flight.mp3', import.meta.url).href,
  new URL('./music/12-fox-feint.mp3', import.meta.url).href,
  new URL('./music/13-sky-relay.mp3', import.meta.url).href,
  new URL('./music/14-night-pursuit.mp3', import.meta.url).href,
  new URL('./music/15-match-point.mp3', import.meta.url).href,
  orbitTrack,
  tideTrack,
  new URL('./music/18-dream-shuttle.mp3', import.meta.url).href,
  new URL('./music/19-midnight-feather.mp3', import.meta.url).href,
  new URL('./music/20-two-crowns.mp3', import.meta.url).href,
];

// The masters are matched to about -22 LUFS. Leave room for steps and gates.
const VOLUME = 0.29;

interface PlayingTrack {
  readonly source: AudioBufferSourceNode;
  readonly gain: GainNode;
}

/** Each pair of levels shares one continuous loop, including all stages of the final duel. */
export class Music {
  private context: AudioContext | null = null;
  private selected: string | null = null;
  private pending: AbortController | null = null;
  private playing: PlayingTrack | null = null;
  private muted = loadMusicMuted();

  get isMuted(): boolean {
    return this.muted;
  }

  attach(context: AudioContext): void {
    this.context = context;
    this.startIfNeeded();
  }

  selectLevel(level: number | 'orbit' | null): void {
    const track = level === 'orbit'
      ? orbitTrack
      : level === null ? null : tracks[Math.floor((level - 1) / 2)] ?? null;
    if (this.selected !== track) {
      this.selected = track;
      this.pending?.abort();
      this.pending = null;
      this.fadeOut();
    }
    this.startIfNeeded();
  }

  private fadeOut(): void {
    if (!this.playing || !this.context) return;
    const { gain, source } = this.playing;
    const now = this.context.currentTime;
    gain.gain.setTargetAtTime(0, now, 0.09);
    source.stop(now + 0.6);
    this.playing = null;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    saveMusicMuted(muted);
    if (this.playing && this.context) {
      // Preserve the playhead when listening to the effects in isolation.
      this.playing.gain.gain.setTargetAtTime(muted ? 0 : VOLUME, this.context.currentTime, 0.05);
    } else if (muted) {
      this.pending?.abort();
      this.pending = null;
    } else {
      this.startIfNeeded();
    }
  }

  private startIfNeeded(): void {
    if (!this.context || !this.selected || this.playing || this.pending || this.muted) return;
    const request = new AbortController();
    this.pending = request;
    void this.load(this.context, this.selected, request);
  }

  private async load(context: AudioContext, url: string, request: AbortController): Promise<void> {
    try {
      const response = await fetch(url, { signal: request.signal });
      if (!response.ok) return;
      const buffer = await context.decodeAudioData(await response.arrayBuffer());
      // A fetch is cancellable, but decoding may finish long after a level change.
      if (request.signal.aborted) return;

      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const gain = context.createGain();
      gain.gain.value = 0;
      source.connect(gain);
      gain.connect(context.destination);
      gain.gain.setTargetAtTime(VOLUME, context.currentTime, 0.18);
      source.start();
      this.playing = { source, gain };
    } catch {
      // A cancelled or unavailable track never prevents gameplay or effects.
    } finally {
      if (this.pending === request) this.pending = null;
    }
  }
}
