import { useCallback, useRef, useState } from "react";
import { Flashlight, FolderOpen, Keyboard, Maximize2, Minimize2, RotateCcw } from "lucide-react";
import { useGameFullscreen } from "../utils/useGameFullscreen";
import { RotateLandscapeHint } from "./RotateLandscapeHint";

const LAST_NIGHT_URL = "/games/the-last-night/index.html";

export function TheLastNightStage() {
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
        className={`w-full overflow-hidden bg-[#07090C] ${
          isPseudoFullscreen
            ? "fixed inset-0 z-[60] h-[100dvh] w-screen rounded-none border-0"
            : isFullscreen
              ? "relative h-screen w-screen rounded-none border-0"
              : "relative rounded-2xl border border-[#E5383B]/35 shadow-2xl aspect-[16/9] min-h-[440px] sm:min-h-[540px]"
        }`}
      >
        <iframe
          key={reloadKey}
          src={LAST_NIGHT_URL}
          title="THE LAST NIGHT"
          allow="fullscreen; pointer-lock; gamepad"
          className="h-full w-full border-0"
        />

        <div className="pointer-events-auto absolute top-3 left-3 z-10 flex items-center gap-2">
          <button
            type="button"
            onClick={handleReload}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-black/75 px-3 py-1.5 text-xs font-bold text-[#F3F7F4] hover:border-[#E5383B]/60 hover:text-[#E5383B] transition-colors cursor-pointer"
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5383B]/45 bg-black/75 px-3 py-1.5 text-xs font-bold text-[#E5383B] hover:bg-[#E5383B] hover:text-white transition-colors cursor-pointer"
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

      {/* Controls & Standalone Run Info */}
      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-[#111A15] p-4">
          <div className="flex items-center gap-2 text-[#E5383B]">
            <Keyboard className="h-4 w-4" aria-hidden="true" />
            <h2 className="font-display text-sm font-bold">التحكم (كيبورد / يد / هاتف)</h2>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#B9C8BE]">
            <span className="font-bold text-[#F3F7F4]">الكيبورد:</span> WASD حركة · Shift ركض · C انحناء · F المصباح · E تفاعل · I الحقيبة · Esc إيقاف/حفظ.
            <br />
            <span className="font-bold text-[#F3F7F4]">يد التحكم:</span> العصا اليسرى حركة · اليمنى كاميرا · A/× تفاعل · X/□ مصباح · B/○ انحناء · Y/△ حقيبة · RT/RB ركض · Start إيقاف مؤقت.
            <br />
            <span className="font-bold text-[#F3F7F4]">الهاتف:</span> تظهر أزرار اللمس وعصا الحركة تلقائيًا عند فتح اللعبة من جهاز لمسي.
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111A15] p-4">
          <div className="flex items-center gap-2 text-[#FFB300]">
            <Flashlight className="h-4 w-4" aria-hidden="true" />
            <h2 className="font-display text-sm font-bold">الفصول الـ 5 (30 دقيقة) والنهايتان</h2>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#B9C8BE]">
            1. <span className="font-bold text-[#F3F7F4]">THE ARRIVAL</span> (5د) · 2.{" "}
            <span className="font-bold text-[#F3F7F4]">THE ORPHANAGE</span> (7د) · 3.{" "}
            <span className="font-bold text-[#F3F7F4]">THE INVESTIGATION</span> (6د) · 4.{" "}
            <span className="font-bold text-[#F3F7F4]">THE BASEMENT</span> (7د) · 5.{" "}
            <span className="font-bold text-[#F3F7F4]">THE LAST NIGHT</span> (5د).
            اجمع <span className="font-bold text-[#F3F7F4]">5/6 أدلة</span> على الأقل لفتح النهاية الحقيقية عبر مخرج الطوارئ.
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111A15] p-4">
          <div className="flex items-center gap-2 text-[#1EE3B6]">
            <FolderOpen className="h-4 w-4" aria-hidden="true" />
            <h2 className="font-display text-sm font-bold">التشغيل المستقل (HTML/CSS/JS)</h2>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#B9C8BE]">
            ملفات اللعبة منفصلة داخل <span className="font-mono text-[#F3F7F4]" dir="ltr">public/games/the-last-night/</span>{" "}
            وتعمل مباشرة عبر خادم محلي:{" "}
            <span className="font-mono text-[#1EE3B6]" dir="ltr">python3 -m http.server 8080</span>{" "}
            أو <span className="font-mono text-[#1EE3B6]" dir="ltr">npx serve .</span>
          </p>
        </div>
      </section>
    </div>
  );
}
