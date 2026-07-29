export const STORAGE_KEY = "quranLearningTracker.v1";

export const prompts = [
  "Start small. Stay consistent.",
  "Allah sees your effort.",
  "Even 5 minutes counts.",
  "Consistency beats intensity.",
  "Build the habit, not pressure."
];

export const reflectionPrompts = [
  "What root meaning stood out today?",
  "How can you live by this Name of Allah today?",
  "What did these ayahs remind you of?",
  "One intention for tomorrow’s session…"
];

/** Core tasks drive day-complete + streak. Reflection is optional bonus. */
export const CORE_TASK_KEYS = ["rootWords", "allahName", "ayahs"];
export const TASK_KEYS = ["rootWords", "allahName", "ayahs", "reflection"];

export const AYAH_PLANS = [
  { id: "fatihah", label: "Al-Fatihah (1:1–1:7)", count: 7, surah: 1, from: 1, to: 7 },
  { id: "baqarah5", label: "Al-Baqarah (2:1–2:5)", count: 5, surah: 2, from: 1, to: 5 },
  { id: "baqarah7", label: "Al-Baqarah (2:3–2:9)", count: 7, surah: 2, from: 3, to: 9 },
  { id: "baqarah10", label: "Al-Baqarah (2:3–2:12)", count: 10, surah: 2, from: 3, to: 12 },
  { id: "nisa7", label: "An-Nisa (4:1–4:7)", count: 7, surah: 4, from: 1, to: 7 },
  { id: "imran6", label: "Ali 'Imran (3:26–3:31)", count: 6, surah: 3, from: 26, to: 31 },
  { id: "kahf9", label: "Al-Kahf (18:1–18:9)", count: 9, surah: 18, from: 1, to: 9 },
  { id: "kahf10", label: "Al-Kahf (18:1–18:10)", count: 10, surah: 18, from: 1, to: 10 },
  { id: "kafirun6", label: "Al-Kafirun (109:1–109:6)", count: 6, surah: 109, from: 1, to: 6 },
  { id: "duha8", label: "Ad-Duha (93:1–93:8)", count: 8, surah: 93, from: 1, to: 8 },
  { id: "yasin10", label: "Yaseen (36:1–36:10)", count: 10, surah: 36, from: 1, to: 10 },
  { id: "isra7", label: "Al-Isra (17:1–17:7)", count: 7, surah: 17, from: 1, to: 7 }
];

export const ROOT_DATA_URL = "/data/quranRootsDetailed.json";
export const ALLAH_DATA_URL = "/data/allah99.json";
export const ALLAH_DUAS_DATA_URL = "/data/allah99Duas.json";
export const ROOT_LIBRARY_PAGE_SIZE = 60;

export const ROOT_WORDS_FALLBACK = [
  { id: 1, name: "كتب", count: "0" },
  { id: 2, name: "قرأ", count: "0" },
  { id: 3, name: "علم", count: "0" },
  { id: 4, name: "رحم", count: "0" },
  { id: 5, name: "غفر", count: "0" },
  { id: 6, name: "خلق", count: "0" },
  { id: 7, name: "رزق", count: "0" },
  { id: 8, name: "هدى", count: "0" },
  { id: 9, name: "صبر", count: "0" },
  { id: 10, name: "شكر", count: "0" },
  { id: 11, name: "ذكر", count: "0" },
  { id: 12, name: "توكل", count: "0" }
];

/** Minimal offline fallback when allah99.json cannot load. */
export const ALLAH_NAMES_99 = [
  { n: 1, arabic: "الرحمن", latin: "Ar-Rahman", meaning: "The Most Merciful" },
  { n: 2, arabic: "الرحيم", latin: "Ar-Rahim", meaning: "The Especially Merciful" },
  { n: 97, arabic: "الوارث", latin: "Al-Warith", meaning: "The Inheritor" },
  { n: 99, arabic: "الصبور", latin: "As-Sabur", meaning: "The Patient" }
];
