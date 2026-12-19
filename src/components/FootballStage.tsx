import { Camera, Gamepad2, Home, Maximize2, Minimize2, Pause } from "lucide-react";
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import {
  CameraMode,
  FootballController,
  GameState,
  mountFootballGame,
} from "../game/mountFootballGame";
import { MatchRecord } from "../types/game";
import { useGameFullscreen } from "../utils/useGameFullscreen";
import { RotateLandscapeHint } from "./RotateLandscapeHint";
import { SpotifyMenuPlayer } from "./SpotifyMenuPlayer";

interface FootballStageProps {
  onMatchComplete: (record: Omit<MatchRecord, "id" | "playedAt">) => void;
}

export interface FootballStageHandle {
  openMenu: () => void;
  startQuickMatch: () => void;
}

export const FootballStage = forwardRef<FootballStageHandle, FootballStageProps>(
  function FootballStage({ onMatchComplete }, ref) {
    const stageRef = useRef<HTMLDivElement>(null);
    const viewportRef = useRef<HTMLDivElement>(null);
    const radarRef = useRef<HTMLCanvasElement>(null);
    const sbwRef = useRef<HTMLDivElement>(null);
    const clkRef = useRef<HTMLElement>(null);
    const ttlRef = useRef<HTMLDivElement>(null);
    const n0Ref = useRef<HTMLDivElement>(null);
    const n1Ref = useRef<HTMLDivElement>(null);
    const s0Ref = useRef<HTMLElement>(null);
    const s1Ref = useRef<HTMLElement>(null);
    const pe0Ref = useRef<HTMLElement>(null);
    const pe1Ref = useRef<HTMLElement>(null);
    const br0Ref = useRef<HTMLDivElement>(null);
    const br1Ref = useRef<HTMLDivElement>(null);
    const pw0Ref = useRef<HTMLElement>(null);
    const pw1Ref = useRef<HTMLElement>(null);
    const tu0Ref = useRef<HTMLElement>(null);
    const tu1Ref = useRef<HTMLElement>(null);
    const pkRef = useRef<HTMLDivElement>(null);
    const banRef = useRef<HTMLDivElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const hintRef = useRef<HTMLDivElement>(null);
    const sndRef = useRef<HTMLButtonElement>(null);
    const padRef = useRef<HTMLDivElement>(null);
    const tpanelRef = useRef<HTMLDivElement>(null);
    const stickRef = useRef<HTMLDivElement>(null);
    const knobRef = useRef<HTMLElement>(null);

    const controllerRef = useRef<FootballController | null>(null);
    const callbackRef = useRef(onMatchComplete);
    callbackRef.current = onMatchComplete;

    const [webglError, setWebglError] = useState<string | null>(null);
    const {
      isFullscreen,
      isPseudoFullscreen,
      isPortraitFullscreen,
      toggleFullscreen: handleToggleFullscreen,
    } = useGameFullscreen(stageRef);
    const [isTouchDevice, setIsTouchDevice] = useState<boolean>(() => {
      if (typeof window === "undefined") return false;
      const coarse =
        typeof window.matchMedia === "function" &&
        (window.matchMedia("(pointer: coarse)").matches ||
          window.matchMedia("(hover: none)").matches);
      return (
        coarse ||
        "ontouchstart" in window ||
        (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0)
      );
    });
    const [forceTouchPad, setForceTouchPad] = useState<boolean | null>(null);
    const [gameState, setGameState] = useState<GameState>("intro");
    const [cameraMode, setCameraMode] = useState<CameraMode>("dynamic");
    const [isMuted, setIsMuted] = useState(false);
    const [touchHasBall, setTouchHasBall] = useState(false);
    const [activePlayer, setActivePlayer] = useState<{
      name: string;
      num: number;
      team: 0 | 1;
    } | null>(null);

    const CAM_LABELS: Record<CameraMode, string> = {
      dynamic: "3D ديناميكية",
      chase: "3D خلف اللاعب",
      wide: "واسعة",
    };

    const touchControlsEnabled =
      forceTouchPad !== null ? forceTouchPad : isTouchDevice;
    const isLiveMatch =
      gameState === "play" ||
      gameState === "count" ||
      gameState === "goal" ||
      gameState === "pens";
    const showTouchOverlay = !webglError && touchControlsEnabled && isLiveMatch;

    useEffect(() => {
      const checkTouch = () => {
        const coarse =
          typeof window.matchMedia === "function" &&
          (window.matchMedia("(pointer: coarse)").matches ||
            window.matchMedia("(hover: none)").matches);
        if (coarse || navigator.maxTouchPoints > 0) {
          setIsTouchDevice(true);
        }
      };
      const onFirstTouch = () => setIsTouchDevice(true);
      const mq =
        typeof window.matchMedia === "function"
          ? window.matchMedia("(pointer: coarse)")
          : null;
      mq?.addEventListener?.("change", checkTouch);
      window.addEventListener("touchstart", onFirstTouch, {
        once: true,
        passive: true,
      });
      return () => {
        mq?.removeEventListener?.("change", checkTouch);
        window.removeEventListener("touchstart", onFirstTouch);
      };
    }, []);

    useImperativeHandle(ref, () => ({
      openMenu: () => {
        controllerRef.current?.toMenu();
        stageRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      },
      startQuickMatch: () => {
        controllerRef.current?.focusStage();
        controllerRef.current?.toMenu();
        stageRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      },
    }));

    useEffect(() => {
      if (
        !stageRef.current ||
        !viewportRef.current ||
        !radarRef.current ||
        !sbwRef.current ||
        !clkRef.current ||
        !ttlRef.current ||
        !n0Ref.current ||
        !n1Ref.current ||
        !s0Ref.current ||
        !s1Ref.current ||
        !pe0Ref.current ||
        !pe1Ref.current ||
        !br0Ref.current ||
        !br1Ref.current ||
        !pw0Ref.current ||
        !pw1Ref.current ||
        !tu0Ref.current ||
        !tu1Ref.current ||
        !pkRef.current ||
        !banRef.current ||
        !menuRef.current ||
        !hintRef.current ||
        !sndRef.current ||
        !padRef.current ||
        !tpanelRef.current ||
        !stickRef.current ||
        !knobRef.current
      ) {
        return;
      }

      const ctrl = mountFootballGame({
        elements: {
          stage: stageRef.current,
          viewport: viewportRef.current,
          radar: radarRef.current,
          sbw: sbwRef.current,
          clk: clkRef.current,
          ttl: ttlRef.current,
          n0: n0Ref.current,
          n1: n1Ref.current,
          s0: s0Ref.current,
          s1: s1Ref.current,
          pe0: pe0Ref.current,
          pe1: pe1Ref.current,
          br0: br0Ref.current,
          br1: br1Ref.current,
          pw0: pw0Ref.current,
          pw1: pw1Ref.current,
          tu0: tu0Ref.current,
          tu1: tu1Ref.current,
          pk: pkRef.current,
          ban: banRef.current,
          menu: menuRef.current,
          hint: hintRef.current,
          snd: sndRef.current,
          pad: padRef.current,
          tpanel: tpanelRef.current,
          stick: stickRef.current,
          knob: knobRef.current,
        },
        onMatchComplete: (record) => callbackRef.current(record),
        onWebglError: (msg) => setWebglError(msg),
        onStateChange: (next) => setGameState(next),
        onMuteChange: (muted) => setIsMuted(muted),
        onTouchContextChange: (hasBall) => setTouchHasBall(hasBall),
        onActivePlayerChange: (info) => setActivePlayer(info),
        onCameraModeChange: (nextCam) => setCameraMode(nextCam),
      });

      controllerRef.current = ctrl;

      return () => {
        ctrl.destroy();
        controllerRef.current = null;
      };
    }, []);

    const isPens = gameState === "pens";
    const offenseLabels = touchHasBall || isPens;

    return (
      <div className="flex flex-col gap-3">
        {/* Stage Container */}
        <div className="relative rounded-xl border border-white/12 bg-[#0D1A12] shadow-2xl overflow-hidden">
          <div
            className={`mf-stage ${showTouchOverlay ? "fc-touch-live" : ""} ${
              isPseudoFullscreen ? "fc-pseudo-fullscreen" : ""
            }`}
            ref={stageRef}
          >
            {webglError ? (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[#0D1A12] p-6 text-center">
                <p className="font-display text-xl font-bold text-[#F3F7F4]">
                  {webglError}
                </p>
                <p className="text-sm text-[#9FB2A7]">
                  تأكد من تفعيل تسريع الرسوميات (WebGL) في إعدادات المتصفح ثم أعد المحاولة.
                </p>
              </div>
            ) : (
              <>
                <div className="mf-viewport" ref={viewportRef} />
                <canvas className="mf-radar" ref={radarRef} />

                {/* Broadcast TV Scoreboard */}
                <div className="sbw off" ref={sbwRef}>
                  <div className="sbrow">
                    <div className="sclk">
                      <b ref={clkRef}>0:00</b>
                    </div>
                    <div className="sbmain">
                      <div className="sbttl" ref={ttlRef} />
                      <div className="sbtm">
                        <span className="dia b" />
                        <div className="tbx" ref={n0Ref}>
                          YOU
                        </div>
                        <div className="scx">
                          <small ref={pe0Ref} />
                          <b ref={s0Ref}>0</b>
                          <u>-</u>
                          <b ref={s1Ref}>0</b>
                          <small ref={pe1Ref} />
                        </div>
                        <div className="tbx" ref={n1Ref}>
                          CPU
                        </div>
                        <span className="dia r" />
                      </div>
                    </div>
                  </div>
                  <div className="bars">
                    <div className="bar" ref={br0Ref}>
                      <span>
                        <i className="pwb" ref={pw0Ref} />
                      </span>
                      <span>
                        <i className="tub" ref={tu0Ref} />
                      </span>
                    </div>
                    <div className="bar" ref={br1Ref}>
                      <span>
                        <i className="pwb" ref={pw1Ref} />
                      </span>
                      <span>
                        <i className="tub" ref={tu1Ref} />
                      </span>
                    </div>
                  </div>
                  <div className="mf-pk" ref={pkRef} />
                </div>

                <div className="mf-ban" ref={banRef} />
                <div className="mf-menu" ref={menuRef} />
                <div className="mf-hint" ref={hintRef} />
                <button type="button" className="mf-snd" ref={sndRef}>
                  🔊
                </button>
                {activePlayer &&
                  (gameState === "play" ||
                    gameState === "count" ||
                    gameState === "goal") && (
                    <div
                      dir="ltr"
                      className="pointer-events-none absolute left-[10px] top-[46px] z-12 flex items-center gap-2 rounded-lg border border-white/20 bg-[#08121f]/90 px-2.5 py-1 shadow-lg"
                    >
                      <span
                        className={`inline-flex h-5 min-w-[22px] items-center justify-center rounded px-1 font-mono text-[11px] font-black text-white ${
                          activePlayer.team === 0 ? "bg-[#2f6bff]" : "bg-[#e5393b]"
                        }`}
                      >
                        {activePlayer.num}
                      </span>
                      <span className="font-mono text-[11px] font-extrabold tracking-wide text-[#f8fafc] sm:text-xs">
                        {activePlayer.name}
                      </span>
                      <span className="hidden text-[9px] font-bold tracking-wider text-[#ffd23f] sm:inline">
                        eFootball 2027
                      </span>
                    </div>
                  )}
                <div className="mf-pad" ref={padRef} />

                <div
                  className="fc-top-actions"
                  onPointerDown={(e) => e.stopPropagation()}
                  onTouchStart={(e) => e.stopPropagation()}
                  onMouseDown={(e) => e.stopPropagation()}
                >
                  {isLiveMatch && (
                    <button
                      type="button"
                      className="fc-top-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        controllerRef.current?.cycleCamera();
                      }}
                      aria-label="تغيير زاوية الكاميرا ثلاثية الأبعاد"
                      title="تغيير زاوية الكاميرا (C)"
                    >
                      <Camera className="h-3.5 w-3.5 text-[#FFD23F]" aria-hidden="true" />
                      <span>{CAM_LABELS[cameraMode]}</span>
                    </button>
                  )}
                  {showTouchOverlay && gameState === "play" && (
                    <button
                      type="button"
                      className="fc-top-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        controllerRef.current?.pause();
                      }}
                      aria-label="إيقاف مؤقت"
                    >
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>إيقاف</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="fc-top-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleToggleFullscreen();
                    }}
                    aria-label={isFullscreen ? "إنهاء ملء الشاشة" : "ملء الشاشة"}
                    title={isFullscreen ? "إنهاء ملء الشاشة" : "ملء الشاشة"}
                  >
                    {isFullscreen ? (
                      <>
                        <Minimize2 className="h-3.5 w-3.5 text-[#1EE3B6]" aria-hidden="true" />
                        <span>إنهاء</span>
                      </>
                    ) : (
                      <Maximize2 className="h-3.5 w-3.5 text-[#1EE3B6]" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {/* FC Mobile On-Screen Touch Controls (Auto-active on mobile/touch screens during matches) */}
                <div
                  className={`mf-tpanel ${showTouchOverlay ? "show" : ""}`}
                  ref={tpanelRef}
                >
                  <div className="fc-stick-zone">
                    <div className="mf-stick" ref={stickRef}>
                      <i className="mf-knob" ref={knobRef} />
                    </div>
                  </div>

                  <div className="fc-pad-zone">
                    <button type="button" className="fc-btn-o" data-a="o">
                      <span>{offenseLabels ? "تسديد" : "تدخل"}</span>
                      <small>{isPens ? "قوة" : offenseLabels ? "SHOOT" : "TACKLE"}</small>
                    </button>
                    <button type="button" className="fc-btn-x" data-a="x">
                      <span>{offenseLabels ? "تمرير" : "ضغط"}</span>
                      <small>{offenseLabels ? "PASS" : "PRESS"}</small>
                    </button>
                    <button type="button" className="fc-btn-t" data-a="t">
                      <span>{offenseLabels ? "بينية" : "حارس"}</span>
                      <small>{offenseLabels ? "THROUGH" : "GK"}</small>
                    </button>
                    <button type="button" className="fc-btn-r1" data-a="r1">
                      <span>ركض</span>
                      <small>SPRINT</small>
                    </button>
                    <button type="button" className="fc-btn-s" data-a="s">
                      <span>{offenseLabels ? "عرضية" : "زحلقة"}</span>
                      <small>{offenseLabels ? "CROSS" : "SLIDE"}</small>
                    </button>
                    <button type="button" className="fc-btn-sk" data-a="sk">
                      <span>مهارة</span>
                      <small>SKILL</small>
                    </button>
                    <button type="button" className="fc-btn-l1" data-a="l1">
                      <span>تبديل</span>
                      <small>SWITCH</small>
                    </button>
                  </div>
                </div>
                <RotateLandscapeHint visible={isPortraitFullscreen} />
              </>
            )}
          </div>
        </div>

        {/* Compact Stage Utility Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#131D17] px-4 py-2.5 text-xs text-[#A6B8AD]">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => controllerRef.current?.toMenu()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#1A2820] px-3 py-1.5 font-semibold text-[#F3F7F4] hover:bg-[#223429] transition-colors cursor-pointer"
            >
              <Home className="h-3.5 w-3.5 text-[#1EE3B6]" aria-hidden="true" />
              <span>القائمة الرئيسية</span>
            </button>
            <button
              type="button"
              onClick={() => setForceTouchPad(!touchControlsEnabled)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#1A2820] px-3 py-1.5 font-semibold text-[#F3F7F4] hover:bg-[#223429] transition-colors cursor-pointer"
            >
              <Gamepad2 className="h-3.5 w-3.5 text-[#FFD23F]" aria-hidden="true" />
              <span>
                {touchControlsEnabled ? "إخفاء أزرار الهاتف" : "تفعيل أزرار الهاتف"}
              </span>
            </button>
            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#1A2820] px-3 py-1.5 font-semibold text-[#F3F7F4] hover:bg-[#223429] transition-colors cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5 text-[#1EE3B6]" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5 text-[#1EE3B6]" aria-hidden="true" />
              )}
              <span>{isFullscreen ? "إنهاء ملء الشاشة" : "ملء الشاشة"}</span>
            </button>
            <button
              type="button"
              onClick={() => controllerRef.current?.cycleCamera()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#1A2820] px-3 py-1.5 font-semibold text-[#F3F7F4] hover:bg-[#223429] transition-colors cursor-pointer"
            >
              <Camera className="h-3.5 w-3.5 text-[#FFD23F]" aria-hidden="true" />
              <span>كاميرا: {CAM_LABELS[cameraMode]}</span>
            </button>
            <SpotifyMenuPlayer
              inMenu={
                gameState === "intro" ||
                gameState === "menu" ||
                gameState === "pause" ||
                gameState === "end"
              }
              muted={isMuted}
            />
          </div>

          <p className="text-xs text-[#91A599]">
            اختصارات سريعة: <span className="font-mono text-[#F3F7F4]">C</span> تبديل الكاميرا 3D ·{" "}
            <span className="font-mono text-[#F3F7F4]">P / Esc</span> إيقاف ·{" "}
            <span className="font-mono text-[#F3F7F4]">M</span> كتم الصوت
          </p>
        </div>
      </div>
    );
  }
);
