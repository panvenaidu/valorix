import { PREVIEW_PLAYER, PROGRESS_MILESTONES, RANK_TRAJECTORY } from '@/lib/preview-data';
import { BrowserFrame } from '@/components/ui/BrowserFrame';
import { ChartCard } from '@/components/ui/ChartCard';
import { LineChart } from '@/components/ui/LineChart';
import { cn } from '@/utils/cn';
import { describeSeriesTrend } from '@/utils/chart';

/** Progress panel: rank trajectory over the act plus milestone checkpoints. */
export function ProgressMockup() {
  return (
    <BrowserFrame
      chrome="panel"
      title="Progress"
      label="Preview of Valorix progress tracking: a rank rating trajectory charted across eight weeks, and a milestone list showing rank tiers already reached and the next one still to come. All figures shown are placeholder data."
    >
      <div className="space-y-4 p-4">
        <ChartCard title="Rank rating" meta="Current act">
          <div className="mb-2 flex items-baseline gap-2">
            <span className="text-text-primary text-2xl leading-none font-semibold">
              {PREVIEW_PLAYER.rank}
            </span>
            <span className="text-text-tertiary text-xs tabular-nums">
              {PREVIEW_PLAYER.rankRating} RR
            </span>
          </div>
          <LineChart
            points={RANK_TRAJECTORY}
            gradientId="progress-rr"
            ariaLabel={describeSeriesTrend(
              RANK_TRAJECTORY.map((point) => point.value),
              'Rank rating trend',
              'across the current act',
            )}
          />
        </ChartCard>

        <div className="border-border bg-surface rounded-lg border p-4">
          <span className="text-text-secondary mb-4 block text-xs font-medium">Milestones</span>
          <ol className="space-y-0">
            {PROGRESS_MILESTONES.map((milestone, index) => {
              const isLast = index === PROGRESS_MILESTONES.length - 1;
              return (
                <li key={milestone.id} className="relative flex gap-3 pb-4 last:pb-0">
                  {/* Connector */}
                  {!isLast ? (
                    <span
                      className="bg-border absolute top-3 bottom-0 left-[4.5px] w-px"
                      aria-hidden="true"
                    />
                  ) : null}
                  <span
                    className={cn(
                      'relative mt-1 size-2.5 shrink-0 rounded-full ring-4',
                      milestone.reached
                        ? 'bg-brand ring-brand-muted'
                        : 'bg-text-tertiary/40 ring-transparent',
                    )}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p
                      className={cn(
                        'text-[12px] font-medium',
                        milestone.reached ? 'text-text-primary' : 'text-text-tertiary',
                      )}
                    >
                      {milestone.label}
                    </p>
                    <p className="text-text-tertiary text-[11px]">{milestone.detail}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </BrowserFrame>
  );
}
