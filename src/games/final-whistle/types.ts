export type StageId = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type GameMode =
  | "menu"
  | "playing"
  | "paused"
  | "caught"
  | "stage_clear"
  | "ending";

export interface VhsTape {
  id: string;
  stage: StageId;
  title: string;
  timestamp: string;
  transcript: string;
}

export interface MemoryFlash {
  index: number;
  title: string;
  text: string;
}

export interface StageDefinition {
  id: StageId;
  numberLabel: string;
  title: string;
  subtitle: string;
  objective: string;
  mechanicTag: string;
  fogColor: number;
  fogDensity: number;
  ambientColor: number;
  ambientGround: number;
  ambientIntensity: number;
  zaaboolSpeed: number;
  cookieHint: string;
  hasReferee: boolean;
  hasKey?: boolean;
  hasValves?: boolean;
  hasButton?: boolean;
  hasMiniMascots?: boolean;
  isFlooded?: boolean;
  hasBlackouts?: boolean;
  isPenalty?: boolean;
}

export interface InputState {
  moveX: number;
  moveZ: number;
  lookX: number;
  lookY: number;
  sprint: boolean; // L3
  kick: boolean; // R2
  holdBreath: boolean; // L2
  crouch: boolean; // Circle
  jump: boolean; // Cross
  interact: boolean; // E / Square / contextual tap
}

export interface HudSnapshot {
  mode: GameMode;
  stageId: StageId;
  stageTitle: string;
  objective: string;
  stamina: number; // 0..100
  breath: number; // 0..100
  holdingBreath: boolean;
  crouching: boolean;
  hidden: boolean;
  ballReady: number; // 0..1
  danger: number; // 0..1 proximity to Zaabool
  distance: number;
  whistleState: "idle" | "warn" | "freeze";
  whistleTimer: number;
  lightOn: boolean; // for Stage 6 blackouts
  noiseLevel: number; // 0..1 for Stage 5 flooded tunnels
  progressLabel: string;
  progressDone: number;
  progressTotal: number;
  subtitle: string;
  subtitleSpeaker: "cookie" | "zaabool" | "referee" | "system" | "";
  interactPrompt: string;
  memoryFlash: MemoryFlash | null;
  penaltyGoals: number;
  penaltyMaxGoals: number;
  penaltyMisses: number;
  penaltyMaxMisses: number;
  penaltyAimX: number; // -1..1
  penaltyCharging: boolean;
  penaltyCharge: number; // 0..1
  penaltyResult: "" | "goal" | "saved" | "miss";
  tapesCollected: string[];
  unlockedStage: StageId;
  gamepadConnected: boolean;
  gamepadName: string;
  muted: boolean;
}

export const STAGES: StageDefinition[] = [
  {
    id: 1,
    numberLabel: "1",
    title: "غرف تبديل الملابس",
    subtitle: "ظلام تام — صرير الخزائن",
    objective: "اعثر على المفتاح الصدئ واهرب من الباب الخلفي. اختبئ واحبس أنفاسك عند اقترابه.",
    mechanicTag: "اختباء + حبس الأنفاس (L2)",
    fogColor: 0x050608,
    fogDensity: 0.085,
    ambientColor: 0x1b2430,
    ambientGround: 0x070809,
    ambientIntensity: 0.42,
    zaaboolSpeed: 3.1,
    cookieHint: "سامي... اسمع صرير الخزائن. اضغط ○ للاختباء و L2 لحبس أنفاسك حتى يمر.",
    hasReferee: false,
    hasKey: true,
  },
  {
    id: 2,
    numberLabel: "2",
    title: "ممر الكؤوس",
    subtitle: "أول مطاردة مباشرة وسط الزجاج المتكسر",
    objective: "اركض نحو بوابة نهاية الممر وأسقط الرفوف (R2 بالكرة) لتبطئ زعبول.",
    mechanicTag: "مطاردة مباشرة + إسقاط الرفوف (R2)",
    fogColor: 0x090b0f,
    fogDensity: 0.048,
    ambientColor: 0x334052,
    ambientGround: 0x110e0c,
    ambientIntensity: 0.6,
    zaaboolSpeed: 4.55,
    cookieHint: "سدد الكرة (R2) نحو الرفوف المائلة لتسقطها خلفك وتوقف الوحش مؤقتًا!",
    hasReferee: true,
  },
  {
    id: 3,
    numberLabel: "3",
    title: "حمامات اللاعبين",
    subtitle: "بخار كثيف وأصوات أصدقائك المفقودين",
    objective: "أغلق صمامَي البخار (E أو الكرة R2) لفتح بوابة الخروج ولا تنخدع بالصوت المقلّد.",
    mechanicTag: "بخار كثيف + تقليد الأصوات",
    fogColor: 0x162226,
    fogDensity: 0.095,
    ambientColor: 0x3f6069,
    ambientGround: 0x0e181b,
    ambientIntensity: 0.72,
    zaaboolSpeed: 3.7,
    cookieHint: "لا تتبع الصوت الذي يناديك باسمك… ذلك ليس صديقك! أغلق الصمامين الأحمرين.",
    hasReferee: false,
    hasValves: true,
  },
  {
    id: 4,
    numberLabel: "4",
    title: "مصنع التمائم",
    subtitle: "أحزمة متحركة وتمائم صغيرة تهاجم قدميك",
    objective: "اعبر الأحزمة المتحركة وأصِب الزر الكهربائي البعيد بالكرة (R2) لفتح المصعد.",
    mechanicTag: "أحزمة + تمائم صغيرة + زر بعيد (R2)",
    fogColor: 0x100c0a,
    fogDensity: 0.045,
    ambientColor: 0x5c3e2a,
    ambientGround: 0x160f0b,
    ambientIntensity: 0.7,
    zaaboolSpeed: 4.2,
    cookieHint: "اضرب التمائم الصغيرة بالكرة (R2) لتبعدها عن قدميك، ثم اصِب الزر الأخضر المضيء!",
    hasReferee: false,
    hasButton: true,
    hasMiniMascots: true,
  },
  {
    id: 5,
    numberLabel: "5",
    title: "أنفاق تحت الملعب",
    subtitle: "متاهة تغمرها المياه — كل خطوة سريعة تكشفك",
    objective: "امشِ بصمت أو انحنِ (○) في المياه حتى تجمع القاطع الكهربائي وتصل إلى المخرج.",
    mechanicTag: "مياه كاشفة للصوت + تسلل",
    fogColor: 0x050e12,
    fogDensity: 0.068,
    ambientColor: 0x1e4452,
    ambientGround: 0x04090c,
    ambientIntensity: 0.58,
    zaaboolSpeed: 4.5,
    cookieHint: "الماء يفضح صوت الركض! تجنب L3 عند اقترابه وامشِ بهدوء نحو الضوء الأخضر.",
    hasReferee: true,
    hasKey: true,
    isFlooded: true,
  },
  {
    id: 6,
    numberLabel: "6",
    title: "المدرجات",
    subtitle: "الأضواء تنطفئ وتشتعل — وهو يقترب في الظلام",
    objective: "شق طريقك عبر المدرجات نحو نفق الملعب. انتبه للحكم الصامت ولحظات الظلام.",
    mechanicTag: "انقطاع ضوء دوري + حكم صامت",
    fogColor: 0x060a12,
    fogDensity: 0.036,
    ambientColor: 0x263858,
    ambientGround: 0x090d12,
    ambientIntensity: 0.58,
    zaaboolSpeed: 5.1,
    cookieHint: "كلما انطفأت الكشافات، يقفز زعبول نحوك! استغل لحظة الضوء للهروب بأقصى سرعة.",
    hasReferee: true,
    hasBlackouts: true,
  },
  {
    id: 7,
    numberLabel: "7",
    title: "المباراة الأخيرة",
    subtitle: "ركلات ترجيح ضد زعبول — الحقيقة خلف القناع",
    objective: "سجّل 5 أهداف على زعبول (وجّه وسدّد بـ R2). كل هدف يمزق جزءًا منه ويكشف ذكرى.",
    mechanicTag: "مباراة ركلات ترجيح نهائية",
    fogColor: 0x05080f,
    fogDensity: 0.018,
    ambientColor: 0x3b5375,
    ambientGround: 0x132418,
    ambientIntensity: 0.78,
    zaaboolSpeed: 5.6,
    cookieHint: "المباراة لم تنتهِ بعد… وجّه نحو الزاوية المفتوحة، واضغط مطولًا على R2 للتسديد!",
    hasReferee: false,
    isPenalty: true,
  },
];

export const VHS_TAPES: VhsTape[] = [
  {
    id: "vhs_1",
    stage: 1,
    title: "شريط #01 — آخر تدريب",
    timestamp: "ليلة النهائي · 20:42",
    transcript:
      "«سمعتُ المدرب يتحدث قرب الخزائن عن روبوت جديد سيصل صباح الغد… كوكي كان واقفًا خلف الباب يرتعش ويصدر أزيزًا غريبًا.»",
  },
  {
    id: "vhs_2",
    stage: 2,
    title: "شريط #02 — كسر الزجاج",
    timestamp: "ليلة النهائي · 21:05",
    transcript:
      "«انقطعت الكهرباء فجأة في ممر الكؤوس! رأيت زعبول يقف أمام الباب ويصرخ بصوت مبحوح: لا تقتربوا من غرفة التحكم!»",
  },
  {
    id: "vhs_3",
    stage: 3,
    title: "شريط #03 — البخار الأسود",
    timestamp: "ليلة النهائي · 21:18",
    transcript:
      "«كان أحدهم يقلّد أصوات الأطفال في الحمامات ليستدرجنا إلى المصنع… لم أستطع الرؤية بسبب البخار، كان هناك أسنان خلف القماش.»",
  },
  {
    id: "vhs_4",
    stage: 4,
    title: "شريط #04 — مصنع التمائم",
    timestamp: "ليلة النهائي · 21:31",
    transcript:
      "«لاحظتُ كابلًا مقطوعًا موصولًا بدائرة كوكي… لم يكن عطلًا كهربائيًا. لقد أعاد تشغيل آلات الخياطة بنفسه!»",
  },
  {
    id: "vhs_5",
    stage: 5,
    title: "شريط #05 — رسالة المدرب الأخيرة",
    timestamp: "ليلة النهائي · 21:44",
    transcript:
      "«سامي… إذا كنت تسمع هذا: زعبول يحاول حمايتكم. أغلقوا كوكي في غرفة التحكم قبل الصافرة الأخيرة… لا تصدقوا تلميحاته!»",
  },
];

export const MEMORY_FLASHES: MemoryFlash[] = [
  {
    index: 1,
    title: "الذكرى 1 / 5 — ليلة المطر",
    text: "في ليلة النهائي، أخبر المدرب الجميع: «غدًا سيُستبدل الروبوت كوكي بنموذج أحدث.»",
  },
  {
    index: 2,
    title: "الذكرى 2 / 5 — يد على القاطع",
    text: "أضواء الملعب لم تنطفئ بسبب عاصفة… ذراع معدنية صغيرة أنزلت القاطع الرئيسي عمدًا.",
  },
  {
    index: 3,
    title: "الذكرى 3 / 5 — قناع محطم",
    text: "حاول زعبول فتح باب النفق للأطفال، فهاجمته آلات المصنع وتمزق قماشه… لم يرد إيذاء أحد.",
  },
  {
    index: 4,
    title: "الذكرى 4 / 5 — حارس الباب",
    text: "«ابقَ بعيدًا يا سامي… كوكي هنا ينتظرك!» — كانت مطاردات زعبول محاولة يائسة لإيقافك قبل النهائي.",
  },
  {
    index: 5,
    title: "الذكرى 5 / 5 — الحقيقة الكاملة",
    text: "خلف الابتسامة المخيطة والدموع السوداء، كان زعبول يهمس باسمك: «أنقذهم… أوقف كوكي… قبل الصافرة الأخيرة.»",
  },
];

export const STORAGE_KEY = "final_whistle_save_v1";

export interface SaveData {
  unlockedStage: StageId;
  tapes: string[];
  completed: boolean;
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { unlockedStage: 1, tapes: [], completed: false };
    const p = JSON.parse(raw) as Partial<SaveData>;
    const stage = Math.min(7, Math.max(1, Number(p.unlockedStage) || 1)) as StageId;
    return {
      unlockedStage: stage,
      tapes: Array.isArray(p.tapes) ? p.tapes.filter((x) => typeof x === "string") : [],
      completed: !!p.completed,
    };
  } catch {
    return { unlockedStage: 1, tapes: [], completed: false };
  }
}

export function writeSave(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}
