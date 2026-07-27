import type { MatchRecord } from '@/lib/preview-data';
import { AgentTile } from '@/components/ui/AgentTile';
import { cn } from '@/utils/cn';

interface MatchRowProps {
  match: MatchRecord;
  className?: string;
}

/** One row of the match list. Wins carry the brand accent; losses stay neutral. */
export function MatchRow({ match, className }: MatchRowProps) {
  const isWin = match.result === 'win';

  return (
    <div
      className={cn(
        'group relative flex items-center gap-3 py-3 pr-3 pl-4 opacity-95 transition-[background-color,transform,opacity] duration-150 ease-out hover:scale-[1.01] hover:bg-white/4 hover:opacity-100',
        className,
      )}
    >
      {/* Result edge — always on, colored by outcome. */}
      <span
        className={cn(
          'absolute top-2 bottom-2 left-0 w-[3px] rounded-full',
          isWin ? 'bg-brand' : 'bg-text-tertiary/30',
        )}
        aria-hidden="true"
      />

      {/* Hover accent — grows in from the left, independent of the result edge above. */}
      <span
        className="bg-brand pointer-events-none absolute top-2 bottom-2 left-0 w-[2px] origin-left scale-x-0 rounded-full opacity-0 transition-[transform,opacity] duration-150 ease-out group-hover:scale-x-100 group-hover:opacity-100"
        aria-hidden="true"
      />

      <AgentTile initials={match.agentInitials} accent={match.accent} size="sm" />

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="text-text-primary truncate text-[13px] font-medium">{match.map}</span>
          <span
            className={cn(
              'shrink-0 text-[10px] font-semibold tracking-wide uppercase',
              isWin ? 'text-brand' : 'text-text-tertiary',
            )}
          >
            {isWin ? 'Win' : 'Loss'}
          </span>
        </div>
        <p className="text-text-tertiary truncate text-[11px]">
          {match.agent} · {match.playedAgo}
        </p>
      </div>

      <div className="shrink-0 text-right">
        <p className="text-text-primary text-[13px] font-medium tabular-nums">
          {match.roundsWon}
          <span className="text-text-tertiary mx-0.5">–</span>
          {match.roundsLost}
        </p>
        <p className="text-text-tertiary text-[11px] tabular-nums">
          {match.kills}/{match.deaths}/{match.assists}
        </p>
      </div>

      <div className="hidden w-14 shrink-0 text-right sm:block">
        <p className="text-text-secondary text-[13px] font-medium tabular-nums">
          {match.combatScore}
        </p>
        <p className="text-text-tertiary text-[10px] tracking-wide uppercase">ACS</p>
      </div>
    </div>
  );
}
