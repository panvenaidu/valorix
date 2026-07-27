import type { HeadlineStat } from '@/lib/preview-data';
import { Sparkline } from '@/components/ui/Sparkline';
import { cn } from '@/utils/cn';

interface StatCardProps {
  stat: HeadlineStat;
  /** Highlights the headline metric in brand red. Use for one card per group. */
  emphasis?: boolean;
  /** Comparison window shown beside the delta. */
  comparison?: string;
  className?: string;
}

const TREND_COLOR: Record<HeadlineStat['trend'], string> = {
  up: 'text-success',
  down: 'text-warning',
  flat: 'text-text-tertiary',
};

export function StatCard({ stat, emphasis = false, comparison = 'vs last 20', className }: StatCardProps) {
  return (
    <div className={cn('border-border bg-surface rounded-lg border p-4', className)}>
      {/* Label owns a full row so it never wraps against the sparkline. */}
      <p className="text-text-tertiary truncate text-[10px] font-medium tracking-[0.08em] whitespace-nowrap uppercase">
        {stat.label}
      </p>

      <div className="mt-2 flex items-end justify-between gap-2">
        <p
          className={cn(
            'text-xl leading-none font-semibold tabular-nums',
            emphasis ? 'text-brand' : 'text-text-primary',
          )}
        >
          {stat.value}
        </p>
        {stat.series ? (
          <Sparkline
            values={stat.series}
            color={emphasis ? 'var(--color-brand)' : 'var(--color-text-tertiary)'}
          />
        ) : null}
      </div>

      <div className="mt-3 flex items-center gap-1.5">
        <TrendArrow trend={stat.trend} className={cn('size-3', TREND_COLOR[stat.trend])} />
        <span className={cn('text-xs font-semibold tabular-nums', TREND_COLOR[stat.trend])}>
          {stat.delta}
        </span>
        <span className="text-text-secondary truncate text-[11px]">{comparison}</span>
      </div>
    </div>
  );
}

function TrendArrow({ trend, className }: { trend: HeadlineStat['trend']; className?: string }) {
  return (
    <svg
      viewBox="0 0 12 12"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {trend === 'flat' ? (
        <path d="M2.5 6h7" />
      ) : trend === 'up' ? (
        <path d="M6 9.5v-7M3 5.5 6 2.5l3 3" />
      ) : (
        <path d="M6 2.5v7M3 6.5 6 9.5l3-3" />
      )}
    </svg>
  );
}
