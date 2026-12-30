import type { Metadata } from 'next';
import { StatusScreen } from '@/components/ui/StatusScreen';

export const metadata: Metadata = { title: 'Offline', robots: { index: false } };

/* The stylesheet may not be saved on this device, so the basics travel inside the page. Real styles win when they load. */
const FALLBACK = `
:where(#offline) { min-height: 100svh; padding: 24px; display: grid; align-content: center; text-align: center; }
:where(#offline h1) { font-size: clamp(34px, 6vw, 56px); font-weight: 700; line-height: 1.07; }
:where(#offline section p) { margin-top: 14px; font-size: 17px; line-height: 1.5; }
`;

export default function OfflinePage() {
  return (
    <main id="offline">
      <style dangerouslySetInnerHTML={{ __html: FALLBACK }} />
      <p className="wordmark text-2xl">Valorix</p>
      <StatusScreen title="You're offline" text="Check your connection, then pull down or reopen the app." />
    </main>
  );
}
