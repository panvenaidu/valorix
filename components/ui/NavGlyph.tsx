import type { PreviewNavItem } from '@/lib/preview-data';

type GlyphName = PreviewNavItem['glyph'];

interface NavGlyphProps {
  name: GlyphName;
  className?: string;
}

export function NavGlyph({ name, className }: NavGlyphProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {GLYPH_PATHS[name]}
    </svg>
  );
}

const GLYPH_PATHS: Record<GlyphName, React.ReactNode> = {

  dashboard: (
    <>
      <rect x="2" y="2" width="5" height="5" rx="1" />
      <rect x="9" y="2" width="5" height="5" rx="1" />
      <rect x="2" y="9" width="5" height="5" rx="1" />
      <rect x="9" y="9" width="5" height="5" rx="1" />
    </>
  ),

  profile: (
    <>
      <circle cx="8" cy="5.5" r="2.5" />
      <path d="M3 13.5a5 5 0 0 1 10 0" />
    </>
  ),

  matches: (
    <>
      <path d="M2.5 4h11M2.5 8h11M2.5 12h7" />
    </>
  ),

  analytics: (
    <>
      <path d="M2.5 13.5h11" />
      <path d="M5 13.5V8M8 13.5V4.5M11 13.5V10" />
    </>
  ),

  insights: (
    <>
      <path d="M8 2v3M8 11v3M2 8h3M11 8h3" />
      <circle cx="8" cy="8" r="2" />
    </>
  ),

  progress: (
    <>
      <path d="M2.5 11.5 6 8l2.5 2.5L13.5 5" />
      <path d="M10.5 5h3v3" />
    </>
  ),

  settings: (
    <>
      <circle cx="8" cy="8" r="2.25" />
      <path d="M8 1.5v1.75M8 12.75v1.75M14.5 8h-1.75M3.25 8H1.5M12.6 3.4l-1.25 1.25M4.65 11.35 3.4 12.6M12.6 12.6l-1.25-1.25M4.65 4.65 3.4 3.4" />
    </>
  ),
};
