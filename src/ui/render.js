import { CORE_TASK_KEYS, TASK_KEYS, prompts, reflectionPrompts } from "../constants.js";
import {
  $,
  $$,
  todayKey,
  clamp,
  ayahPlanUrl,
  enrichAyahPlan,
  showToast,
  downloadJson,
  monthMatrix
} from "../utils.js";
import {
  state,
  save,
  coreComplete,
  updateStreakForCompletion,
  reconcileIncompleteDay,
  resetDay,
  refreshSuggestions,
  computeStats,
  exportState,
  importState,
  trackLearnedFromDay,
  archiveDayIfNeeded,
  handleDayRollover,
  generateDayPlan
} from "../state.js";
import { rootWords, rootWordById, allahNames } from "../data.js";
import {
  getRootMeaningVersions,
  showRootKasraVariations,
  cleanEnglishRootMeaning,
  renderRootKasraVariations,
  renderRootMeaningVersionButtons,
  rootMeaningVersionIxById,
  buildShortDua,
  buildShortDuaEnglish
} from "../roots.js";
import {
  openModal,
  closeModal,
  setActiveTab,
  renderRootsLibrary,
  renderAllahLibrary,
  loadMoreRoots,
  getFocusedRootId,
  setFocusedRootId,
  setLibraryCallbacks
} from "./library.js";

let allahMainViewIsDua = false;
let allahMainViewLastArabic = null;
let motivationIndex = 0;
let motivationIntervalId = null;
let calCursor = new Date();
let currentView = "today";

export function setView(name) {
  currentView = name;
  $$(".view").forEach((el) => el.classList.toggle("active", el.dataset.view === name));
  $$("[data-nav]").forEach((btn) => btn.classList.toggle("primary", btn.dataset.nav === name));
  if (name === "history") renderHistory();
}

function anyTaskDone() {
  return TASK_KEYS.some((k) => !!state.day.tasks[k]);
}

function isFirstDay() {
  const noHistory = !Object.keys(state.history || {}).length;
  const noStreak = !(state.meta.streak || 0) && !state.meta.lastCompletedDayKey;
  return noHistory && noStreak && !anyTaskDone();
}

function streakLabel() {
  if (isFirstDay()) return "Start today";
  return `${state.meta.streak || 0} Day Streak`;
}

function updateFirstRunUi() {
  const cue = $("#firstRunCue");
  if (cue) cue.hidden = !(state.meta.onboardingDone && isFirstDay());
  const coach = $("#onboardCoach");
  if (coach) coach.hidden = !(!state.meta.onboardingDone && state.meta.welcomeSeen);
  const reset = $("#resetDayBtn");
  if (reset) reset.hidden = !anyTaskDone();
  const highlightFirst = isFirstDay() && (state.meta.onboardingDone || state.meta.welcomeSeen);
  document.querySelector('[data-task="rootWords"]')?.classList.toggle("is-start", !!highlightFirst);
}

function updateProgress() {
  const coreDone = CORE_TASK_KEYS.reduce((acc, k) => acc + (state.day.tasks[k] ? 1 : 0), 0);
  const pct = Math.round((coreDone / CORE_TASK_KEYS.length) * 100);
  const reflectionNote = state.day.tasks.reflection ? " · reflection done" : "";
  $("#progressCompletedText").textContent = `${coreDone}/${CORE_TASK_KEYS.length} core completed`;
  $("#progressPercentText").textContent =
    coreDone === 0 && isFirstDay()
      ? "Start here — finish any task to begin"
      : `${pct}% progress${reflectionNote}`;
  $("#progressBarFill").style.width = `${pct}%`;

  const banner = $("#dayCompleteBanner");
  if (banner) banner.classList.toggle("show", coreComplete());
  updateFirstRunUi();
}

function renderTaskCard(taskKey, animate = false) {
  const card = document.querySelector(`[data-task="${taskKey}"]`);
  if (!card) return;
  const btn = card.querySelector(`[data-toggle="${taskKey}"]`);
  const done = !!state.day.tasks[taskKey];
  btn?.classList.toggle("complete", done);
  btn?.setAttribute("aria-pressed", String(done));
  if (btn) btn.textContent = done ? "Completed" : "Mark complete";
  card.classList.toggle("is-done", done);
  if (animate && done) {
    card.classList.remove("is-flash");
    void card.offsetWidth;
    card.classList.add("is-flash");
  }
}

function renderMainRootDetails(rootId) {
  const empty = $("#rootMainDetailsEmpty");
  const content = $("#rootMainDetailsContent");
  const nameEl = $("#rootMainName");
  const meaningEl = $("#rootMainMeaning");
  const verRow = $("#rootMainMeaningVersions");
  const varWrap = $("#rootMainVariations");

  if (!rootId || !rootWordById?.has(rootId)) {
    if (empty) empty.style.display = "";
    if (content) content.style.display = "none";
    if (varWrap) {
      varWrap.style.display = "none";
      varWrap.innerHTML = "";
    }
    return;
  }
  const root = rootWordById.get(rootId);
  if (empty) empty.style.display = "none";
  if (content) content.style.display = "";
  const { versions, labelKind } = getRootMeaningVersions(root);
  let ix = rootMeaningVersionIxById.get(rootId);
  if (ix == null) ix = 0;
  ix = clamp(ix, 0, Math.max(0, versions.length - 1));
  rootMeaningVersionIxById.set(rootId, ix);
  renderRootMeaningVersionButtons(verRow, rootId, versions, labelKind, () => render());
  if (nameEl) {
    nameEl.textContent = root.name;
    nameEl.classList.add("arabic");
  }
  if (meaningEl) {
    meaningEl.dir = "ltr";
    meaningEl.lang = "en";
    meaningEl.textContent = cleanEnglishRootMeaning(versions[ix] ?? "");
  }
  renderRootKasraVariations(varWrap, root, showRootKasraVariations(labelKind, versions, ix));
}

function renderMainAllahDetails(nameObj) {
  const empty = $("#allahMainDetailsEmpty");
  const content = $("#allahMainDetailsContent");
  const nameEl = $("#allahMainName");
  const toggleRow = $("#allahMainViewToggle");
  const meaningBlock = $("#allahMainMeaningBlock");
  const duaBlock = $("#allahMainDuaBlock");
  const meaningEl = $("#allahMainMeaning");
  const descEl = $("#allahMainDesc");
  const duaEl = $("#allahMainDua");
  const duaEnEl = $("#allahMainDuaEn");

  if (!nameObj) {
    if (empty) empty.style.display = "";
    if (content) content.style.display = "none";
    return;
  }
  if (empty) empty.style.display = "none";
  if (content) content.style.display = "";
  if (nameObj.arabic !== allahMainViewLastArabic) {
    allahMainViewIsDua = false;
    allahMainViewLastArabic = nameObj.arabic;
  }
  if (nameEl) {
    nameEl.textContent = nameObj.arabic;
    nameEl.classList.add("arabic");
  }

  if (toggleRow) {
    toggleRow.innerHTML = "";
    toggleRow.style.display = "flex";
    ["Name meaning", "Dua"].forEach((label, i) => {
      const isDuaTab = i === 1;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "verBtn" + (allahMainViewIsDua === isDuaTab ? " active" : "");
      b.textContent = label;
      b.addEventListener("click", () => {
        allahMainViewIsDua = isDuaTab;
        renderMainAllahDetails(nameObj);
      });
      toggleRow.appendChild(b);
    });
  }

  const showMeaning = !allahMainViewIsDua;
  if (meaningBlock) meaningBlock.style.display = showMeaning ? "" : "none";
  if (duaBlock) duaBlock.style.display = showMeaning ? "none" : "";
  if (meaningEl) {
    let m = nameObj.meaning || "No English meaning in dataset.";
    if (m === "The Inhertior") m = "The Inheritor";
    meaningEl.textContent = m;
  }
  if (descEl) {
    const d = nameObj.desc || "";
    descEl.textContent = d;
    descEl.style.display = d.trim() ? "" : "none";
  }
  if (duaEl) duaEl.textContent = buildShortDua(nameObj);
  if (duaEnEl) duaEnEl.textContent = buildShortDuaEnglish(nameObj);
}

export function render() {
  const dk = state.day.dayKey || todayKey();
  $("#todayLabel").textContent = `Today · ${dk}`;
  $("#streakPill").textContent = streakLabel();
  updateProgress();

  const rootsRow = $("#rootWordsChipRow");
  rootsRow.innerHTML = "";
  const selectedRoots = (state.day.selectedRootWordIds || []).slice();
  $("#rootPlanCount").textContent = `${selectedRoots.length} selected`;

  if (!rootWords || selectedRoots.length === 0) {
    const el = document.createElement("div");
    el.className = "chip";
    el.textContent = rootWords ? "Open Library to pick roots" : "Loading root words…";
    rootsRow.appendChild(el);
  } else {
    selectedRoots.forEach((id) => {
      const item = rootWordById.get(id);
      if (!item) return;
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className =
        "chip chipSelectable" + (getFocusedRootId() === item.id ? " active" : "");
      const strong = document.createElement("strong");
      strong.className = "arabic";
      strong.dir = "rtl";
      strong.lang = "ar";
      strong.textContent = item.name;
      chip.appendChild(strong);
      chip.addEventListener("click", () => {
        setFocusedRootId(item.id);
        render();
      });
      rootsRow.appendChild(chip);
    });
    if (!rootsRow.children.length) {
      const el = document.createElement("div");
      el.className = "chip";
      el.textContent = "Generate suggestions";
      rootsRow.appendChild(el);
    }
  }

  const allahRow = $("#allahNameChipRow");
  allahRow.innerHTML = "";
  if (state.day.selectedAllahName) {
    const name = state.day.selectedAllahName;
    let meaning = name.meaning || "";
    if (meaning === "The Inhertior") meaning = "The Inheritor";
    $("#allahPlanBadge").textContent = `Name #${name.n}`;
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip chipSelectable active";
    const strong = document.createElement("strong");
    strong.className = "arabic";
    strong.dir = "rtl";
    strong.lang = "ar";
    strong.textContent = name.arabic;
    chip.appendChild(strong);
    chip.appendChild(document.createTextNode(` · ${meaning || name.latin || ""}`));
    chip.addEventListener("click", () => renderMainAllahDetails(name));
    allahRow.appendChild(chip);
  } else {
    $("#allahPlanBadge").textContent = "Pick a name";
    const chip = document.createElement("div");
    chip.className = "chip";
    chip.textContent = "No selection yet";
    allahRow.appendChild(chip);
  }

  const ayahRow = $("#ayahPlanChipRow");
  ayahRow.innerHTML = "";
  const plan = enrichAyahPlan(state.day.selectedAyahPlan);
  state.day.selectedAyahPlan = plan;
  if (plan) {
    $("#ayahCountBadge").textContent = `${plan.count} ayahs`;
    const chip = document.createElement("a");
    chip.className = "chip chipSelectable primaryLink";
    chip.href = ayahPlanUrl(plan);
    chip.target = "_blank";
    chip.rel = "noopener noreferrer";
    const strong = document.createElement("strong");
    strong.textContent = plan.label || "Reading plan";
    chip.appendChild(strong);
    chip.appendChild(document.createTextNode(" · Open on Quran.com"));
    ayahRow.appendChild(chip);
    const openBtn = $("#openAyahBtn");
    if (openBtn) {
      openBtn.href = ayahPlanUrl(plan);
      openBtn.style.display = "";
    }
  } else {
    $("#ayahCountBadge").textContent = "Plan ready";
    const chip = document.createElement("div");
    chip.className = "chip";
    chip.textContent = "Select a plan";
    ayahRow.appendChild(chip);
  }

  const reflection = $("#reflectionText");
  if (reflection && document.activeElement !== reflection) {
    reflection.value = state.day.reflectionText || "";
    if (!reflection.placeholder) {
      reflection.placeholder = reflectionPrompts[0];
    }
  }
  $("#reflectionBadge").textContent = state.day.tasks.reflection ? "Done" : "Optional";

  let focused = getFocusedRootId();
  if (!focused && selectedRoots.length) setFocusedRootId(selectedRoots[0]);
  focused = getFocusedRootId();
  if (focused && !selectedRoots.includes(focused)) {
    setFocusedRootId(selectedRoots.length ? selectedRoots[0] : null);
  }
  renderMainRootDetails(getFocusedRootId());
  renderMainAllahDetails(state.day.selectedAllahName || null);
  TASK_KEYS.forEach((k) => renderTaskCard(k, false));
}

function toggleTask(taskKey) {
  state.day.tasks[taskKey] = !state.day.tasks[taskKey];
  save();
  updateProgress();
  renderTaskCard(taskKey, true);

  if (coreComplete(state.day)) {
    const currentDayKey = state.day.dayKey || todayKey();
    const wasAlready = state.meta.lastCompletedDayKey === currentDayKey;
    updateStreakForCompletion(currentDayKey);
    archiveDayIfNeeded(state.day);
    trackLearnedFromDay(state.day);
    save();
    $("#streakPill").textContent = streakLabel();
    if (!wasAlready) showToast("Day Complete");
    $("#dayCompleteBanner")?.classList.add("show");
  } else {
    reconcileIncompleteDay();
    save();
    $("#streakPill").textContent = streakLabel();
    $("#dayCompleteBanner")?.classList.remove("show");
  }
  updateFirstRunUi();

  if (taskKey === "reflection") {
    $("#reflectionBadge").textContent = state.day.tasks.reflection ? "Done" : "Optional";
  }
}

function renderHistory() {
  const stats = computeStats();
  $("#statStreak").textContent = String(stats.streak);
  $("#statBest").textContent = String(stats.bestStreak);
  $("#statRate").textContent = `${stats.completionRate}%`;
  $("#statDays").textContent = String(stats.completedDays);
  $("#statRoots").textContent = String(stats.rootsLearned);
  $("#statNames").textContent = String(stats.namesLearned);

  const y = calCursor.getFullYear();
  const m = calCursor.getMonth();
  $("#calLabel").textContent = calCursor.toLocaleString(undefined, {
    month: "long",
    year: "numeric"
  });
  const grid = $("#calGrid");
  grid.innerHTML = "";
  ["S", "M", "T", "W", "T", "F", "S"].forEach((d) => {
    const el = document.createElement("div");
    el.className = "calDow";
    el.textContent = d;
    grid.appendChild(el);
  });
  const today = todayKey();
  monthMatrix(y, m).forEach((cell) => {
    const el = document.createElement("div");
    if (!cell) {
      el.className = "calCell empty";
      grid.appendChild(el);
      return;
    }
    el.className = "calCell";
    el.textContent = String(cell.day);
    const hist = state.history[cell.key];
    const isToday = cell.key === today;
    if (isToday && coreComplete()) el.classList.add("done");
    else if (hist?.coreComplete) el.classList.add("done");
    else if (hist && Object.values(hist.tasks || {}).some(Boolean)) el.classList.add("partial");
    if (isToday) el.classList.add("today");
    grid.appendChild(el);
  });
}

const TOUR_STEPS = [
  {
    title: "Pick a few root words",
    body: "Each day, choose 3–5 Arabic roots to learn. Open the library anytime to refine your set.",
    nextLabel: "Next"
  },
  {
    title: "Learn one Name of Allah",
    body: "Focus on a single Name — meaning and a short dua — so it stays with you.",
    nextLabel: "Next"
  },
  {
    title: "Read and mark progress",
    body: "Open the suggested ayahs on Quran.com, then mark your three core tasks. Reflection is optional.",
    nextLabel: "Start today"
  }
];

let tourStep = 0;

function hideWelcome() {
  const overlay = $("#onboardOverlay");
  overlay?.classList.remove("show");
  overlay?.setAttribute("aria-hidden", "true");
  document.documentElement.dataset.onboarded = "1";
}

function showWelcome() {
  const overlay = $("#onboardOverlay");
  if (!overlay) return;
  overlay.classList.add("show");
  overlay.setAttribute("aria-hidden", "false");
  delete document.documentElement.dataset.onboarded;
  window.requestAnimationFrame(() => $("#onboardNext")?.focus());
}

function paintCoach() {
  const step = TOUR_STEPS[tourStep];
  if (!step) return;
  const title = $("#coachTitle");
  const body = $("#coachBody");
  if (title) title.textContent = step.title;
  if (body) body.textContent = step.body;
  $$("#onboardCoach .onboardDots span").forEach((dot, i) =>
    dot.classList.toggle("active", i === tourStep)
  );
  const next = $("#coachNext");
  if (next) next.textContent = step.nextLabel || "Next";
}

function beginTour() {
  state.meta.welcomeSeen = true;
  save();
  tourStep = 0;
  hideWelcome();
  paintCoach();
  updateFirstRunUi();
  window.requestAnimationFrame(() => $("#coachNext")?.focus());
}

function completeOnboarding() {
  state.meta.onboardingDone = true;
  state.meta.welcomeSeen = true;
  save();
  hideWelcome();
  updateFirstRunUi();
  $("#firstRunCue")?.focus?.();
}

export function showOnboardingIfNeeded() {
  const overlay = $("#onboardOverlay");
  if (!overlay) return;
  if (state.meta.onboardingDone) {
    hideWelcome();
    updateFirstRunUi();
    return;
  }
  if (state.meta.welcomeSeen) {
    hideWelcome();
    tourStep = 0;
    paintCoach();
    updateFirstRunUi();
    return;
  }
  showWelcome();
}

export function wireEvents() {
  setLibraryCallbacks({ render });

  $$("[data-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => toggleTask(btn.getAttribute("data-toggle")));
  });

  $("#resetDayBtn")?.addEventListener("click", () => {
    const ok = window.confirm("Reset today’s selections and progress? This cannot be undone.");
    if (!ok) return;
    resetDay(rootWords, allahNames, { force: true });
    setFocusedRootId(null);
    render();
    showToast("Day reset", { tone: "info" });
  });

  $("#refreshPlanBtn")?.addEventListener("click", () => {
    refreshSuggestions(rootWords, allahNames);
    setFocusedRootId(null);
    render();
    showToast("New suggestions ready", { tone: "info" });
  });

  $("#reflectionText")?.addEventListener("input", (e) => {
    state.day.reflectionText = e.target.value;
    save();
  });

  $("#suggestReflectionBtn")?.addEventListener("click", () => {
    const i = Math.floor(Math.random() * reflectionPrompts.length);
    const ta = $("#reflectionText");
    if (ta && !ta.value.trim()) {
      ta.placeholder = reflectionPrompts[i];
      showToast("Prompt updated", { tone: "info" });
    } else if (ta) {
      ta.value = (ta.value ? ta.value + "\n\n" : "") + reflectionPrompts[i];
      state.day.reflectionText = ta.value;
      save();
    }
  });

  $("#openRootsLibraryBtn")?.addEventListener("click", () => openModal("roots"));
  $("#openAllahLibraryBtn")?.addEventListener("click", () => openModal("allah"));
  $("#openAllLibrariesBtn")?.addEventListener("click", () => openModal(state.meta.libraryTab || "roots"));
  $("#closeModalBtn")?.addEventListener("click", closeModal);
  $("#modalOverlay")?.addEventListener("click", (e) => {
    if (e.target === $("#modalOverlay")) closeModal();
  });
  $("#tabRoots")?.addEventListener("click", () => {
    setActiveTab("roots");
    renderRootsLibrary(true);
  });
  $("#tabAllah")?.addEventListener("click", () => {
    setActiveTab("allah");
    renderAllahLibrary();
  });
  $("#rootSearchInput")?.addEventListener("input", () => renderRootsLibrary(true));
  $("#allahSearchInput")?.addEventListener("input", () => renderAllahLibrary());
  $("#rootsLoadMoreBtn")?.addEventListener("click", loadMoreRoots);
  $("#modalSaveBtn")?.addEventListener("click", closeModal);

  $$("[data-nav]").forEach((btn) => {
    btn.addEventListener("click", () => setView(btn.dataset.nav));
  });

  $("#calPrev")?.addEventListener("click", () => {
    calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() - 1, 1);
    renderHistory();
  });
  $("#calNext")?.addEventListener("click", () => {
    calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() + 1, 1);
    renderHistory();
  });

  $("#exportBtn")?.addEventListener("click", () => {
    downloadJson(`quran-tracker-backup-${todayKey()}.json`, exportState());
    showToast("Backup downloaded", { tone: "info" });
  });

  $("#importBtn")?.addEventListener("click", () => $("#importFile")?.click());
  $("#importFile")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      importState(JSON.parse(text));
      handleDayRollover(rootWords, allahNames);
      ensureDaySelections();
      if (allahNames?.length && state.day.selectedAllahName) {
        const cur = state.day.selectedAllahName;
        const hit = allahNames.find((x) => x.n === cur.n || x.arabic === cur.arabic);
        if (hit) state.day.selectedAllahName = hit;
      }
      if (state.day.selectedAyahPlan) {
        state.day.selectedAyahPlan = enrichAyahPlan(state.day.selectedAyahPlan);
      }
      save();
      render();
      if (currentView === "history") renderHistory();
      showToast("Backup restored");
    } catch (_) {
      showToast("Could not import that file", { tone: "error" });
    }
    e.target.value = "";
  });

  $("#onboardNext")?.addEventListener("click", beginTour);
  $("#onboardSkip")?.addEventListener("click", completeOnboarding);
  $("#coachNext")?.addEventListener("click", () => {
    if (tourStep < TOUR_STEPS.length - 1) {
      tourStep += 1;
      paintCoach();
      return;
    }
    completeOnboarding();
  });
  $("#coachSkip")?.addEventListener("click", completeOnboarding);
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if ($("#onboardOverlay")?.classList.contains("show")) {
      completeOnboarding();
      return;
    }
    if (!$("#onboardCoach")?.hidden) completeOnboarding();
  });

  if (motivationIntervalId) clearInterval(motivationIntervalId);
  motivationIndex = 0;
  $("#motivationText").textContent = prompts[motivationIndex];
  motivationIntervalId = window.setInterval(() => {
    $("#motivationBox")?.classList.add("is-swap");
    motivationIndex = (motivationIndex + 1) % prompts.length;
    window.setTimeout(() => {
      $("#motivationText").textContent = prompts[motivationIndex];
      $("#motivationBox")?.classList.remove("is-swap");
    }, 120);
  }, 4000);
}

export function ensureDaySelections() {
  const plan = generateDayPlan(rootWords, allahNames);
  if (!state.day.selectedAllahName) {
    state.day.selectedAllahName = plan.selectedAllahName;
  }
  if (!state.day.selectedAyahPlan) {
    state.day.selectedAyahPlan = plan.selectedAyahPlan;
  }
  if ((!state.day.selectedRootWordIds || !state.day.selectedRootWordIds.length) && rootWords?.length) {
    state.day.selectedRootWordIds = plan.selectedRootWordIds;
  }
  if (Array.isArray(state.day.selectedRootWordIds) && rootWordById) {
    state.day.selectedRootWordIds = state.day.selectedRootWordIds.filter((id) => rootWordById.has(id));
  }
  if (allahNames?.length && state.day.selectedAllahName) {
    const cur = state.day.selectedAllahName;
    const hit = allahNames.find((x) => x.n === cur.n || x.arabic === cur.arabic);
    if (hit) state.day.selectedAllahName = hit;
  }
  if (state.day.selectedAyahPlan) {
    state.day.selectedAyahPlan = enrichAyahPlan(state.day.selectedAyahPlan);
  }
  save();
}
