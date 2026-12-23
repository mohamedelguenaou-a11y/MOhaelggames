import { Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { GamepadMenuInput } from "../game/mountFootballGame";

type OpeningPhase = "loading" | "ready" | "exiting";

interface OpeningScreenProps {
  isMuted: boolean;
  gamepadSignal?: { seq: number; action: GamepadMenuInput } | null;
  onToggleMute: () => void;
  onStart: () => void;
}

const FOOTBALL_TIPS = [
  "نصيحة: اضغط مطوّلاً على زر التسديد لتسديدة مقوسة وقوية نحو الزاوية البعيدة.",
  "TIP: Use Through Pass (THROUGH) to split the defense and launch fast counter-attacks.",
  "نصيحة: يمكنك تبديل زاوية الكاميرا أثناء المباراة بالضغط على حرف C.",
  "TIP: Connect a gamepad anytime — navigate all menus with D-Pad, L1/R1, and X/A.",
  "نصيحة: خصص فريقك وخطتك التكتيكية (4-3-3، 4-2-3-1، 3-5-2) من قسم مقر النادي.",
  "TIP: Press Shift (or SPRINT) to accelerate down the wing and deliver whipped crosses.",
];

export function OpeningScreen({
  isMuted,
  gamepadSignal,
  onToggleMute,
  onStart,
}: OpeningScreenProps) {
  const [phase, setPhase] = useState<OpeningPhase>("loading");
  const [progress, setProgress] = useState<number>(0);
  const [tipIndex, setTipIndex] = useState<number>(0);
  const [mounted, setMounted] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const startedRef = useRef<boolean>(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const ambienceGainRef = useRef<GainNode | null>(null);

  // Stop any opening stadium ambience cleanly
  const stopAmbience = useCallback(() => {
    if (audioCtxRef.current) {
      const ctx = audioCtxRef.current;
      audioCtxRef.current = null;
      ambienceGainRef.current = null;
      try {
        void ctx.close();
      } catch {
        // Ignore close errors if already closed
      }
    }
  }, []);

  // Subtle synthesized stadium crowd ambience when unmuted on user gesture
  const ensureAmbience = useCallback(() => {
    if (isMuted || audioCtxRef.current) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.03 * white) / 1.03;
        lastOut = data[i];
      }
      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 520;
      filter.Q.value = 0.65;

      const gain = ctx.createGain();
      gain.gain.value = 0.06;

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start();

      audioCtxRef.current = ctx;
      ambienceGainRef.current = gain;
    } catch {
      // Ignore Web Audio autoplay restriction errors silently
    }
  }, [isMuted]);

  // Keep ambience gain synced with mute state
  useEffect(() => {
    if (ambienceGainRef.current && audioCtxRef.current) {
      ambienceGainRef.current.gain.setTargetAtTime(
        isMuted ? 0 : 0.06,
        audioCtxRef.current.currentTime,
        0.12
      );
    }
  }, [isMuted]);

  // Smooth fade-in on mount
  useEffect(() => {
    const id = window.requestAnimationFrame(() => setMounted(true));
    return () => {
      window.cancelAnimationFrame(id);
      stopAmbience();
    };
  }, [stopAmbience]);

  // Functional 0% -> 100% loading progression
  useEffect(() => {
    const durationMs = 3100;
    const startT = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startT;
      const linear = Math.min(1, elapsed / durationMs);
      // Smooth ease-out curve with brief realistic micro-step feel
      const eased = 1 - Math.pow(1 - linear, 2.1);
      const pct = Math.round(eased * 100);
      setProgress(pct);

      if (linear < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setProgress(100);
        setPhase("ready");
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Rotate football tips while loading
  useEffect(() => {
    if (phase !== "loading") return;
    const timer = window.setInterval(() => {
      setTipIndex((prev) => (prev + 1) % FOOTBALL_TIPS.length);
    }, 1050);
    return () => window.clearInterval(timer);
  }, [phase]);

  // Lightweight animated stadium dust particles
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    const resize = () => {
      canvas.width = canvas.clientWidth || 960;
      canvas.height = canvas.clientHeight || 540;
    };
    resize();

    const particles = Array.from({ length: 34 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 1.0 + Math.random() * 2.2,
      vx: (Math.random() - 0.5) * 0.28,
      vy: -0.18 - Math.random() * 0.36,
      alpha: 0.16 + Math.random() * 0.42,
      hue: Math.random() > 0.4 ? "255,255,255" : "94,234,212",
    }));

    let rafId = 0;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -8) {
          p.y = canvas.height + 8;
          p.x = Math.random() * canvas.width;
        }
        if (p.x < -8) p.x = canvas.width + 8;
        if (p.x > canvas.width + 8) p.x = -8;
        ctx.beginPath();
        ctx.fillStyle = `rgba(${p.hue}, ${p.alpha})`;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    const ro =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, []);

  // Safe single-fire start handler preventing double clicks
  const handleStart = useCallback(() => {
    if (phase !== "ready" || startedRef.current) return;
    startedRef.current = true;
    ensureAmbience();
    setPhase("exiting");
    window.setTimeout(() => {
      stopAmbience();
      onStart();
    }, 420);
  }, [phase, ensureAmbience, stopAmbience, onStart]);

  // Keyboard support (Enter / Space / any key after loading completes)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase !== "ready") return;
      if (e.code === "KeyM") {
        onToggleMute();
        return;
      }
      if (
        e.code === "Enter" ||
        e.code === "Space" ||
        e.code === "Escape"
      ) {
        e.preventDefault();
        handleStart();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, handleStart, onToggleMute]);

  // Gamepad confirm support on the start screen
  useEffect(() => {
    if (!gamepadSignal || phase !== "ready") return;
    if (gamepadSignal.action === "confirm") {
      handleStart();
    }
  }, [gamepadSignal, phase, handleStart]);

  const stopProp = (e: React.SyntheticEvent) => e.stopPropagation();

  return (
    <div
      dir="ltr"
      role="region"
      aria-label="elg 27 Opening Screen"
      onClick={() => {
        if (phase === "ready") {
          handleStart();
        } else {
          ensureAmbience();
        }
      }}
      onPointerDown={stopProp}
      onMouseDown={stopProp}
      onTouchStart={stopProp}
      className={`absolute inset-0 z-30 flex flex-col justify-between overflow-hidden bg-[#040914] select-none transition-opacity duration-500 ${
        !mounted || phase === "exiting"
          ? "opacity-0 pointer-events-none"
          : "opacity-100"
      } ${phase === "ready" ? "cursor-pointer" : "cursor-default"}`}
    >
      {/* Full-screen Background Image with subtle cinematic Ken Burns drift */}
      <img
        src="/assets/aistudio/image_2d2936bc.webp"
        alt="elg 27 Football Stars"
        className="opening-kenburns absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* Dark cinematic stadium lighting & dramatic vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#040914]/55 via-transparent to-[#030710]/92"
      />
      <div
        aria-hidden="true"
        className="opening-light-sweep pointer-events-none absolute inset-0"
      />

      {/* Animated Stadium Atmosphere Particles */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Top Brand Logo & Mute/Unmute Button */}
      <div className="relative z-10 flex items-center justify-between px-4 pt-3 sm:px-6 sm:pt-4">
        <div className="flex items-center gap-2 rounded-full border border-white/20 bg-[#050c19]/80 px-3 py-1 shadow-lg">
          <span className="font-display text-xs font-black tracking-wider text-white sm:text-sm">
            elg
          </span>
          <span className="bg-gradient-to-b from-[#7cf5e6] to-[#14b8a6] bg-clip-text font-display text-xs font-black text-transparent sm:text-sm">
            27
          </span>
          <span className="h-3 w-px bg-white/25" aria-hidden="true" />
          <span className="font-mono text-[10px] font-bold tracking-widest text-[#cbd5e1]">
            MOBILE 3D
          </span>
        </div>

        <button
          type="button"
          aria-label={isMuted ? "تشغيل الصوت" : "كتم الصوت"}
          onClick={(e) => {
            e.stopPropagation();
            if (isMuted) {
              ensureAmbience();
            }
            onToggleMute();
          }}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-[#050c19]/85 text-white shadow-lg transition-colors hover:border-[#5eead4] hover:text-[#5eead4] cursor-pointer sm:h-10 sm:w-10"
        >
          {isMuted ? (
            <VolumeX className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
          ) : (
            <Volume2 className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Bottom Interactive Logo Plate + Loading Bar / TAP TO START */}
      <div className="relative z-10 flex flex-col items-center justify-end px-4 pb-3 sm:pb-5">
        {/* Seamless dark broadcast plate replacing only the bottom PES 2021 logo with elg 27 */}
        <div className="flex flex-col items-center gap-2.5 sm:gap-3">
          <div className="flex items-center justify-center rounded-[12px] border border-white/15 bg-gradient-to-b from-[#07101f]/96 via-[#050c18]/98 to-[#030710] px-6 py-1.5 shadow-[0_-6px_24px_rgba(0,0,0,0.7)] sm:px-10 sm:py-2">
            <span className="font-display text-[clamp(24px,5.6vw,58px)] font-black leading-none tracking-[0.06em] text-white [text-shadow:0_3px_10px_rgba(0,0,0,0.7)]">
              elg
            </span>
            <span className="ml-2.5 bg-gradient-to-b from-[#7cf5e6] via-[#14b8a6] to-[#0c6e66] bg-clip-text font-display text-[clamp(26px,6vw,62px)] font-black leading-none tracking-tight text-transparent drop-shadow-[0_3px_12px_rgba(20,184,166,0.45)] sm:ml-3.5">
              27
            </span>
          </div>

          {phase === "loading" ? (
            <div className="flex w-[min(460px,88vw)] flex-col items-center gap-1.5 rounded-xl border border-white/12 bg-[#040a16]/90 px-4 py-2.5 shadow-xl">
              <div className="flex w-full items-center justify-between text-[11px] font-bold tracking-widest sm:text-xs">
                <span className="font-mono text-[#5eead4]">LOADING...</span>
                <span className="font-mono tabular-nums text-white">
                  {progress}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#007BFF] via-[#14b8a6] to-[#7cf5e6] transition-transform duration-75"
                  style={{ transform: `scaleX(${progress / 100})` }}
                />
              </div>
              <p
                dir="auto"
                className="mt-0.5 line-clamp-1 text-center text-[10px] font-medium text-[#cbd5e1] sm:text-xs"
              >
                {FOOTBALL_TIPS[tipIndex]}
              </p>
            </div>
          ) : (
            <button
              type="button"
              disabled={phase === "exiting"}
              onClick={(e) => {
                e.stopPropagation();
                handleStart();
              }}
              className="opening-start-glow inline-flex flex-col items-center justify-center rounded-full border-2 border-[#5eead4] bg-gradient-to-r from-[#0059c9] via-[#007BFF] to-[#0f9b93] px-9 py-2.5 text-white shadow-[0_0_26px_rgba(20,184,166,0.5)] transition-transform duration-200 hover:scale-105 active:scale-95 disabled:opacity-60 cursor-pointer sm:px-14 sm:py-3"
            >
              <span className="font-display text-sm font-black tracking-[0.14em] sm:text-lg">
                TAP TO START
              </span>
              <span className="text-[10px] font-bold text-[#e0f2fe] sm:text-[11px]">
                اضغط للبدء
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
