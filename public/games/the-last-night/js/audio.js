/**
 * THE LAST NIGHT — Procedural Web Audio Horror Sound Engine
 * Zero external audio files. Unlocks cleanly on first user gesture.
 */
window.TLN_AUDIO = (function () {
  let ctx = null;
  let masterGain = null;
  let noiseBuffer = null;
  let droneGain = null;
  let windGain = null;
  let musicGain = null;
  let heartGain = null;
  let heartTimer = 0;
  let musicTimer = 0;
  let initialized = false;
  let muted = false;
  let currentMode = "outdoor";
  let tensionLevel = 0;

  function init() {
    if (initialized) {
      if (ctx && ctx.state === "suspended") ctx.resume().catch(function () {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.72;
      masterGain.connect(ctx.destination);

      // Shared white noise buffer (2s)
      const sr = ctx.sampleRate;
      noiseBuffer = ctx.createBuffer(1, sr * 2, sr);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      // Low psychological horror sub-drone
      droneGain = ctx.createGain();
      droneGain.gain.value = 0.08;
      droneGain.connect(masterGain);

      const dFilter = ctx.createBiquadFilter();
      dFilter.type = "lowpass";
      dFilter.frequency.value = 140;
      dFilter.connect(droneGain);

      [41.2, 43.65, 61.74].forEach(function (freq, idx) {
        const osc = ctx.createOscillator();
        osc.type = idx === 2 ? "triangle" : "sawtooth";
        osc.frequency.value = freq;
        const g = ctx.createGain();
        g.gain.value = idx === 2 ? 0.12 : 0.22;
        osc.connect(g);
        g.connect(dFilter);
        osc.start();
      });

      // Continuous wind / room-tone filtered noise
      windGain = ctx.createGain();
      windGain.gain.value = 0.09;
      windGain.connect(masterGain);

      const windSrc = ctx.createBufferSource();
      windSrc.buffer = noiseBuffer;
      windSrc.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = "bandpass";
      windFilter.frequency.value = 310;
      windFilter.Q.value = 1.6;
      const windLfo = ctx.createOscillator();
      windLfo.frequency.value = 0.12;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 140;
      windLfo.connect(lfoGain);
      lfoGain.connect(windFilter.frequency);
      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windSrc.start();
      windLfo.start();

      musicGain = ctx.createGain();
      musicGain.gain.value = 0.2;
      musicGain.connect(masterGain);

      heartGain = ctx.createGain();
      heartGain.gain.value = 0.0;
      heartGain.connect(masterGain);

      initialized = true;
    } catch (e) {
      // Audio unavailable
    }
  }

  function setMuted(m) {
    muted = !!m;
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, ctx.currentTime, 0.05);
    }
  }

  function isMuted() {
    return muted;
  }

  function setAmbience(mode) {
    currentMode = mode;
    if (!initialized || !ctx) return;
    const t = ctx.currentTime;
    if (mode === "outdoor") {
      windGain.gain.setTargetAtTime(0.11, t, 0.8);
      droneGain.gain.setTargetAtTime(0.06, t, 0.8);
    } else if (mode === "basement") {
      windGain.gain.setTargetAtTime(0.04, t, 0.8);
      droneGain.gain.setTargetAtTime(0.14, t, 0.8);
    } else if (mode === "lab") {
      windGain.gain.setTargetAtTime(0.03, t, 0.8);
      droneGain.gain.setTargetAtTime(0.17, t, 0.8);
    } else {
      windGain.gain.setTargetAtTime(0.045, t, 0.8);
      droneGain.gain.setTargetAtTime(0.09, t, 0.8);
    }
  }

  function playNote(freq, dur, vol, type) {
    if (!initialized || !ctx || muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.992, t + dur);
    filter.type = "lowpass";
    filter.frequency.value = 1100;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(filter);
    filter.connect(g);
    g.connect(musicGain);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  // Original suspenseful sparse horror score + heartbeat tension loop
  const SCALE_NOTES = [110, 123.47, 130.81, 146.83, 164.81, 174.61, 207.65, 220];
  function update(dt, tension) {
    if (!initialized || !ctx || muted) return;
    tensionLevel = Math.max(0, Math.min(1, tension || 0));
    const t = ctx.currentTime;

    musicTimer -= dt;
    if (musicTimer <= 0) {
      const base = tensionLevel > 0.45 ? 0 : Math.floor(Math.random() * SCALE_NOTES.length);
      const n = SCALE_NOTES[base] * (Math.random() > 0.65 ? 2 : 1);
      playNote(n, 4.2 + Math.random() * 2.5, 0.14 + tensionLevel * 0.06, "triangle");
      if (Math.random() > 0.55) {
        playNote(n * 1.498, 5.2, 0.05, "sine");
      }
      musicTimer = 4.6 + Math.random() * 4.4 - tensionLevel * 1.5;
    }

    // Dynamic heartbeat when Watcher is near
    if (tensionLevel > 0.22) {
      heartTimer -= dt;
      if (heartTimer <= 0) {
        playHeartbeat(0.16 + tensionLevel * 0.32);
        heartTimer = Math.max(0.38, 1.08 - tensionLevel * 0.66);
      }
    } else {
      heartTimer = 0.25;
    }
    droneGain.gain.setTargetAtTime(
      (currentMode === "lab" ? 0.17 : currentMode === "basement" ? 0.14 : 0.08) + tensionLevel * 0.14,
      t,
      0.25
    );
  }

  function playHeartbeat(vol) {
    if (!initialized || !ctx || muted) return;
    const t = ctx.currentTime;
    [0, 0.16].forEach(function (offset, idx) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(idx === 0 ? 64 : 52, t + offset);
      osc.frequency.exponentialRampToValueAtTime(30, t + offset + 0.14);
      g.gain.setValueAtTime(0.001, t + offset);
      g.gain.linearRampToValueAtTime(idx === 0 ? vol : vol * 0.72, t + offset + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.16);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(t + offset);
      osc.stop(t + offset + 0.18);
    });
  }

  function playFootstep(surface, running) {
    if (!initialized || !ctx || muted || !noiseBuffer) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    let freq = 280;
    let dur = 0.09;
    if (surface === "outdoor") { freq = 620 + Math.random() * 200; dur = 0.11; }
    else if (surface === "basement") { freq = 420 + Math.random() * 140; dur = 0.08; }
    else if (surface === "lab") { freq = 880 + Math.random() * 180; dur = 0.06; }
    else { freq = 210 + Math.random() * 100; dur = 0.1; }
    filter.type = "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = surface === "lab" ? 3.5 : 1.4;
    const vol = running ? 0.19 : 0.11;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(masterGain);
    src.start(t, Math.random() * 1.2, dur + 0.02);
  }

  function playFlashlightClick(on) {
    if (!initialized || !ctx || muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(on ? 1600 : 1200, t);
    osc.frequency.exponentialRampToValueAtTime(on ? 540 : 320, t + 0.035);
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(t);
    osc.stop(t + 0.05);
  }

  function playDoorCreak(open) {
    if (!initialized || !ctx || muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(open ? 115 : 165, t);
    osc.frequency.linearRampToValueAtTime(open ? 190 : 88, t + 0.42);
    f.type = "bandpass";
    f.frequency.value = 340;
    f.Q.value = 5.5;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.11, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
    osc.connect(f);
    f.connect(g);
    g.connect(masterGain);
    osc.start(t);
    osc.stop(t + 0.52);
  }

  function playDoorLocked() {
    if (!initialized || !ctx || muted) return;
    const t = ctx.currentTime;
    [0, 0.09].forEach(function (off) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(140, t + off);
      osc.frequency.exponentialRampToValueAtTime(52, t + off + 0.07);
      g.gain.setValueAtTime(0.24, t + off);
      g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.08);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(t + off);
      osc.stop(t + off + 0.09);
    });
  }

  function playPickup() {
    if (!initialized || !ctx || muted) return;
    playNote(523.25, 0.22, 0.24, "sine");
    setTimeout(function () { playNote(659.25, 0.28, 0.18, "sine"); }, 70);
  }

  function playSaveChime() {
    if (!initialized || !ctx || muted) return;
    playNote(392, 0.45, 0.2, "triangle");
    setTimeout(function () { playNote(523.25, 0.6, 0.18, "triangle"); }, 110);
  }

  function playBeep(freq, dur) {
    if (!initialized || !ctx || muted) return;
    playNote(freq || 780, dur || 0.1, 0.25, "square");
  }

  function playPowerUp() {
    if (!initialized || !ctx || muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(55, t);
    osc.frequency.exponentialRampToValueAtTime(220, t + 1.4);
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 600;
    g.gain.setValueAtTime(0.02, t);
    g.gain.linearRampToValueAtTime(0.26, t + 0.6);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.65);
    osc.connect(f);
    f.connect(g);
    g.connect(masterGain);
    osc.start(t);
    osc.stop(t + 1.7);
  }

  function playWhisper() {
    if (!initialized || !ctx || muted || !noiseBuffer) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.setValueAtTime(950, t);
    f.frequency.exponentialRampToValueAtTime(420, t + 1.2);
    f.Q.value = 6.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.35);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.35);
    src.connect(f);
    f.connect(g);
    g.connect(masterGain);
    src.start(t, Math.random() * 0.6, 1.4);
  }

  function playSting(heavy) {
    if (!initialized || !ctx || muted) return;
    const t = ctx.currentTime;
    const freqs = heavy ? [92.5, 98, 138.6, 392, 415] : [110, 116.5, 311.1];
    freqs.forEach(function (fq) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(fq, t);
      osc.frequency.exponentialRampToValueAtTime(fq * 0.94, t + (heavy ? 1.6 : 0.9));
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.setValueAtTime(heavy ? 1800 : 950, t);
      f.frequency.exponentialRampToValueAtTime(220, t + (heavy ? 1.6 : 0.9));
      g.gain.setValueAtTime(heavy ? 0.16 : 0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + (heavy ? 1.65 : 0.95));
      osc.connect(f);
      f.connect(g);
      g.connect(masterGain);
      osc.start(t);
      osc.stop(t + (heavy ? 1.7 : 1.0));
    });
  }

  function playSlam() {
    if (!initialized || !ctx || muted || !noiseBuffer) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(28, t + 0.35);
    g.gain.setValueAtTime(0.45, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(t);
    osc.stop(t + 0.4);
  }

  return {
    init,
    setMuted,
    isMuted,
    setAmbience,
    update,
    playFootstep,
    playFlashlightClick,
    playDoorCreak,
    playDoorLocked,
    playPickup,
    playSaveChime,
    playBeep,
    playPowerUp,
    playWhisper,
    playSting,
    playSlam
  };
})();
