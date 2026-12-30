const KEY = 'valorix-welcome-v1';

// Runs while the page is still loading, so first-time visitors see the welcome page first and
// everyone else goes straight to the site with no flash. If storage is blocked it stays closed,
// because the visit can't be remembered.
const OPEN_ON_FIRST_VISIT = `(function(){var d=document.getElementById('welcome');if(!d||!d.showModal)return;try{if(localStorage.getItem('${KEY}'))return}catch(e){return}d.addEventListener('close',function(){try{localStorage.setItem('${KEY}','1')}catch(e){}});d.showModal();d.scrollTop=0})()`;

const PENDING = ['Riot production API key', 'Riot Sign On (RSO)'];

/** Full-screen page shown once, the first time someone opens the home page. */
export function Welcome() {
  return (
    <>
      <dialog
        id="welcome"
        aria-labelledby="welcome-title"
        className="m-0 h-dvh max-h-none w-full max-w-none overflow-x-hidden overflow-y-auto border-0 bg-[#090d12] p-0 text-[#f3f1ec]"
        suppressHydrationWarning
      >
        <div className="relative isolate flex min-h-full flex-col items-center overflow-hidden px-5 py-8 text-center sm:py-12">
          <div className="grid-bg absolute inset-0 -z-10 opacity-70 [mask-image:radial-gradient(70%_60%_at_50%_40%,#000,transparent)]" aria-hidden="true" />
          <div className="absolute top-[-200px] left-1/2 -z-10 size-[560px] -translate-x-1/2 rounded-full bg-[#ff4655]/20 blur-[140px]" aria-hidden="true" />

          <div className="my-auto flex w-full max-w-xl flex-col items-center">
            <h2 id="welcome-title" className="display text-[clamp(76px,21vw,190px)] tracking-[0.03em]">
              Valorix
            </h2>

            <div className="mt-8 w-full border border-white/10 bg-[#0d1118]/85 text-left">
              <p className="border-b border-white/10 px-5 py-3 text-[12px] font-bold tracking-[0.2em] text-[#a9b1bd] uppercase">Status</p>
              <ul>
                {PENDING.map((name) => (
                  <li key={name} className="flex items-center justify-between gap-4 px-5 py-3.5 text-[15px] font-semibold not-first:border-t not-first:border-white/[0.07]">
                    {name}
                    <span className="inline-flex shrink-0 items-center gap-2 border border-[#f6b545]/35 bg-[#f6b545]/10 px-2.5 py-1 text-[12px] text-[#f6d28a]">
                      <span className="size-1.5 rounded-full bg-[#f6b545]" aria-hidden="true" />
                      Pending
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <p className="mt-5 max-w-md text-[15px] leading-7 text-[#a9b1bd]">
              (Once Riot approves, you&apos;ll log in directly with your official Riot account. Easy to use.)
            </p>
          </div>

          <form method="dialog" className="mt-8 w-full max-w-xl">
            <button type="submit" autoFocus className="btn btn-primary w-full cursor-pointer text-balance max-sm:gap-2! max-sm:px-3! max-sm:tracking-[0.05em]! sm:w-auto">
              Check out what we&apos;ve built so far
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M4 12h15m-6-6 6 6-6 6" />
              </svg>
            </button>
          </form>
          <p className="mt-5 text-xs leading-5 text-[#8b94a1]">Valorix isn&apos;t endorsed by Riot Games.</p>
        </div>
      </dialog>
      <script dangerouslySetInnerHTML={{ __html: OPEN_ON_FIRST_VISIT }} />
    </>
  );
}
