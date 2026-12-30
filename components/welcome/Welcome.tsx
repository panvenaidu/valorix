import './welcome.css';

const KEY = 'valorix-welcome-v1';

// Runs while the page is still loading, so first-time visitors see the welcome page first and
// everyone else goes straight to the site with no flash. If storage is blocked it stays closed,
// because the visit can't be remembered. Leaving clears the glass, then closes the dialog.
const OPEN_ON_FIRST_VISIT = `(function(){var d=document.getElementById('welcome'),h=document.documentElement;if(!d||!d.showModal)return;try{if(localStorage.getItem('${KEY}'))return}catch(e){return}function seen(){try{localStorage.setItem('${KEY}','1')}catch(e){}}function leave(e){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;e.preventDefault();if(h.dataset.welcome)return;seen();h.dataset.welcome='leaving';setTimeout(function(){d.close();delete h.dataset.welcome},760)}d.addEventListener('submit',leave);d.addEventListener('cancel',leave);d.addEventListener('close',seen);d.showModal();d.scrollTop=0})()`;

const WORD = [...'VALORIX'];
const PENDING = ['Riot production API key', 'Riot Sign On (RSO)'];

/** Full-screen page shown once, the first time someone opens the home page. The real page waits behind the glass. */
export function Welcome() {
  return (
    <>
      <dialog id="welcome" aria-labelledby="welcome-title" suppressHydrationWarning>
        <div className="wl-glass" aria-hidden="true"><i /><i /></div>
        <div className="wl-body" tabIndex={-1} autoFocus>
          <div className="my-auto flex w-full max-w-[560px] flex-col items-center py-6">
            <h2 id="welcome-title" className="wl-word wordmark" aria-label="Valorix">
              {WORD.map((letter, i) => (
                <span key={i} aria-hidden="true" style={{ ['--i' as string]: i }}>{letter}</span>
              ))}
            </h2>
            <p className="wl-in t-lead mt-4 max-w-[22em]" style={{ ['--i' as string]: 1 }}>Your VALORANT companion. Here&apos;s where things stand.</p>
            <ul className="wl-in wl-list" style={{ ['--i' as string]: 2 }}>
              {PENDING.map((name) => (
                <li key={name}>
                  {name}
                  <span className="wl-pending"><i aria-hidden="true" />Pending</span>
                </li>
              ))}
            </ul>
            <p className="wl-in t-body mt-5 max-w-[27em]" style={{ ['--i' as string]: 3 }}>
              Once Riot approves, you&apos;ll log in directly with your official Riot account. Easy to use.
            </p>
            <form method="dialog" className="wl-in mt-8" style={{ ['--i' as string]: 4 }}>
              <button type="submit" className="btn btn-primary">Check out what we&apos;ve built so far</button>
            </form>
          </div>
          <p className="t-fine pb-2">Valorix isn&apos;t endorsed by Riot Games.</p>
        </div>
      </dialog>
      <script dangerouslySetInnerHTML={{ __html: OPEN_ON_FIRST_VISIT }} />
    </>
  );
}
