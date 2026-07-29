import { readdirSync, readFileSync, writeFileSync, existsSync } from "fs";
import { join } from "path";

const dist = "dist";
const swPath = join(dist, "sw.js");
if (!existsSync(swPath)) {
  console.error("inject-sw-assets: dist/sw.js missing — run vite build first");
  process.exit(1);
}

const assetsDir = join(dist, "assets");
const assetFiles = existsSync(assetsDir)
  ? readdirSync(assetsDir).map((f) => `/assets/${f}`)
  : [];

const extra = [
  "/",
  "/index.html",
  "/manifest.json",
  "/sw.js",
  "/icons/icon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/data/quranRootsDetailed.json",
  "/data/allah99.json",
  "/data/allah99Duas.json",
  ...assetFiles
];

const unique = [...new Set(extra)];
let sw = readFileSync(swPath, "utf8");

if (!sw.includes("/*__PRECACHE__*/")) {
  // Fallback: replace CORE_ASSETS array wholesale
  sw = sw.replace(
    /const CORE_ASSETS = \[[\s\S]*?\];/,
    `const CORE_ASSETS = ${JSON.stringify(unique, null, 2)};`
  );
} else {
  sw = sw.replace("/*__PRECACHE__*/", JSON.stringify(unique));
}

// Bump cache version so clients pick up new shell
sw = sw.replace(/quran-tracker-cache-v\d+/, `quran-tracker-cache-v6`);

writeFileSync(swPath, sw);
console.log(`inject-sw-assets: precached ${unique.length} URLs`);
