import { ART_ORIGIN, ART_PATH, ART_WIDTHS } from './art-path.mjs';

type Width = 160 | 240 | 320 | 480 | 640 | 800 | 960 | 1280 | 1920;

/** Address of a small copy of a game picture. Anything from another host is returned as it is. */
export function art(src: string, width: Width): string {
  if (!src.startsWith(ART_ORIGIN)) return src;
  const path = src.slice(ART_ORIGIN.length);
  return ART_PATH.test(path) && ART_WIDTHS.includes(width) ? `/art/${width}/${path}.webp` : src;
}

/** Props for an <img> that lets the browser take the copy that fits the screen. */
export function artSet(src: string, widths: [Width, ...Width[]], sizes: string): { src: string; srcSet?: string; sizes?: string } {
  const middle = art(src, widths[Math.floor(widths.length / 2)] ?? widths[0]);
  if (middle === src) return { src };
  // sizes and srcSet come first: Safari can fetch src before it has read the others.
  return { sizes, srcSet: widths.map((width) => `${art(src, width)} ${width}w`).join(', '), src: middle };
}

/** Sizes used on more than one page, kept here so the build script prepares the same ones. */
export const ICON_WIDTHS: [Width, ...Width[]] = [160, 240, 320, 480];
export const PORTRAIT_WIDTHS: [Width, ...Width[]] = [320, 480, 640, 960, 1280, 1920];
export const SCENE_WIDTHS: [Width, ...Width[]] = [480, 640, 800, 1280, 1920];
