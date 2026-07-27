import { COMBAT_SCORE_TREND, HIT_DISTRIBUTION, MAP_PERFORMANCE } from '@/lib/preview-data';
import { BarList } from '@/components/ui/BarList';
import { BrowserFrame } from '@/components/ui/BrowserFrame';
import { ChartCard } from '@/components/ui/ChartCard';
import { LineChart } from '@/components/ui/LineChart';
import { SegmentedBar } from '@/components/ui/SegmentedBar';
import { describeSeriesTrend } from '@/utils/chart';

/** Analytics panel: trend line, hit distribution, per-map win rate. */
export function AnalyticsMockup() {
  return (
    <BrowserFrame
      chrome="panel"
      title="Analytics"
      label="Preview of Valorix performance analytics: a combat score trend line across the last ten matches, a hit distribution bar split between head, body and leg shots, and a list of per-map win rates. All figures shown are placeholder data."
    >
      <div className="space-y-4 p-4">
        <ChartCard title="Combat score" meta="Last 10 matches">
          <div className="mb-2 flex items-baseline gap-2">
            <span className="text-text-primary text-2xl leading-none font-semibold tabular-nums">
              241
            </span>
            <span className="text-success text-xs font-medium">+14 avg</span>
          </div>
          <LineChart
            points={COMBAT_SCORE_TREND}
            gradientId="analytics-acs"
            ariaLabel={describeSeriesTrend(
              COMBAT_SCORE_TREND.map((point) => point.value),
              'Combat score trend',
              'across the last 10 matches',
            )}
          />
        </ChartCard>

        <ChartCard title="Hit distribution" meta="4,812 shots landed">
          <SegmentedBar segments={HIT_DISTRIBUTION} />
        </ChartCard>

        <ChartCard title="Win rate by map" meta="Current act">
          <BarList items={MAP_PERFORMANCE} />
        </ChartCard>
      </div>
    </BrowserFrame>
  );
}
