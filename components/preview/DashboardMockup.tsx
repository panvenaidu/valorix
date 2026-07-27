import {
  COMBAT_SCORE_TREND,
  DASHBOARD_STATS,
  MATCH_HISTORY,
  MAP_PERFORMANCE,
  PREVIEW_PLAYER,
} from '@/lib/preview-data';
import { PreviewSidebar } from '@/components/preview/PreviewSidebar';
import { BarList } from '@/components/ui/BarList';
import { BrowserFrame } from '@/components/ui/BrowserFrame';
import { ChartCard } from '@/components/ui/ChartCard';
import { LineChart } from '@/components/ui/LineChart';
import { MatchRow } from '@/components/ui/MatchRow';
import { StatCard } from '@/components/ui/StatCard';
import { cn } from '@/utils/cn';
import { describeSeriesTrend } from '@/utils/chart';

interface DashboardMockupProps {
  className?: string;
}

/**
 * The flagship screen: full application chrome with the dashboard inside.
 * Below lg the frame scrolls horizontally; a right-edge fade signals that.
 */
export function DashboardMockup({ className }: DashboardMockupProps) {
  return (
    <div className={cn('relative', className)}>
      <DashboardFrame />
      <div
        className="from-bg-primary pointer-events-none absolute inset-y-0 right-0 w-12 rounded-r-xl bg-gradient-to-l to-transparent lg:hidden"
        aria-hidden="true"
      />
    </div>
  );
}

function DashboardFrame() {
  const recentMatches = MATCH_HISTORY.slice(0, 4);

  return (
    <BrowserFrame
      label="Preview of the Valorix dashboard: a sidebar navigation, four headline stat cards for win rate, K/D, average combat score and headshot percentage, a combat score trend chart, a recent matches list and per-map win rates. All figures shown are placeholder data."
      title="valorix.gg/dashboard"
      bodyClassName="overflow-x-auto"
    >
      <div className="flex min-w-[880px]">
        <PreviewSidebar activeId="dashboard" />

        <div className="min-w-0 flex-1">
          {/* Top bar */}
          <div className="border-border flex h-14 items-center justify-between gap-4 border-b px-6">
            <div>
              <p className="text-text-primary text-sm font-semibold">Dashboard</p>
              <p className="text-text-tertiary text-[11px]">Last 20 competitive matches</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="border-border bg-bg-primary/60 text-text-tertiary hidden w-44 rounded-md border px-3 py-1.5 text-[11px] lg:block">
                Search matches
              </div>
              <div className="border-border bg-surface flex items-center gap-2 rounded-full border py-1 pr-3 pl-1">
                <span
                  className="bg-brand-muted text-brand grid size-6 place-items-center rounded-full text-[10px] font-semibold"
                  aria-hidden="true"
                >
                  {PREVIEW_PLAYER.initials}
                </span>
                <span className="text-text-secondary text-[11px] font-medium">
                  {PREVIEW_PLAYER.rank}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-4 p-6">
            <div className="grid grid-cols-4 gap-4">
              {DASHBOARD_STATS.map((stat, index) => (
                <StatCard key={stat.id} stat={stat} emphasis={index === 0} />
              ))}
            </div>

            <div className="grid grid-cols-5 gap-4">
              <ChartCard
                title="Average combat score"
                meta="Last 10 matches"
                className="col-span-3"
              >
                <LineChart
                  points={COMBAT_SCORE_TREND}
                  gradientId="dash-acs"
                  ariaLabel={describeSeriesTrend(
                    COMBAT_SCORE_TREND.map((point) => point.value),
                    'Average combat score trend',
                    'across the last 10 matches',
                  )}
                />
              </ChartCard>

              <div className="border-border bg-surface col-span-2 overflow-hidden rounded-lg border">
                <div className="border-border flex items-baseline justify-between border-b px-4 py-3">
                  <span className="text-text-secondary text-xs font-medium">Recent matches</span>
                  <span className="text-text-tertiary text-[10px]">View all</span>
                </div>
                <div className="divide-border divide-y">
                  {recentMatches.map((match) => (
                    <MatchRow key={match.id} match={match} />
                  ))}
                </div>
              </div>
            </div>

            <ChartCard title="Win rate by map" meta="Current act">
              <BarList items={MAP_PERFORMANCE} />
            </ChartCard>
          </div>
        </div>
      </div>
    </BrowserFrame>
  );
}
