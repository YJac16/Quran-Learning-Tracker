import { ROOT_LIBRARY_PAGE_SIZE, ALLAH_NAMES_99 } from "../constants.js";
import { $, showToast } from "../utils.js";
import { state, save } from "../state.js";
import { rootWords, allahNames } from "../data.js";

let rootLibraryFiltered = [];
let rootLibraryPage = 0;
let focusedRootId = null;
let onAfterChange = () => {};

export function setLibraryCallbacks({ render }) {
  onAfterChange = render;
}

export function getFocusedRootId() {
  return focusedRootId;
}

export function setFocusedRootId(id) {
  focusedRootId = id;
}

export function openModal(tab) {
  $("#modalOverlay")?.classList.add("show");
  const preferred = tab || state.meta.libraryTab || "roots";
  setActiveTab(preferred);
  if (preferred === "roots") {
    renderRootsLibrary(true);
    const ids = state.day.selectedRootWordIds || [];
    focusedRootId = ids.length ? ids[ids.length - 1] : null;
  } else {
    renderAllahLibrary();
  }
}

export function closeModal() {
  $("#modalOverlay")?.classList.remove("show");
}

export function setActiveTab(tab) {
  state.meta.libraryTab = tab === "allah" ? "allah" : "roots";
  save();
  const btnRoots = $("#tabRoots");
  const btnAllah = $("#tabAllah");
  const rootsTab = $("#rootsTab");
  const allahTab = $("#allahTab");
  if (tab === "roots") {
    btnRoots?.classList.add("active");
    btnAllah?.classList.remove("active");
    if (rootsTab) rootsTab.style.display = "";
    if (allahTab) allahTab.style.display = "none";
  } else {
    btnAllah?.classList.add("active");
    btnRoots?.classList.remove("active");
    if (allahTab) allahTab.style.display = "";
    if (rootsTab) rootsTab.style.display = "none";
  }
}

function rootSelectedCount() {
  return (state.day.selectedRootWordIds || []).length;
}

function toggleRootSelection(rootId) {
  const ids = state.day.selectedRootWordIds || [];
  const set = new Set(ids);
  if (set.has(rootId)) {
    state.day.selectedRootWordIds = ids.filter((x) => x !== rootId);
  } else {
    if (ids.length >= 5) {
      showToast("You can select up to 5 root words.", { tone: "info" });
      return;
    }
    state.day.selectedRootWordIds = [...ids, rootId];
  }
  save();
  const badge = $("#rootsSelectedBadge");
  if (badge) badge.textContent = `${rootSelectedCount()}/5`;
  focusedRootId = rootId;
  onAfterChange();
  renderRootsLibrary(false);
}

export function renderRootsLibrary(resetPage = false) {
  if (!rootWords) return;
  if (resetPage) rootLibraryPage = 0;

  const qNorm = ($("#rootSearchInput")?.value || "").trim().toLowerCase();
  const filtered = !qNorm
    ? rootWords
    : rootWords.filter((x) => {
        const name = String(x.name || "").toLowerCase();
        const meaning = String(x.meaning || "").toLowerCase();
        return name.includes(qNorm) || meaning.includes(qNorm);
      });

  rootLibraryFiltered = filtered;
  const start = rootLibraryPage * ROOT_LIBRARY_PAGE_SIZE;
  const end = start + ROOT_LIBRARY_PAGE_SIZE;
  const slice = filtered.slice(start, end);
  const list = $("#rootsList");
  if (!list) return;
  list.innerHTML = "";

  if (!slice.length) {
    list.innerHTML = `<div class="emptyState">No roots match your search.</div>`;
  }

  slice.forEach((item) => {
    const selected = (state.day.selectedRootWordIds || []).includes(item.id);
    const el = document.createElement("div");
    el.className = "listItem";
    const left = document.createElement("div");
    left.className = "left";
    const name = document.createElement("div");
    name.className = "name arabic";
    name.dir = "rtl";
    name.lang = "ar";
    name.textContent = item.name;
    const meta = document.createElement("div");
    meta.className = "meta ltrBlock";
    meta.textContent = item.meaning ? String(item.meaning).slice(0, 60) : "";
    left.appendChild(name);
    left.appendChild(meta);
    left.addEventListener("click", () => {
      focusedRootId = item.id;
      onAfterChange();
    });
    const actionBtn = document.createElement("button");
    actionBtn.type = "button";
    actionBtn.className = "pill miniBtn" + (selected ? " complete" : "");
    actionBtn.textContent = selected ? "Selected" : "Select";
    actionBtn.addEventListener("click", () => toggleRootSelection(item.id));
    el.appendChild(left);
    el.appendChild(actionBtn);
    list.appendChild(el);
  });

  const loadMoreBtn = $("#rootsLoadMoreBtn");
  if (loadMoreBtn) loadMoreBtn.style.display = end < filtered.length ? "" : "none";
  const badge = $("#rootsSelectedBadge");
  if (badge) badge.textContent = `${rootSelectedCount()}/5`;
}

export function renderAllahLibrary() {
  const list = $("#allahList");
  if (!list) return;
  list.innerHTML = "";
  const selected = state.day.selectedAllahName ? state.day.selectedAllahName.arabic : null;
  const source = allahNames?.length ? allahNames : ALLAH_NAMES_99;
  const qNorm = ($("#allahSearchInput")?.value || "").trim().toLowerCase();
  const filtered = !qNorm
    ? source
    : source.filter((name) => {
        const hay = `${name.arabic} ${name.latin || ""} ${name.meaning || ""} #${name.n}`.toLowerCase();
        return hay.includes(qNorm);
      });

  if (!filtered.length) {
    list.innerHTML = `<div class="emptyState">No names match your search.</div>`;
    return;
  }

  filtered.forEach((name) => {
    const item = document.createElement("div");
    item.className = "listItem";
    const left = document.createElement("div");
    left.className = "left";
    const n = document.createElement("div");
    n.className = "name arabic";
    n.dir = "rtl";
    n.lang = "ar";
    n.textContent = name.arabic;
    const meta = document.createElement("div");
    meta.className = "meta ltrBlock";
    meta.textContent = `#${name.n} · ${name.meaning || name.latin || ""}`;
    left.appendChild(n);
    left.appendChild(meta);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pill miniBtn" + (selected === name.arabic ? " complete" : "");
    btn.textContent = selected === name.arabic ? "Chosen" : "Choose";
    btn.addEventListener("click", () => {
      state.day.selectedAllahName = name;
      save();
      onAfterChange();
      renderAllahLibrary();
    });
    item.appendChild(left);
    item.appendChild(btn);
    list.appendChild(item);
  });
}

export function loadMoreRoots() {
  rootLibraryPage += 1;
  renderRootsLibrary(false);
}
