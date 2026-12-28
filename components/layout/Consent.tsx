'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CONSENT_EVENT, CONSENT_OPEN_EVENT, GA_ID, type Consent, readConsent, saveConsent } from '@/lib/analytics';

let loaded = false;

function loadAnalytics() {
  if (loaded || !GA_ID) return;
  loaded = true;
  (window as unknown as Record<string, boolean>)[`ga-disable-${GA_ID}`] = false;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params -- gtag expects the arguments object
    window.dataLayer!.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', GA_ID);
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.appendChild(script);
}

/** Asks once before any analytics cookie is set, and loads GA4 only after a yes. */
export function ConsentBanner() {
  const [consent, setConsent] = useState<Consent | null | 'unknown'>('unknown');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!GA_ID) return;
    const sync = () => {
      const value = readConsent();
      setConsent(value);
      if (value === 'granted') loadAnalytics();
    };
    const reopen = () => setOpen(true);
    sync();
    window.addEventListener(CONSENT_EVENT, sync);
    window.addEventListener(CONSENT_OPEN_EVENT, reopen);
    return () => {
      window.removeEventListener(CONSENT_EVENT, sync);
      window.removeEventListener(CONSENT_OPEN_EVENT, reopen);
    };
  }, []);

  if (!GA_ID || consent === 'unknown' || (consent !== null && !open)) return null;

  const choose = (value: Consent) => {
    saveConsent(value);
    setOpen(false);
  };

  return (
    <section
      aria-label="Cookie choice"
      className="fixed inset-x-3 bottom-3 z-[90] mx-auto max-w-xl border border-white/15 bg-[#0d1118] p-5 shadow-[0_20px_60px_rgba(0,0,0,0.6)] sm:bottom-5"
    >
      <p className="text-sm leading-6 text-[#d5dae0]">
        Can we use Google Analytics cookies to see which pages people use? It helps us improve Valorix. Sign-in and saving your stuff work either way.{' '}
        <Link href="/privacy#cookies" className="font-semibold text-[#ff6b77] underline underline-offset-2">Cookie details</Link>
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" className="btn btn-primary cursor-pointer" onClick={() => choose('granted')}>
          Allow analytics
        </button>
        <button type="button" className="btn btn-ghost cursor-pointer" onClick={() => choose('denied')}>
          No thanks
        </button>
      </div>
    </section>
  );
}

/** Footer link that reopens the cookie choice. Hidden while analytics is off. */
export function CookieSettingsButton() {
  if (!GA_ID) return null;
  return (
    <button type="button" className="cursor-pointer" onClick={() => window.dispatchEvent(new Event(CONSENT_OPEN_EVENT))}>
      Cookie settings
    </button>
  );
}
