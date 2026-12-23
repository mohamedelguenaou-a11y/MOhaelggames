/**
 * Procedural Web Audio Horror Engine for «الصافرة الأخيرة»
 * Zero external audio assets — all SFX and ambience synthesized cleanly.
 */
export class HorrorAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private muted = false;
  private unlocked = false;
  private lastHeartbeat = 0;
  private lastAmbientTick = 0;
  private droneOsc: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;

  public unlock(): void {
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => undefined);
      }
      return;
    }
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.78;
      this.masterGain.connect(this.ctx.destination);

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0.14;
      this.ambientGain.connect(this.masterGain);

      // Generate 2s reusable noise buffer
      const sr = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, sr * 2, sr);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      // Continuous low stadium horror drone
      this.droneOsc = this.ctx.createOscillator();
      this.droneOsc.type = "sawtooth";
      this.droneOsc.frequency.value = 38;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 95;
      this.droneOsc.connect(filter);

      this.droneOsc2 = this.ctx.createOscillator();
      this.droneOsc2.type = "sine";
      this.droneOsc2.frequency.value = 57.3; // uneasy tritone/fifth beat
      this.droneOsc2.connect(filter);

      filter.connect(this.ambientGain);
      this.droneOsc.start();
      this.droneOsc2.start();
      this.unlocked = true;
    } catch {
      // Audio unavailable
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : 0.78, this.ctx.currentTime, 0.04);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public dispose(): void {
    try {
      this.droneOsc?.stop();
      this.droneOsc2?.stop();
      this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
    this.unlocked = false;
  }

  private getReady(): AudioContext | null {
    if (!this.ctx || !this.masterGain || this.muted) return null;
    if (this.ctx.state === "suspended") return null;
    return this.ctx;
  }

  public updateAmbience(now: number, danger: number, holdingBreath: boolean): void {
    const ctx = this.getReady();
    if (!ctx || !this.ambientGain) return;

    // Tension drone pitch/volume follows monster proximity
    const targetAmb = holdingBreath ? 0.07 : 0.12 + danger * 0.22;
    this.ambientGain.gain.setTargetAtTime(targetAmb, ctx.currentTime, 0.15);
    if (this.droneOsc2) {
      this.droneOsc2.frequency.setTargetAtTime(55 + danger * 24, ctx.currentTime, 0.25);
    }

    // Heartbeat thump accelerates with danger
    const bpm = 58 + danger * 102;
    const interval = 60 / bpm;
    if (danger > 0.12 && now - this.lastHeartbeat >= interval) {
      this.lastHeartbeat = now;
      this.playHeartbeat(0.18 + danger * 0.45);
    }

    // Subtle stadium metal creak occasionally
    if (now - this.lastAmbientTick > 14 + Math.random() * 12) {
      this.lastAmbientTick = now;
      this.playMetalCreak(0.08 + danger * 0.06);
    }
  }

  public playHeartbeat(vol = 0.35): void {
    const ctx = this.getReady();
    if (!ctx || !this.masterGain) return;
    const t = ctx.currentTime;
    [0, 0.19].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(i === 0 ? 64 : 52, t + offset);
      osc.frequency.exponentialRampToValueAtTime(26, t + offset + 0.14);
      g.gain.setValueAtTime(0.001, t + offset);
      g.gain.linearRampToValueAtTime(i === 0 ? vol : vol * 0.72, t + offset + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.2);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t + offset);
      osc.stop(t + offset + 0.22);
    });
  }

  public playFootstep(surface: "tile" | "water" | "metal" | "grass", sprint: boolean): void {
    const ctx = this.getReady();
    if (!ctx || !this.masterGain || !this.noiseBuf) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    const vol = sprint ? 0.26 : 0.13;

    if (surface === "water") {
      f.type = "bandpass";
      f.frequency.value = 650 + Math.random() * 450;
      f.Q.value = 0.8;
      g.gain.setValueAtTime(vol * 1.4, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      src.connect(f);
      f.connect(g);
      g.connect(this.masterGain);
      src.start(t, Math.random() * 1.2, 0.24);
    } else if (surface === "metal") {
      f.type = "bandpass";
      f.frequency.value = 1100 + Math.random() * 350;
      f.Q.value = 3.2;
      g.gain.setValueAtTime(vol * 0.9, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      src.connect(f);
      f.connect(g);
      g.connect(this.masterGain);
      src.start(t, Math.random() * 1.2, 0.12);
    } else if (surface === "grass") {
      f.type = "lowpass";
      f.frequency.value = 720;
      g.gain.setValueAtTime(vol * 0.75, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      src.connect(f);
      f.connect(g);
      g.connect(this.masterGain);
      src.start(t, Math.random() * 1.2, 0.1);
    } else {
      f.type = "lowpass";
      f.frequency.value = 420 + Math.random() * 160;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      src.connect(f);
      f.connect(g);
      g.connect(this.masterGain);
      src.start(t, Math.random() * 1.2, 0.1);
    }
  }

  public playZaaboolStomp(proximity: number): void {
    const ctx = this.getReady();
    if (!ctx || !this.masterGain) return;
    const vol = Math.min(0.65, 0.06 + proximity * 0.56);
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(92, t);
    osc.frequency.exponentialRampToValueAtTime(24, t + 0.24);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.3);
  }

  public playMetalCreak(vol = 0.14): void {
    const ctx = this.getReady();
    if (!ctx || !this.masterGain) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sawtooth";
    const base = 360 + Math.random() * 240;
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(base * 0.62, t + 0.65);
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = base * 1.1;
    f.Q.value = 12;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
    osc.connect(f);
    f.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.75);
  }

  public playBallKick(power = 0.9): void {
    const ctx = this.getReady();
    if (!ctx || !this.masterGain) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(165, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.16);
    g.gain.setValueAtTime(0.32 + power * 0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.22);
  }

  public playGlassSmash(): void {
    const ctx = this.getReady();
    if (!ctx || !this.masterGain || !this.noiseBuf) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = "highpass";
    f.frequency.value = 2600;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.35, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    src.connect(f);
    f.connect(g);
    g.connect(this.masterGain);
    src.start(t, 0, 0.45);
  }

  public playWhistle(duration = 0.65): void {
    const ctx = this.getReady();
    if (!ctx || !this.masterGain) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(2880, t);
    lfo.frequency.value = 34; // referee pea trill
    lfoGain.gain.value = 185;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.26, t + 0.03);
    g.gain.setValueAtTime(0.24, t + duration - 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    lfo.start(t);
    osc.stop(t + duration + 0.04);
    lfo.stop(t + duration + 0.04);
  }

  public playRoar(): void {
    const ctx = this.getReady();
    if (!ctx || !this.masterGain || !this.noiseBuf) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(145, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.78);
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 260;
    f.Q.value = 2.0;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.46, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
    osc.connect(f);
    f.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.9);

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const nf = ctx.createBiquadFilter();
    nf.type = "lowpass";
    nf.frequency.value = 900;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.32, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
    src.connect(nf);
    nf.connect(ng);
    ng.connect(this.masterGain);
    src.start(t, 0, 0.75);
  }

  public playMimicCall(): void {
    // Eerie distorted echo resembling a distant muffled child/teammate call
    const ctx = this.getReady();
    if (!ctx || !this.masterGain) return;
    const t = ctx.currentTime;
    [0, 0.36].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(i === 0 ? 410 : 340, t + offset);
      osc.frequency.exponentialRampToValueAtTime(i === 0 ? 330 : 255, t + offset + 0.32);
      const f = ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = 820;
      f.Q.value = 5.5;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t + offset);
      g.gain.linearRampToValueAtTime(0.14, t + offset + 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.42);
      osc.connect(f);
      f.connect(g);
      g.connect(this.masterGain!);
      osc.start(t + offset);
      osc.stop(t + offset + 0.46);
    });
  }

  public playPowerSwitch(): void {
    const ctx = this.getReady();
    if (!ctx || !this.masterGain) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "square";
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.28);
  }

  public playPickup(): void {
    const ctx = this.getReady();
    if (!ctx || !this.masterGain) return;
    const t = ctx.currentTime;
    [523, 659, 784].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t + idx * 0.08);
      g.gain.linearRampToValueAtTime(0.16, t + idx * 0.08 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.08 + 0.24);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t + idx * 0.08);
      osc.stop(t + idx * 0.08 + 0.26);
    });
  }

  public playRip(): void {
    const ctx = this.getReady();
    if (!ctx || !this.masterGain || !this.noiseBuf) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.setValueAtTime(1600, t);
    f.frequency.exponentialRampToValueAtTime(420, t + 0.35);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.36, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    src.connect(f);
    f.connect(g);
    g.connect(this.masterGain);
    src.start(t, 0, 0.4);
  }

  public playEndingChord(): void {
    const ctx = this.getReady();
    if (!ctx || !this.masterGain) return;
    const t = ctx.currentTime;
    [220, 261.6, 329.6, 392].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t + i * 0.22);
      g.gain.linearRampToValueAtTime(0.11, t + i * 0.22 + 0.2);
      g.gain.exponentialRampToValueAtTime(0.001, t + 4.5);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t + i * 0.22);
      osc.stop(t + 4.6);
    });
  }
}
