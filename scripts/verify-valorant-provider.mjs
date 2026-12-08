/**
 * Live smoke check for the upstream paths recorded in docs/valorant-api-plan.md.
 * Run with: NODE_USE_ENV_PROXY=1 node scripts/verify-valorant-provider.mjs
 * Counts intentionally are not pinned because upstream game data changes.
 */

const origin = "https://valorant-api.com";
const { VALORANT_ENDPOINTS } = await import("../lib/valorant-catalog.ts");
const collections = [
  "agents",
  "buddies",
  "buddies/levels",
  "bundles",
  "ceremonies",
  "competitivetiers",
  "contenteditions",
  "contenttiers",
  "contracts",
  "currencies",
  "events",
  "flex",
  "gamemodes",
  "gamemodes/equippables",
  "gear",
  "levelborders",
  "maps",
  "missions",
  "objectives",
  "playercards",
  "playertitles",
  "seasons",
  "seasons/competitive",
  "sprays",
  "sprays/levels",
  "themes",
  "weapons",
  "weapons/skins",
  "weapons/skinchromas",
  "weapons/skinlevels",
].map((path) => `/v1/${path}`);

const registryPaths = new Set(
  VALORANT_ENDPOINTS.filter(({ dataShape }) => dataShape === "collection").map(({ path }) => path),
);
const liveInventoryPaths = new Set(collections);
const missingFromRegistry = [...liveInventoryPaths].filter((path) => !registryPaths.has(path));
const missingFromSmoke = [...registryPaths].filter((path) => !liveInventoryPaths.has(path));
if (missingFromRegistry.length || missingFromSmoke.length) {
  throw new Error(
    `Registry/inventory mismatch: missing from registry=[${missingFromRegistry.join(", ")}]; ` +
      `missing from smoke inventory=[${missingFromSmoke.join(", ")}]`,
  );
}

async function get(path) {
  const response = await fetch(`${origin}${path}`, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(20_000),
  });
  let body;
  try {
    body = await response.json();
  } catch {
    throw new Error(`${path}: HTTP ${response.status}, response was not JSON`);
  }
  if (!response.ok || body?.status !== response.status) {
    throw new Error(`${path}: HTTP ${response.status}, API status ${body?.status ?? "missing"}`);
  }
  if (!("data" in body)) throw new Error(`${path}: response has no data field`);
  return body.data;
}

let checked = 0;
for (const path of collections) {
  const data = await get(path);
  if (!Array.isArray(data)) throw new Error(`${path}: expected a collection`);
  if (data.length === 0) throw new Error(`${path}: collection was empty`);
  const first = data[0];
  if (!first || typeof first.uuid !== "string" || !first.uuid) {
    throw new Error(`${path}: first record has no UUID`);
  }
  const detail = await get(`${path}/${encodeURIComponent(first.uuid)}`);
  if (detail?.uuid !== first.uuid) {
    throw new Error(`${path}/${first.uuid}: detail UUID did not match the collection record`);
  }
  checked += 1;
  console.log(`OK ${path}: ${data.length} records; first UUID detail matched`);
}

const version = await get("/v1/version");
if (!version || typeof version !== "object" || Array.isArray(version)) {
  throw new Error("/v1/version: expected a singleton object");
}
for (const field of ["version", "buildVersion", "branch"]) {
  if (!(field in version)) throw new Error(`/v1/version: missing ${field}`);
}
console.log(`OK /v1/version: ${version.version} (${version.branch})`);

const localized = await get("/v1/agents?language=de-DE");
const allLanguages = await get("/v1/agents?language=all");
if (!Array.isArray(localized) || typeof localized[0]?.displayName !== "string") {
  throw new Error("/v1/agents?language=de-DE: expected localized string fields");
}
if (!Array.isArray(allLanguages) || typeof allLanguages[0]?.displayName !== "object") {
  throw new Error("/v1/agents?language=all: expected locale maps");
}
const playable = await get("/v1/agents?isPlayableCharacter=true");
const nonPlayable = await get("/v1/agents?isPlayableCharacter=false");
if (!Array.isArray(playable) || !Array.isArray(nonPlayable) || playable.length === nonPlayable.length) {
  throw new Error("agent playable filter did not produce distinct result sets");
}
checked += 4;
console.log(`OK locale and filter options: localized=${localized.length}, all=${allLanguages.length}, playable=${playable.length}, nonplayable=${nonPlayable.length}`);

console.log(`PASS: ${checked} endpoint and option checks; ${collections.length} collection paths match registry`);
