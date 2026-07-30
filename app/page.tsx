'use client';

import Link from 'next/link';
import { SITE_NAME } from '@/lib/constants';
import { useEntranceAnimation } from '@/hooks/useEntranceAnimation';

/**
 * Valorix — Landing Page
 *
 * Minimal hero page that validates the design system is working.
 * This is NOT the final landing page — it's a visual proof-of-concept.
 */
export default function HomePage() {
  const titleRef = useEntranceAnimation<HTMLSpanElement>({
    variant: 'fade',
    duration: 1200,
    delay: 150,
  });

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6">
      {/* Ambient glow effect */}
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
        aria-hidden="true"
      >
        <div className="bg-brand/5 h-[500px] w-[500px] rounded-full blur-[120px]" />
      </div>

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center gap-6 text-center">
        {/* Logo wordmark */}
        <h1 className="text-5xl font-extrabold tracking-tight sm:text-6xl md:text-7xl">
          <span
            ref={titleRef}
            className="from-brand-light via-brand to-brand-dark bg-gradient-to-r bg-clip-text text-transparent"
          >
            {SITE_NAME}
          </span>
        </h1>

        {/* Tagline */}
        <p className="text-text-secondary max-w-md text-lg leading-relaxed sm:text-xl">
          Your premium <span className="text-text-primary font-semibold">VALORANT</span> companion —
          beautiful, fast, and reliable.
        </p>

        {/* Divider */}
        <div className="via-border-hover h-px w-16 bg-gradient-to-r from-transparent to-transparent" />

        {/* Status badge */}
        <div className="border-border bg-surface inline-flex items-center gap-2 rounded-full border px-4 py-2">
          <span className="relative flex h-2 w-2">
            <span className="bg-brand absolute inline-flex h-full w-full animate-ping rounded-full opacity-75" />
            <span className="bg-brand relative inline-flex h-2 w-2 rounded-full" />
          </span>
          <span className="text-text-secondary text-sm font-medium">
            Building something extraordinary
          </span>
        </div>

        {/* Vision Link */}
        <Link
          href="/vision"
          className="border-border bg-surface/50 text-text-secondary hover:bg-surface hover:text-text-primary hover:border-border-hover mt-6 rounded-full border px-6 py-2.5 text-sm font-medium backdrop-blur-sm transition-all"
        >
          See what we&apos;re building &rarr;
        </Link>
      </div>

      {/* Footer tagline */}
      <p className="text-text-tertiary absolute bottom-8 text-xs">
        Crafted with precision. Designed for players.
      </p>
    </main>
  );
}
