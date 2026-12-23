import { Play } from "lucide-react";

export type ActiveGame = "football" | "world" | "lastnight" | "whistle";

interface TopBarProps {
  activeGame: ActiveGame;
  onSelectGame: (game: ActiveGame) => void;
  onQuickPlay: () => void;
}

export function TopBar({ activeGame, onSelectGame, onQuickPlay }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 h-16 border-b border-white/10 bg-[#0B120E]/92 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand Wordmark */}
        <a
          href="#arena"
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-[#F3F7F4] hover:opacity-90 transition-opacity"
        >
          <span className="grid h-9 w-9 place-items-center rounded-lg border border-[#1EE3B6]/30 bg-[#13251B] text-[#1EE3B6]">
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <polygon points="12 7 15.8 9.8 14.3 14.2 9.7 14.2 8.2 9.8" />
              <path d="M12 3v4M20.5 9.2l-4.7.6M17.3 19.3l-3-5.1M6.7 19.3l3-5.1M3.5 9.2l4.7.6" />
            </svg>
          </span>
          <span className="font-display text-lg font-extrabold tracking-tight">
            محمد <span className="text-[#1EE3B6]">elg</span>
          </span>
        </a>

        {/* Navigation Links */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden sm:flex items-center gap-6 text-sm font-medium text-[#A6B8AD]"
        >
          <button
            type="button"
            onClick={() => onSelectGame("football")}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeGame === "football"
                ? "text-[#1EE3B6] font-bold"
                : "hover:text-[#F3F7F4]"
            }`}
          >
            كرة القدم 3D
          </button>
          <button
            type="button"
            onClick={() => onSelectGame("world")}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeGame === "world"
                ? "text-[#FFB300] font-bold"
                : "hover:text-[#F3F7F4]"
            }`}
          >
            elg world
          </button>
          <button
            type="button"
            onClick={() => onSelectGame("lastnight")}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeGame === "lastnight"
                ? "text-[#E5383B] font-bold"
                : "hover:text-[#F3F7F4]"
            }`}
          >
            THE LAST NIGHT
          </button>
          <button
            type="button"
            onClick={() => onSelectGame("whistle")}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeGame === "whistle"
                ? "text-[#F59E0B] font-bold"
                : "hover:text-[#F3F7F4]"
            }`}
          >
            الصافرة الأخيرة
          </button>
          {activeGame === "football" && (
            <>
              <a
                href="#controls"
                className="whitespace-nowrap shrink-0 hover:text-[#F3F7F4] transition-colors"
              >
                التحكم
              </a>
              <a
                href="#stats"
                className="whitespace-nowrap shrink-0 hover:text-[#F3F7F4] transition-colors"
              >
                سجل المباريات
              </a>
            </>
          )}
        </nav>

        {/* Single Primary CTA */}
        <button
          type="button"
          onClick={() => {
            if (activeGame === "football") {
              onQuickPlay();
            } else {
              onSelectGame(activeGame);
              document.getElementById("arena")?.scrollIntoView({ behavior: "smooth" });
            }
          }}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeGame === "world"
              ? "bg-[#FFB300] text-[#14161B] hover:bg-[#FFC433]"
              : activeGame === "lastnight"
                ? "bg-[#E5383B] text-white hover:bg-[#F24B4E]"
                : activeGame === "whistle"
                  ? "bg-[#C92A2A] text-white hover:bg-[#E03131]"
                  : "bg-[#1EE3B6] text-[#07261E] hover:bg-[#38ECC3]"
          }`}
        >
          <Play className="h-4 w-4 fill-current" aria-hidden="true" />
          <span>
            {activeGame === "world"
              ? "elg world"
              : activeGame === "lastnight"
                ? "THE LAST NIGHT"
                : activeGame === "whistle"
                  ? "الصافرة الأخيرة"
                  : "ابدأ اللعب"}
          </span>
        </button>
      </div>
    </header>
  );
}
