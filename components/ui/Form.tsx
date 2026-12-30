import type { ReactNode } from 'react';
import styles from './form.module.css';

/** One form row: a label above its control, with room for a link beside the label and a hint below. Give the control the same id. */
export function Field({ id, label, action, hint, children }: { id: string; label: string; action?: ReactNode; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className={styles.field}>
      <div className={styles.top}>
        <label htmlFor={id}>{label}</label>
        {action}
      </div>
      {children}
      {hint && <p id={`${id}-hint`} className={styles.hint}>{hint}</p>}
    </div>
  );
}

/** A named group of rows, such as "Final score". */
export function FieldGroup({ legend, columns = 2, children }: { legend: string; columns?: 2 | 3; children: ReactNode }) {
  return (
    <fieldset className={styles.group}>
      <legend>{legend}</legend>
      <div className={columns === 3 ? styles.three : styles.two}>{children}</div>
    </fieldset>
  );
}

const MARK = {
  bad: 'M12 7.5v5.5m0 3.2v.1',
  good: 'm7.6 12.4 3 3 5.8-6.4',
  info: 'M12 11v5.4m0-8.7v.1',
};

/** Says how something went. Problems are read out right away, the rest when the reader is free. */
export function Notice({ tone = 'info', children }: { tone?: 'good' | 'bad' | 'info'; children: ReactNode }) {
  return (
    <p role={tone === 'bad' ? 'alert' : 'status'} data-tone={tone} className={styles.notice}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9.6" />
        <path d={MARK[tone]} />
      </svg>
      <span>{children}</span>
    </p>
  );
}
