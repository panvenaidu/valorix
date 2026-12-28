'use client';

/** Google Analytics 4 measurement ID. Analytics stays off until it is set and the visitor says yes. */
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? '';

const KEY = 'valorix-consent-v1';
export const CONSENT_EVENT = 'valorix-consent';
export const CONSENT_OPEN_EVENT = 'valorix-consent-open';

export type Consent = 'granted' | 'denied';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function readConsent(): Consent | null {
  try {
    const value = window.localStorage.getItem(KEY);
    return value === 'granted' || value === 'denied' ? value : null;
  } catch {
    return null;
  }
}

/** Saves the visitor's choice. Saying no also switches off a tag that already loaded and clears its cookies. */
export function saveConsent(value: Consent) {
  try {
    window.localStorage.setItem(KEY, value);
  } catch {
    // private mode: the choice lasts for this visit only
  }
  if (value === 'denied' && GA_ID) {
    (window as unknown as Record<string, boolean>)[`ga-disable-${GA_ID}`] = true;
    window.gtag?.('consent', 'update', { analytics_storage: 'denied' });
    const host = window.location.hostname;
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.split('=')[0]?.trim();
      if (!name || !name.startsWith('_ga')) continue;
      for (const domain of ['', `; domain=${host}`, `; domain=.${host}`]) {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`;
      }
    }
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

/** Sends one interaction event to GA4. Does nothing when analytics is off or not allowed. */
export function track(name: string, params: Record<string, string | number | boolean | undefined> = {}) {
  if (typeof window === 'undefined' || !GA_ID || !window.gtag || readConsent() !== 'granted') return;
  window.gtag('event', name, params);
}
