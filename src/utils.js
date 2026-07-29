export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function todayKey(d = new Date()) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function diffDays(dayAKey, dayBKey) {
  const [ay, am, ad] = dayAKey.split("-").map(Number);
  const [by, bm, bd] = dayBKey.split("-").map(Number);
  const a = new Date(ay, am - 1, ad);
  const b = new Date(by, bm - 1, bd);
  return Math.round((a - b) / (24 * 60 * 60 * 1000));
}

export function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

export function truncateText(text, maxLen = 40) {
  const s = String(text ?? "").trim();
  if (!s) return "";
  if (s.length <= maxLen) return s;
  return s.slice(0, Math.max(0, maxLen - 1)) + "…";
}

export function randIntInclusive(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function pickDistinctRandomInts(count, maxExclusive) {
  const picked = new Set();
  const maxAttempts = 5000;
  let attempts = 0;
  while (picked.size < count && attempts < maxAttempts) {
    picked.add(Math.floor(Math.random() * maxExclusive));
    attempts++;
  }
  return Array.from(picked.values());
}

export function ayahPlanUrl(plan) {
  if (!plan) return "https://quran.com";
  if (plan.surah != null && plan.from != null && plan.to != null) {
    return `https://quran.com/${plan.surah}/${plan.from}-${plan.to}`;
  }
  return "https://quran.com";
}

export function enrichAyahPlan(plan) {
  if (!plan) return null;
  if (plan.surah != null) return plan;
  const m = String(plan.label || "").match(/\((\d+):(\d+)[–-](\d+):(\d+)\)/);
  if (m) {
    return {
      ...plan,
      surah: Number(m[1]),
      from: Number(m[2]),
      to: Number(m[4]),
      count: plan.count || Number(m[4]) - Number(m[2]) + 1
    };
  }
  return plan;
}

export function showToast(message, { tone = "success" } = {}) {
  const t = $("#dayCompleteToast");
  if (!t) return;
  const inner = t.querySelector(".toastInner");
  const textEl = inner?.querySelector("[data-toast-text]");
  if (textEl) textEl.textContent = message;
  inner?.classList.toggle("is-error", tone === "error");
  inner?.classList.toggle("is-info", tone === "info");
  t.classList.add("show");
  window.clearTimeout(showToast._timer);
  showToast._timer = window.setTimeout(() => t.classList.remove("show"), 2200);
}

export function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function monthMatrix(year, monthIndex) {
  const first = new Date(year, monthIndex, 1);
  const startPad = first.getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startPad; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push({ day: d, key });
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}
