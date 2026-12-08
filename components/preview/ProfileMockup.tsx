import { AGENT_POOL, PREVIEW_PLAYER, PROFILE_STATS } from '@/lib/preview-data';
import { AgentTile } from '@/components/ui/AgentTile';
import { BrowserFrame } from '@/components/ui/BrowserFrame';
import { StatCard } from '@/components/ui/StatCard';
import type { AgentMetadata } from '@/components/preview/VisionPreview';

export function ProfileMockup({ agentMetadata = {} }: { agentMetadata?: Record<string, AgentMetadata> }) {
  return (
    <BrowserFrame
      chrome="panel"
      title="Profile"
      label="Preview of the Valorix player profile: a placeholder player handle with rank, level and rank-rating progress, four headline stats, and an agent pool table listing agents with matches played, win rate and K/D. All figures shown are placeholder data."
    >
      <div className="space-y-4 p-4">

        <div className="flex items-center gap-3">
          <span
            className="from-brand/25 to-brand/5 text-brand grid size-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-sm font-bold"
            aria-hidden="true"
          >
            {PREVIEW_PLAYER.initials}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-1">
              <span className="text-text-primary truncate text-sm font-semibold">
                {PREVIEW_PLAYER.handle}
              </span>
              <span className="text-text-tertiary text-xs">#{PREVIEW_PLAYER.tagline}</span>
            </div>
            <p className="text-text-tertiary text-[11px]">Level {PREVIEW_PLAYER.level}</p>
          </div>
          <span className="border-border-brand bg-brand-muted text-brand shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium">
            {PREVIEW_PLAYER.rank}
          </span>
        </div>

        <div className="border-border bg-surface rounded-lg border p-4">
          <div className="mb-2 flex items-baseline justify-between">
            <span className="text-text-secondary text-xs font-medium">Rank rating</span>
            <span className="text-text-primary text-xs font-semibold tabular-nums">
              {PREVIEW_PLAYER.rankRating}
              <span className="text-text-tertiary font-normal"> / 100</span>
            </span>
          </div>
          <div className="bg-bg-primary/60 h-1.5 w-full overflow-hidden rounded-full" aria-hidden="true">
            <div className="bg-brand h-full rounded-full" style={{ width: `${PREVIEW_PLAYER.rankRating}%` }} />
          </div>
          <p className="text-text-tertiary mt-2 text-[11px]">Peak this act · {PREVIEW_PLAYER.peakRank}</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {PROFILE_STATS.map((stat, index) => (
            <StatCard key={stat.id} stat={stat} emphasis={index === 2} comparison="vs last act" />
          ))}
        </div>

        <div className="border-border bg-surface overflow-hidden rounded-lg border">
          <div className="border-border text-text-tertiary grid grid-cols-[1fr_auto_auto_auto] items-center gap-3 border-b px-4 py-2 text-[10px] tracking-wide uppercase">
            <span>Agent</span>
            <span className="w-8 text-right">Games</span>
            <span className="w-8 text-right">Win</span>
            <span className="w-8 text-right">K/D</span>
          </div>
          <div className="divide-border divide-y">
            {AGENT_POOL.map((agent) => {
              const metadata = agentMetadata[agent.name.toLowerCase()];
              return (
              <div
                key={agent.name}
                className="hover:bg-surface-hover grid grid-cols-[1fr_auto_auto_auto] items-center gap-3 px-4 py-2.5 transition-colors"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <AgentTile initials={agent.initials} accent={agent.accent} size="sm" image={metadata?.image} />
                  <div className="min-w-0">
                    <p className="text-text-primary truncate text-[12px] font-medium">{agent.name}</p>
                    <p className="text-text-tertiary truncate text-[10px]">{metadata?.role || agent.role}</p>
                  </div>
                </div>
                <span className="text-text-secondary w-8 text-right text-[11px] tabular-nums">
                  {agent.matches}
                </span>
                <span className="text-text-secondary w-8 text-right text-[11px] tabular-nums">
                  {agent.winRate}%
                </span>
                <span className="text-text-primary w-8 text-right text-[11px] font-medium tabular-nums">
                  {agent.kd.toFixed(2)}
                </span>
              </div>
              );
            })}
          </div>
        </div>
      </div>
    </BrowserFrame>
  );
}
