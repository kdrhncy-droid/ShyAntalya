/**
 * Upgraded zero-dependency Web Audio procedural sound engine for Antalya Kurye 07.
 * Features dual-layer car engine with automatic gear-shift RPM curve, tire drift screech,
 * car door thud, footsteps, horn, pickup chime, delivery fanfare, and collision impacts.
 */
import { RadioStation } from './types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  // Dual-layer engine nodes
  private engineMainOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;

  // Tire screech noise loop
  private skidSource: AudioBufferSourceNode | null = null;
  private skidGain: GainNode | null = null;

  // Rain ambience loop
  private rainSource: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;
  private isRainingActive: boolean = false;

  // Procedural in-car FM radio
  private radioStation: RadioStation = 'off';
  private radioTimer: number | null = null;
  private radioStep: number = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopEngine();
      this.stopRain();
      this.stopRadioTimer();
    } else {
      if (this.isRainingActive) this.setRaining(true);
      if (this.radioStation !== 'off') this.setRadioStation(this.radioStation);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public unlock() {
    this.ensureContext();
  }

  /**
   * Dual-oscillator engine with realistic 4-speed simulated gear-shift RPM modulation & drift screech.
   */
  public updateEngine(
    speedKmh: number,
    throttle: number,
    active: boolean,
    drifting: boolean = false,
    explicitRpm?: number
  ) {
    if (this.muted || !active) {
      this.stopEngine();
      return;
    }
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;

    if (!this.engineMainOsc || !this.engineSubOsc || !this.engineGain || !this.engineFilter) {
      const mainOsc = ctx.createOscillator();
      const subOsc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      mainOsc.type = 'sawtooth';
      subOsc.type = 'triangle';
      filter.type = 'lowpass';
      filter.frequency.value = 210;
      filter.Q.value = 1.6;
      gain.gain.value = 0.014;

      mainOsc.connect(filter);
      subOsc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      mainOsc.start();
      subOsc.start();

      this.engineMainOsc = mainOsc;
      this.engineSubOsc = subOsc;
      this.engineFilter = filter;
      this.engineGain = gain;
    }

    const absSpeed = Math.abs(speedKmh);
    let rpmNorm: number;
    if (typeof explicitRpm === 'number') {
      rpmNorm = Math.min(1.2, Math.max(0, (explicitRpm - 0.85) / 5.4));
    } else {
      const gear = absSpeed < 22 ? 1 : absSpeed < 44 ? 2 : absSpeed < 70 ? 3 : 4;
      const gearFloor = [0, 0, 18, 38, 62][gear];
      const gearSpan = [1, 24, 28, 34, 42][gear];
      rpmNorm = Math.min(1.15, Math.max(0, (absSpeed - gearFloor) / gearSpan));
    }

    const mainFreq = 48 + rpmNorm * 88 + throttle * 18;
    const subFreq = mainFreq * 0.5;
    const cutoff = 180 + rpmNorm * 340 + throttle * 190;
    const vol = 0.018 + throttle * 0.022 + rpmNorm * 0.012;

    this.engineMainOsc.frequency.setTargetAtTime(mainFreq, ctx.currentTime, 0.05);
    this.engineSubOsc.frequency.setTargetAtTime(subFreq, ctx.currentTime, 0.05);
    this.engineFilter.frequency.setTargetAtTime(cutoff, ctx.currentTime, 0.06);
    this.engineGain.gain.setTargetAtTime(vol, ctx.currentTime, 0.07);

    // Drift / tire screech layer
    if (drifting && absSpeed > 18) {
      if (!this.skidSource || !this.skidGain) {
        const len = ctx.sampleRate * 1;
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1450;
        bp.Q.value = 5.5;

        const sg = ctx.createGain();
        sg.gain.value = 0.001;

        src.connect(bp);
        bp.connect(sg);
        sg.connect(ctx.destination);
        src.start();
        this.skidSource = src;
        this.skidGain = sg;
      }
      this.skidGain.gain.setTargetAtTime(0.032, ctx.currentTime, 0.06);
    } else if (this.skidGain) {
      this.skidGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
    }
  }

  public stopEngine() {
    for (const node of [this.engineMainOsc, this.engineSubOsc, this.skidSource]) {
      if (node) {
        try {
          node.stop();
          node.disconnect();
        } catch {
          // already stopped
        }
      }
    }
    for (const node of [this.engineFilter, this.engineGain, this.skidGain]) {
      if (node) {
        try {
          node.disconnect();
        } catch {
          // already disconnected
        }
      }
    }
    this.engineMainOsc = null;
    this.engineSubOsc = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.skidSource = null;
    this.skidGain = null;
  }

  public playDoor() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Two-stage metallic latch + low thud
    const thud = ctx.createOscillator();
    const g1 = ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(140, now);
    thud.frequency.exponentialRampToValueAtTime(48, now + 0.11);
    g1.gain.setValueAtTime(0.16, now);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    thud.connect(g1);
    g1.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.13);

    const latch = ctx.createOscillator();
    const g2 = ctx.createGain();
    latch.type = 'square';
    latch.frequency.setValueAtTime(920, now + 0.04);
    latch.frequency.exponentialRampToValueAtTime(420, now + 0.09);
    g2.gain.setValueAtTime(0.045, now + 0.04);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    latch.connect(g2);
    g2.connect(ctx.destination);
    latch.start(now + 0.04);
    latch.stop(now + 0.1);
  }

  public playFootstep() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pitch = 90 + (Math.random() - 0.5) * 18;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.055);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playClick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.05);
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playGearShift() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Two-part mechanical synchromesh gate clunk
    const clunk = ctx.createOscillator();
    const g1 = ctx.createGain();
    clunk.type = 'triangle';
    clunk.frequency.setValueAtTime(240, now);
    clunk.frequency.exponentialRampToValueAtTime(92, now + 0.07);
    g1.gain.setValueAtTime(0.11, now);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    clunk.connect(g1);
    g1.connect(ctx.destination);
    clunk.start(now);
    clunk.stop(now + 0.085);

    const notch = ctx.createOscillator();
    const g2 = ctx.createGain();
    notch.type = 'square';
    notch.frequency.setValueAtTime(620, now + 0.055);
    notch.frequency.exponentialRampToValueAtTime(280, now + 0.11);
    g2.gain.setValueAtTime(0.045, now + 0.055);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.115);
    notch.connect(g2);
    g2.connect(ctx.destination);
    notch.start(now + 0.055);
    notch.stop(now + 0.12);
  }

  public playSwitchClick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1120, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.032);
    g.gain.setValueAtTime(0.055, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playHorn() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [392, 493.88].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = freq * 1.5;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.setValueAtTime(0.07, now + 0.22);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    });
  }

  public playPickup() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.065);
      gain.gain.setValueAtTime(0.09, now + i * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.065);
      osc.stop(now + i * 0.065 + 0.24);
    });
  }

  public playDeliveryComplete() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.075);
      gain.gain.setValueAtTime(0.11, now + i * 0.075);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 0.34);
    });
  }

  public playBump() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playRadarFlash() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [1320, 990].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + idx * 0.085);
      gain.gain.setValueAtTime(0.08, now + idx * 0.085);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.085 + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.085);
      osc.stop(now + idx * 0.085 + 0.1);
    });
  }

  public setRaining(active: boolean) {
    this.isRainingActive = active;
    if (this.muted || !active) {
      this.stopRain();
      return;
    }
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    if (this.rainSource && this.rainGain) {
      this.rainGain.gain.setTargetAtTime(0.032, ctx.currentTime, 0.25);
      return;
    }
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99 * b0 + white * 0.06;
      b1 = 0.92 * b1 + white * 0.18;
      data[i] = (b0 + b1) * 0.45;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1150;
    filter.Q.value = 0.75;

    const gain = ctx.createGain();
    gain.gain.value = 0.001;
    gain.gain.setTargetAtTime(0.032, ctx.currentTime, 0.3);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    this.rainSource = src;
    this.rainGain = gain;
  }

  private stopRain() {
    if (this.rainSource) {
      try {
        this.rainSource.stop();
        this.rainSource.disconnect();
      } catch {
        // ignore
      }
      this.rainSource = null;
    }
    if (this.rainGain) {
      try {
        this.rainGain.disconnect();
      } catch {
        // ignore
      }
      this.rainGain = null;
    }
  }

  public setRadioStation(station: RadioStation) {
    this.radioStation = station;
    this.stopRadioTimer();
    if (this.muted || station === 'off' || typeof window === 'undefined') return;

    const chordsByStation: Record<Exclude<RadioStation, 'off'>, number[][]> = {
      akdeniz: [
        [220.0, 261.63, 329.63, 392.0],
        [196.0, 246.94, 293.66, 392.0],
        [174.61, 220.0, 261.63, 349.23],
        [164.81, 207.65, 246.94, 329.63],
      ],
      nostalji: [
        [261.63, 329.63, 392.0, 493.88],
        [220.0, 261.63, 329.63, 440.0],
        [174.61, 220.0, 261.63, 349.23],
        [196.0, 246.94, 293.66, 392.0],
      ],
      lofi: [
        [146.83, 220.0, 261.63, 329.63],
        [130.81, 196.0, 246.94, 329.63],
        [174.61, 220.0, 261.63, 329.63],
        [164.81, 196.0, 246.94, 293.66],
      ],
    };

    const tempoMs = station === 'akdeniz' ? 520 : station === 'nostalji' ? 460 : 680;
    const prog = chordsByStation[station];

    this.radioTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const chord = prog[Math.floor(this.radioStep / 4) % prog.length];
      const subStep = this.radioStep % 4;
      this.radioStep++;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = station === 'lofi' ? 680 : 1200;
      lp.connect(ctx.destination);

      if (subStep === 0) {
        // Warm soft pad chord
        for (const freq of chord.slice(0, 3)) {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.015, now + 0.08);
          g.gain.exponentialRampToValueAtTime(0.0008, now + (tempoMs / 1000) * 3.6);
          osc.connect(g);
          g.connect(lp);
          osc.start(now);
          osc.stop(now + (tempoMs / 1000) * 3.8);
        }
      } else {
        // Gentle melodic arpeggio pluck
        const noteFreq = chord[subStep % chord.length] * (station === 'nostalji' ? 1.5 : 1);
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(noteFreq, now);
        g.gain.setValueAtTime(0.018, now);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);
        osc.connect(g);
        g.connect(lp);
        osc.start(now);
        osc.stop(now + 0.36);
      }
    }, tempoMs);
  }

  private stopRadioTimer() {
    if (this.radioTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.radioTimer);
      this.radioTimer = null;
    }
  }
}

export const soundEngine = new SoundEngine();
