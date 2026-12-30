/**
 * Runs before `next build`: saves small WebP copies of the art most pages show into public/art.
 * Copies are kept in .next/cache between builds. If the art source is down the build goes on, and
 * the /art route makes what is missing.
 */
import { copyFile, mkdir, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { loadArt, shrinkArt } from '../lib/art-make.mjs';
import { ART_ORIGIN, ART_PATH } from '../lib/art-path.mjs';
import { showcase, showcasePath } from '../lib/showcase.mjs';

const CACHE = '.next/cache/valorix-art-v3';
const MONTH = 30 * 86_400_000;
const DEADLINE = Date.now() + 150_000;
const ICON = [160, 240, 320, 480];
const PORTRAIT = [320, 480, 640, 960, 1280, 1920];
const SCENE = [480, 640, 800, 1280, 1920];

async function list(path) {
  try {
    const response = await fetch(`https://valorant-api.com/v1/${path}`, { signal: AbortSignal.timeout(20_000) });
    return response.ok ? ((await response.json()).data ?? []) : [];
  } catch {
    return [];
  }
}

const jobs = new Map();
function want(url, widths) {
  if (!url?.startsWith(ART_ORIGIN)) return;
  const path = url.slice(ART_ORIGIN.length);
  if (ART_PATH.test(path)) jobs.set(path, [...new Set([...(jobs.get(path) ?? []), ...widths])]);
}

const [agents, maps, modes, contracts, bundles, weapons, ranks] = await Promise.all([
  list('agents?isPlayableCharacter=true'), list('maps'), list('gamemodes'), list('contracts'), list('bundles'), list('weapons'), list('competitivetiers'),
]);
for (const agent of agents) {
  want(agent.fullPortraitV2 || agent.fullPortrait || agent.bustPortrait, PORTRAIT);
  want(agent.displayIcon, ICON);
  want(agent.background, [160, 320, 640]);
}
for (const map of maps) {
  if (map.tacticalDescription) {
    want(map.splash, SCENE);
    want(map.listViewIconTall, [480, 960]);
  } else want(map.listViewIcon || map.splash, [320, 480]);
}
for (const mode of modes) want(mode.listViewIconTall, [480, 640, 960]);
for (const contract of contracts) want(contract.displayIcon, [160]);
for (const bundle of bundles.slice(0, 36)) want(bundle.displayIcon, [480, 640, 800, 1280]);
for (const weapon of weapons) {
  want(weapon.displayIcon, [320, 640]);
  const standard = weapon.skins?.find((skin) => /^standard /i.test(skin.displayName)) ?? weapon.skins?.find((skin) => skin.uuid === weapon.defaultSkinUuid);
  want(standard?.chromas?.find((chroma) => chroma.fullRender)?.fullRender, [640]);
}
for (const rank of ranks.at(-1)?.tiers ?? []) want(rank.largeIcon, ICON);
// About 400 small ones, so they go last: if time runs out, these are the ones made on demand.
for (const skins of showcase(weapons).values()) for (const skin of skins) want(ART_ORIGIN + showcasePath(skin.id), [640]);

const fresh = (file) => stat(file).then((info) => Date.now() - info.mtimeMs < MONTH, () => false);
const queue = [...jobs];
let made = 0;
let kept = 0;
let missed = 0;

async function worker() {
  for (let job = queue.shift(); job; job = queue.shift()) {
    const [path, widths] = job;
    let original = null;
    for (const width of widths) {
      const name = `${width}/${path}.webp`;
      const saved = join(CACHE, name);
      const target = join('public/art', name);
      try {
        if (await fresh(saved)) kept += 1;
        else {
          if (Date.now() > DEADLINE) throw new Error('out of time');
          original ??= await loadArt(path);
          await mkdir(dirname(saved), { recursive: true });
          await writeFile(saved, await shrinkArt(original, path, width));
          made += 1;
        }
        await mkdir(dirname(target), { recursive: true });
        await copyFile(saved, target);
      } catch {
        missed += 1;
      }
    }
  }
}
await Promise.all(Array.from({ length: 8 }, worker));
console.log(`Game art: ${made} made, ${kept} kept from the last build, ${missed} left for the site to make on demand.`);
