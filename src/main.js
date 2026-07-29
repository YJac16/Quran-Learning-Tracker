import "./styles.css";
import { $ } from "./utils.js";
import { state, load, save, handleDayRollover } from "./state.js";
import { loadRootWords, loadAllahNames, useRootFallback, rootWords, allahNames } from "./data.js";
import {
  render,
  wireEvents,
  ensureDaySelections,
  showOnboardingIfNeeded
} from "./ui/render.js";
import { showToast } from "./utils.js";

async function init() {
  load();

  try {
    $("#rootWordsChipRow").innerHTML =
      '<div class="chip"><span class="spinner" aria-hidden="true"></span> Loading…</div>';
    await loadRootWords();
  } catch (_) {
    useRootFallback();
    showToast("Offline root preview loaded", { tone: "info" });
  }

  try {
    await loadAllahNames();
  } catch (_) {
    showToast("Using limited Names list", { tone: "info" });
  }

  if (!state.day.dayKey) {
    state.day.dayKey = new Date().toISOString().slice(0, 10);
    save();
  }

  ensureDaySelections();
  handleDayRollover(rootWords, allahNames);
  ensureDaySelections();
  wireEvents();
  render();
  showOnboardingIfNeeded();

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    const register = async () => {
      try {
        await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
      } catch (_) {
        /* ignore */
      }
    };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register);
  }
}

init();
