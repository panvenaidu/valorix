'use client';

import { useEffect, type CSSProperties } from 'react';

const button: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  minHeight: 48,
  padding: '0 24px',
  border: '1px solid CanvasText',
  borderRadius: 999,
  font: 'inherit',
  textDecoration: 'none',
  cursor: 'pointer',
};

/** Shown when the root layout itself fails, so it can't count on any of the site's styles. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <html lang="en" style={{ colorScheme: 'light dark' }}>
      <body
        style={{
          display: 'grid',
          placeItems: 'center',
          minHeight: '100svh',
          boxSizing: 'border-box',
          margin: 0,
          padding: 24,
          font: '17px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
          textAlign: 'center',
          color: 'CanvasText',
          background: 'Canvas',
        }}
      >
        <title>Something went wrong</title>
        <main>
          <h1 style={{ margin: 0, fontSize: 'clamp(34px, 6vw, 56px)', lineHeight: 1.07, letterSpacing: '-0.025em' }}>Something went wrong</h1>
          <p style={{ margin: '14px 0 0' }}>Valorix could not be loaded right now.</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 28 }}>
            <button type="button" onClick={() => reset()} style={{ ...button, color: 'Canvas', background: 'CanvasText' }}>
              Try again
            </button>
            {/* A full page load on purpose: the app itself just failed. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" style={{ ...button, color: 'CanvasText' }}>Go home</a>
          </div>
        </main>
      </body>
    </html>
  );
}
