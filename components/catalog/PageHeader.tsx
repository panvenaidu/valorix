import Link from 'next/link';
import type { ReactNode } from 'react';

export function PageHeader({
  eyebrow,
  title,
  text,
  crumbs,
  aside,
}: {
  eyebrow: string;
  title: string;
  text?: string;
  crumbs?: Array<[string, string]>;
  aside?: ReactNode;
}) {
  return (
    <header className="rise relative mb-9 flex flex-wrap items-end justify-between gap-6">
      <div className="min-w-0">
        {crumbs && (
          <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2.5 text-xs font-semibold tracking-[0.12em] text-[#8b94a1] uppercase">
            {crumbs.map(([label, href], index) => (
              <span key={href} className="flex items-center gap-2.5">
                {index > 0 && <span aria-hidden="true">/</span>}
                <Link href={href} className="hover:text-white">
                  {label}
                </Link>
              </span>
            ))}
          </nav>
        )}
        <span className="eyebrow">{eyebrow}</span>
        <h1 className="display mt-3.5 text-[clamp(60px,8vw,128px)] break-words text-[#f3f1ec]">{title}</h1>
        {text && <p className="mt-3.5 max-w-xl leading-relaxed text-[#8f98a5]">{text}</p>}
      </div>
      {aside}
    </header>
  );
}
