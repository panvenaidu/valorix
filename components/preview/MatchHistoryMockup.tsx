import { MATCH_HISTORY } from '@/lib/preview-data';
import { BrowserFrame } from '@/components/ui/BrowserFrame';
import { MatchRow } from '@/components/ui/MatchRow';
import { cn } from '@/utils/cn';

const FILTERS = ['All', 'Competitive', 'Unrated'] as const;

/** Match history panel: filter tabs over a list of match rows. */
export function MatchHistoryMockup() {
  return (
    <BrowserFrame
      chrome="panel"
      title="Matches"
      label="Preview of the Valorix match history: filter tabs for all, competitive and unrated, over a list of matches. Each row shows a win or loss, the map and agent played, the round score, and the kills, deaths and assists. All results are placeholder data."
    >
      {/* Filters */}
      <div className="border-border flex items-center justify-between gap-3 border-b px-4 py-3">
        <div className="flex gap-1">
          {FILTERS.map((filter, index) => (
            <span
              key={filter}
              className={cn(
                'rounded-md px-2.5 py-1 text-[11px] transition-colors',
                index === 1
                  ? 'bg-surface-active text-text-primary font-medium'
                  : 'text-text-tertiary hover:text-text-secondary',
              )}
            >
              {filter}
            </span>
          ))}
        </div>
        <span className="border-border text-text-tertiary hidden shrink-0 rounded-md border px-2 py-1 text-[10px] sm:block">
          Newest
        </span>
      </div>

      <div className="divide-border divide-y">
        {MATCH_HISTORY.map((match) => (
          <MatchRow key={match.id} match={match} />
        ))}
      </div>

      <div className="border-border flex items-center justify-between border-t px-4 py-3">
        <span className="text-text-tertiary text-[11px]">Showing 6 of 412</span>
        <span className="text-text-secondary text-[11px] font-medium">Load more</span>
      </div>
    </BrowserFrame>
  );
}
