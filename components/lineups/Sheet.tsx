'use client';

import { type ReactNode, useEffect, useRef } from 'react';
import styles from './lineups.module.css';

/**
 * A native dialog: a sheet that slides up on phones, a centered window on wider screens, or the whole
 * screen for pictures. `onClose` is asked for by Escape, a tap outside and the close button; the owner
 * decides whether to go along with it by unmounting the sheet.
 */
export function Sheet({ label, screen = false, onClose, children }: { label: string; screen?: boolean; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    const opener = document.activeElement as HTMLElement | null;
    if (!node.open) node.showModal();
    const onCancel = (event: Event) => {
      // A file picker inside the sheet sends the same event when it is closed without a file.
      if (event.target !== node) return;
      event.preventDefault();
      close.current();
    };
    // A second Escape, or Back on Android, can close it without asking. It comes back if the owner keeps it.
    const onClosed = (event: Event) => {
      if (event.target !== node) return;
      close.current();
      setTimeout(() => {
        if (node.isConnected && !node.open) node.showModal();
      }, 0);
    };
    node.addEventListener('cancel', onCancel);
    node.addEventListener('close', onClosed);
    return () => {
      node.removeEventListener('cancel', onCancel);
      node.removeEventListener('close', onClosed);
      node.close();
      opener?.focus?.({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label={label}
      className={screen ? `${styles.screen} tone-dark` : styles.sheet}
      onPointerDown={(event) => {
        if (event.target === dialog.current && !screen) close.current();
      }}
    >
      {children}
    </dialog>
  );
}
