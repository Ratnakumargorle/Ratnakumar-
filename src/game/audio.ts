import { BiomeType, GameSettings } from './types';

/**
 * 100% Procedural Web Audio API Engine for Music & Sound Effects (Zero external file 404s).
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private enabled = true;
  private musicVol = 0.55;
  private sfxVol = 0.8;

  private musicTimer: number | null = null;
  private stepIndex = 0;
  private currentBiome: BiomeType = 'meadows';
  private isPlayingMusic = false;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public applySettings(settings: GameSettings): void {
    this.enabled = settings.soundEnabled;
    this.musicVol = settings.musicVolume;
    this.sfxVol = settings.sfxVolume;
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.enabled ? 1 : 0, now, 0.03);
    this.musicGain.gain.setTargetAtTime(this.musicVol * 0.32, now, 0.05);
    this.sfxGain.gain.setTargetAtTime(this.sfxVol * 0.55, now, 0.03);
  }

  public startMusic(biome: BiomeType): void {
    this.currentBiome = biome;
    if (this.isPlayingMusic) return;
    this.isPlayingMusic = true;
    this.stepIndex = 0;

    const scheduleStep = () => {
      if (!this.isPlayingMusic) return;
      this.playMusicBeat();
      const tempoMs =
        this.currentBiome === 'summit'
          ? 210
          : this.currentBiome === 'citadel'
            ? 245
            : this.currentBiome === 'canyon'
              ? 225
              : 240;
      this.musicTimer = window.setTimeout(scheduleStep, tempoMs);
    };
    scheduleStep();
  }

  public setBiome(biome: BiomeType): void {
    this.currentBiome = biome;
  }

  public stopMusic(): void {
    this.isPlayingMusic = false;
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playMusicBeat(): void {
    if (!this.ctx || !this.musicGain || !this.enabled || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Adventurous pentatonic scales per biome (frequencies in Hz)
    const scales: Record<BiomeType, number[]> = {
      meadows: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25], // C major pentatonic
      windmills: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99], // D major pentatonic
      canyon: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33], // A minor / Dorian feel
      citadel: [246.94, 293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25], // B minor twilight
      summit: [196.0, 233.08, 261.63, 293.66, 349.23, 392.0, 466.16, 523.25], // G minor heroic
    };
    const scale = scales[this.currentBiome];
    const pattern = [0, 2, 4, 5, 4, 2, 3, 1, 0, 4, 6, 7, 5, 4, 2, 3];
    const bassPattern = [0, 0, 0, 0, 3, 3, 3, 3, 4, 4, 4, 4, 2, 2, 1, 1];

    const step = this.stepIndex % pattern.length;
    this.stepIndex++;

    // Bright marimba/harp lead note
    const leadFreq = scale[pattern[step] % scale.length];
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = this.currentBiome === 'citadel' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(leadFreq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + 0.26);

    // Warm bass pulse on every 4th step
    if (step % 4 === 0) {
      const bassFreq = scale[bassPattern[step] % scale.length] * 0.5;
      const bOsc = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      bOsc.type = 'sine';
      bOsc.frequency.setValueAtTime(bassFreq, now);
      bGain.gain.setValueAtTime(0.001, now);
      bGain.gain.linearRampToValueAtTime(0.28, now + 0.04);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
      bOsc.connect(bGain);
      bGain.connect(this.musicGain);
      bOsc.start(now);
      bOsc.stop(now + 0.75);
    }

    // Soft rhythmic hi-hat pulse on off-beats
    if (step % 2 === 1) {
      const pOsc = this.ctx.createOscillator();
      const pGain = this.ctx.createGain();
      pOsc.type = 'triangle';
      pOsc.frequency.setValueAtTime(1600, now);
      pOsc.frequency.exponentialRampToValueAtTime(420, now + 0.035);
      pGain.gain.setValueAtTime(0.05, now);
      pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      pOsc.connect(pGain);
      pGain.connect(this.musicGain);
      pOsc.start(now);
      pOsc.stop(now + 0.045);
    }
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.4,
    delay = 0
  ): void {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;

    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), start + duration);
    }
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  public playClick(): void {
    this.playTone(580, 740, 0.06, 'triangle', 0.25);
  }

  public playJump(isDouble = false): void {
    if (isDouble) {
      this.playTone(420, 880, 0.16, 'triangle', 0.42);
      this.playTone(620, 1180, 0.14, 'sine', 0.28, 0.04);
    } else {
      this.playTone(260, 560, 0.14, 'triangle', 0.42);
    }
  }

  public playDash(): void {
    this.playTone(640, 220, 0.16, 'sawtooth', 0.22);
    this.playTone(960, 480, 0.14, 'triangle', 0.24, 0.02);
  }

  public playBounce(): void {
    this.playTone(220, 920, 0.24, 'sine', 0.48);
    this.playTone(440, 1200, 0.2, 'triangle', 0.28, 0.04);
  }

  public playCoin(combo = 1): void {
    const pitchBoost = Math.min(1.6, 1 + (combo - 1) * 0.07);
    this.playTone(880 * pitchBoost, 1180 * pitchBoost, 0.08, 'sine', 0.35);
    this.playTone(1320 * pitchBoost, 1560 * pitchBoost, 0.12, 'triangle', 0.28, 0.055);
  }

  public playRelic(): void {
    this.playTone(523.25, 523.25, 0.14, 'triangle', 0.4, 0);
    this.playTone(659.25, 659.25, 0.14, 'triangle', 0.4, 0.09);
    this.playTone(783.99, 783.99, 0.16, 'triangle', 0.42, 0.18);
    this.playTone(1046.5, 1174.6, 0.32, 'sine', 0.45, 0.27);
  }

  public playPowerUp(): void {
    this.playTone(440, 660, 0.12, 'sine', 0.38, 0);
    this.playTone(660, 990, 0.18, 'triangle', 0.38, 0.09);
  }

  public playStomp(): void {
    this.playTone(300, 110, 0.12, 'sawtooth', 0.38);
    this.playTone(520, 920, 0.14, 'triangle', 0.36, 0.05);
  }

  public playHurt(shieldAbsorbed = false): void {
    if (shieldAbsorbed) {
      this.playTone(720, 320, 0.22, 'sine', 0.4);
      this.playTone(540, 260, 0.18, 'triangle', 0.3, 0.05);
    } else {
      this.playTone(220, 90, 0.22, 'sawtooth', 0.45);
      this.playTone(160, 75, 0.24, 'square', 0.28, 0.04);
    }
  }

  public playCheckpoint(): void {
    this.playTone(587.33, 587.33, 0.12, 'sine', 0.36, 0);
    this.playTone(880, 1174.66, 0.28, 'triangle', 0.4, 0.1);
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
    const times = [0, 0.11, 0.22, 0.33, 0.48, 0.58];
    notes.forEach((n, idx) => {
      this.playTone(n, n, idx === notes.length - 1 ? 0.55 : 0.16, 'triangle', 0.42, times[idx]);
    });
  }

  public playGameOver(): void {
    const notes = [392.0, 349.23, 329.63, 261.63];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 0.96, 0.26, 'sawtooth', 0.28, idx * 0.19);
    });
  }

  public dispose(): void {
    this.stopMusic();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
