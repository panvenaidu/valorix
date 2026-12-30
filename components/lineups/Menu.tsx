'use client';

import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icons';
import styles from './lineups.module.css';

export type MenuItem = { text: string; act: () => void; bad?: boolean };

/** The three dots on a card. */
export function Menu({ label, items }: { label: string; items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    box.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true });
    const away = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Tab') {
        setOpen(false);
        if (event.key === 'Escape') button.current?.focus();
      }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const list = [...(box.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
        const at = list.indexOf(document.activeElement as HTMLElement);
        list[(at + (event.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]?.focus();
      }
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div ref={box} className={styles.menuBox}>
      <button ref={button} type="button" className={styles.dots} aria-haspopup="menu" aria-expanded={open} aria-label={label} onClick={() => setOpen((now) => !now)}>
        <Icon name="more" />
      </button>
      {open && (
        <div role="menu" className={`${styles.menu} glass glass-thick pop-menu`}>
          {items.map((item) => (
            <button
              key={item.text}
              type="button"
              role="menuitem"
              className={item.bad ? styles.menuBad : undefined}
              onClick={() => {
                setOpen(false);
                button.current?.focus({ preventScroll: true });
                item.act();
              }}
            >
              {item.text}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
