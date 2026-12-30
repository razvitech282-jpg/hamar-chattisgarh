import type { WeatherType } from './types';

// Zero-external-file procedural Web Audio engine for Chhattisgarh village ambiance & vehicles
export class VillageAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private waterGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private muted = false;
  private musicEnabled = true;
  private unlocked = false;
  private melodyTimer = 0;
  private melodyIdx = 0;
  private birdTimer = 2.0;
  private drumTimer = 0;
  private drumStep = 0;

  // Raga Bhupali / Desh inspired Chhattisgarhi folk pentatonic scale (Hz)
  private readonly fluteNotes = [293.66, 329.63, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63, 293.66, 261.63, 293.66, 392.0];

  public unlock(): void {
    if (this.unlocked) {
      if (this.ctx?.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.45;
      this.masterGain.connect(this.ctx.destination);

      // Shared white noise buffer for wind, rain, waterfall roar
      const bufLen = this.ctx.sampleRate * 2;
      const noiseBuf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;

      const makeNoiseLoop = (type: BiquadFilterType, freq: number, q: number, initialGain: number) => {
        const src = this.ctx!.createBufferSource();
        src.buffer = noiseBuf;
        src.loop = true;
        const filt = this.ctx!.createBiquadFilter();
        filt.type = type;
        filt.frequency.value = freq;
        filt.Q.value = q;
        const gain = this.ctx!.createGain();
        gain.gain.value = initialGain;
        src.connect(filt).connect(gain).connect(this.masterGain!);
        src.start();
        return gain;
      };

      this.windGain = makeNoiseLoop('bandpass', 320, 0.8, 0.04);
      this.rainGain = makeNoiseLoop('highpass', 1400, 0.5, 0.0);
      this.waterGain = makeNoiseLoop('lowpass', 480, 0.6, 0.0);

      // Vehicle engine synth
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 55;
      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 180;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engineOsc.connect(this.engineFilter).connect(this.engineGain).connect(this.masterGain);
      this.engineOsc.start();

      this.unlocked = true;
    } catch {
      // Ignore Web Audio failures in locked environments
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.45, this.ctx.currentTime, 0.06);
    }
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public update(
    dt: number,
    weather: WeatherType,
    hour: number,
    waterfallProximity: number, // 0..1
    enginePitchHz: number, // 0 when not driving
    speedRatio: number, // 0..1
    festivalActive: boolean,
  ): void {
    if (!this.unlocked || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    const isRain = weather === 'monsoon' || weather === 'thunderstorm';
    this.rainGain?.gain.setTargetAtTime(isRain ? (weather === 'thunderstorm' ? 0.24 : 0.14) : 0, now, 0.25);
    this.windGain?.gain.setTargetAtTime(isRain ? 0.1 : 0.035, now, 0.35);
    this.waterGain?.gain.setTargetAtTime(waterfallProximity * 0.26, now, 0.2);

    if (this.engineOsc && this.engineGain && this.engineFilter) {
      if (enginePitchHz > 0) {
        const pitch = enginePitchHz * (0.85 + speedRatio * 1.45);
        this.engineOsc.frequency.setTargetAtTime(pitch, now, 0.08);
        this.engineFilter.frequency.setTargetAtTime(160 + speedRatio * 340, now, 0.08);
        this.engineGain.gain.setTargetAtTime(0.06 + speedRatio * 0.075, now, 0.08);
      } else {
        this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      }
    }

    // Birds chirping during daytime
    const isDay = hour >= 5.5 && hour <= 18.5;
    this.birdTimer -= dt;
    if (isDay && !isRain && this.birdTimer <= 0) {
      this.playBirdChirp();
      this.birdTimer = 2.6 + Math.random() * 4.5;
    }

    // Gentle Bansuri folk melody
    if (this.musicEnabled) {
      this.melodyTimer -= dt;
      if (this.melodyTimer <= 0) {
        const freq = this.fluteNotes[this.melodyIdx % this.fluteNotes.length];
        this.playBansuriNote(freq, 1.3);
        this.melodyIdx++;
        this.melodyTimer = festivalActive ? 0.55 : 1.8 + Math.random() * 0.9;
      }
    }

    // Mandar folk drum beat during festival
    if (festivalActive) {
      this.drumTimer -= dt;
      if (this.drumTimer <= 0) {
        this.playMandarBeat(this.drumStep % 4 === 0);
        this.drumStep++;
        this.drumTimer = 0.28;
      }
    }
  }

  private playBansuriNote(freq: number, dur: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(0.045, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  private playBirdChirp(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    const base = 1900 + Math.random() * 900;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.4, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(base * 0.95, now + 0.17);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(0.025, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.2);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  private playMandarBeat(accent: boolean): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(accent ? 155 : 220, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.18);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(accent ? 0.18 : 0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playHorn(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (const f of [392, 494]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 1100;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(filt).connect(g).connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.36);
    }
  }

  public playChime(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0, now + i * 0.07);
      g.gain.linearRampToValueAtTime(0.08, now + i * 0.07 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.32);
      osc.connect(g).connect(this.masterGain!);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.36);
    });
  }

  public playThunder(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(68, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 1.4);
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 130;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.28, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.6);
    osc.connect(filt).connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.7);
  }

  public playSplash(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.25);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 900;
    const g = this.ctx.createGain();
    g.gain.value = 0.16;
    src.connect(filt).connect(g).connect(this.masterGain);
    src.start(now);
  }

  public dispose(): void {
    try {
      this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
  }
}
