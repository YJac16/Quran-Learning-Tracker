import {
  ROOT_DATA_URL,
  ALLAH_DATA_URL,
  ALLAH_DUAS_DATA_URL,
  ROOT_WORDS_FALLBACK
} from "./constants.js";

export let rootWords = null;
export let rootWordById = null;
export let allahNames = null;

export async function loadRootWords() {
  const res = await fetch(ROOT_DATA_URL, { cache: "force-cache" });
  if (!res.ok) throw new Error("Failed to load root words dataset");
  const json = await res.json();
  rootWords = Array.isArray(json) ? json : [];
  rootWordById = new Map(rootWords.map((x) => [x.id, x]));
}

export function useRootFallback() {
  rootWords = ROOT_WORDS_FALLBACK.map((x) => ({ ...x, occurences: [] }));
  rootWordById = new Map(rootWords.map((x) => [x.id, x]));
}

export async function loadAllahNames() {
  const res = await fetch(ALLAH_DATA_URL, { cache: "force-cache" });
  if (!res.ok) throw new Error("Failed to load Allah names dataset");
  const json = await res.json();
  const data = Array.isArray(json?.data) ? json.data : [];
  const duaByN = new Map();
  try {
    const dr = await fetch(ALLAH_DUAS_DATA_URL, { cache: "force-cache" });
    if (dr.ok) {
      const dj = await dr.json();
      const drows = Array.isArray(dj?.data) ? dj.data : [];
      drows.forEach((r) => {
        if (r && r.number != null) {
          duaByN.set(r.number, {
            duaAr: String(r.duaAr || "").trim(),
            duaEn: String(r.duaEn || "").trim()
          });
        }
      });
    }
  } catch (_) {
    /* optional */
  }
  allahNames = data.map((x) => {
    const d = duaByN.get(x.number) || {};
    let meaning = x.en?.meaning || "";
    if (meaning === "The Inhertior") meaning = "The Inheritor";
    return {
      n: x.number,
      arabic: x.name,
      latin: x.transliteration,
      meaning,
      desc: x.en?.desc || "",
      found: x.found || "",
      duaAr: d.duaAr || "",
      duaEn: d.duaEn || ""
    };
  });
}
