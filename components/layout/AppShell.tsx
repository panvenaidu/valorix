'use client';

import { useEffect, useState } from 'react';

/** Registers the service worker so Valorix can be installed and opened like an app. */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  }, []);
  return null;
}

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** A small "install the app" helper: one tap on Android and desktop Chrome, steps on iPhone. */
export function InstallApp({ className = '' }: { className?: string }) {
  const [promptEvent, setPromptEvent] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [tip, setTip] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as InstallEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (installed || (!promptEvent && !ios)) return null;

  return (
    <div className={className}>
      <button
        type="button"
        className="btn btn-ghost cursor-pointer"
        onClick={async () => {
          if (promptEvent) {
            await promptEvent.prompt();
            await promptEvent.userChoice.catch(() => undefined);
            setPromptEvent(null);
          } else setTip((open) => !open);
        }}
      >
        Get the app
      </button>
      {tip && (
        <p className="mt-3 max-w-xs text-sm leading-6 text-[#a3acb8]">
          In Safari, tap the Share button, then <strong className="text-white">Add to Home Screen</strong>. Valorix then opens full screen like any other app.
        </p>
      )}
    </div>
  );
}
