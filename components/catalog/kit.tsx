import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import styles from './kit.module.css';

/** Class names of the shared catalog pieces, for the few places that need one on its own. */
export const kit = styles;

export function Crumbs({ items, current }: { items: Array<[label: string, href: string]>; current?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={`t-small ${styles.crumbs}`}>
      {items.map(([label, href], index) => (
        <span key={href} className="contents">
          {index > 0 && <span aria-hidden="true">/</span>}
          <Link href={href}>{label}</Link>
        </span>
      ))}
      {current && (
        <>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{current}</span>
        </>
      )}
    </nav>
  );
}

/** A section heading whose explanation runs on after it in grey. */
export function SectionHead({ id, title, text, href, more }: { id: string; title: string; text?: string; href?: string; more?: string }) {
  return (
    <div className={styles.sectionHead}>
      <h2 id={id} className="t-head">
        {title}
        {text && (
          <>
            . <span>{text}</span>
          </>
        )}
      </h2>
      {href && more && (
        <Link className="more" href={href}>
          {more}
        </Link>
      )}
    </div>
  );
}

type StageProps = Omit<ComponentProps<'img'>, 'title'> & { shape?: 'square' | 'wide' | 'tall'; fill?: boolean; tone?: string };

/** A picture on a plain ground. `fill` covers the whole ground, otherwise the picture stands on it. */
export function Stage({ shape = 'square', fill = false, tone = '', alt = '', loading = 'lazy', ...image }: StageProps) {
  return (
    <span className={`${styles.stage} ${tone}`} data-shape={shape} data-fill={fill ? '' : undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element -- remote game art or a small copy from /art */}
      {(image.src || image.srcSet) && <img alt={alt} loading={loading} {...image} />}
    </span>
  );
}

export function Caption({ title, children, as: Tag = 'b' }: { title: string; children?: ReactNode; as?: 'b' | 'span' }) {
  return (
    <span className={styles.caption}>
      <Tag>{title}</Tag>
      {children && <small>{children}</small>}
    </span>
  );
}

/** Big plain numbers, each with its label under it. */
export function Facts({ items }: { items: Array<{ label: string; value: ReactNode; unit?: string } | null | false | undefined | 0> }) {
  const list = items.filter((item): item is { label: string; value: ReactNode; unit?: string } => Boolean(item));
  if (!list.length) return null;
  return (
    <dl className={styles.facts}>
      {list.map((item) => (
        <div key={item.label}>
          <dt>{item.label}</dt>
          <dd>
            {item.value}
            {item.unit && <small>{item.unit}</small>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
