import { useCallback, useRef, useState } from "react";
import { Gamepad2, Keyboard, Maximize2, Minimize2, RotateCcw } from "lucide-react";
import { useGameFullscreen } from "../utils/useGameFullscreen";
import { RotateLandscapeHint } from "./RotateLandscapeHint";

const ELG_WORLD_URL = "/assets/aistudio/_____________3D__1__4f35b11c.html";

export function ElgWorldStage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const {
    isFullscreen,
    isPseudoFullscreen,
    isPortraitFullscreen,
    toggleFullscreen,
  } = useGameFullscreen(containerRef);

  const handleReload = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  return (
    <div className="flex flex-col gap-5">
      <div
        ref={containerRef}
        className={`w-full overflow-hidden bg-[#14161B] ${
          isPseudoFullscreen
            ? "fixed inset-0 z-[60] h-[100dvh] w-screen rounded-none border-0"
            : isFullscreen
              ? "relative h-screen w-screen rounded-none border-0"
              : "relative rounded-2xl border border-[#FFB300]/30 shadow-2xl aspect-[16/9] min-h-[420px] sm:min-h-[520px]"
        }`}
      >
        <iframe
          key={reloadKey}
          src={ELG_WORLD_URL}
          title="elg world"
          allow="fullscreen; gamepad"
          className="h-full w-full border-0"
        />

        <div className="pointer-events-auto absolute top-3 left-3 z-10 flex items-center gap-2">
          <button
            type="button"
            onClick={handleReload}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-black/70 px-3 py-1.5 text-xs font-bold text-[#F3F7F4] hover:border-[#FFB300]/60 hover:text-[#FFB300] transition-colors cursor-pointer"
            title="إعادة تشغيل اللعبة"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>إعادة</span>
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? "إنهاء ملء الشاشة" : "ملء الشاشة"}
            title={isFullscreen ? "إنهاء ملء الشاشة" : "ملء الشاشة (عرض تلقائي)"}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#FFB300]/40 bg-black/70 px-3 py-1.5 text-xs font-bold text-[#FFB300] hover:bg-[#FFB300] hover:text-[#14161B] transition-colors cursor-pointer"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>خروج</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>ملء الشاشة</span>
              </>
            )}
          </button>
        </div>

        <RotateLandscapeHint visible={isPortraitFullscreen} />
      </div>

      {/* Controls Summary */}
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-[#111A15] p-4">
          <div className="flex items-center gap-2 text-[#FFB300]">
            <Keyboard className="h-4 w-4" aria-hidden="true" />
            <h2 className="font-display text-sm font-bold">كيبورد + ماوس</h2>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#B9C8BE]">
            <span className="font-bold text-[#F3F7F4]">W A S D</span> حركة وقيادة ·{" "}
            <span className="font-bold text-[#F3F7F4]">Shift</span> ركض ·{" "}
            <span className="font-bold text-[#F3F7F4]">Space</span> نار أو فرامل يد ·{" "}
            <span className="font-bold text-[#F3F7F4]">E</span> ركوب/نزول ·{" "}
            <span className="font-bold text-[#F3F7F4]">Esc / P</span> إيقاف مؤقت وخريطة المدينة ·{" "}
            الأسهم أو الماوس للكاميرا.
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111A15] p-4">
          <div className="flex items-center gap-2 text-[#1EE3B6]">
            <Gamepad2 className="h-4 w-4" aria-hidden="true" />
            <h2 className="font-display text-sm font-bold">يد التحكم (Gamepad)</h2>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#B9C8BE]">
            العصا اليسرى حركة/توجيه · اليمنى الكاميرا ·{" "}
            <span className="font-bold text-[#F3F7F4]">RT</span> نار/بنزين ·{" "}
            <span className="font-bold text-[#F3F7F4]">LT</span> فرامل ·{" "}
            <span className="font-bold text-[#F3F7F4]">A</span> ركض/فرامل يد ·{" "}
            <span className="font-bold text-[#F3F7F4]">Y</span> ركوب/نزول ·{" "}
            <span className="font-bold text-[#F3F7F4]">Options</span> إيقاف مؤقت والخريطة.
          </p>
        </div>
      </section>
    </div>
  );
}
