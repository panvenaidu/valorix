import Link from 'next/link';
import type { ReactNode } from 'react';

/** The top of a page: one big name, one plain sentence beside it, and room around both. */
export function PageHeader({
  eyebrow,
  title,
  text,
  crumbs,
  aside,
}: {
  eyebrow?: string;
  title: string;
  text?: ReactNode;
  crumbs?: Array<[string, string]>;
  aside?: ReactNode;
}) {
  return (
    <header className="rise mb-10 pt-6 md:mb-14 md:pt-14">
      {crumbs && (
        <nav aria-label="Breadcrumb" className="t-small mb-5 flex flex-wrap items-center gap-2">
          {crumbs.map(([label, href], index) => (
            <span key={href} className="flex items-center gap-2">
              {index > 0 && <span aria-hidden="true">/</span>}
              <Link href={href} className="hover:text-ink hover:underline">
                {label}
              </Link>
            </span>
          ))}
        </nav>
      )}
      {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
      <div className="grid items-end gap-x-14 gap-y-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <h1 className="t-title break-words">{title}</h1>
        {text && <p className="t-lead max-w-[32em] lg:pb-1.5">{text}</p>}
      </div>
      {aside && <div className="mt-8">{aside}</div>}
    </header>
  );
}
