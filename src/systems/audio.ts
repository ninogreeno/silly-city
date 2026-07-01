// All sound is synthesized with Web Audio oscillators — no external audio assets.

const SFX_MUTE_KEY = 'sillycity_sfx_muted';
const MUSIC_MUTE_KEY = 'sillycity_music_muted';

const SFX_VOLUME = 0.35;
const MUSIC_VOLUME = 0.16;
const MUSIC_STEP = 0.42;
const MUSIC_SCALE = [261.63, 293.66, 329.63, 392.0, 440.0]; // C D E G A (pentatonic)

interface ToneOpts {
  freq: number;
  duration: number;
  type?: OscillatorType;
  gain?: number;
  freqEnd?: number;
  delay?: number;
}

export class AudioManager {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxMuted: boolean;
  private musicMuted: boolean;
  private musicStarted = false;
  private musicStep = 0;

  constructor() {
    this.sfxMuted = localStorage.getItem(SFX_MUTE_KEY) === '1';
    this.musicMuted = localStorage.getItem(MUSIC_MUTE_KEY) === '1';
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext();

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxMuted ? 0 : SFX_VOLUME;
      this.sfxGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicMuted ? 0 : MUSIC_VOLUME;
      this.musicGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  /** Must be called from a user-gesture handler (browsers block audio otherwise). */
  unlock(): void {
    this.ensureContext();
    if (!this.musicStarted) {
      this.musicStarted = true;
      this.scheduleMusicStep();
    }
  }

  private tone({ freq, duration, type = 'square', gain = 0.3, freqEnd, delay = 0 }: ToneOpts): void {
    const ctx = this.ensureContext();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;

    const t0 = ctx.currentTime + delay;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 1), t0 + duration);
    }

    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + duration);

    osc.connect(g);
    g.connect(this.sfxGain!);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  playJump(): void {
    this.tone({ freq: 260, freqEnd: 520, duration: 0.18, type: 'square', gain: 0.25 });
  }

  playHonk(): void {
    this.tone({ freq: 220, duration: 0.28, type: 'sawtooth', gain: 0.3 });
    this.tone({ freq: 175, duration: 0.28, type: 'sawtooth', gain: 0.22, delay: 0.02 });
  }

  playEnterCar(): void {
    this.tone({ freq: 140, freqEnd: 90, duration: 0.22, type: 'sawtooth', gain: 0.25 });
  }

  playExitCar(): void {
    this.tone({ freq: 90, freqEnd: 140, duration: 0.18, type: 'sawtooth', gain: 0.22 });
  }

  playDelivery(): void {
    const notes = [523.25, 659.25, 783.99]; // C5 E5 G5
    notes.forEach((freq, i) => this.tone({ freq, duration: 0.16, type: 'square', gain: 0.28, delay: i * 0.09 }));
  }

  playClick(): void {
    this.tone({ freq: 440, duration: 0.05, type: 'square', gain: 0.15 });
  }

  private scheduleMusicStep(): void {
    const ctx = this.ensureContext();

    const playStep = () => {
      const octaveDown = this.musicStep % 8 >= 4;
      const note = MUSIC_SCALE[this.musicStep % MUSIC_SCALE.length] * (octaveDown ? 0.5 : 1);

      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';

      const t0 = ctx.currentTime;
      osc.frequency.setValueAtTime(note, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.5, t0 + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + MUSIC_STEP * 0.9);

      osc.connect(g);
      g.connect(this.musicGain!);
      osc.start(t0);
      osc.stop(t0 + MUSIC_STEP);

      this.musicStep++;
    };

    playStep();
    window.setInterval(playStep, MUSIC_STEP * 1000);
  }

  get sfxIsMuted(): boolean { return this.sfxMuted; }
  get musicIsMuted(): boolean { return this.musicMuted; }

  toggleSfx(): boolean {
    this.sfxMuted = !this.sfxMuted;
    localStorage.setItem(SFX_MUTE_KEY, this.sfxMuted ? '1' : '0');
    if (this.sfxGain) this.sfxGain.gain.value = this.sfxMuted ? 0 : SFX_VOLUME;
    return this.sfxMuted;
  }

  toggleMusic(): boolean {
    this.musicMuted = !this.musicMuted;
    localStorage.setItem(MUSIC_MUTE_KEY, this.musicMuted ? '1' : '0');
    if (this.musicGain) this.musicGain.gain.value = this.musicMuted ? 0 : MUSIC_VOLUME;
    return this.musicMuted;
  }
}
