import { loadArt, shrinkArt } from '@/lib/art-make.mjs';
import { ART_ORIGIN, ART_PATH, ART_WIDTHS } from '@/lib/art-path.mjs';

export const runtime = 'nodejs';
export const maxDuration = 20;

/**
 * Small copies of game art. The common ones are made at build time and served as plain files from
 * /public/art, so this only runs for art the build has not seen, such as a new agent or an older bundle.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ width: string; path: string[] }> }) {
  const { width, path } = await params;
  const file = path.join('/');
  const source = file.replace(/\.webp$/, '');
  if (!ART_WIDTHS.includes(Number(width)) || source === file || !ART_PATH.test(source)) {
    return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'public, max-age=300, s-maxage=86400' } });
  }
  try {
    const body = await shrinkArt(await loadArt(source), source, Number(width));
    return new Response(new Uint8Array(body), {
      headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=2592000, s-maxage=31536000, stale-while-revalidate=86400' },
    });
  } catch {
    // Show the full-size original rather than nothing, and try again in a few minutes.
    return new Response(null, { status: 307, headers: { Location: ART_ORIGIN + source, 'Cache-Control': 'public, max-age=0, s-maxage=300' } });
  }
}
