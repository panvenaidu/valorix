import type { MapPerformance } from '@/lib/preview-data';
import { cn } from '@/utils/cn';

interface BarListProps {
  items: MapPerformance[];

  highlightAbove?: number;
  className?: string;
}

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
