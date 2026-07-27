import type { HitDistributionSegment } from '@/lib/preview-data';
import { ACCENT_COLOR } from '@/lib/accents';
import { cn } from '@/utils/cn';

interface SegmentedBarProps {
  segments: HitDistributionSegment[];
  className?: string;
}

/**
 * Stacked proportion bar with a legend beneath — used for hit distribution.
 * `role="img"` on the wrapper flattens the legend out of the accessibility
 * tree so it isn't announced a second time; the computed `aria-label`
 * carries the same figures the legend shows.
 */
export function SegmentedBar({ segments, className }: SegmentedBarProps) {
  const ariaLabel = `Hit distribution: ${segments
    .map((segment) => `${segment.label} ${segment.percent}%`)
    .join(', ')}.`;

  return (
    <div className={cn('w-full', className)} role="img" aria-label={ariaLabel}>
      <div className="bg-bg-primary/60 flex h-2.5 w-full overflow-hidden rounded-full" aria-hidden="true">
        {segments.map((segment) => (
          <span
            key={segment.label}
            className="h-full first:rounded-l-full last:rounded-r-full"
            style={{
              width: `${segment.percent}%`,
              backgroundColor: ACCENT_COLOR[segment.accent],
              opacity: segment.accent === 'slate' ? 0.5 : 0.9,
            }}
          />
        ))}
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
        {segments.map((segment) => (
          <li key={segment.label} className="flex items-center gap-1.5">
            <span
              className="size-1.5 rounded-full"
              style={{ backgroundColor: ACCENT_COLOR[segment.accent] }}
              aria-hidden="true"
            />
            <span className="text-text-tertiary text-[11px]">{segment.label}</span>
            <span className="text-text-secondary text-[11px] font-medium tabular-nums">
              {segment.percent}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
