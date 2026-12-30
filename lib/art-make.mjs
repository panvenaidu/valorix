import sharp from 'sharp';
import { ART_ORIGIN } from './art-path.mjs';

/** Downloads one piece of game art. */
export async function loadArt(path) {
  const response = await fetch(ART_ORIGIN + path, { cache: 'no-store', signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error(`Art source returned HTTP ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

/** Makes a small WebP copy, never larger than the original. */
export function shrinkArt(original, path, width) {
  // The agent name patterns only show at 10 to 35% strength, so they can be packed harder.
  const pattern = path.endsWith('/background.png');
  const scene = /^(?:maps|bundles|gamemodes)\//.test(path);
  const settings = pattern ? { quality: 45, alphaQuality: 45 } : { quality: scene ? 72 : 80 };
  return sharp(original).resize({ width, withoutEnlargement: true }).webp({ ...settings, effort: 4 }).toBuffer();
}
