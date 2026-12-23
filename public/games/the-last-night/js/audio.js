/**
 * THE LAST NIGHT — الليلة الأخيرة
 * محرك صوتيات الرعب الإجرائي (Web Audio API)
 * مطر متواصل · رعد متزامن · رياح · صرير أبواب · أصوات مكانية 3D · نبض قلب · تحكم مستقل بالمستويات
 */
window.TLN_AUDIO = (function () {
  let ctx = null;
  let masterGain = null;
  let musicGain = null;
  let sfxGain = null;
  let noiseBuffer = null;
  let droneGain = null;
  let windGain = null;
  let rainGain = null;
  let rainFilter = null;
  let heartTimer = 0;
  let musicTimer = 0;
  let silenceTimer = 0;
  let initialized = false;
  let muted = false;
  let currentMode = "outdoor";
  let tensionLevel = 0;

  let volMaster = 0.82;
  let volMusic = 0.65;
  let volSfx = 0.85;

  function applyVolumes() {
    if (!ctx || !masterGain) return;
    const t = ctx.currentTime;
    masterGain.gain.setTargetAtTime(muted ? 0 : volMaster, t, 0.05);
    if (musicGain) musicGain.gain.setTargetAtTime(volMusic * 0.32, t, 0.08);
    if (sfxGain) sfxGain.gain.setTargetAtTime(volSfx, t, 0.05);
  }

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
      masterGain.gain.value = muted ? 0 : volMaster;
      masterGain.connect(ctx.destination);

      musicGain = ctx.createGain();
      musicGain.gain.value = volMusic * 0.32;
      musicGain.connect(masterGain);

      sfxGain = ctx.createGain();
      sfxGain.gain.value = volSfx;
      sfxGain.connect(masterGain);

      // Shared white noise buffer (2.5s)
      const sr = ctx.sampleRate;
      noiseBuffer = ctx.createBuffer(1, Math.floor(sr * 2.5), sr);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      // Low psychological horror sub-drone
      droneGain = ctx.createGain();
      droneGain.gain.value = 0.06;
      droneGain.connect(musicGain);

      const dFilter = ctx.createBiquadFilter();
      dFilter.type = "lowpass";
      dFilter.frequency.value = 135;
      dFilter.connect(droneGain);

      [38.89, 41.2, 58.27].forEach(function (freq, idx) {
        const osc = ctx.createOscillator();
        osc.type = idx === 2 ? "triangle" : "sawtooth";
        osc.frequency.value = freq;
        const g = ctx.createGain();
        g.gain.value = idx === 2 ? 0.14 : 0.24;
        osc.connect(g);
        g.connect(dFilter);
        osc.start();
      });

      // Continuous wind howl
      windGain = ctx.createGain();
      windGain.gain.value = 0.09;
      windGain.connect(sfxGain);

      const windSrc = ctx.createBufferSource();
      windSrc.buffer = noiseBuffer;
      windSrc.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = "bandpass";
      windFilter.frequency.value = 280;
      windFilter.Q.value = 1.9;
      const windLfo = ctx.createOscillator();
      windLfo.frequency.value = 0.09;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 130;
      windLfo.connect(lfoGain);
      lfoGain.connect(windFilter.frequency);
      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windSrc.start();
      windLfo.start();

      // Continuous rain noise (muffled indoors automatically!)
      rainGain = ctx.createGain();
      rainGain.gain.value = 0.12;
      rainGain.connect(sfxGain);

      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = noiseBuffer;
      rainSrc.loop = true;
      rainFilter = ctx.createBiquadFilter();
      rainFilter.type = "lowpass";
      rainFilter.frequency.value = 2600;
      rainSrc.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainSrc.start();

      initialized = true;
      setAmbience(currentMode);
    } catch (e) {
      // Audio unavailable
    }
  }

  function makePanner(pan) {
    if (!ctx) return sfxGain;
    if (ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan || 0));
      p.connect(sfxGain);
      return p;
    }
    return sfxGain;
  }

  function setMuted(m) {
    muted = !!m;
    applyVolumes();
  }

  function isMuted() {
    return muted;
  }

  function setVolumes(opts) {
    if (!opts) return;
    if (typeof opts.master === "number") volMaster = Math.max(0, Math.min(1, opts.master));
    if (typeof opts.music === "number") volMusic = Math.max(0, Math.min(1, opts.music));
    if (typeof opts.sfx === "number") volSfx = Math.max(0, Math.min(1, opts.sfx));
    applyVolumes();
  }

  function getVolumes() {
    return { master: volMaster, music: volMusic, sfx: volSfx };
  }

  function setAmbience(mode) {
    currentMode = mode || "outdoor";
    if (!initialized || !ctx) return;
    const t = ctx.currentTime;
    if (mode === "outdoor") {
      windGain.gain.setTargetAtTime(0.11, t, 0.7);
      rainGain.gain.setTargetAtTime(0.13, t, 0.7);
      rainFilter.frequency.setTargetAtTime(2800, t, 0.7);
      droneGain.gain.setTargetAtTime(0.18, t, 0.8);
    } else if (mode === "forest") {
      windGain.gain.setTargetAtTime(0.16, t, 0.7);
      rainGain.gain.setTargetAtTime(0.1, t, 0.7);
      rainFilter.frequency.setTargetAtTime(2000, t, 0.7);
      droneGain.gain.setTargetAtTime(0.26, t, 0.8);
    } else if (mode === "hospital") {
      windGain.gain.setTargetAtTime(0.035, t, 0.7);
      rainGain.gain.setTargetAtTime(0.04, t, 0.7);
      rainFilter.frequency.setTargetAtTime(620, t, 0.7);
      droneGain.gain.setTargetAtTime(0.32, t, 0.8);
    } else if (mode === "lab" || mode === "control") {
      windGain.gain.setTargetAtTime(0.025, t, 0.7);
      rainGain.gain.setTargetAtTime(0.012, t, 0.7);
      rainFilter.frequency.setTargetAtTime(320, t, 0.7);
      droneGain.gain.setTargetAtTime(0.42, t, 0.8);
    } else {
      windGain.gain.setTargetAtTime(0.045, t, 0.7);
      rainGain.gain.setTargetAtTime(0.055, t, 0.7);
      rainFilter.frequency.setTargetAtTime(750, t, 0.7);
      droneGain.gain.setTargetAtTime(0.22, t, 0.8);
    }
  }

  function triggerSilence(dur) {
    silenceTimer = dur || 2.2;
    if (!initialized || !ctx) return;
    const t = ctx.currentTime;
    droneGain.gain.setTargetAtTime(0.001, t, 0.12);
    windGain.gain.setTargetAtTime(0.01, t, 0.12);
    rainGain.gain.setTargetAtTime(0.01, t, 0.12);
  }

  function playNote(freq, dur, vol, type, target) {
    if (!initialized || !ctx || muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.99, t + dur);
    filter.type = "lowpass";
    filter.frequency.value = 1150;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(filter);
    filter.connect(g);
    g.connect(target || musicGain);
    osc.start(t);
    osc.stop(t + dur + 0.06);
  }

  const SCALE_NOTES = [98, 110, 116.54, 130.81, 146.83, 155.56, 196, 207.65];

  function update(dt, tension) {
    if (!initialized || !ctx || muted) return;
    tensionLevel = Math.max(0, Math.min(1, tension || 0));
    const t = ctx.currentTime;

    if (silenceTimer > 0) {
      silenceTimer -= dt;
      if (silenceTimer <= 0) setAmbience(currentMode);
      return;
    }

    musicTimer -= dt;
    if (musicTimer <= 0) {
      const idx = tensionLevel > 0.5 ? Math.floor(Math.random() * 3) : Math.floor(Math.random() * SCALE_NOTES.length);
      const n = SCALE_NOTES[idx] * (Math.random() > 0.65 ? 2 : 1);
      playNote(n, 4.6 + Math.random() * 2.5, 0.2 + tensionLevel * 0.12, "triangle");
      if (Math.random() > 0.5) {
        playNote(n * 1.414, 5.2, 0.09, "sine"); // minor tritone tension
      }
      musicTimer = Math.max(2.6, 5.2 + Math.random() * 4.2 - tensionLevel * 1.8);
    }

    if (tensionLevel > 0.22) {
      heartTimer -= dt;
      if (heartTimer <= 0) {
        playHeartbeat(0.16 + tensionLevel * 0.34);
        heartTimer = Math.max(0.36, 1.05 - tensionLevel * 0.66);
      }
    } else {
      heartTimer = 0.22;
    }

    const baseDrone = (currentMode === "lab" || currentMode === "control") ? 0.42 : currentMode === "hospital" ? 0.32 : 0.2;
    droneGain.gain.setTargetAtTime(baseDrone + tensionLevel * 0.32, t, 0.25);
  }

  function playThunder(distFactor) {
    if (!initialized || !ctx || muted || !noiseBuffer) return;
    const t = ctx.currentTime;
    const gainScale = Math.max(0.25, Math.min(1, distFactor || 0.75));
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(190, t);
    filter.frequency.exponentialRampToValueAtTime(52, t + 3.2);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.55 * gainScale, t + 0.12);
    g.gain.exponentialRampToValueAtTime(0.28 * gainScale, t + 0.8);
    g.gain.exponentialRampToValueAtTime(0.001, t + 3.6);
    src.connect(filter);
    filter.connect(g);
    g.connect(makePanner((Math.random() - 0.5) * 1.2));
    src.start(t, 0, 3.8);
  }

  function playHeartbeat(vol) {
    if (!initialized || !ctx || muted) return;
    const t = ctx.currentTime;
    [0, 0.16].forEach(function (offset, idx) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(idx === 0 ? 64 : 50, t + offset);
      osc.frequency.exponentialRampToValueAtTime(28, t + offset + 0.14);
      g.gain.setValueAtTime(0.001, t + offset);
      g.gain.linearRampToValueAtTime(idx === 0 ? vol : vol * 0.72, t + offset + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.16);
      osc.connect(g);
      g.connect(sfxGain);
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
    let freq = 260;
    let dur = 0.095;
    if (surface === "outdoor" || surface === "road") { freq = 640 + Math.random() * 200; dur = 0.11; }
    else if (surface === "forest") { freq = 480 + Math.random() * 180; dur = 0.13; }
    else if (surface === "hospital" || surface === "lab" || surface === "control") { freq = 860 + Math.random() * 190; dur = 0.065; }
    else { freq = 200 + Math.random() * 90; dur = 0.1; }
    filter.type = "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = surface === "hospital" || surface === "lab" ? 3.2 : 1.3;
    const vol = running ? 0.17 : 0.095;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(sfxGain);
    src.start(t, Math.random() * 1.2, dur + 0.02);
  }

  function playFlashlightClick(on) {
    if (!initialized || !ctx || muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(on ? 1580 : 1140, t);
    osc.frequency.exponentialRampToValueAtTime(on ? 520 : 300, t + 0.035);
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start(t);
    osc.stop(t + 0.05);
  }

  function playDoorCreak(open, pan) {
    if (!initialized || !ctx || muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(open ? 112 : 162, t);
    osc.frequency.linearRampToValueAtTime(open ? 196 : 86, t + 0.45);
    f.type = "bandpass";
    f.frequency.value = 340;
    f.Q.value = 5.5;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.11, t + 0.09);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    osc.connect(f);
    f.connect(g);
    g.connect(makePanner(pan || 0));
    osc.start(t);
    osc.stop(t + 0.55);
  }

  function playDrawerSlide() {
    if (!initialized || !ctx || muted || !noiseBuffer) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.setValueAtTime(290, t);
    f.frequency.linearRampToValueAtTime(190, t + 0.25);
    f.Q.value = 2.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.14, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    src.connect(f);
    f.connect(g);
    g.connect(sfxGain);
    src.start(t, 0.2, 0.3);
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
      g.gain.setValueAtTime(0.22, t + off);
      g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.08);
      osc.connect(g);
      g.connect(sfxGain);
      osc.start(t + off);
      osc.stop(t + off + 0.09);
    });
  }

  function playPhoneAlert() {
    if (!initialized || !ctx || muted) return;
    playNote(880, 0.14, 0.14, "sine", sfxGain);
    setTimeout(function () { playNote(1174.66, 0.22, 0.12, "sine", sfxGain); }, 130);
  }

  function playPickup() {
    if (!initialized || !ctx || muted) return;
    playNote(523.25, 0.22, 0.2, "sine", sfxGain);
    setTimeout(function () { playNote(659.25, 0.28, 0.16, "sine", sfxGain); }, 75);
  }

  function playSaveChime() {
    if (!initialized || !ctx || muted) return;
    playNote(392, 0.45, 0.18, "triangle", sfxGain);
    setTimeout(function () { playNote(523.25, 0.6, 0.16, "triangle", sfxGain); }, 110);
  }

  function playBeep(freq, dur) {
    if (!initialized || !ctx || muted) return;
    playNote(freq || 780, dur || 0.1, 0.18, "square", sfxGain);
  }

  function playPowerUp() {
    if (!initialized || !ctx || muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(52, t);
    osc.frequency.exponentialRampToValueAtTime(240, t + 1.5);
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 650;
    g.gain.setValueAtTime(0.02, t);
    g.gain.linearRampToValueAtTime(0.24, t + 0.6);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.7);
    osc.connect(f);
    f.connect(g);
    g.connect(sfxGain);
    osc.start(t);
    osc.stop(t + 1.75);
  }

  function playWhisper(pan) {
    if (!initialized || !ctx || muted || !noiseBuffer) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.setValueAtTime(980, t);
    f.frequency.exponentialRampToValueAtTime(380, t + 1.4);
    f.Q.value = 7.0;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.18, t + 0.35);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.5);
    src.connect(f);
    f.connect(g);
    g.connect(makePanner(pan !== undefined ? pan : (Math.random() - 0.5) * 1.6));
    src.start(t, Math.random() * 0.6, 1.55);
  }

  // Eerie echoing distant voice cue (for "آدم..." in village & forest)
  function playDistantCall(pan) {
    if (!initialized || !ctx || muted) return;
    const t = ctx.currentTime;
    const out = makePanner(pan || 0.25);
    [230, 310].forEach(function (f0, idx) {
      const osc = ctx.createOscillator();
      const f = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(f0, t + idx * 0.14);
      osc.frequency.exponentialRampToValueAtTime(f0 * 0.82, t + 1.4 + idx * 0.14);
      f.type = "bandpass";
      f.frequency.setValueAtTime(620, t);
      f.Q.value = 5.0;
      g.gain.setValueAtTime(0.0001, t + idx * 0.14);
      g.gain.linearRampToValueAtTime(0.055, t + 0.4 + idx * 0.14);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8 + idx * 0.14);
      osc.connect(f);
      f.connect(g);
      g.connect(out);
      osc.start(t + idx * 0.14);
      osc.stop(t + 1.9 + idx * 0.14);
    });
  }

  function playSting(heavy, pan) {
    if (!initialized || !ctx || muted) return;
    const t = ctx.currentTime;
    const out = makePanner(pan || 0);
    const freqs = heavy ? [87.3, 92.5, 130.8, 369.9, 392] : [103.8, 110, 293.6];
    freqs.forEach(function (fq) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(fq, t);
      osc.frequency.exponentialRampToValueAtTime(fq * 0.93, t + (heavy ? 1.7 : 0.95));
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.setValueAtTime(heavy ? 1750 : 920, t);
      f.frequency.exponentialRampToValueAtTime(200, t + (heavy ? 1.7 : 0.95));
      g.gain.setValueAtTime(heavy ? 0.14 : 0.075, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + (heavy ? 1.75 : 1.0));
      osc.connect(f);
      f.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + (heavy ? 1.8 : 1.05));
    });
  }

  function playSlam(pan) {
    if (!initialized || !ctx || muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(108, t);
    osc.frequency.exponentialRampToValueAtTime(26, t + 0.36);
    g.gain.setValueAtTime(0.42, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    osc.connect(g);
    g.connect(makePanner(pan || 0));
    osc.start(t);
    osc.stop(t + 0.42);
  }

  function playTapeClick() {
    if (!initialized || !ctx || muted) return;
    playBeep(260, 0.045);
    setTimeout(function () { playBeep(420, 0.035); }, 55);
  }

  return {
    init,
    setMuted,
    isMuted,
    setVolumes,
    getVolumes,
    setAmbience,
    triggerSilence,
    update,
    playThunder,
    playFootstep,
    playFlashlightClick,
    playDoorCreak,
    playDrawerSlide,
    playDoorLocked,
    playPhoneAlert,
    playPickup,
    playSaveChime,
    playBeep,
    playPowerUp,
    playWhisper,
    playDistantCall,
    playSting,
    playSlam,
    playTapeClick
  };
})();
