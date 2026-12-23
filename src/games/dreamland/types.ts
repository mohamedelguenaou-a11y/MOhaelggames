export type ChapterId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export type DreamMode =
  | "menu"
  | "loading"
  | "intro_video"
  | "playing"
  | "paused"
  | "caught"
  | "chapter_clear"
  | "choice"
  | "ending";

export type EndingId = "liberation" | "escape" | "project_dream";

export type SpeakerId =
  | "adam"
  | "yassin"
  | "vexor"
  | "grimlock"
  | "jinx"
  | "moon"
  | "system";

export type VoiceSpeakerId = Exclude<SpeakerId, "system">;

export type MusicMood =
  | "corridor"
  | "factory"
  | "tension"
  | "chase"
  | "lab"
  | "ending";

export type FloorSurface = "wet" | "tile" | "metal";

export type AudioQuality = "standard" | "high";
export type ScreenResolutionId = "1280x720" | "1600x900" | "1920x1080" | "2560x1440";
export type RenderScaleOption = 75 | 85 | 100 | 110 | 125;
export type AntiAliasingMode = "off" | "fxaa" | "smaa";
export type AnisoLevel = 1 | 2 | 4 | 8 | 16;

export const SCREEN_RESOLUTIONS: {
  id: ScreenResolutionId;
  w: number;
  h: number;
  label: string;
  tag: string;
}[] = [
  { id: "1280x720", w: 1280, h: 720, label: "1280 × 720", tag: "HD" },
  { id: "1600x900", w: 1600, h: 900, label: "1600 × 900", tag: "HD+" },
  { id: "1920x1080", w: 1920, h: 1080, label: "1920 × 1080", tag: "Full HD" },
  { id: "2560x1440", w: 2560, h: 1440, label: "2560 × 1440", tag: "QHD 2K" },
];

export const RENDER_SCALE_OPTIONS: RenderScaleOption[] = [75, 85, 100, 110, 125];
export const ANISO_LEVELS: AnisoLevel[] = [1, 2, 4, 8, 16];

export interface DisplaySettings {
  resolution: ScreenResolutionId;
  renderScale: RenderScaleOption;
  antiAliasing: AntiAliasingMode;
  sharpening: number; // 0..100
  anisotropy: AnisoLevel;
  dynamicRes: boolean;
  fpsCounter: boolean;
  vsync: boolean;
}

export interface DisplayStats {
  fps: number;
  drawCalls: number;
  geometries: number;
  textures: number;
  weakGpu: boolean;
  gpuName: string;
  maxAnisotropy: number;
  displayW: number;
  displayH: number;
  internalW: number;
  internalH: number;
  effectiveScale: number; // live % (may be lowered by Dynamic Resolution / VRAM guard)
  estVramMb: number;
  vramBudgetMb: number;
  dynamicAdjusted: boolean;
  vramGuardActive: boolean;
  nativeScreenW: number;
  nativeScreenH: number;
  supportedResolutions: ScreenResolutionId[];
}

export interface AudioSettings {
  voiceVolume: number; // 0..1
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  ambienceVolume: number; // 0..1
  muted: boolean;
  musicEnabled: boolean;
  audioQuality: AudioQuality;
}

export type ScareIntensity = "low" | "normal" | "high";
export type JumpscareKind = "vexor" | "grimlock" | "jinx" | "moon";
export type JumpscareStyle =
  | "front_rush"
  | "behind_glass"
  | "corridor_shadow"
  | "door_peek"
  | "behind_player"
  | "dark_corner"
  | "inspect_pop";

export interface HorrorSettings {
  scareIntensity: ScareIntensity;
  shakeIntensity: number; // 0..1
  scareVolume: number; // 0..1
  disableFlashes: boolean;
}

export const DREAM_AUDIO_KEY = "dreamland_audio_settings_v1";
export const DREAM_DISPLAY_KEY = "dreamland_display_settings_v3";
export const DREAM_HORROR_KEY = "dreamland_horror_settings_v1";

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  voiceVolume: 0.95,
  musicVolume: 0.65,
  sfxVolume: 0.85,
  ambienceVolume: 0.72,
  muted: false,
  musicEnabled: true,
  audioQuality: "high",
};

export const DEFAULT_HORROR_SETTINGS: HorrorSettings = {
  scareIntensity: "normal",
  shakeIntensity: 0.75,
  scareVolume: 0.85,
  disableFlashes: false,
};

export function detectNativeScreenSize(): { w: number; h: number; supported: ScreenResolutionId[] } {
  if (typeof window === "undefined") {
    return { w: 1920, h: 1080, supported: ["1280x720", "1600x900", "1920x1080"] };
  }
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.round((window.screen?.width || window.innerWidth || 1280) * dpr);
  const h = Math.round((window.screen?.height || window.innerHeight || 720) * dpr);
  const supported: ScreenResolutionId[] = ["1280x720"];
  if (w >= 1440 || h >= 820) supported.push("1600x900");
  if (w >= 1700 || h >= 980) supported.push("1920x1080");
  if (w >= 2300 || h >= 1300) supported.push("2560x1440");
  return { w, h, supported };
}

export function getResolutionDims(id: ScreenResolutionId): { w: number; h: number } {
  const found = SCREEN_RESOLUTIONS.find((r) => r.id === id);
  return found ? { w: found.w, h: found.h } : { w: 1920, h: 1080 };
}

export function getDefaultDisplaySettings(weakGpu = false, maxAniso = 8): DisplaySettings {
  const { supported } = detectNativeScreenSize();
  // Prefer high screen resolution (1920x1080 if supported), conservative Render Scale on weak/2GB GPUs
  const resolution: ScreenResolutionId = supported.includes("1920x1080")
    ? "1920x1080"
    : supported.includes("1600x900")
      ? "1600x900"
      : "1280x720";
  const renderScale: RenderScaleOption = weakGpu ? 75 : 100;
  const anisotropy: AnisoLevel =
    weakGpu ? 4 : maxAniso >= 8 ? 8 : maxAniso >= 4 ? 4 : 2;
  return {
    resolution,
    renderScale,
    antiAliasing: "fxaa",
    sharpening: 35,
    anisotropy,
    dynamicRes: true,
    fpsCounter: false,
    vsync: true,
  };
}

export function loadAudioSettings(): AudioSettings {
  try {
    const raw = localStorage.getItem(DREAM_AUDIO_KEY);
    if (!raw) return { ...DEFAULT_AUDIO_SETTINGS };
    const p = JSON.parse(raw) as Partial<AudioSettings>;
    const clamp = (v: unknown, def: number) =>
      typeof v === "number" && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : def;
    return {
      voiceVolume: clamp(p.voiceVolume, DEFAULT_AUDIO_SETTINGS.voiceVolume),
      musicVolume: clamp(p.musicVolume, DEFAULT_AUDIO_SETTINGS.musicVolume),
      sfxVolume: clamp(p.sfxVolume, DEFAULT_AUDIO_SETTINGS.sfxVolume),
      ambienceVolume: clamp(p.ambienceVolume, DEFAULT_AUDIO_SETTINGS.ambienceVolume),
      muted: typeof p.muted === "boolean" ? p.muted : DEFAULT_AUDIO_SETTINGS.muted,
      musicEnabled:
        typeof p.musicEnabled === "boolean"
          ? p.musicEnabled
          : DEFAULT_AUDIO_SETTINGS.musicEnabled,
      audioQuality: p.audioQuality === "standard" ? "standard" : "high",
    };
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

export function saveAudioSettings(s: AudioSettings): void {
  try {
    localStorage.setItem(DREAM_AUDIO_KEY, JSON.stringify(s));
  } catch {
    // ignore storage errors
  }
}

export function loadDisplaySettings(weakGpu = false, maxAniso = 8): DisplaySettings {
  const def = getDefaultDisplaySettings(weakGpu, maxAniso);
  try {
    const raw = localStorage.getItem(DREAM_DISPLAY_KEY);
    if (!raw) return def;
    const p = JSON.parse(raw) as Partial<DisplaySettings>;
    const { supported } = detectNativeScreenSize();
    const resOk =
      p.resolution === "1280x720" ||
      p.resolution === "1600x900" ||
      p.resolution === "1920x1080" ||
      p.resolution === "2560x1440";
    const resolution = resOk && supported.includes(p.resolution!) ? p.resolution! : def.resolution;
    const scaleOk =
      p.renderScale === 75 ||
      p.renderScale === 85 ||
      p.renderScale === 100 ||
      p.renderScale === 110 ||
      p.renderScale === 125;
    const aaOk = p.antiAliasing === "off" || p.antiAliasing === "fxaa" || p.antiAliasing === "smaa";
    const anisoOk =
      p.anisotropy === 1 ||
      p.anisotropy === 2 ||
      p.anisotropy === 4 ||
      p.anisotropy === 8 ||
      p.anisotropy === 16;
    const sharpening =
      typeof p.sharpening === "number" && Number.isFinite(p.sharpening)
        ? Math.min(100, Math.max(0, Math.round(p.sharpening)))
        : def.sharpening;
    return {
      resolution,
      renderScale: scaleOk ? p.renderScale! : def.renderScale,
      antiAliasing: aaOk ? p.antiAliasing! : def.antiAliasing,
      sharpening,
      anisotropy: anisoOk ? (Math.min(maxAniso, p.anisotropy!) as AnisoLevel) : def.anisotropy,
      dynamicRes: typeof p.dynamicRes === "boolean" ? p.dynamicRes : def.dynamicRes,
      fpsCounter: typeof p.fpsCounter === "boolean" ? p.fpsCounter : def.fpsCounter,
      vsync: typeof p.vsync === "boolean" ? p.vsync : def.vsync,
    };
  } catch {
    return def;
  }
}

export function saveDisplaySettings(cfg: DisplaySettings): void {
  try {
    localStorage.setItem(DREAM_DISPLAY_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage errors
  }
}

export function loadHorrorSettings(): HorrorSettings {
  try {
    const raw = localStorage.getItem(DREAM_HORROR_KEY);
    if (!raw) return { ...DEFAULT_HORROR_SETTINGS };
    const p = JSON.parse(raw) as Partial<HorrorSettings>;
    const clamp = (v: unknown, def: number) =>
      typeof v === "number" && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : def;
    const intensity: ScareIntensity =
      p.scareIntensity === "low" || p.scareIntensity === "normal" || p.scareIntensity === "high"
        ? p.scareIntensity
        : DEFAULT_HORROR_SETTINGS.scareIntensity;
    return {
      scareIntensity: intensity,
      shakeIntensity: clamp(p.shakeIntensity, DEFAULT_HORROR_SETTINGS.shakeIntensity),
      scareVolume: clamp(p.scareVolume, DEFAULT_HORROR_SETTINGS.scareVolume),
      disableFlashes:
        typeof p.disableFlashes === "boolean"
          ? p.disableFlashes
          : DEFAULT_HORROR_SETTINGS.disableFlashes,
    };
  } catch {
    return { ...DEFAULT_HORROR_SETTINGS };
  }
}

export function saveHorrorSettings(s: HorrorSettings): void {
  try {
    localStorage.setItem(DREAM_HORROR_KEY, JSON.stringify(s));
  } catch {
    // ignore storage errors
  }
}

export interface ChapterInfo {
  id: ChapterId;
  num: string;
  title: string;
  subtitle: string;
  objective: string;
  monsterName: string;
  thumb: string;
  fogColor: number;
  fogDensity: number;
  ambientSky: number;
  ambientGround: number;
  ambientInt: number;
  targetCount: number;
  targetLabel: string;
  introLine: string;
  musicMood: MusicMood;
  surface: FloorSurface;
}

export interface DreamTape {
  id: string;
  chapter: ChapterId;
  title: string;
  year: string;
  speaker: VoiceSpeakerId;
  text: string;
}

export interface DreamNote {
  id: string;
  chapter: ChapterId;
  title: string;
  author: string;
  text: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  desc: string;
  color: string;
}

export interface CharacterBio {
  name: string;
  role: string;
  desc: string;
  accent: string;
  img: string;
}

export interface EndingInfo {
  id: EndingId;
  title: string;
  kicker: string;
  text: string;
}

export interface DreamTask {
  id: string;
  label: string;
  done: boolean;
}

export interface DialogueLine {
  speaker: SpeakerId;
  text: string;
  dur?: number;
  clipId?: string;
}

export interface DreamHud {
  mode: DreamMode;
  chapterId: ChapterId;
  chapterTitle: string;
  objective: string;
  targetLabel: string;
  targetDone: number;
  targetTotal: number;
  tasks: DreamTask[];
  vexorScreen: boolean;
  colorSeq: string[];
  colorHint: string;
  codeSeq: number[];
  codeHint: string;
  stamina: number;
  crouching: boolean;
  flashlightOn: boolean;
  powerCharged: boolean;
  danger: number;
  subtitle: string;
  subtitleSpeaker: SpeakerId | "";
  prompt: string;
  tapes: string[];
  notes: string[];
  inventory: InventoryItem[];
  completedChapters: ChapterId[];
  unlockedChapter: ChapterId;
  hasSave: boolean;
  saveLabel: string;
  ending: EndingInfo | null;
  muted: boolean;
  audioSettings: AudioSettings;
  horrorSettings: HorrorSettings;
  scareFlash: number;
  scareBlur: number;
  displaySettings: DisplaySettings;
  displayStats: DisplayStats;
  musicMood: MusicMood;
  gamepadConnected: boolean;
  introSec: number;
  loadingPct: number;
  loadingTip: string;
}

export const ART_FACTORY = "/assets/aistudio/image_5122632d.webp";
export const ART_VEXOR = "/assets/aistudio/image_e1f064b3.webp";
export const ART_GRIMLOCK = "/assets/aistudio/image_e9b776f0.webp";
export const ART_JINX = "/assets/aistudio/image_a1426dfd.webp";
export const ART_BAY09 = "/assets/aistudio/image_d3305f17.webp";
export const ART_RAINBOW = "/assets/aistudio/image_e97ef387.webp";
export const ART_DREAM_DOLLS = "/assets/aistudio/image_681a670e.webp";

// ── Scripted Arabic Dialogues across all 10 chapters ──
export const CH1_START_DIALOGUE: DialogueLine[] = [
  { speaker: "adam", text: "«مرحباً؟ هل يوجد أحد هنا؟»", dur: 3.6, clipId: "adam_hello" },
];
export const CH1_GRIMLOCK_DIALOGUE: DialogueLine[] = [
  {
    speaker: "grimlock",
    text: "«لا تذهب إلى الطابق السفلي... هناك شيء لا يجب أن تستيقظ عليه.»",
    dur: 5.2,
    clipId: "grimlock_warning",
  },
];
export const CH1_YASSIN_BADGE_DIALOGUE: DialogueLine[] = [
  {
    speaker: "yassin",
    text: "«آدم... إذا كنت تسمع تسجيلي، فاعلم أن الألعاب لا تنسى من تركها.»",
    dur: 5.0,
    clipId: "yassin_badge",
  },
];
export const CH1_VEXOR_DIALOGUE: DialogueLine[] = [
  {
    speaker: "vexor",
    text: "«أهلاً بك يا آدم... لقد تأخرت كثيراً! لقد اشتقنا إليك.»",
    dur: 4.5,
    clipId: "vexor_ch1_1",
  },
  { speaker: "adam", text: "«من أنت؟ كيف تعرف اسمي؟»", dur: 3.4, clipId: "adam_ch1_2" },
  { speaker: "vexor", text: "«أنا أعرف كل من يدخل إلى بيتنا.»", dur: 4.0, clipId: "vexor_ch1_3" },
];
export const CH2_VEXOR_DIALOGUE: DialogueLine[] = [
  { speaker: "vexor", text: "«لماذا تبحث عن ياسين؟»", dur: 3.6, clipId: "vexor_ch2_1" },
  { speaker: "adam", text: "«أين هو؟ ماذا فعلتم به؟»", dur: 3.5, clipId: "adam_ch2_2" },
  { speaker: "vexor", text: "«هو لم يغادرنا أبداً.»", dur: 4.2, clipId: "vexor_ch2_3" },
];
export const CH3_JINX_DIALOGUE: DialogueLine[] = [
  { speaker: "jinx", text: "«ها ها ها! هل تريد أن تلعب معنا؟»", dur: 4.2, clipId: "jinx_play" },
  { speaker: "adam", text: "«توقف! أين المخرج من مدينة الملاهي؟»", dur: 3.4, clipId: "adam_ch3" },
];
export const CH4_GRIMLOCK_DIALOGUE: DialogueLine[] = [
  {
    speaker: "grimlock",
    text: "«في هذه المدرسة تعلّمنا كيف نبتسم... حتى عندما ينطفئ النور.»",
    dur: 4.8,
    clipId: "grimlock_school",
  },
];
export const CH5_LAB_DIALOGUE: DialogueLine[] = [
  {
    speaker: "yassin",
    text: "«المختبر الأزرق هو قلب المشروع. أوصل الكهرباء، لكن لا تسمح لـ VEXOR بالاقتراب.»",
    dur: 5.0,
    clipId: "yassin_lab",
  },
];
export const CH6_ARCHIVE_DIALOGUE: DialogueLine[] = [
  {
    speaker: "yassin",
    text: "«ابحث في الملفات المفقودة... رمز الخزنة هو 2، 4، 1، 3.»",
    dur: 4.8,
    clipId: "yassin_archive",
  },
];
export const CH7_MOON_DIALOGUE: DialogueLine[] = [
  {
    speaker: "moon",
    text: "«لقد وصلت أخيراً... كنت أنتظرك منذ سنوات.»",
    dur: 4.8,
    clipId: "moon_arrival",
  },
];
export const CH8_UNDERGROUND_DIALOGUE: DialogueLine[] = [
  {
    speaker: "jinx",
    text: "«لا أحد يخرج من المدينة السفلية يا آدم... القطار توقف منذ عام 2006!»",
    dur: 4.8,
    clipId: "jinx_under",
  },
];
export const CH9_ROOM_ZERO_DIALOGUE: DialogueLine[] = [
  {
    speaker: "moon",
    text: "«هنا وُلدت أحلام مدينة نوران... وهنا اختار أخوك أن يحميها.»",
    dur: 5.0,
    clipId: "moon_r0",
  },
  {
    speaker: "yassin",
    text: "«آدم... أنا هنا منذ البداية. اجمع المفاتيح الثلاثة وافتح البوابة الأخيرة.»",
    dur: 5.2,
    clipId: "yassin_r0",
  },
];
export const CH10_FINAL_DIALOGUE: DialogueLine[] = [
  {
    speaker: "moon",
    text: "«هذه هي الليلة الأخيرة يا آدم... أثبت أنك لم تنسَ وعدك!»",
    dur: 4.6,
    clipId: "moon_final",
  },
  {
    speaker: "vexor",
    text: "«لن نسمح لك بالرحيل وحيداً!»",
    dur: 3.6,
    clipId: "vexor_final",
  },
];

// ── 10 Interconnected Chapters ──
export const CHAPTERS: ChapterInfo[] = [
  {
    id: 1,
    num: "01",
    title: "العودة إلى أرض الأحلام",
    subtitle: "ليلة ممطرة · بوابة الموظفين والاستقبال",
    objective: "شغّل المولد، اعثر على بطاقة ياسين، افتح باب الاستقبال، وشغّل نظام المراقبة.",
    monsterName: "VEXOR (خلف الشاشة) · GRIMLOCK",
    thumb: ART_RAINBOW,
    fogColor: 0x071019,
    fogDensity: 0.036,
    ambientSky: 0x2a4d66,
    ambientGround: 0x0c1016,
    ambientInt: 0.72,
    targetCount: 4,
    targetLabel: "المهام",
    introLine: "«مرحباً بكم في أرض الأحلام، حيث لا تنتهي السعادة أبداً»… الليل ممطر وبوابة الموظفين مفتوحة.",
    musicMood: "corridor",
    surface: "tile",
  },
  {
    id: 2,
    num: "02",
    title: "قسم إنتاج الألعاب",
    subtitle: "DREAM DOLLS 07 · خطوط الإنتاج ولغز الألوان",
    objective: "أصلح لوحة الكهرباء، شغّل 3 خطوط إنتاج، اجمع قطع الآلة، وحل لغز الألوان لفتح غرفة التحكم.",
    monsterName: "VEXOR (نهاية الممر)",
    thumb: ART_DREAM_DOLLS,
    fogColor: 0x06121d,
    fogDensity: 0.034,
    ambientSky: 0x2a4e6b,
    ambientGround: 0x160f18,
    ambientInt: 0.68,
    targetCount: 5,
    targetLabel: "المهام",
    introLine: "مصنع DREAM DOLLS 07… آلات عملاقة، سيور متوقفة، وصناديق تحمل أسماء أطفال.",
    musicMood: "factory",
    surface: "metal",
  },
  {
    id: 3,
    num: "03",
    title: "مدينة الملاهي المهجورة",
    subtitle: "الأرجوحة الدوّارة · أكشاك التذاكر · JINX",
    objective: "اجمع المصاهر الكهربائية الثلاثة ثم فعّل مولّد الأرجوحة لفتح مصعد مدرسة الشخصيات.",
    monsterName: "JINX (المهرج الصغير)",
    thumb: ART_RAINBOW,
    fogColor: 0x120a18,
    fogDensity: 0.034,
    ambientSky: 0x452b54,
    ambientGround: 0x150e17,
    ambientInt: 0.66,
    targetCount: 4,
    targetLabel: "طاقة الملاهي",
    introLine: "موسيقى الكرنفال المشوشة تعود من بعيد… وJINX يراقبك خلف الأكشاك!",
    musicMood: "factory",
    surface: "wet",
  },
  {
    id: 4,
    num: "04",
    title: "مدرسة الشخصيات",
    subtitle: "الفصل المهجور · لغز الخزائن · GRIMLOCK",
    objective: "اضغط أزرار الخزائن بالترتيب (1 ← 2 ← 3 ← 4) ثم التقط مفتاح المدرسة لفتح المصعد.",
    monsterName: "GRIMLOCK (الدب الأصفر)",
    thumb: ART_GRIMLOCK,
    fogColor: 0x110e09,
    fogDensity: 0.04,
    ambientSky: 0x4a3d28,
    ambientGround: 0x16110b,
    ambientInt: 0.66,
    targetCount: 2,
    targetLabel: "أهداف المدرسة",
    introLine: "هنا كانت الشخصيات تتعلم أصوات الأطفال… لكن السبورة تحمل تحذيراً قديماً.",
    musicMood: "corridor",
    surface: "tile",
  },
  {
    id: 5,
    num: "05",
    title: "المختبر الأزرق",
    subtitle: "غرف التجميد · توصيل الكهرباء · VEXOR",
    objective: "اشحن الطاقة من المصدر الأزرق ثم فعّل 3 محولات خضراء لفتح بوابة الأرشيف المفقود.",
    monsterName: "VEXOR (الأرنب الأزرق)",
    thumb: ART_VEXOR,
    fogColor: 0x051320,
    fogDensity: 0.038,
    ambientSky: 0x1c4b6e,
    ambientGround: 0x071019,
    ambientInt: 0.72,
    targetCount: 3,
    targetLabel: "محولات المختبر",
    introLine: "الكبسولات الزجاجية لا تزال تتوهج بالأزرق… ومشروع الحلم بدأ داخل هذه الغرفة.",
    musicMood: "lab",
    surface: "metal",
  },
  {
    id: 6,
    num: "06",
    title: "الأرشيف المفقود",
    subtitle: "رفوف الملفات السرية · رمز الخزنة 2-4-1-3",
    objective: "اجمع ملفين سريين وأدخل رمز الخزنة (2 ← 4 ← 1 ← 3) لفتح ممر السيد قمر.",
    monsterName: "VEXOR (متخفٍ بين الرفوف)",
    thumb: ART_VEXOR,
    fogColor: 0x0c0b09,
    fogDensity: 0.046,
    ambientSky: 0x3b352a,
    ambientGround: 0x110e0a,
    ambientInt: 0.62,
    targetCount: 3,
    targetLabel: "ملفات الأرشيف",
    introLine: "آلاف الأسماء والملفات المختومة… كل الحقيقة عن عام 2006 مخبأة بين هذه الرفوف.",
    musicMood: "corridor",
    surface: "tile",
  },
  {
    id: 7,
    num: "07",
    title: "السيد قمر",
    subtitle: "مصنع التجميع العملاق · المواجهة الكبرى",
    objective: "فعّل الأقفال الأربعة المضيئة حول القاعة تحت أنظار السيد قمر لفتح مصعد المدينة السفلية.",
    monsterName: "السيد قمر · VEXOR",
    thumb: ART_FACTORY,
    fogColor: 0x091016,
    fogDensity: 0.03,
    ambientSky: 0x355068,
    ambientGround: 0x151114,
    ambientInt: 0.74,
    targetCount: 4,
    targetLabel: "أقفال القاعة",
    introLine: "«لقد وصلت أخيراً… كنت أنتظرك منذ سنوات.»",
    musicMood: "tension",
    surface: "metal",
  },
  {
    id: 8,
    num: "08",
    title: "المدينة السفلية",
    subtitle: "القبو الصناعي BAY 09 · الأنفاق والأنابيب",
    objective: "اعثر على مفتاحي التوربين وشغّل 3 محولات سفلية لتشغيل مصعد الغرفة صفر.",
    monsterName: "JINX (المهرج السريع)",
    thumb: ART_BAY09,
    fogColor: 0x0d0907,
    fogDensity: 0.048,
    ambientSky: 0x453528,
    ambientGround: 0x120b09,
    ambientInt: 0.58,
    targetCount: 5,
    targetLabel: "طاقة النفق",
    introLine: "مدينة كاملة تحت المصنع… أنابيب حمراء وزرقاء وسكك حديدية مهجورة.",
    musicMood: "corridor",
    surface: "metal",
  },
  {
    id: 9,
    num: "09",
    title: "الغرفة صفر",
    subtitle: "قلب PROJECT DREAM · سر ياسين",
    objective: "اجمع المفاتيح الثلاثة (آدم، ياسين، القمر) لفتح بوابة الليلة الأخيرة.",
    monsterName: "GRIMLOCK (حارس الغرفة)",
    thumb: ART_FACTORY,
    fogColor: 0x060b10,
    fogDensity: 0.034,
    ambientSky: 0x1d4d56,
    ambientGround: 0x080c10,
    ambientInt: 0.72,
    targetCount: 3,
    targetLabel: "مفاتيح النواة",
    introLine: "الغرفة صفر… المكان الذي اختفى فيه ياسين وبدأت منه كل الكوابيس.",
    musicMood: "lab",
    surface: "tile",
  },
  {
    id: 10,
    num: "10",
    title: "الليلة الأخيرة",
    subtitle: "المواجهة النهائية · مصير مدينة نوران",
    objective: "فعّل أعمدة الاحتواء الأربعة أثناء مطاردة VEXOR وJINX، ثم اتجه للبوابة لتختار النهاية!",
    monsterName: "السيد قمر · VEXOR · JINX",
    thumb: ART_DREAM_DOLLS,
    fogColor: 0x120610,
    fogDensity: 0.032,
    ambientSky: 0x4a2442,
    ambientGround: 0x120710,
    ambientInt: 0.72,
    targetCount: 4,
    targetLabel: "أعمدة الاحتواء",
    introLine: "الفصل الأخير… إما تحرير الأرواح، أو الهروب، أو كشف المرحلة الثانية من مشروع الحلم!",
    musicMood: "chase",
    surface: "metal",
  },
];

// ── 10 Collectible Audio Recordings (playable in Arabic TTS!) ──
export const DREAM_TAPES: DreamTape[] = [
  {
    id: "dl_tape_1",
    chapter: 1,
    title: "تسجيل #01 — افتتاح أرض الأحلام",
    year: "1998",
    speaker: "yassin",
    text: "أهلاً بكم في مصانع أرض الأحلام! هنا لا نبيع دمى عادية، بل أصدقاء يتذكرون أسماء أطفالكم وأصواتهم وحتى وعودهم.",
  },
  {
    id: "dl_tape_2",
    chapter: 2,
    title: "تسجيل #02 — ذاكرة VEXOR",
    year: "2003",
    speaker: "vexor",
    text: "لماذا أغلقتم خطوط الإنتاج؟ ما زال هناك أطفال ينتظرون دميتهم الخاصة... وأنا لم أنسَ أحداً.",
  },
  {
    id: "dl_tape_3",
    chapter: 3,
    title: "تسجيل #03 — ليلة الكرنفال الأخيرة",
    year: "2004",
    speaker: "jinx",
    text: "ها ها ها! الأرجوحة دارت أسرع من اللازم... وعندما توقفت الأضواء، اختفت جميع الضحكات إلا ضحكتي.",
  },
  {
    id: "dl_tape_4",
    chapter: 4,
    title: "تسجيل #04 — درس الابتسامة",
    year: "2004",
    speaker: "grimlock",
    text: "علّمونا في مدرسة الشخصيات أن نبتسم دائماً... لكنهم لم يعلّمونا ماذا نفعل حين يبكي المكان.",
  },
  {
    id: "dl_tape_5",
    chapter: 5,
    title: "تسجيل #05 — تجربة المختبر الأزرق",
    year: "2005",
    speaker: "yassin",
    text: "المادة الزرقاء لم تكن لصناعة البلاستيك... كانوا يحاولون حفظ الذكريات داخل القلوب الميكانيكية.",
  },
  {
    id: "dl_tape_6",
    chapter: 6,
    title: "تسجيل #06 — الأرشيف المحذوف",
    year: "2006",
    speaker: "yassin",
    text: "آدم، أخفيت رمز الخزنة في هذا الشريط. لا تدع الإدارة تمحو ملفات الأطفال في الغرفة صفر.",
  },
  {
    id: "dl_tape_7",
    chapter: 7,
    title: "تسجيل #07 — وعد السيد قمر",
    year: "2006",
    speaker: "moon",
    text: "كل آلة لها قلب... وكل قلب ينتظر من يتذكره. لقد كنت وفياً بوعدي طوال هذه السنوات يا آدم.",
  },
  {
    id: "dl_tape_8",
    chapter: 8,
    title: "تسجيل #08 — انقطاع المدينة السفلية",
    year: "2006",
    speaker: "yassin",
    text: "عندما أغلقوا الأنابيب في القبو الصناعي، سمعت خطوات JINX تركض في الظلام نحو الغرفة صفر.",
  },
  {
    id: "dl_tape_9",
    chapter: 9,
    title: "تسجيل #09 — رسالة من الغرفة صفر",
    year: "2006",
    speaker: "yassin",
    text: "أنا بخير يا أخي... لم يمسني أذى. لقد أوقفت إعادة الضبط حتى أعود وألقاك في الليلة الأخيرة.",
  },
  {
    id: "dl_tape_10",
    chapter: 10,
    title: "تسجيل #10 — نهاية الكابوس",
    year: "2006",
    speaker: "moon",
    text: "أنت الآن تملك الحقيقة الكاملة لمدينة نوران. اختر ما تستحقه هذه الأرواح... ولا تلتفت للوراء.",
  },
];

// ── 10 Collectible Environmental Notes ──
export const DREAM_NOTES: DreamNote[] = [
  {
    id: "note_1",
    chapter: 1,
    title: "ورقة الاستقبال الممزقة",
    author: "حارس البوابة",
    text: "إذا انقطعت الكهرباء ليلاً، لا تفتح باب المراقبة إلا ببطاقة الموظف. هناك خطوات صغيرة تظهر دائماً خلف الكرسي.",
  },
  {
    id: "note_2",
    chapter: 2,
    title: "طلب خاص — #07",
    author: "قسم الإنتاج",
    text: "صناديق الطلبات الخاصة كانت تُشحن سراً عبر المصعد الخلفي. الاسم المتكرر في جميع الفواتير هو: ياسين.",
  },
  {
    id: "note_3",
    chapter: 3,
    title: "تذكرة مدينة الملاهي",
    author: "مجهول",
    text: "أعد تشغيل المصاهر الثلاثة كي تتوقف الأرجوحة عن الدوران. JINX يكره الأماكن المضيئة.",
  },
  {
    id: "note_4",
    chapter: 4,
    title: "مذكرة المعلم",
    author: "مشرف المدرسة",
    text: "القاعدة الأولى في مدرسة الشخصيات: رتب الخزائن من 1 إلى 4. GRIMLOCK يراقب من لا يحترم الترتيب.",
  },
  {
    id: "note_5",
    chapter: 5,
    title: "تقرير المختبر الأزرق",
    author: "د. كريم",
    text: "الكبسولة رقم 04 أبدت استجابة عاطفية لصوت الأخ الأصغر. أوقفنا الاختبار فوراً، لكن التيار لم ينقطع.",
  },
  {
    id: "note_6",
    chapter: 6,
    title: "فهرس الأرشيف السري",
    author: "أمينة الأرشيف",
    text: "الملف الأهم مخفي داخل الخزنة ذات الرمز 2-4-1-3. تم شطب اسم الغرفة صفر من جميع الخرائط الرسمية.",
  },
  {
    id: "note_7",
    chapter: 7,
    title: "تعليمات تشغيل السيد قمر",
    author: "كبير المهندسين",
    text: "لا تنظر في ساعته الصدرية طويلاً. أربعة أقفال تحيط بالقاعة؛ افتحها جميعاً لتغادر نحو المدينة السفلية.",
  },
  {
    id: "note_8",
    chapter: 8,
    title: "خريطة أنفاق BAY 09",
    author: "عمال الصيانة",
    text: "أولئك الذين نزلوا للمدينة السفلية بنوا مأوى حول السكة القديمة. احمل مفتاحي التوربين معك دائماً.",
  },
  {
    id: "note_9",
    chapter: 9,
    title: "وصية ياسين",
    author: "ياسين",
    text: "آدم، لقد خبأت ثلاث مفاتيح حول النواة: مفتاحي ومفتاحك ومفتاح القمر. إن جمعتها ستفهم كل شيء.",
  },
  {
    id: "note_10",
    chapter: 10,
    title: "الصفحة الأخيرة من اليوميات",
    author: "آدم",
    text: "بعد عشر سنوات من الكوابيس، انتهت رحلة البحث. لن أترك أرض الأحلام تبتلع مدينة نوران مرة أخرى.",
  },
];

export const CHARACTERS: CharacterBio[] = [
  {
    name: "السيد قمر",
    role: "الحاكم الميكانيكي لمصانع أرض الأحلام",
    desc: "آلة عملاقة وردية ومعدنية ذات ساعة صدرية وابتسامة ثابتة. يحرس قلب مشروع الحلم وينتظر عودة آدم.",
    accent: "#EC4899",
    img: ART_FACTORY,
  },
  {
    name: "VEXOR — الأرنب الأزرق",
    role: "مراقب المراقبة والمختبر الأزرق",
    desc: "دمية طويلة القامة ذات صوت طفولي لطيف يتحول إلى نبرة مقلقة. تظهر على الشاشات وتتحرك في الممرات بصمت.",
    accent: "#3B82F6",
    img: ART_VEXOR,
  },
  {
    name: "GRIMLOCK — الدب الأصفر",
    role: "حارس الاستقبال ومدرسة الشخصيات",
    desc: "دب ضخم ذو صوت عميق وبطيء ووقفة مهيبة. يختبئ في الظل ليحذّر آدم من الطابق السفلي وأسراره.",
    accent: "#F59E0B",
    img: ART_GRIMLOCK,
  },
  {
    name: "JINX — المهرج الصغير",
    role: "ساكن مدينة الملاهي والمدينة السفلية",
    desc: "مهرج سريع ومضطرب الحركة، تسمع ضحكته المرحة المخيفة بين الأكشاك وأنابيب BAY 09 قبل أن تراه.",
    accent: "#EF4444",
    img: ART_JINX,
  },
];

export const ENDINGS: Record<EndingId, EndingInfo> = {
  liberation: {
    id: "liberation",
    title: "النهاية الأولى: تحرير الأرواح",
    kicker: "النهاية الحقيقية",
    text: "أوصل آدم الطاقة نحو نواة PROJECT DREAM، فأطفأ النظام بهدوء وأعاد للدمى سكينتها. سُمع صوت ياسين يشكرك… وانفتحت بوابة نوران أخيرًا تحت شمس الصباح.",
  },
  escape: {
    id: "escape",
    title: "النهاية الثانية: الهروب من نوران",
    kicker: "نهاية النجاة",
    text: "اختار آدم النجاة بنفسه واندفع خارج مصانع أرض الأحلام قبل إغلاق البوابة. بقيت أضواء المدينة السفلية تومض خلفه، وبعد أسبوع وصله تسجيل صوتي جديد.",
  },
  project_dream: {
    id: "project_dream",
    title: "النهاية الثالثة: سر مشروع الحلم",
    kicker: "نهاية سرية مفتوحة",
    text: "رفض آدم إيقاف النواة وفتح الملفات المخفية في الغرفة صفر. ظهر صوت السيد قمر بوضوح: «أخيرًا وفيت بوعدك يا آدم… المرحلة الثانية بدأت.»",
  },
};

export const DREAM_SAVE_KEY = "dreamland_last_night_v4";

export interface DreamSave {
  unlockedChapter: ChapterId;
  completedChapters: ChapterId[];
  tapes: string[];
  notes: string[];
  inventory: InventoryItem[];
  endingsSeen: EndingId[];
  checkpoint?: {
    chapterId: ChapterId;
    x: number;
    z: number;
    label: string;
    savedAt: string;
  };
}

export function loadDreamSave(): DreamSave {
  try {
    const raw = localStorage.getItem(DREAM_SAVE_KEY);
    if (!raw) {
      return {
        unlockedChapter: 1,
        completedChapters: [],
        tapes: [],
        notes: [],
        inventory: [],
        endingsSeen: [],
      };
    }
    const p = JSON.parse(raw) as Partial<DreamSave>;
    return {
      unlockedChapter: Math.min(10, Math.max(1, Number(p.unlockedChapter) || 1)) as ChapterId,
      completedChapters: Array.isArray(p.completedChapters)
        ? (p.completedChapters.filter((n) => typeof n === "number" && n >= 1 && n <= 10) as ChapterId[])
        : [],
      tapes: Array.isArray(p.tapes) ? p.tapes.filter((x) => typeof x === "string") : [],
      notes: Array.isArray(p.notes) ? p.notes.filter((x) => typeof x === "string") : [],
      inventory: Array.isArray(p.inventory) ? p.inventory.filter((x) => x && typeof x.id === "string") : [],
      endingsSeen: Array.isArray(p.endingsSeen) ? (p.endingsSeen as EndingId[]) : [],
      checkpoint: p.checkpoint && typeof p.checkpoint.chapterId === "number" ? p.checkpoint : undefined,
    };
  } catch {
    return {
      unlockedChapter: 1,
      completedChapters: [],
      tapes: [],
      notes: [],
      inventory: [],
      endingsSeen: [],
    };
  }
}

export function writeDreamSave(data: DreamSave): void {
  try {
    localStorage.setItem(DREAM_SAVE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}
