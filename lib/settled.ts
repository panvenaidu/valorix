let settled: Promise<void> | null = null;

/** Resolves once the page's own pictures and code are in, so decoration never holds up what people came for. */
export function whenSettled(): Promise<void> {
  settled ??= new Promise((resolve) => {
    const done = () => {
      if ('requestIdleCallback' in window) window.requestIdleCallback(() => resolve(), { timeout: 1500 });
      else setTimeout(resolve, 200);
    };
    if (document.readyState === 'complete') done();
    else window.addEventListener('load', done, { once: true });
  });
  return settled;
}
