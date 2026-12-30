import type { ReactNode } from 'react';
import styles from './status-screen.module.css';

/** One quiet screen for the moments with nothing else to show: a missing page, a failure, no connection, a sign-in finishing. */
export function StatusScreen({ code, title, text, busy = false, as: Title = 'h1', children }: { code?: string; title: string; text?: ReactNode; busy?: boolean; as?: 'h1' | 'h2'; children?: ReactNode }) {
  return (
    <section className={styles.screen} aria-busy={busy || undefined}>
      {busy && <span className={styles.spinner} aria-hidden="true" />}
      {code && <p className={styles.code} aria-hidden="true">{code}</p>}
      <Title className={`${code ? 't-head' : 't-title'} ${styles.title}`}>{title}</Title>
      {text && <p className={`t-body ${styles.text}`}>{text}</p>}
      {children && <div className={styles.actions}>{children}</div>}
    </section>
  );
}
