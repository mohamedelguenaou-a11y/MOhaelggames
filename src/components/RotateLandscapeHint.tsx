import { RotateCw } from "lucide-react";

interface RotateLandscapeHintProps {
  visible: boolean;
}

export function RotateLandscapeHint({ visible }: RotateLandscapeHintProps) {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none absolute top-16 left-1/2 z-[70] -translate-x-1/2 inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#0A110E]/92 px-3.5 py-2 text-xs font-bold text-[#F3F7F4] shadow-xl whitespace-nowrap"
    >
      <RotateCw className="h-3.5 w-3.5 text-[#1EE3B6]" aria-hidden="true" />
      <span>قم بتدوير الهاتف للعرض الأفقي</span>
    </div>
  );
}
