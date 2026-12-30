'use client';

import { type PointerEvent as ReactPointerEvent, useRef, useState } from 'react';
import { type Lineup, mediaLabel } from './lineup';
import { GripIcon } from './Icons';
import styles from './lineups.module.css';

/** A short list to put lineups in order: drag the handle, or focus it and press the arrow keys. */
export function ReorderList({ items, urls, onCommit }: { items: Lineup[]; urls: Record<string, string>; onCommit: (ids: string[]) => void }) {
  const [order, setOrder] = useState<string[] | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const nodes = useRef(new Map<string, HTMLLIElement>());
  const saved = items.map((row) => row.id);
  const byId = new Map(items.map((row) => [row.id, row]));

  function start(id: string, event: ReactPointerEvent<HTMLButtonElement>) {
    if (event.button) return;
    event.preventDefault();
    const pointer = event.pointerId;
    let current = saved;
    let y = event.clientY;
    let frame = 0;
    setOrder(current);
    setDragging(id);
    const place = () => {
      const others = current.filter((key) => key !== id);
      const before = others.findIndex((key) => {
        const box = nodes.current.get(key)?.getBoundingClientRect();
        return Boolean(box && y < box.top + box.height / 2);
      });
      const at = before < 0 ? others.length : before;
      const next = [...others.slice(0, at), id, ...others.slice(at)];
      if (next.join() !== current.join()) {
        current = next;
        setOrder(next);
      }
    };
    // Near the top or bottom of the screen the page scrolls along.
    const roll = () => {
      const speed = y < 120 ? (y - 120) / 9 : y > window.innerHeight - 90 ? (y - window.innerHeight + 90) / 9 : 0;
      if (speed) {
        window.scrollBy(0, speed);
        place();
      }
      frame = requestAnimationFrame(roll);
    };
    const onMove = (move: PointerEvent) => {
      if (move.pointerId !== pointer) return;
      y = move.clientY;
      place();
    };
    const onUp = (up: PointerEvent) => {
      if (up.pointerId !== pointer) return;
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      setDragging(null);
      setOrder(null);
      if (up.type === 'pointerup' && current.join() !== saved.join()) onCommit(current);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    frame = requestAnimationFrame(roll);
  }

  function nudge(id: string, by: -1 | 1) {
    const list = [...saved];
    const from = list.indexOf(id);
    const to = from + by;
    if (to < 0 || to >= list.length) return;
    [list[from], list[to]] = [list[to]!, list[from]!];
    onCommit(list);
  }

  return (
    <ul className={styles.order}>
      {saved.map((id) => {
        const row = byId.get(id);
        if (!row) return null;
        const cover = row.kind === 'video' ? row.poster : row.media[0];
        return (
          <li
            key={id}
            // Rows change place by number only: Safari lets go of a drag when its element is moved in the page.
            style={order ? { order: order.indexOf(id) } : undefined}
            data-dragging={dragging === id || undefined}
            ref={(node) => {
              if (node) nodes.current.set(id, node);
              else nodes.current.delete(id);
            }}
          >
            <span className={styles.orderPicture}>
              {/* eslint-disable-next-line @next/next/no-img-element -- signed storage link */}
              {cover && urls[cover] && <img src={urls[cover]} alt="" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-semibold text-ink">{row.title}</span>
              <span className="block truncate text-[13px] text-ink-3">{row.map} · {mediaLabel(row)}</span>
            </span>
            <button
              type="button"
              className={styles.grip}
              aria-label={`Move ${row.title}. Drag, or press the up and down arrows.`}
              onPointerDown={(event) => start(id, event)}
              onKeyDown={(event) => {
                if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
                event.preventDefault();
                nudge(id, event.key === 'ArrowUp' ? -1 : 1);
              }}
            >
              <GripIcon />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
