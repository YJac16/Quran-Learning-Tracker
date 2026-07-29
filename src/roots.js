import { clamp, truncateText } from "./utils.js";

export function buildShortDua(nameObj) {
  if (!nameObj || !nameObj.arabic) return "";
  const custom = String(nameObj.duaAr || "").trim();
  if (custom) return custom;
  return `اللهم يا ${nameObj.arabic} ارحمني واهدني وأصلح قلبي.`;
}

export function buildShortDuaEnglish(nameObj) {
  if (!nameObj) return "";
  const custom = String(nameObj.duaEn || "").trim();
  if (custom) return custom;
  const name = String(nameObj.latin || "").trim();
  if (!name) return "";
  return `O Allah, O ${name}, have mercy on me, guide me, and set right my heart.`;
}

function firstMeaningSentence(text) {
  const s = String(text || "").trim();
  if (!s) return "";
  const m = s.match(/^([\s\S]+?[.!?])(?:\s+|$)/);
  return m ? m[1].trim() : s;
}

function derivedBriefFromFull(full) {
  const s = String(full || "").trim();
  if (!s) return "";
  let brief = firstMeaningSentence(s);
  if (brief.length >= s.length) {
    const cut = s.indexOf(",");
    if (cut >= 35) brief = s.slice(0, cut).trim();
    else if (s.length > 110) brief = truncateText(s, 100);
    else {
      const mid = Math.min(85, Math.floor(s.length * 0.55));
      const sp = s.lastIndexOf(" ", mid + 15);
      brief = sp > 30 ? s.slice(0, sp).trim() + "…" : s;
    }
  }
  if (brief.length >= s.length) brief = truncateText(s, Math.max(40, Math.floor(s.length * 0.48))) || s;
  return brief.trim() || s;
}

export function getRootMeaningVersions(root) {
  if (!root) return { versions: [""], labelKind: "derived" };
  if (Array.isArray(root.meaningVersions) && root.meaningVersions.length > 0) {
    const v = root.meaningVersions.map((x) => String(x ?? "").trim()).filter(Boolean);
    if (v.length >= 2) return { versions: v, labelKind: "dataset" };
  }
  const full = String(root.meaning || "").trim();
  if (!full) return { versions: [""], labelKind: "derived" };
  const brief = derivedBriefFromFull(full);
  return { versions: [brief, full], labelKind: "derived" };
}

export function showRootKasraVariations(labelKind, versions, ix) {
  if (!versions || versions.length < 2) return true;
  return ix !== 0;
}

const ROOT_KASRA_VARIATIONS_MAX = 18;
const KASRA_IN_WORD_RE = /[\u0650\u064D]/;
const AR_TASHKEEL = /[\u0610-\u061A\u064B-\u065F\u0670]/g;

export function cleanEnglishRootMeaning(text) {
  let t = String(text ?? "").trim();
  if (!t) return "";
  if (!t.toLowerCase().startsWith("the root ")) return t;
  const sig = "primarily signifies ";
  const i = t.indexOf(sig);
  if (i !== -1) return t.slice(i + sig.length).trim();
  const pref = "primarily ";
  const j = t.indexOf(pref);
  if (j !== -1) return t.slice(j + pref.length).trim();
  return t;
}

function relatedWordsWithKasra(related) {
  if (!Array.isArray(related)) return [];
  return related.filter((w) => KASRA_IN_WORD_RE.test(String(w.word || "")));
}

function extractBracketSense(root) {
  const body = cleanEnglishRootMeaning(root.meaning || "");
  let s = firstMeaningSentence(body).replace(/\.$/, "").trim();
  if (!s) s = body.replace(/\.$/, "").trim();
  if (s.length > 120) s = s.slice(0, 117) + "…";
  return s || "";
}

function summarizeEnglishVerbRoot(root) {
  const s = extractBracketSense(root);
  if (!s) return "";
  const head = s.split(",")[0].trim();
  return (head || s).replace(/\.$/, "");
}

function arabicWithoutTashkeel(s) {
  return String(s).replace(AR_TASHKEEL, "").replace(/\u0640/g, "");
}

function pointedFormEnglishGloss(root, w) {
  if (w && typeof w.meaning === "string" && w.meaning.trim()) return w.meaning.trim();
  if (w && typeof w.en === "string" && w.en.trim()) return w.en.trim();
  const word = String(w?.word || "");
  const gist = summarizeEnglishVerbRoot(root) || "this root’s sense in context";
  const raw = arabicWithoutTashkeel(word);
  const isLemma = Array.isArray(w.types) && w.types.includes("lemma");
  const hasKasratan = word.includes("\u064D");

  if (/^يؤت/.test(raw) || /^يوأت/.test(raw)) return `Passive imperfect (yu‑…): “is given / is granted” — ${gist}`;
  if (/^نؤت/.test(raw)) return `Passive imperfect, first person plural: “we are given” — ${gist}`;
  if (/^تؤت/.test(raw)) return `Passive imperfect with تَ (“you are given” or “she is given”) — ${gist}`;
  if (/^يأت/.test(raw)) return `Active imperfect (ya‑…): “he/it comes or arrives” — ${gist}`;
  if (/^تأت/.test(raw)) return `Imperfect with تَ prefix: “you (m.sg.) come” or “she/they come” — ${gist}`;
  if (/^نأت/.test(raw)) return `Imperfect, first person plural: “we come / we arrive” — ${gist}`;
  if (/^أوت/.test(raw)) return `Passive perfect (’ūti…): “was given / was granted” — ${gist}`;
  if (/^آتي$/.test(raw)) return `Active participle on Ātiyy: “coming” / “one who comes” — ${gist}`;
  if (/^أتى|^آتى|^اتى/.test(raw)) return `Perfect tense stem: “came / arrived / brought” — ${gist}`;
  if (hasKasratan) return `Tanwīn kasrah (adverbial / grammatical –an coloring in context) — ${gist}`;
  if (isLemma && raw.length <= 5) return `Lemma (dictionary citation form) — ${gist}`;
  return `Quranic pointed form${isLemma ? " · lemma" : ""} — ${gist}`;
}

export function renderRootKasraVariations(container, root, visible) {
  if (!container) return;
  if (!visible || !root) {
    container.style.display = "none";
    container.innerHTML = "";
    return;
  }
  let list = relatedWordsWithKasra(root.relatedWords);
  if (!list.length) {
    container.style.display = "none";
    container.innerHTML = "";
    return;
  }
  list = [...list].sort((a, b) => (Number(b.count) || 0) - (Number(a.count) || 0));
  const seen = new Set();
  list = list
    .filter((w) => {
      const k = String(w.word);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, ROOT_KASRA_VARIATIONS_MAX);

  container.style.display = "block";
  container.innerHTML = "";
  const title = document.createElement("div");
  title.className = "rootVariationsTitle ltrBlock";
  title.dir = "ltr";
  title.lang = "en";
  title.textContent = "Pointed forms (kasrah · kasratan)";
  container.appendChild(title);

  list.forEach((w) => {
    const row = document.createElement("div");
    row.className = "rootVariationRow";
    const ar = document.createElement("span");
    ar.className = "rootVariationArabic arabic";
    ar.dir = "rtl";
    ar.lang = "ar";
    ar.textContent = w.word;
    const gloss = document.createElement("span");
    gloss.className = "rootVariationGloss ltrBlock";
    gloss.dir = "ltr";
    gloss.lang = "en";
    gloss.textContent = ` (${pointedFormEnglishGloss(root, w)})`;
    row.appendChild(ar);
    row.appendChild(gloss);
    container.appendChild(row);
  });
}

function meaningVersionLabels(versions, labelKind) {
  if (versions.length < 2) return [];
  if (labelKind === "dataset") return versions.map((_, i) => `Version ${i + 1}`);
  return ["Brief", "Full meaning"];
}

/** @type {Map<any, number>} */
export const rootMeaningVersionIxById = new Map();

export function renderRootMeaningVersionButtons(rowEl, rootId, versions, labelKind, onAfterPick) {
  if (!rowEl) return;
  rowEl.innerHTML = "";
  if (versions.length < 2) {
    rowEl.style.display = "none";
    return;
  }
  rowEl.style.display = "flex";
  let ix = rootMeaningVersionIxById.get(rootId);
  if (ix == null) ix = 0;
  ix = clamp(ix, 0, versions.length - 1);
  rootMeaningVersionIxById.set(rootId, ix);
  const labels = meaningVersionLabels(versions, labelKind);
  labels.forEach((label, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "verBtn" + (i === ix ? " active" : "");
    b.textContent = label;
    b.addEventListener("click", () => {
      rootMeaningVersionIxById.set(rootId, i);
      onAfterPick();
    });
    rowEl.appendChild(b);
  });
}
