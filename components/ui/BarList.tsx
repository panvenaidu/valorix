import type { MapPerformance } from '@/lib/preview-data';
import { cn } from '@/utils/cn';

interface BarListProps {
  items: MapPerformance[];
  /** Rows at or above this value get the brand accent. */
  highlightAbove?: number;
  className?: string;
}

/**
 * Horizontal bars for per-map win rate. Track + fill, no chart library.
 * `role="img"` flattens the rows out of the accessibility tree so they
 * aren't announced a second time; the computed `aria-label` carries the
 * same figures each row shows.
 */
export function BarList({ items, highlightAbove = 60, className }: BarListProps) {
  const ariaLabel = `Win rate by map: ${items
    .map((item) => `${item.map} ${item.winRate}%`)
    .join(', ')}.`;

  return (
    <ul className={cn('space-y-2.5', className)} role="img" aria-label={ariaLabel}>
      {items.map((item) => {
        const isStrong = item.winRate >= highlightAbove;
        return (
          <li key={item.map} className="flex items-center gap-3">
            <span className="text-text-secondary w-16 shrink-0 truncate text-[11px]">{item.map}</span>

            <span className="bg-bg-primary/60 h-1.5 min-w-0 flex-1 overflow-hidden rounded-full">
              <span
                className={cn('block h-full rounded-full', isStrong ? 'bg-brand' : 'bg-text-tertiary/50')}
                style={{ width: `${item.winRate}%` }}
              />
            </span>

            <span
              className={cn(
                'w-8 shrink-0 text-right text-[11px] font-medium tabular-nums',
                isStrong ? 'text-brand' : 'text-text-secondary',
              )}
            >
              {item.winRate}%
            </span>
          </li>
        );
      })}
    </ul>
  );
}
