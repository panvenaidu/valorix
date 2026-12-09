type GlyphName =
  | 'dashboard'
  | 'profile'
  | 'matches'
  | 'analytics'
  | 'insights'
  | 'progress'
  | 'settings'
  | 'home'
  | 'performance'
  | 'agent'
  | 'weapon'
  | 'map'
  | 'catalog';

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

  home: (
    <>
      <path d="m2 7 6-4.5L14 7v6.5a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5V7Z" />
      <path d="M6.25 14v-4.5h3.5V14" />
    </>
  ),

  performance: (
    <>
      <path d="M2.5 13.5h11" />
      <path d="M4 11 6.5 8.5l2 1.75L13 5.5" />
      <path d="M10.5 5.5H13v2.5" />
    </>
  ),

  agent: (
    <>
      <circle cx="8" cy="5.25" r="2.5" />
      <path d="M3 13.75a5 5 0 0 1 10 0" />
    </>
  ),

  weapon: (
    <>
      <path d="M2 5.5h8.5l2-2h1.5v3l-2 2H8.5l-1.25 1.25H5v2.5H3.5v-3L2 7.75V5.5Z" />
      <path d="M9 8.5v3l1.5 1.5" />
    </>
  ),

  map: (
    <>
      <path d="m2 3.5 4-1 4 1 4-1v10l-4 1-4-1-4 1v-10Z" />
      <path d="M6 2.5v10M10 3.5v10" />
    </>
  ),

  catalog: (
    <>
      <path d="M3 2.5h7l3 3v8a.5.5 0 0 1-.5.5h-9a.5.5 0 0 1-.5-.5v-10a.5.5 0 0 1 .5-.5Z" />
      <path d="M10 2.5v3h3M5 8h6M5 10.5h6" />
    </>
  ),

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
