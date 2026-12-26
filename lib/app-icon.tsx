import { ImageResponse } from 'next/og';

/** Draws the Valorix app icon: a bold white V on red, centered so it also works as a maskable icon. */
export function appIcon(size: number) {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(150deg, #ff5a67 0%, #ff4655 45%, #c92536 100%)' }}>
        <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 100 100">
          <path d="M8 14 H34 L50 62 L66 14 H92 L62 90 H38 Z" fill="#ffffff" />
        </svg>
      </div>
    ),
    { width: size, height: size },
  );
}
