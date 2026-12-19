import { Gamepad2, Keyboard, Smartphone, Users } from "lucide-react";
import { useState } from "react";

type ControlTab = "ps" | "p1" | "p2" | "touch";

const TABS: Array<{ id: ControlTab; label: string; icon: typeof Gamepad2 }> = [
  { id: "ps", label: "يد PlayStation", icon: Gamepad2 },
  { id: "p1", label: "كيبورد لاعب 1", icon: Keyboard },
  { id: "p2", label: "كيبورد لاعب 2", icon: Users },
  { id: "touch", label: "لمس الهاتف", icon: Smartphone },
];

export function ControlsGuide() {
  const [activeTab, setActiveTab] = useState<ControlTab>("ps");

  return (
    <section id="controls" className="scroll-mt-20">
      <div className="rounded-xl border border-white/10 bg-[#131D17] p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-white/10 pb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F3F7F4]">
              دليل التحكم وأسلوب اللعب
            </h2>
            <p className="mt-1 text-sm text-[#9FB2A7]">
              تحكم كامل بنظام FC عبر يد التحكم أو لوحة المفاتيح أو شاشة اللمس.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="أنواع أجهزة التحكم"
            className="flex flex-wrap gap-1.5 rounded-lg border border-white/10 bg-[#0B120E] p-1"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? "bg-[#1EE3B6] text-[#07261E]"
                      : "text-[#A6B8AD] hover:text-[#F3F7F4]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5">
          {activeTab === "ps" && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-lg border border-white/8 bg-[#0E1611] p-4">
                <h3 className="font-display text-base font-bold text-[#1EE3B6]">
                  الحركة والمهارات
                </h3>
                <ul className="mt-3 space-y-2 text-sm text-[#C8D4CD]">
                  <li>
                    <span className="font-semibold text-white">العصا اليسرى:</span> تحريك اللاعب وتوجيه التمريرات.
                  </li>
                  <li>
                    <span className="font-semibold text-white">العصا اليمنى (R3):</span> حركة مهارة سريعة عند تحريكها بقوة.
                  </li>
                  <li>
                    <span className="font-semibold text-white">R1:</span> ركض سريع (يستهلك شريط اللياقة الأخضر).
                  </li>
                  <li>
                    <span className="font-semibold text-white">L2:</span> مراقبة الخصم بالتراجع.
                  </li>
                  <li>
                    <span className="font-semibold text-white">L1 / Options:</span> تبديل اللاعب / إيقاف مؤقت.
                  </li>
                </ul>
              </div>

              <div className="rounded-lg border border-white/8 bg-[#0E1611] p-4">
                <h3 className="font-display text-base font-bold text-[#FFD23F]">
                  مع الكرة (الهجوم)
                </h3>
                <ul className="mt-3 space-y-2 text-sm text-[#C8D4CD]">
                  <li>
                    <span className="font-semibold text-[#5B8BFF]">✕ (إكس):</span> تمرير دقيق نحو اتجاه العصا.
                  </li>
                  <li>
                    <span className="font-semibold text-[#FF5A5A]">○ (الدائرة):</span> تسديد (اضغط مطولاً للشحن، والشحن الكامل يعطي كرة نارية).
                  </li>
                  <li>
                    <span className="font-semibold text-[#3DDC84]">△ (المثلث):</span> تمريرة بينية أمام المهاجم.
                  </li>
                  <li>
                    <span className="font-semibold text-[#FF8BD0]">□ (المربع):</span> عرضية أو كرة عالية.
                  </li>
                </ul>
              </div>

              <div className="rounded-lg border border-white/8 bg-[#0E1611] p-4">
                <h3 className="font-display text-base font-bold text-[#FF7A7C]">
                  بدون كرة وركلات الترجيح
                </h3>
                <ul className="mt-3 space-y-2 text-sm text-[#C8D4CD]">
                  <li>
                    <span className="font-semibold text-[#5B8BFF]">✕ مطولاً:</span> الضغط المتواصل لاستخلاص الكرة.
                  </li>
                  <li>
                    <span className="font-semibold text-[#FF5A5A]">○:</span> تدخل عادي على حامل الكرة.
                  </li>
                  <li>
                    <span className="font-semibold text-[#FF8BD0]">□:</span> تزحلق انزلاقي طويل (إن أخطأت تتأخر في النهوض).
                  </li>
                  <li>
                    <span className="font-semibold text-[#3DDC84]">△ مطولاً:</span> إخراج الحارس لملاقاة الكرة.
                  </li>
                  <li>
                    <span className="font-semibold text-white">ركلات الترجيح:</span> المسدّد يوجّه بالعصا ويفلت في المنطقة الخضراء، والحارس يختار جهة الارتماء بالعصا.
                  </li>
                </ul>
              </div>
            </div>
          )}

          {activeTab === "p1" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { key: "W A S D", action: "الحركة وتوجيه التمريرات (وأسهم الاتجاه في اللعب الفردي)" },
                { key: "J", action: "تمرير / الضغط على الكرة" },
                { key: "K / Space", action: "تسديد (مطولاً للقوة) / تدخل عادي" },
                { key: "I", action: "تمريرة بينية / إخراج الحارس (مطولاً)" },
                { key: "L", action: "عرضية عالية / تزحلق انزلاقي" },
                { key: "Shift", action: "ركض سريع" },
                { key: "Q", action: "تبديل اللاعب النشط" },
                { key: "E", action: "مراقبة الخصم بالتراجع" },
                { key: "R", action: "حركة مهارة" },
              ].map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-3 rounded-lg border border-white/8 bg-[#0E1611] px-4 py-3"
                >
                  <span className="text-sm text-[#D6E0DA]">{item.action}</span>
                  <kbd
                    dir="ltr"
                    className="rounded border border-white/20 bg-[#18241D] px-2.5 py-1 font-mono text-xs font-bold text-[#1EE3B6] shrink-0"
                  >
                    {item.key}
                  </kbd>
                </div>
              ))}
            </div>
          )}

          {activeTab === "p2" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { key: "الأسهم", action: "حركة اللاعب الثاني وتوجيه الكرة" },
                { key: "/", action: "تمرير / الضغط على الكرة" },
                { key: "Enter", action: "تسديد (مطولاً للشحن) / تدخل" },
                { key: "'", action: "تمريرة بينية / إخراج الحارس" },
                { key: ";", action: "عرضية عالية / تزحلق" },
                { key: "Shift الأيمن", action: "ركض سريع" },
                { key: ", (فاصلة)", action: "تبديل اللاعب النشط" },
                { key: ". (نقطة)", action: "مراقبة الخصم بالتراجع" },
              ].map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-3 rounded-lg border border-white/8 bg-[#0E1611] px-4 py-3"
                >
                  <span className="text-sm text-[#D6E0DA]">{item.action}</span>
                  <kbd
                    dir="ltr"
                    className="rounded border border-white/20 bg-[#18241D] px-2.5 py-1 font-mono text-xs font-bold text-[#FFD23F] shrink-0"
                  >
                    {item.key}
                  </kbd>
                </div>
              ))}
            </div>
          )}

          {activeTab === "touch" && (
            <div className="rounded-lg border border-white/8 bg-[#0E1611] p-4 text-sm leading-7 text-[#C8D4CD]">
              <p>
                على الهواتف والأجهزة اللوحية تظهر لوحة التحكم باللمس تلقائياً أسفل الملعب وتضم عصا الحركة اليسرى وأزرار PlayStation التفاعلية (<span className="font-mono text-white">△ ○ ✕ □</span> و <span className="font-mono text-white">L1 R1 L2 R3</span>).
              </p>
              <p className="mt-2">
                يمكنك أيضاً إظهار لوحة اللمس يدوياً من شريط الأدوات أسفل الملعب في أي وقت، وإذا احتجت لتخطي احتفال الهدف فما عليك سوى النقر على الشاشة أو الضغط على أي زر.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
