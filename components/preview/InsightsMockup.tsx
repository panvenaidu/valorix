import type { InsightItem } from '@/lib/preview-data';
import { INSIGHTS } from '@/lib/preview-data';
import { BrowserFrame } from '@/components/ui/BrowserFrame';
import { cn } from '@/utils/cn';

const KIND_LABEL: Record<InsightItem['kind'], string> = {
  strength: 'Strength',
  watch: 'Watch',
  pattern: 'Pattern',
};

const KIND_STYLE: Record<InsightItem['kind'], string> = {
  strength: 'border-success/30 text-success',
  watch: 'border-warning/30 text-warning',
  pattern: 'border-border-hover text-text-tertiary',
};

/** Insights panel: plain-language observations, each with its sample size. */
export function InsightsMockup() {
  return (
    <BrowserFrame
      chrome="panel"
      title="Insights"
      label="Preview of Valorix insights: three plain-language observations about a player's habits, each tagged as a strength, a watch item or a pattern, and each labelled with the number of matches it was drawn from. All observations shown are placeholder data."
    >
      <div className="space-y-3 p-4">
        {INSIGHTS.map((insight) => (
          <div
            key={insight.id}
            className="border-border bg-surface hover:border-border-hover rounded-lg border p-4 transition-colors"
          >
            <div className="mb-2 flex items-center gap-2">
              <span
                className={cn(
                  'rounded-full border px-2 py-0.5 text-[10px] font-medium tracking-wide uppercase',
                  KIND_STYLE[insight.kind],
                )}
              >
                {KIND_LABEL[insight.kind]}
              </span>
              <span className="text-text-tertiary text-[10px]">{insight.basis}</span>
            </div>
            <p className="text-text-primary text-[13px] leading-snug font-medium">{insight.title}</p>
            <p className="text-text-secondary mt-1.5 text-[12px] leading-relaxed">{insight.body}</p>
          </div>
        ))}
      </div>
    </BrowserFrame>
  );
}
