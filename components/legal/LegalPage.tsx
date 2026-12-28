import type { ReactNode } from 'react';

export const LEGAL_UPDATED = 'December 28, 2026';
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? '';

/** Shared layout for the privacy policy and terms: readable width, clear headings, high contrast text. */
export function LegalPage({ eyebrow, title, intro, children }: { eyebrow: string; title: string; intro: string; children: ReactNode }) {
  return (
    <article className="mx-auto w-full max-w-3xl pb-10">
      <header className="rise border-b border-white/[0.07] pb-8">
        <span className="eyebrow">{eyebrow}</span>
        <h1 className="display mt-3 text-[clamp(48px,8vw,88px)] leading-[0.9] text-[#f3f1ec]">{title}</h1>
        <p className="mt-4 max-w-2xl leading-7 text-[#c7ced7]">{intro}</p>
        <p className="mt-3 text-sm text-[#8f98a5]">Last updated {LEGAL_UPDATED}</p>
      </header>
      <div className="legal-copy mt-8 space-y-8 text-[15px] leading-7 text-[#c7ced7]">{children}</div>
    </article>
  );
}

export function LegalSection({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-title` : undefined} className="scroll-mt-24 space-y-3">
      <h2 id={id ? `${id}-title` : undefined} className="display text-3xl text-[#f3f1ec]">{title}</h2>
      {children}
    </section>
  );
}

export function ContactLine() {
  return CONTACT_EMAIL ? (
    <p>
      Questions about this page or your data? Email{' '}
      <a className="font-semibold text-[#ff6b77] underline underline-offset-2" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
    </p>
  ) : (
    <p>You can see, change and delete your own data yourself from the Account page at any time.</p>
  );
}
