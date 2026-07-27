import { PREVIEW_NAV, PREVIEW_PLAYER } from '@/lib/preview-data';
import { NavGlyph } from '@/components/ui/NavGlyph';
import { cn } from '@/utils/cn';

interface PreviewSidebarProps {
  /** Nav item rendered in the active state. */
  activeId: string;
}

/** Sidebar chrome for the full-application mockup. */
export function PreviewSidebar({ activeId }: PreviewSidebarProps) {
  return (
    <div className="border-border bg-bg-secondary/60 flex w-44 shrink-0 flex-col border-r">
      {/* Wordmark — Valorix's own mark, drawn here as simple geometry. */}
      <div className="flex h-14 items-center gap-2 px-4">
        <span
          className="from-brand-light to-brand-dark grid size-6 place-items-center rounded-md bg-gradient-to-br text-[11px] font-bold text-white"
          aria-hidden="true"
        >
          V
        </span>
        <span className="text-text-primary text-sm font-semibold tracking-tight">Valorix</span>
      </div>

      <nav className="flex-1 space-y-0.5 px-2 py-2">
        {PREVIEW_NAV.map((item) => {
          const isActive = item.id === activeId;
          return (
            <div
              key={item.id}
              className={cn(
                'relative flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[12px]',
                isActive
                  ? 'bg-surface-active text-text-primary font-medium'
                  : 'text-text-tertiary hover:bg-surface hover:text-text-secondary transition-colors',
              )}
            >
              {isActive ? (
                <span
                  className="bg-brand absolute top-1.5 bottom-1.5 -left-1 w-[2px] rounded-full"
                  aria-hidden="true"
                />
              ) : null}
              <NavGlyph name={item.glyph} className={cn('size-4', isActive && 'text-brand')} />
              {item.label}
            </div>
          );
        })}
      </nav>

      <div className="border-border border-t p-2">
        <div className="text-text-tertiary flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[12px]">
          <NavGlyph name="settings" className="size-4" />
          Settings
        </div>
        <div className="mt-1 flex items-center gap-2 rounded-md px-2.5 py-2">
          <span
            className="bg-brand-muted text-brand grid size-6 shrink-0 place-items-center rounded-md text-[10px] font-semibold"
            aria-hidden="true"
          >
            {PREVIEW_PLAYER.initials}
          </span>
          <div className="min-w-0">
            <p className="text-text-secondary truncate text-[11px] font-medium">
              {PREVIEW_PLAYER.handle}
            </p>
            <p className="text-text-tertiary truncate text-[10px]">#{PREVIEW_PLAYER.tagline}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
