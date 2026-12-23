import {
  AudioSettings,
  FloorSurface,
  JumpscareKind,
  loadAudioSettings,
  MusicMood,
  saveAudioSettings,
  SpeakerId,
  VoiceSpeakerId,
} from "./types";

/**
 * Optional drop-in real audio file manifests (MP3 / OGG / WAV).
 * Place files in /public/audio/... and add their paths here to override TTS / procedural beds.
 */
export const VOICE_CLIP_URLS: Partial<Record<string, string>> = {
  // e.g. adam_hello: "/audio/voices/adam_hello.mp3",
};

export const MUSIC_TRACK_URLS: Partial<Record<MusicMood, string>> = {
  // e.g. corridor: "/audio/music/corridor.ogg",
  // e.g. factory: "/audio/music/toy_factory.mp3",
};

export const SFX_CLIP_URLS: Partial<Record<string, string>> = {
  // e.g. door_creak: "/audio/sfx/door_creak.wav",
  // Drop-in real jumpscare audio overrides (MP3 / OGG / WAV):
  // jumpscare_vexor: "/audio/sfx/jumpscare_vexor.ogg",
  // jumpscare_grimlock: "/audio/sfx/jumpscare_grimlock.ogg",
  // jumpscare_jinx: "/audio/sfx/jumpscare_jinx.ogg",
  // jumpscare_moon: "/audio/sfx/jumpscare_moon.ogg",
  // heavy_steps: "/audio/sfx/heavy_steps.wav",
};

interface ActiveVoiceHandle {
  stop: () => void;
}

/**
 * Comprehensive Arabic Voice + Adaptive Horror Music + Foley SFX Audio Engine
 * for THE LAST NIGHT – DREAMLAND INDUSTRIES.
 */
export class DreamAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private voiceGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private voiceAnalyser: AnalyserNode | null = null;
  private voiceData: Uint8Array<ArrayBuffer> | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbGain: GainNode | null = null;
  private ambWindGain: GainNode | null = null;
  private ambHumGain: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;

  private droneA: OscillatorNode | null = null;
  private droneB: OscillatorNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;
  private windSrc: AudioBufferSourceNode | null = null;
  private humSrc: OscillatorNode | null = null;

  private settings: AudioSettings;
  private unlocked = false;
  private disposed = false;

  private mood: MusicMood = "corridor";
  private baseMood: MusicMood = "corridor";
  private isDucking = false;
  private hardDuckActive = false;
  private hardDuckTimer: ReturnType<typeof setTimeout> | null = null;
  private voiceCache = new Map<string, AudioBuffer>();
  private inFlightTts = new Map<string, Promise<AudioBuffer | null>>();
  private activeVoice: ActiveVoiceHandle | null = null;
  private activeSpeakToken = 0;

  private musicTrackEl: HTMLAudioElement | null = null;
  private musicTrackMood: MusicMood | null = null;

  private lastBeat = 0;
  private lastBreath = 0;
  private lastThunder = 0;
  private lastNote = 0;
  private noteStep = 0;
  private lastChasePulse = 0;
  private lastDistantSfx = 0;
  private lastWindShift = 0;

  constructor() {
    this.settings = loadAudioSettings();
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public isMuted(): boolean {
    return this.settings.muted;
  }

  public getMusicMood(): MusicMood {
    return this.mood;
  }

  public unlock(): void {
    if (this.disposed) return;
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => undefined);
      }
      this.applyMixGains();
      return;
    }

    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AC();

      this.masterGain = this.ctx.createGain();
      this.voiceGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.ambienceGain = this.ctx.createGain();

      // Analyser on voice bus drives real-time 3D jaw lip sync!
      this.voiceAnalyser = this.ctx.createAnalyser();
      this.voiceAnalyser.fftSize = 128;
      this.voiceData = new Uint8Array(new ArrayBuffer(this.voiceAnalyser.frequencyBinCount));

      // Procedural room reverb (corridor echo / hall ambience)
      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this.buildImpulseBuffer(this.ctx, 1.9, 2.8);
      this.reverbGain = this.ctx.createGain();
      this.reverbGain.gain.value = 0.24;

      this.voiceGain.connect(this.voiceAnalyser);
      this.voiceAnalyser.connect(this.masterGain);
      this.voiceGain.connect(this.reverbNode);
      this.reverbNode.connect(this.reverbGain);
      this.reverbGain.connect(this.masterGain);

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.ambienceGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Shared white noise buffer for wind, rain, thunder, footsteps, doors, and static
      const sr = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, sr * 3, sr);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

      // Continuous moody harmonic drone bed routed to musicGain
      this.droneFilter = this.ctx.createBiquadFilter();
      this.droneFilter.type = "lowpass";
      this.droneFilter.frequency.value = 140;

      const droneBus = this.ctx.createGain();
      droneBus.gain.value = 0.22;
      this.droneFilter.connect(droneBus);
      droneBus.connect(this.musicGain);

      this.droneA = this.ctx.createOscillator();
      this.droneA.type = "sawtooth";
      this.droneA.frequency.value = 41.2; // E1
      this.droneA.connect(this.droneFilter);

      this.droneB = this.ctx.createOscillator();
      this.droneB.type = "triangle";
      this.droneB.frequency.value = 61.7; // B1
      this.droneB.connect(this.droneFilter);

      this.droneA.start();
      this.droneB.start();

      // Continuous subtle factory wind/rain loop routed to ambienceGain
      this.ambWindGain = this.ctx.createGain();
      this.ambWindGain.gain.value = 0.04;
      const windFilter = this.ctx.createBiquadFilter();
      windFilter.type = "bandpass";
      windFilter.frequency.value = 280;
      windFilter.Q.value = 1.4;
      this.windSrc = this.ctx.createBufferSource();
      this.windSrc.buffer = this.noiseBuf;
      this.windSrc.loop = true;
      this.windSrc.connect(windFilter);
      windFilter.connect(this.ambWindGain);
      this.ambWindGain.connect(this.ambienceGain);
      this.windSrc.start();

      // Subtle 50Hz industrial electrical hum loop
      this.ambHumGain = this.ctx.createGain();
      this.ambHumGain.gain.value = 0.028;
      const humLp = this.ctx.createBiquadFilter();
      humLp.type = "lowpass";
      humLp.frequency.value = 160;
      this.humSrc = this.ctx.createOscillator();
      this.humSrc.type = "sawtooth";
      this.humSrc.frequency.value = 50;
      this.humSrc.connect(humLp);
      humLp.connect(this.ambHumGain);
      this.ambHumGain.connect(this.ambienceGain);
      this.humSrc.start();

      this.unlocked = true;
      this.applyMixGains();
      this.syncExternalMusicTrack();
    } catch {
      // Audio unavailable
    }
  }

  private buildImpulseBuffer(ctx: AudioContext, seconds: number, decay: number): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  public getVoiceLevel(): number {
    if (!this.activeVoice || !this.voiceAnalyser || !this.voiceData) return 0;
    this.voiceAnalyser.getByteTimeDomainData(this.voiceData);
    let sum = 0;
    for (let i = 0; i < this.voiceData.length; i++) {
      const v = (this.voiceData[i] - 128) / 128;
      sum += v * v;
    }
    return Math.min(1, Math.sqrt(sum / this.voiceData.length) * 4.5);
  }

  public updateListener(x: number, y: number, z: number, yaw: number): void {
    if (!this.ctx || !this.unlocked) return;
    const listener = this.ctx.listener;
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    if (listener.positionX) {
      const now = this.ctx.currentTime;
      listener.positionX.setTargetAtTime(x, now, 0.05);
      listener.positionY.setTargetAtTime(y, now, 0.05);
      listener.positionZ.setTargetAtTime(z, now, 0.05);
      listener.forwardX.setTargetAtTime(fx, now, 0.05);
      listener.forwardY.setTargetAtTime(0, now, 0.05);
      listener.forwardZ.setTargetAtTime(fz, now, 0.05);
      listener.upX.setTargetAtTime(0, now, 0.05);
      listener.upY.setTargetAtTime(1, now, 0.05);
      listener.upZ.setTargetAtTime(0, now, 0.05);
    } else if (listener.setPosition) {
      listener.setPosition(x, y, z);
      listener.setOrientation(fx, 0, fz, 0, 1, 0);
    }
  }

  public updateSettings(patch: Partial<AudioSettings>): AudioSettings {
    this.settings = {
      ...this.settings,
      ...patch,
    };
    saveAudioSettings(this.settings);
    this.applyMixGains();
    this.syncExternalMusicTrack();
    return this.getSettings();
  }

  public toggleMute(): boolean {
    return this.updateSettings({ muted: !this.settings.muted }).muted;
  }

  public toggleMusic(): boolean {
    return this.updateSettings({ musicEnabled: !this.settings.musicEnabled })
      .musicEnabled;
  }

  private applyMixGains(): void {
    if (!this.ctx || !this.masterGain || !this.voiceGain || !this.musicGain || !this.sfxGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const duckMult = this.hardDuckActive ? 0.02 : this.isDucking ? 0.22 : 1.0;
    const musicOn = this.settings.musicEnabled ? 1.0 : 0.0;
    const musicRamp = this.hardDuckActive ? 0.03 : 0.45;

    this.masterGain.gain.setTargetAtTime(
      this.settings.muted ? 0 : 0.92,
      now,
      0.04
    );
    this.voiceGain.gain.setTargetAtTime(this.settings.voiceVolume, now, 0.05);
    this.musicGain.gain.setTargetAtTime(
      this.settings.musicVolume * duckMult * musicOn * 0.55,
      now,
      musicRamp
    );
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume * 0.88, now, 0.05);
    if (this.ambienceGain) {
      this.ambienceGain.gain.setTargetAtTime(this.settings.ambienceVolume * 0.9, now, 0.08);
    }
    if (this.reverbGain) {
      this.reverbGain.gain.setTargetAtTime(
        this.settings.audioQuality === "high" ? 0.24 : 0.05,
        now,
        0.1
      );
    }

    if (this.musicTrackEl) {
      this.musicTrackEl.volume = this.settings.muted
        ? 0
        : Math.min(1, this.settings.musicVolume * duckMult * musicOn * 0.7);
    }
  }

  private setDuck(active: boolean): void {
    this.isDucking = active;
    this.applyMixGains();
  }

  public duckMusicHard(holdSec = 1.25): void {
    if (this.hardDuckTimer) {
      clearTimeout(this.hardDuckTimer);
      this.hardDuckTimer = null;
    }
    this.hardDuckActive = true;
    this.applyMixGains();
    this.hardDuckTimer = setTimeout(() => {
      this.hardDuckTimer = null;
      if (this.disposed) return;
      this.hardDuckActive = false;
      this.applyMixGains();
    }, Math.max(200, Math.round(holdSec * 1000)));
  }

  public setBaseMood(mood: MusicMood): void {
    this.baseMood = mood;
    this.setMusicMood(mood);
  }

  public setMusicMood(mood: MusicMood): void {
    if (this.mood === mood) return;
    this.mood = mood;
    this.noteStep = 0;

    if (this.ctx && this.droneA && this.droneB && this.droneFilter) {
      const now = this.ctx.currentTime;
      const presets: Record<MusicMood, [number, number, number]> = {
        corridor: [41.2, 61.7, 130], // dark E minor drone
        factory: [49.0, 73.4, 175], // uneasy G minor
        tension: [46.2, 65.4, 290], // dissonant tritone tension
        chase: [36.7, 55.0, 360], // pounding D bass
        lab: [43.7, 65.4, 240], // mysterious F electronics
        ending: [55.0, 82.4, 320], // cinematic warm A chord
      };
      const [fA, fB, lp] = presets[mood];
      this.droneA.frequency.setTargetAtTime(fA, now, 0.8);
      this.droneB.frequency.setTargetAtTime(fB, now, 0.8);
      this.droneFilter.frequency.setTargetAtTime(lp, now, 0.7);
    }

    this.syncExternalMusicTrack();
  }

  private syncExternalMusicTrack(): void {
    if (!this.unlocked) return;
    const url = MUSIC_TRACK_URLS[this.mood];
    if (!url || !this.settings.musicEnabled || this.settings.muted) {
      if (this.musicTrackEl) {
        this.musicTrackEl.pause();
      }
      return;
    }
    if (this.musicTrackMood !== this.mood || !this.musicTrackEl) {
      if (this.musicTrackEl) {
        this.musicTrackEl.pause();
        this.musicTrackEl = null;
      }
      const el = new Audio(url);
      el.loop = true;
      el.volume = Math.min(1, this.settings.musicVolume * (this.isDucking ? 0.22 : 1) * 0.7);
      el.play().catch(() => undefined);
      this.musicTrackEl = el;
      this.musicTrackMood = this.mood;
    } else if (this.musicTrackEl.paused) {
      this.musicTrackEl.play().catch(() => undefined);
    }
  }

  public stopVoice(): void {
    this.activeSpeakToken++;
    if (this.activeVoice) {
      try {
        this.activeVoice.stop();
      } catch {
        // ignore
      }
      this.activeVoice = null;
    }
    this.setDuck(false);
  }

  /**
   * Speaks a real Arabic character line using:
   * 1. Custom drop-in audio file from VOICE_CLIP_URLS (if provided)
   * 2. Real server-side Arabic TTS (/api/dreamland/tts via Gemini 3.8 TTS)
   * Never plays random synthetic noises when audio is unavailable.
   */
  public speakLine(
    speaker: SpeakerId,
    text: string,
    opts?: {
      clipId?: string;
      worldPos?: { x: number; y: number; z: number };
      onDuration?: (seconds: number) => void;
      onEnd?: () => void;
    }
  ): void {
    this.stopVoice();
    if (speaker === "system") return;
    if (this.disposed || this.settings.muted || this.settings.voiceVolume <= 0.01) {
      return;
    }

    const token = this.activeSpeakToken;
    const customUrl = opts?.clipId ? VOICE_CLIP_URLS[opts.clipId] : undefined;

    if (customUrl) {
      const el = new Audio(customUrl);
      el.volume = Math.min(1, this.settings.voiceVolume);
      this.setDuck(true);
      el.onloadedmetadata = () => {
        if (token === this.activeSpeakToken && Number.isFinite(el.duration) && el.duration > 0) {
          opts?.onDuration?.(el.duration + 0.35);
        }
      };
      el.onended = () => {
        if (token !== this.activeSpeakToken) return;
        this.activeVoice = null;
        this.setDuck(false);
        opts?.onEnd?.();
      };
      el.onerror = () => {
        if (token !== this.activeSpeakToken) return;
        this.setDuck(false);
      };
      this.activeVoice = {
        stop: () => {
          el.pause();
          el.src = "";
        },
      };
      el.play().catch(() => {
        if (token === this.activeSpeakToken) this.setDuck(false);
      });
      return;
    }

    // Play real Arabic neural TTS via server endpoint
    this.unlock();
    const ctx = this.ctx;
    if (!ctx || !this.voiceGain) return;

    this.fetchTtsBuffer(speaker, text)
      .then((buf) => {
        if (!buf || token !== this.activeSpeakToken || this.disposed) return;
        if (!this.ctx || !this.voiceGain) return;
        if (this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => undefined);
        }

        const src = this.ctx.createBufferSource();
        src.buffer = buf;

        // Character-specific acoustic shaping + optional 3D positional panning!
        const filterNode = this.buildCharacterVoiceChain(speaker, src);
        if (opts?.worldPos && speaker !== "adam" && speaker !== "yassin") {
          const panner = this.ctx.createPanner();
          panner.panningModel = this.settings.audioQuality === "high" ? "HRTF" : "equalpower";
          panner.distanceModel = "inverse";
          panner.refDistance = 3.5;
          panner.maxDistance = 36;
          panner.rolloffFactor = 1.1;
          panner.positionX.value = opts.worldPos.x;
          panner.positionY.value = opts.worldPos.y;
          panner.positionZ.value = opts.worldPos.z;
          filterNode.connect(panner);
          panner.connect(this.voiceGain);
        } else {
          filterNode.connect(this.voiceGain);
        }

        this.setDuck(true);
        opts?.onDuration?.(buf.duration + 0.45);

        src.onended = () => {
          if (token !== this.activeSpeakToken) return;
          this.activeVoice = null;
          this.setDuck(false);
          opts?.onEnd?.();
        };

        this.activeVoice = {
          stop: () => {
            try {
              src.stop();
            } catch {
              // ignore
            }
          },
        };
        src.start();
      })
      .catch(() => {
        if (token === this.activeSpeakToken) this.setDuck(false);
      });
  }

  private buildCharacterVoiceChain(
    speaker: VoiceSpeakerId,
    src: AudioBufferSourceNode
  ): AudioNode {
    const ctx = this.ctx!;
    if (speaker === "yassin") {
      // Subtle vintage cassette tape warmth
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 210;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 4200;
      src.connect(hp);
      hp.connect(lp);
      return lp;
    }
    if (speaker === "moon") {
      // Deep hall presence + faint echo
      const shelf = ctx.createBiquadFilter();
      shelf.type = "lowshelf";
      shelf.frequency.value = 150;
      shelf.gain.value = 4.2;
      const mix = ctx.createGain();
      const delay = ctx.createDelay(0.5);
      delay.delayTime.value = 0.14;
      const echoGain = ctx.createGain();
      echoGain.gain.value = 0.18;
      src.connect(shelf);
      shelf.connect(mix);
      shelf.connect(delay);
      delay.connect(echoGain);
      echoGain.connect(mix);
      return mix;
    }
    if (speaker === "grimlock") {
      const shelf = ctx.createBiquadFilter();
      shelf.type = "lowshelf";
      shelf.frequency.value = 190;
      shelf.gain.value = 3.5;
      src.connect(shelf);
      return shelf;
    }
    if (speaker === "vexor") {
      const hs = ctx.createBiquadFilter();
      hs.type = "highshelf";
      hs.frequency.value = 3000;
      hs.gain.value = 2.0;
      src.connect(hs);
      return hs;
    }
    if (speaker === "jinx") {
      const pk = ctx.createBiquadFilter();
      pk.type = "peaking";
      pk.frequency.value = 2200;
      pk.Q.value = 1.6;
      pk.gain.value = 2.6;
      src.connect(pk);
      return pk;
    }
    // Adam: clean crisp young voice
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 85;
    src.connect(hp);
    return hp;
  }

  private fetchTtsBuffer(
    speaker: VoiceSpeakerId,
    text: string
  ): Promise<AudioBuffer | null> {
    const clean = text.replace(/[«»]/g, "").trim();
    const key = `${speaker}:${clean}`;
    const cached = this.voiceCache.get(key);
    if (cached) return Promise.resolve(cached);

    const existing = this.inFlightTts.get(key);
    if (existing) return existing;

    const req = (async () => {
      try {
        const res = await fetch("/api/dreamland/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ speaker, text: clean }),
        });
        if (!res.ok) {
          console.warn(`Dreamland TTS unavailable (${res.status}) for ${speaker}`);
          return null;
        }
        const ab = await res.arrayBuffer();
        if (!this.ctx || this.disposed) return null;
        const decoded = await this.ctx.decodeAudioData(ab.slice(0));
        this.voiceCache.set(key, decoded);
        return decoded;
      } catch (err) {
        console.warn("Dreamland TTS fetch failed:", err);
        return null;
      } finally {
        this.inFlightTts.delete(key);
      }
    })();

    this.inFlightTts.set(key, req);
    return req;
  }

  public dispose(): void {
    this.disposed = true;
    if (this.hardDuckTimer) {
      clearTimeout(this.hardDuckTimer);
      this.hardDuckTimer = null;
    }
    this.stopVoice();
    if (this.musicTrackEl) {
      this.musicTrackEl.pause();
      this.musicTrackEl = null;
    }
    try {
      this.droneA?.stop();
      this.droneB?.stop();
      this.windSrc?.stop();
      this.humSrc?.stop();
      this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
    this.unlocked = false;
  }

  private sfxReady(): AudioContext | null {
    if (!this.ctx || !this.sfxGain || this.settings.muted || this.ctx.state === "suspended") {
      return null;
    }
    return this.ctx;
  }

  private musicReady(): AudioContext | null {
    if (
      !this.ctx ||
      !this.musicGain ||
      this.settings.muted ||
      !this.settings.musicEnabled ||
      this.ctx.state === "suspended"
    ) {
      return null;
    }
    return this.ctx;
  }

  public updateAmbience(t: number, danger: number, outdoorRain = false): void {
    if (!this.ctx || this.settings.muted || this.ctx.state === "suspended") return;

    // Auto-shift smoothly between base mood and chase music when danger spikes
    if (this.baseMood !== "ending") {
      if (danger > 0.36 && this.mood !== "chase") {
        this.setMusicMood("chase");
      } else if (danger <= 0.22 && this.mood === "chase") {
        this.setMusicMood(this.baseMood);
      }
    }

    // Dynamic wind intensity (stronger outdoors in Ch 1 rain)
    if (this.ambWindGain && t - this.lastWindShift > 0.8) {
      this.lastWindShift = t;
      const windTarget = (outdoorRain ? 0.14 : 0.045) + Math.sin(t * 0.45) * 0.015;
      this.ambWindGain.gain.setTargetAtTime(Math.max(0.015, windTarget), this.ctx.currentTime, 0.4);
    }

    // Adaptive procedural score (skipped if user supplied a real external track)
    if (!MUSIC_TRACK_URLS[this.mood] && this.musicReady()) {
      this.tickAdaptiveMusic(t, danger);
    }

    // Heartbeat & tense breathing when monster is close
    const interval = 60 / (60 + danger * 86);
    if (danger > 0.24 && t - this.lastBeat > interval) {
      this.lastBeat = t;
      this.playBeat(0.18 + danger * 0.36);
    }
    if (danger > 0.35 && t - this.lastBreath > Math.max(1.4, 2.8 - danger * 1.3)) {
      this.lastBreath = t;
      this.playBreath(danger);
    }

    // Occasional distant rolling thunder during rainstorm
    if (outdoorRain && t - this.lastThunder > 16 + Math.random() * 14) {
      this.lastThunder = t;
      this.playThunder();
    }

    // Occasional eerie distant ambient sounds (creaks / toy chime / distant steps)
    if (t - this.lastDistantSfx > 14 + Math.random() * 10 && !this.isDucking) {
      this.lastDistantSfx = t;
      const r = Math.random();
      if (r < 0.35) this.playDistantFootsteps();
      else if (r < 0.7) this.playDoorCreak(0.32);
      else this.playToySqueak(0.28);
    }
  }

  private tickAdaptiveMusic(t: number, danger: number): void {
    if (this.mood === "corridor" && t - this.lastNote > 4.2) {
      this.lastNote = t;
      const notes = [164.8, 196.0, 246.9, 155.6, 146.8];
      this.playTone(notes[this.noteStep++ % notes.length], "sine", 2.8, 0.16, this.musicGain!);
    } else if (this.mood === "factory" && t - this.lastNote > 1.25) {
      this.lastNote = t;
      // Slow eerie detuned music box motif
      const melody = [392.0, 466.1, 392.0, 311.1, 293.7, 349.2, 311.1, 261.6];
      const f = melody[this.noteStep++ % melody.length] * (0.992 + Math.random() * 0.016);
      this.playTone(f, "triangle", 1.35, 0.14, this.musicGain!);
    } else if (this.mood === "tension" && t - this.lastNote > 0.9) {
      this.lastNote = t;
      const notes = [233.1, 246.9, 220.0, 311.1];
      this.playTone(notes[this.noteStep++ % notes.length], "sawtooth", 0.95, 0.08, this.musicGain!);
    } else if (this.mood === "chase" && t - this.lastChasePulse > Math.max(0.22, 0.36 - danger * 0.12)) {
      this.lastChasePulse = t;
      const bass = [73.4, 73.4, 87.3, 65.4];
      this.playTone(bass[this.noteStep++ % bass.length], "sawtooth", 0.19, 0.24, this.musicGain!);
    } else if (this.mood === "lab" && t - this.lastNote > 0.72) {
      this.lastNote = t;
      const arp = [261.6, 311.1, 392.0, 523.2, 392.0, 311.1];
      this.playTone(arp[this.noteStep++ % arp.length], "sine", 0.65, 0.12, this.musicGain!);
    } else if (this.mood === "ending" && t - this.lastNote > 2.4) {
      this.lastNote = t;
      const chords = [220.0, 261.6, 329.6, 293.7, 349.2, 440.0];
      this.playTone(chords[this.noteStep++ % chords.length], "triangle", 3.1, 0.18, this.musicGain!);
    }
  }

  private playTone(
    freq: number,
    type: OscillatorType,
    dur: number,
    vol: number,
    dest: AudioNode
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = type === "sawtooth" ? 420 : 1900;
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(lp);
    lp.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + dur + 0.06);
  }

  private playBeat(vol: number): void {
    const ctx = this.sfxReady();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(62, t);
    o.frequency.exponentialRampToValueAtTime(28, t + 0.15);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    o.connect(g);
    g.connect(this.sfxGain);
    o.start(t);
    o.stop(t + 0.22);
  }

  public playTensionSting(): void {
    const ctx = this.musicReady();
    if (!ctx || !this.musicGain) return;
    const t = ctx.currentTime;
    [110, 155.6, 233.1].forEach((freq) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(freq, t);
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(1800, t);
      lp.frequency.exponentialRampToValueAtTime(220, t + 1.8);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.9);
      o.connect(lp);
      lp.connect(g);
      g.connect(this.musicGain!);
      o.start(t);
      o.stop(t + 1.95);
    });
  }

  public playMusicBoxNote(): void {
    const ctx = this.musicReady();
    if (!ctx || !this.musicGain) return;
    const scale = [523.2, 587.3, 622.2, 466.1, 392.0, 415.3];
    const f = scale[Math.floor(Math.random() * scale.length)] * (0.985 + Math.random() * 0.03);
    this.playTone(f, "triangle", 1.4, 0.14, this.musicGain);
  }

  public playZap(): void {
    const ctx = this.sfxReady();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(420, t);
    o.frequency.linearRampToValueAtTime(980, t + 0.08);
    o.frequency.exponentialRampToValueAtTime(160, t + 0.24);
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    o.connect(g);
    g.connect(this.sfxGain);
    o.start(t);
    o.stop(t + 0.28);
  }

  public playGeneratorStart(): void {
    const ctx = this.sfxReady();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(42, t);
    o.frequency.exponentialRampToValueAtTime(120, t + 1.1);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 320;
    g.gain.setValueAtTime(0.01, t);
    g.gain.linearRampToValueAtTime(0.28, t + 0.4);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.5);
    o.connect(lp);
    lp.connect(g);
    g.connect(this.sfxGain);
    o.start(t);
    o.stop(t + 1.55);
  }

  public playDoorOpen(): void {
    const ctx = this.sfxReady();
    if (!ctx || !this.sfxGain || !this.noiseBuf) return;
    const t = ctx.currentTime;
    // Heavy sliding latch thud + groan
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const lp = ctx.createBiquadFilter();
    lp.type = "bandpass";
    lp.frequency.setValueAtTime(220, t);
    lp.frequency.linearRampToValueAtTime(140, t + 0.7);
    lp.Q.value = 2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.78);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.sfxGain);
    src.start(t, 0, 0.8);
    this.playDoorCreak(0.45);
  }

  public playDoorClose(): void {
    const ctx = this.sfxReady();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(36, t + 0.25);
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    o.connect(g);
    g.connect(this.sfxGain);
    o.start(t);
    o.stop(t + 0.3);
  }

  public playDoorCreak(gainScale = 0.55): void {
    const ctx = this.sfxReady();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(240 + Math.random() * 40, t);
    o.frequency.exponentialRampToValueAtTime(420, t + 0.35);
    o.frequency.exponentialRampToValueAtTime(195, t + 0.85);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 680;
    bp.Q.value = 9;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.11 * gainScale, t + 0.14);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    o.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    o.start(t);
    o.stop(t + 0.92);
  }

  public playToySqueak(gainScale = 0.5): void {
    const ctx = this.sfxReady();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(980, t);
    o.frequency.exponentialRampToValueAtTime(1420, t + 0.08);
    o.frequency.exponentialRampToValueAtTime(840, t + 0.18);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.07 * gainScale, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    o.connect(g);
    g.connect(this.sfxGain);
    o.start(t);
    o.stop(t + 0.24);
  }

  public playDistantFootsteps(): void {
    const ctx = this.sfxReady();
    if (!ctx || !this.sfxGain || !this.noiseBuf) return;
    const baseT = ctx.currentTime;
    [0, 0.52, 1.04].forEach((off) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf!;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 260;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.09, baseT + off);
      g.gain.exponentialRampToValueAtTime(0.001, baseT + off + 0.12);
      src.connect(lp);
      lp.connect(g);
      g.connect(this.sfxGain!);
      src.start(baseT + off, Math.random(), 0.14);
    });
  }

  public playPickup(): void {
    const ctx = this.sfxReady();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    [523, 659, 880].forEach((freq, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.001, t + i * 0.07);
      g.gain.linearRampToValueAtTime(0.14, t + i * 0.07 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.25);
      o.connect(g);
      g.connect(this.sfxGain!);
      o.start(t + i * 0.07);
      o.stop(t + i * 0.07 + 0.28);
    });
  }

  public playKeyPickup(): void {
    const ctx = this.sfxReady();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    [1320, 1760, 2240].forEach((freq, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "triangle";
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.001, t + i * 0.045);
      g.gain.linearRampToValueAtTime(0.11, t + i * 0.045 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.045 + 0.2);
      o.connect(g);
      g.connect(this.sfxGain!);
      o.start(t + i * 0.045);
      o.stop(t + i * 0.045 + 0.22);
    });
  }

  public playStep(surface: FloorSurface = "tile"): void {
    const ctx = this.sfxReady();
    if (!ctx || !this.sfxGain || !this.noiseBuf) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;

    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();

    if (surface === "wet") {
      // Rainy outdoor asphalt splash
      filter.type = "bandpass";
      filter.frequency.value = 1150 + Math.random() * 280;
      filter.Q.value = 1.2;
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    } else if (surface === "metal") {
      // Hollow industrial factory / BAY 09 step
      filter.type = "bandpass";
      filter.frequency.value = 620 + Math.random() * 140;
      filter.Q.value = 3.8;
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    } else {
      // Checkered reception tile tap
      filter.type = "lowpass";
      filter.frequency.value = 420 + Math.random() * 120;
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    }

    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(t, Math.random(), 0.13);
  }

  public playRoar(): void {
    const ctx = this.sfxReady();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(160, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.85);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 420;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.38, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    o.connect(lp);
    lp.connect(g);
    g.connect(this.sfxGain);
    o.start(t);
    o.stop(t + 0.92);
  }

  public playClownLaugh(): void {
    const ctx = this.sfxReady();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    [0, 0.16, 0.34, 0.5].forEach((off, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(520 - i * 45, t + off);
      o.frequency.exponentialRampToValueAtTime(340 - i * 35, t + off + 0.12);
      g.gain.setValueAtTime(0.001, t + off);
      g.gain.linearRampToValueAtTime(0.1, t + off + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.14);
      o.connect(g);
      g.connect(this.sfxGain!);
      o.start(t + off);
      o.stop(t + off + 0.16);
    });
  }

  // ── Full UI & Player Feedback SFX Suite ──
  private ensureUiCtx(): AudioContext | null {
    this.unlock();
    return this.sfxReady();
  }

  public playUiHover(): void {
    const ctx = this.sfxReady();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(640, t);
    o.frequency.exponentialRampToValueAtTime(820, t + 0.035);
    g.gain.setValueAtTime(0.035, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    o.connect(g);
    g.connect(this.sfxGain);
    o.start(t);
    o.stop(t + 0.045);
  }

  public playUiClick(): void {
    const ctx = this.ensureUiCtx();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(520, t);
    o.frequency.exponentialRampToValueAtTime(190, t + 0.055);
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
    o.connect(g);
    g.connect(this.sfxGain);
    o.start(t);
    o.stop(t + 0.07);
  }

  public playUiStart(): void {
    const ctx = this.ensureUiCtx();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    [98, 146.8, 293.7].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = i === 0 ? "sawtooth" : "triangle";
      o.frequency.setValueAtTime(f, t);
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = i === 0 ? 320 : 1400;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.18 : 0.1, t + 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.95);
      o.connect(lp);
      lp.connect(g);
      g.connect(this.sfxGain!);
      o.start(t);
      o.stop(t + 1.0);
    });
  }

  public playUiBack(): void {
    const ctx = this.ensureUiCtx();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(420, t);
    o.frequency.exponentialRampToValueAtTime(220, t + 0.09);
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    o.connect(g);
    g.connect(this.sfxGain);
    o.start(t);
    o.stop(t + 0.11);
  }

  public playUiPause(): void {
    const ctx = this.ensureUiCtx();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    [320, 240].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.09, t + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.06 + 0.08);
      o.connect(g);
      g.connect(this.sfxGain!);
      o.start(t + i * 0.06);
      o.stop(t + i * 0.06 + 0.09);
    });
  }

  public playUiConfirm(): void {
    const ctx = this.ensureUiCtx();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    [523.2, 659.2].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "triangle";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.001, t + i * 0.06);
      g.gain.linearRampToValueAtTime(0.12, t + i * 0.06 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.06 + 0.16);
      o.connect(g);
      g.connect(this.sfxGain!);
      o.start(t + i * 0.06);
      o.stop(t + i * 0.06 + 0.18);
    });
  }

  public playUiError(): void {
    const ctx = this.ensureUiCtx();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(170, t);
    o.frequency.setValueAtTime(132, t + 0.09);
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    o.connect(g);
    g.connect(this.sfxGain);
    o.start(t);
    o.stop(t + 0.24);
  }

  public playUiPaper(): void {
    const ctx = this.ensureUiCtx();
    if (!ctx || !this.sfxGain || !this.noiseBuf) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(2200, t);
    bp.frequency.exponentialRampToValueAtTime(1400, t + 0.14);
    bp.Q.value = 1.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.12, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(t, Math.random(), 0.18);
  }

  public playUiNotify(): void {
    const ctx = this.ensureUiCtx();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(880, t);
    o.frequency.exponentialRampToValueAtTime(1174, t + 0.09);
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    o.connect(g);
    g.connect(this.sfxGain);
    o.start(t);
    o.stop(t + 0.22);
  }

  public playFlashlightClick(): void {
    const ctx = this.ensureUiCtx();
    if (!ctx || !this.sfxGain || !this.noiseBuf) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 2400;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.sfxGain);
    src.start(t, 0, 0.04);
  }

  public playThunder(): void {
    const ctx = this.sfxReady();
    if (!ctx || !this.ambienceGain || !this.noiseBuf) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(220, t);
    lp.frequency.exponentialRampToValueAtTime(65, t + 2.6);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.32, t + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, t + 2.8);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.ambienceGain);
    src.start(t, Math.random(), 2.9);
  }

  public playBreath(intensity: number): void {
    const ctx = this.sfxReady();
    if (!ctx || !this.sfxGain || !this.noiseBuf) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(480, t);
    bp.Q.value = 2.4;
    const g = ctx.createGain();
    const peak = Math.min(0.12, 0.04 + intensity * 0.08);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(t, Math.random(), 0.75);
  }

  private tryPlayClipOverride(key: string, vol: number): boolean {
    const url = SFX_CLIP_URLS[key];
    if (!url || this.settings.muted || vol <= 0.01) return false;
    try {
      const el = new Audio(url);
      el.volume = Math.min(1, vol * this.settings.sfxVolume);
      el.play().catch(() => undefined);
      return true;
    } catch {
      return false;
    }
  }

  private routeSfxNode(
    ctx: AudioContext,
    worldPos?: { x: number; y: number; z: number },
    gainValue = 1
  ): AudioNode {
    const out = ctx.createGain();
    out.gain.value = gainValue;
    if (worldPos && this.settings.audioQuality === "high" && ctx.createPanner) {
      const panner = ctx.createPanner();
      panner.panningModel = "HRTF";
      panner.distanceModel = "inverse";
      panner.refDistance = 3.2;
      panner.maxDistance = 36;
      panner.rolloffFactor = 1.1;
      if (panner.positionX) {
        const now = ctx.currentTime;
        panner.positionX.setValueAtTime(worldPos.x, now);
        panner.positionY.setValueAtTime(worldPos.y, now);
        panner.positionZ.setValueAtTime(worldPos.z, now);
      } else if (panner.setPosition) {
        panner.setPosition(worldPos.x, worldPos.y, worldPos.z);
      }
      out.connect(panner);
      panner.connect(this.sfxGain!);
    } else {
      out.connect(this.sfxGain!);
    }
    return out;
  }

  /** Heavy distant footsteps for Grimlock corridor appearances */
  public playHeavySteps(
    count = 4,
    worldPos?: { x: number; y: number; z: number },
    volumeMult = 1
  ): void {
    const ctx = this.sfxReady();
    if (!ctx || !this.sfxGain || !this.noiseBuf || volumeMult <= 0.01) return;
    if (this.tryPlayClipOverride("heavy_steps", volumeMult)) return;

    const bus = this.routeSfxNode(ctx, worldPos, Math.min(1, volumeMult * 0.85));
    const t0 = ctx.currentTime;
    for (let i = 0; i < count; i++) {
      const t = t0 + i * 0.56;
      // Sub-bass stomp thud
      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(84 - i * 4, t);
      osc.frequency.exponentialRampToValueAtTime(28, t + 0.24);
      og.gain.setValueAtTime(0.001, t);
      og.gain.linearRampToValueAtTime(0.45, t + 0.014);
      og.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(og);
      og.connect(bus);
      osc.start(t);
      osc.stop(t + 0.3);

      // Grit / scrape noise
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuf;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 340;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, t);
      ng.gain.linearRampToValueAtTime(0.18, t + 0.02);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      n.connect(lp);
      lp.connect(ng);
      ng.connect(bus);
      n.start(t, Math.random(), 0.22);
    }
  }

  /**
   * Synchronized cinematic 3D jumpscare audio:
   * - Cuts background music abruptly and fades it back in
   * - Layers sub-bass drop + movement whoosh + dissonant sting + monster voice
   * - Honors optional real MP3/OGG/WAV overrides via SFX_CLIP_URLS
   */
  public playJumpscare(
    kind: JumpscareKind,
    volumeMult = 1,
    worldPos?: { x: number; y: number; z: number }
  ): void {
    const ctx = this.sfxReady();
    if (!ctx || !this.sfxGain || !this.noiseBuf || volumeMult <= 0.01) return;

    this.duckMusicHard(kind === "moon" ? 2.1 : 1.35);

    if (this.tryPlayClipOverride(`jumpscare_${kind}`, volumeMult)) {
      return;
    }

    const t = ctx.currentTime;
    const bus = this.routeSfxNode(ctx, worldPos, Math.min(1.1, volumeMult * 0.96));

    // 1. Sub-bass impact drop (chest punch)
    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(kind === "moon" ? 68 : 92, t);
    sub.frequency.exponentialRampToValueAtTime(22, t + (kind === "moon" ? 1.55 : 0.95));
    subG.gain.setValueAtTime(0.001, t);
    subG.gain.linearRampToValueAtTime(0.62, t + 0.016);
    subG.gain.exponentialRampToValueAtTime(0.001, t + (kind === "moon" ? 1.7 : 1.1));
    sub.connect(subG);
    subG.connect(bus);
    sub.start(t);
    sub.stop(t + 1.8);

    // 2. Sudden movement whoosh (filtered white noise sweep)
    const wh = ctx.createBufferSource();
    wh.buffer = this.noiseBuf;
    const whF = ctx.createBiquadFilter();
    whF.type = "bandpass";
    whF.frequency.setValueAtTime(320, t);
    whF.frequency.exponentialRampToValueAtTime(2600, t + 0.14);
    whF.frequency.exponentialRampToValueAtTime(220, t + 0.55);
    whF.Q.value = 1.6;
    const whG = ctx.createGain();
    whG.gain.setValueAtTime(0.001, t);
    whG.gain.linearRampToValueAtTime(0.42, t + 0.03);
    whG.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
    wh.connect(whF);
    whF.connect(whG);
    whG.connect(bus);
    wh.start(t, Math.random() * 0.5, 0.62);

    // 3. Dissonant cinematic sting chord
    const stingFreqs =
      kind === "vexor"
        ? [587.3, 622.3, 1244.5]
        : kind === "grimlock"
          ? [110, 116.5, 220]
          : kind === "jinx"
            ? [466.2, 493.9, 987.8]
            : [65.4, 69.3, 138.6];
    const stingLp = ctx.createBiquadFilter();
    stingLp.type = "lowpass";
    stingLp.frequency.setValueAtTime(kind === "moon" ? 680 : 2800, t);
    stingLp.frequency.exponentialRampToValueAtTime(320, t + 1.25);
    const stingG = ctx.createGain();
    stingG.gain.setValueAtTime(0.001, t);
    stingG.gain.linearRampToValueAtTime(0.24, t + 0.015);
    stingG.gain.exponentialRampToValueAtTime(0.001, t + (kind === "moon" ? 1.85 : 1.05));
    stingLp.connect(stingG);
    stingG.connect(bus);

    stingFreqs.forEach((f, idx) => {
      const o = ctx.createOscillator();
      o.type = idx % 2 === 0 ? "sawtooth" : "square";
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(f * (kind === "vexor" ? 0.86 : 0.78), t + 1.0);
      o.connect(stingLp);
      o.start(t);
      o.stop(t + 1.9);
    });

    // 4. Character-specific horror vocal signature
    if (kind === "vexor") {
      // Shrill mechanical rabbit shriek + static hiss
      const sh = ctx.createOscillator();
      const shG = ctx.createGain();
      sh.type = "sawtooth";
      sh.frequency.setValueAtTime(980, t);
      sh.frequency.exponentialRampToValueAtTime(1420, t + 0.08);
      sh.frequency.exponentialRampToValueAtTime(420, t + 0.78);
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1150;
      bp.Q.value = 2.6;
      shG.gain.setValueAtTime(0.001, t);
      shG.gain.linearRampToValueAtTime(0.32, t + 0.025);
      shG.gain.exponentialRampToValueAtTime(0.001, t + 0.82);
      sh.connect(bp);
      bp.connect(shG);
      shG.connect(bus);
      sh.start(t);
      sh.stop(t + 0.85);
    } else if (kind === "grimlock") {
      // Deep guttural bear growl + heavy impact rumble
      const gr = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      lfo.frequency.value = 26;
      lfoG.gain.value = 18;
      lfo.connect(lfoG);
      gr.type = "sawtooth";
      gr.frequency.setValueAtTime(118, t);
      gr.frequency.exponentialRampToValueAtTime(44, t + 0.95);
      lfoG.connect(gr.frequency);
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 440;
      const gg = ctx.createGain();
      gg.gain.setValueAtTime(0.001, t);
      gg.gain.linearRampToValueAtTime(0.42, t + 0.04);
      gg.gain.exponentialRampToValueAtTime(0.001, t + 1.0);
      gr.connect(lp);
      lp.connect(gg);
      gg.connect(bus);
      gr.start(t);
      lfo.start(t);
      gr.stop(t + 1.05);
      lfo.stop(t + 1.05);
    } else if (kind === "jinx") {
      // Short erratic clown cackle layered over sting
      [0, 0.12, 0.25, 0.39, 0.54].forEach((off, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(640 - i * 42, t + off);
        o.frequency.exponentialRampToValueAtTime(310 - i * 28, t + off + 0.1);
        g.gain.setValueAtTime(0.001, t + off);
        g.gain.linearRampToValueAtTime(0.24, t + off + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.11);
        o.connect(g);
        g.connect(bus);
        o.start(t + off);
        o.stop(t + off + 0.13);
      });
    } else {
      // Mr. Moon colossal brass foghorn
      const h1 = ctx.createOscillator();
      const h2 = ctx.createOscillator();
      h1.type = "sawtooth";
      h2.type = "sawtooth";
      h1.frequency.setValueAtTime(55, t);
      h2.frequency.setValueAtTime(55.9, t);
      h1.frequency.exponentialRampToValueAtTime(41.2, t + 1.75);
      h2.frequency.exponentialRampToValueAtTime(41.9, t + 1.75);
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(520, t);
      lp.frequency.exponentialRampToValueAtTime(140, t + 1.8);
      const hg = ctx.createGain();
      hg.gain.setValueAtTime(0.001, t);
      hg.gain.linearRampToValueAtTime(0.45, t + 0.06);
      hg.gain.exponentialRampToValueAtTime(0.001, t + 1.9);
      h1.connect(lp);
      h2.connect(lp);
      lp.connect(hg);
      hg.connect(bus);
      h1.start(t);
      h2.start(t);
      h1.stop(t + 1.95);
      h2.stop(t + 1.95);
    }
  }
}
