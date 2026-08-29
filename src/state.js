import {
  STORAGE_KEY,
  CORE_TASK_KEYS,
  TASK_KEYS,
  AYAH_PLANS,
  ALLAH_NAMES_99
} from "./constants.js";
import {
  todayKey,
  diffDays,
  randIntInclusive,
  pickDistinctRandomInts,
  enrichAyahPlan
} from "./utils.js";

export function defaultState() {
  return {
    meta: {
      streak: 0,
      bestStreak: 0,
      lastCompletedDayKey: null,
      onboardingDone: false,
      welcomeSeen: false,
      libraryTab: "roots",
      rootsLearned: [],
      namesLearned: []
    },
    day: {
      dayKey: null,
      tasks: {
        rootWords: false,
        allahName: false,
        ayahs: false,
        reflection: false
      },
      reflectionText: "",
      selectedRootWordIds: [],
      selectedAllahName: null,
      selectedAyahPlan: null
    },
    history: {}
  };
}

/** @type {ReturnType<typeof defaultState>} */
export let state = defaultState();

export function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return;
    const base = defaultState();
    state = {
      meta: { ...base.meta, ...(parsed.meta || {}) },
      day: {
        ...base.day,
        ...(parsed.day || {}),
        tasks: { ...base.day.tasks, ...(parsed.day?.tasks || {}) }
      },
      history: parsed.history && typeof parsed.history === "object" ? parsed.history : {}
    };
    if (state.day.selectedAyahPlan) {
      state.day.selectedAyahPlan = enrichAyahPlan(state.day.selectedAyahPlan);
    }
    if (!Array.isArray(state.meta.rootsLearned)) state.meta.rootsLearned = [];
    if (!Array.isArray(state.meta.namesLearned)) state.meta.namesLearned = [];
    if (typeof state.meta.bestStreak !== "number") {
      state.meta.bestStreak = state.meta.streak || 0;
    }
  } catch (_) {
    /* ignore corrupt storage */
  }
}

export function coreComplete(day = state.day) {
  return CORE_TASK_KEYS.every((k) => !!day.tasks?.[k]);
}

export function allTasksComplete(day = state.day) {
  return TASK_KEYS.every((k) => !!day.tasks?.[k]);
}

export function archiveDayIfNeeded(daySnapshot) {
  if (!daySnapshot?.dayKey) return;
  const key = daySnapshot.dayKey;
  state.history[key] = {
    dayKey: key,
    tasks: { ...daySnapshot.tasks },
    coreComplete: coreComplete(daySnapshot),
    selectedRootWordIds: [...(daySnapshot.selectedRootWordIds || [])],
    allahN: daySnapshot.selectedAllahName?.n ?? null,
    ayahId: daySnapshot.selectedAyahPlan?.id ?? null,
    reflectionText: daySnapshot.reflectionText || ""
  };
}

export function trackLearnedFromDay(daySnapshot) {
  const roots = new Set(state.meta.rootsLearned || []);
  (daySnapshot.selectedRootWordIds || []).forEach((id) => roots.add(id));
  state.meta.rootsLearned = [...roots].slice(-500);

  const names = new Set(state.meta.namesLearned || []);
  if (daySnapshot.selectedAllahName?.n != null) names.add(daySnapshot.selectedAllahName.n);
  state.meta.namesLearned = [...names].slice(-200);
}

export function updateStreakForCompletion(completedDayKey) {
  if (!completedDayKey) return;
  const prevCompleted = state.meta.lastCompletedDayKey;
  if (prevCompleted === completedDayKey) return;

  if (!prevCompleted) {
    state.meta.streak = 1;
  } else {
    const diff = diffDays(completedDayKey, prevCompleted);
    if (diff === 1) state.meta.streak = (state.meta.streak || 0) + 1;
    else state.meta.streak = 1;
  }
  state.meta.lastCompletedDayKey = completedDayKey;
  state.meta.bestStreak = Math.max(state.meta.bestStreak || 0, state.meta.streak || 0);
}

/** Undo streak/history when today's core completion is cleared. */
export function reconcileIncompleteDay() {
  const key = state.day.dayKey;
  if (!key) return;
  if (coreComplete(state.day)) {
    archiveDayIfNeeded(state.day);
    return;
  }
  if (state.history[key]) {
    state.history[key] = {
      ...state.history[key],
      tasks: { ...state.day.tasks },
      coreComplete: false
    };
  }
  if (state.meta.lastCompletedDayKey === key) {
    state.meta.lastCompletedDayKey = null;
    state.meta.streak = Math.max(0, (state.meta.streak || 1) - 1);
  }
}

export function generateDayPlan(rootWords, allahNames) {
  const count = randIntInclusive(3, 5);
  const selectedRootWordIds = [];
  if (rootWords?.length) {
    pickDistinctRandomInts(count, rootWords.length).forEach((i) =>
      selectedRootWordIds.push(rootWords[i].id)
    );
  }
  const allahList = allahNames?.length ? allahNames : ALLAH_NAMES_99;
  const selectedAllahName = allahList[randIntInclusive(0, allahList.length - 1)];
  const selectedAyahPlan = enrichAyahPlan(AYAH_PLANS[randIntInclusive(0, AYAH_PLANS.length - 1)]);
  return { selectedRootWordIds, selectedAllahName, selectedAyahPlan };
}

export function resetDay(rootWords, allahNames, { force = false, keepTasks = false } = {}) {
  const current = todayKey();
  if (!force && state.day.dayKey === current) return false;

  if (state.day.dayKey && state.day.dayKey !== current) {
    archiveDayIfNeeded(state.day);
    if (coreComplete(state.day)) trackLearnedFromDay(state.day);
  } else if (force && state.day.dayKey === current) {
    // Same-day reset: clear completion claim for today.
    if (state.history[current]) delete state.history[current];
    if (state.meta.lastCompletedDayKey === current) {
      state.meta.lastCompletedDayKey = null;
      state.meta.streak = Math.max(0, (state.meta.streak || 1) - 1);
    }
  }

  const plan = generateDayPlan(rootWords, allahNames);
  const prevTasks = keepTasks ? { ...state.day.tasks } : null;

  state.day.dayKey = current;
  state.day.tasks = prevTasks || {
    rootWords: false,
    allahName: false,
    ayahs: false,
    reflection: false
  };
  if (!keepTasks) state.day.reflectionText = "";
  state.day.selectedRootWordIds = plan.selectedRootWordIds;
  state.day.selectedAllahName = plan.selectedAllahName;
  state.day.selectedAyahPlan = plan.selectedAyahPlan;
  save();
  return true;
}

export function refreshSuggestions(rootWords, allahNames) {
  if (!state.day.dayKey) state.day.dayKey = todayKey();
  const plan = generateDayPlan(rootWords, allahNames);
  state.day.selectedRootWordIds = plan.selectedRootWordIds;
  state.day.selectedAllahName = plan.selectedAllahName;
  state.day.selectedAyahPlan = plan.selectedAyahPlan;
  save();
}

export function handleDayRollover(rootWords, allahNames) {
  const current = todayKey();
  const storedDayKey = state.day.dayKey;
  if (!storedDayKey) {
    state.day.dayKey = current;
    save();
    return;
  }
  if (storedDayKey === current) return;

  if (coreComplete(state.day) && state.meta.lastCompletedDayKey !== storedDayKey) {
    updateStreakForCompletion(storedDayKey);
  }
  archiveDayIfNeeded(state.day);
  if (coreComplete(state.day)) trackLearnedFromDay(state.day);
  resetDay(rootWords, allahNames, { force: true });
}

export function computeStats() {
  const today = todayKey();
  const historyEntries = Object.entries(state.history || {})
    .filter(([key]) => key !== today)
    .map(([, h]) => h);
  const completedPast = historyEntries.filter((h) => h.coreComplete).length;
  const todayCore = coreComplete(state.day) ? 1 : 0;
  const totalTracked = historyEntries.length + (state.day.dayKey ? 1 : 0);
  const rate =
    totalTracked > 0 ? Math.round(((completedPast + todayCore) / totalTracked) * 100) : 0;
  return {
    streak: state.meta.streak || 0,
    bestStreak: state.meta.bestStreak || 0,
    completedDays: completedPast + todayCore,
    completionRate: rate,
    rootsLearned: (state.meta.rootsLearned || []).length,
    namesLearned: (state.meta.namesLearned || []).length
  };
}

export function exportState() {
  return {
    exportedAt: new Date().toISOString(),
    version: 1,
    data: state
  };
}

export function importState(payload) {
  const data = payload?.data || payload;
  if (!data?.day || !data?.meta) throw new Error("Invalid backup file");
  const base = defaultState();
  state = {
    meta: { ...base.meta, ...(data.meta || {}) },
    day: {
      ...base.day,
      ...(data.day || {}),
      tasks: { ...base.day.tasks, ...(data.day?.tasks || {}) }
    },
    history: data.history && typeof data.history === "object" ? data.history : {}
  };
  save();
}
