import './welcome.css';

const KEY = 'valorix-welcome-v1';

// Runs while the page is still loading, so first-time visitors see the welcome page first and
// everyone else goes straight to the site with no flash. If storage is blocked it stays closed,
// because the visit can't be remembered. Leaving plays the split, then closes the dialog.
const OPEN_ON_FIRST_VISIT = `(function(){var d=document.getElementById('welcome'),h=document.documentElement;if(!d||!d.showModal)return;try{if(localStorage.getItem('${KEY}'))return}catch(e){return}function seen(){try{localStorage.setItem('${KEY}','1')}catch(e){}}function leave(e){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;e.preventDefault();if(h.dataset.welcome)return;seen();h.dataset.welcome='leaving';setTimeout(function(){h.dataset.arrive=''},260);setTimeout(function(){d.close()},820);setTimeout(function(){delete h.dataset.welcome;delete h.dataset.arrive},2200)}d.addEventListener('submit',leave);d.addEventListener('cancel',leave);d.addEventListener('close',seen);d.showModal();d.scrollTop=0})()`;

const WORD = [...'VALORIX'];
const PENDING = ['Riot production API key', 'Riot Sign On (RSO)'];
// left %, size px, seconds per rise, start offset, sideways drift px
const EMBERS = [
  [6, 3, 9, 1, 40], [14, 2, 12, 7, -30], [21, 4, 8, 4, 24], [29, 2, 11, 9, 50], [37, 3, 10, 2, -44], [45, 2, 13, 6, 30], [52, 3, 9, 5, -20],
  [60, 2, 11, 1, 46], [67, 4, 8, 7, -36], [74, 2, 12, 3, 28], [81, 3, 10, 8, -50], [88, 2, 9, 4, 22], [94, 3, 12, 10, -28],
] as const;

type Vars = React.CSSProperties & Record<`--${string}`, string | number>;

/** A coloured copy of the name for the glitch. The letters are drawn by CSS, so they are never read out. */
function Ghost({ className }: { className: string }) {
  return (
    <span className={`wl-ghost ${className}`} aria-hidden="true">
      {WORD.map((letter, i) => <i key={i} data-l={letter} />)}
    </span>
  );
}

/** Full-screen page shown once, the first time someone opens the home page. */
export function Welcome() {
  return (
    <>
      <dialog
        id="welcome"
        aria-labelledby="welcome-title"
        className="m-0 h-dvh max-h-none w-full max-w-none overflow-x-hidden overflow-y-auto overscroll-contain border-0 bg-transparent p-0 text-[#f3f1ec]"
        suppressHydrationWarning
      >
        {/* The dark backdrop is two halves that slide apart on the way out. */}
        <div className="wl-half wl-half-a" aria-hidden="true"><i /></div>
        <div className="wl-half wl-half-b" aria-hidden="true"><i /></div>
        <div className="wl-scene" aria-hidden="true">
          <div className="wl-glow" />
          <div className="wl-floor"><i /></div>
          {EMBERS.map(([left, size, time, offset, drift]) => (
            <i key={left} className="wl-ember" style={{ left: `${left}%`, width: size, height: size, '--t': `${time}s`, '--d': `${-offset}s`, '--x': `${drift}px` } as Vars} />
          ))}
        </div>

        <div className="wl-body relative flex min-h-full flex-col items-center overflow-hidden px-5 py-8 text-center sm:py-12">
          <div className="my-auto flex w-full max-w-xl flex-col items-center">
            <div className="wl-title relative">
              <span className="wl-ring" aria-hidden="true" />
              <h2 id="welcome-title" className="wl-word display text-[clamp(76px,21vw,190px)]" aria-label="Valorix">
                {WORD.map((letter, i) => (
                  <span key={i} className="wl-cell" aria-hidden="true">
                    <span className="wl-letter" style={{ '--i': i, '--from': i % 2 ? '-112%' : '112%' } as Vars}>{letter}</span>
                  </span>
                ))}
              </h2>
              <Ghost className="wl-ghost-red display text-[clamp(76px,21vw,190px)]" />
              <Ghost className="wl-ghost-ice display text-[clamp(76px,21vw,190px)]" />
              <span className="wl-rule" aria-hidden="true" />
            </div>

            <div className="wl-panel relative mt-8 w-full overflow-hidden border border-white/10 bg-[#0d1118]/85 text-left">
              <span className="wl-scan" aria-hidden="true" />
              <p className="border-b border-white/10 px-5 py-3 text-[12px] font-bold tracking-[0.2em] text-[#a9b1bd] uppercase">Status</p>
              <ul>
                {PENDING.map((name, i) => (
                  <li key={name} className="wl-row flex items-center justify-between gap-4 px-5 py-3.5 text-[15px] font-semibold not-first:border-t not-first:border-white/[0.07]" style={{ '--i': i } as Vars}>
                    {name}
                    <span className="wl-badge inline-flex shrink-0 items-center gap-2 border border-[#f6b545]/35 bg-[#f6b545]/10 px-2.5 py-1 text-[12px] text-[#f6d28a]">
                      <span className="wl-dot relative size-1.5 rounded-full bg-[#f6b545]" aria-hidden="true" />
                      Pending
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <p className="wl-note mt-5 max-w-md text-[15px] leading-7 text-[#a9b1bd]">
              (Once Riot approves, you&apos;ll log in directly with your official Riot account. Easy to use.)
            </p>
          </div>

          <form method="dialog" className="wl-go mt-8 w-full max-w-xl">
            <button type="submit" autoFocus className="btn btn-primary relative w-full cursor-pointer text-balance max-sm:gap-2! max-sm:px-3! max-sm:tracking-[0.05em]! sm:w-auto">
              Check out what we&apos;ve built so far
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M4 12h15m-6-6 6 6-6 6" />
              </svg>
              <span className="wl-sheen" aria-hidden="true" />
            </button>
          </form>
          <p className="wl-note mt-5 text-xs leading-5 text-[#8b94a1]">Valorix isn&apos;t endorsed by Riot Games.</p>
        </div>

        <div className="wl-slashes" aria-hidden="true"><i /><i /><i /></div>
      </dialog>
      <script dangerouslySetInnerHTML={{ __html: OPEN_ON_FIRST_VISIT }} />
    </>
  );
}
