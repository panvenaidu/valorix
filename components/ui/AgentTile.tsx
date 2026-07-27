import type { Accent } from '@/lib/preview-data';
import { ACCENT_COLOR, accentSurface } from '@/lib/accents';
import { cn } from '@/utils/cn';

interface AgentTileProps {
  initials: string;
  accent: Accent;
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Rounded square holding an agent's initials. Stands in for a portrait —
 * no character artwork is used anywhere in the preview.
 */
export function AgentTile({ initials, accent, size = 'md', className }: AgentTileProps) {
  return (
    <span
      className={cn(
        'grid shrink-0 place-items-center rounded-lg font-semibold',
        size === 'sm' ? 'size-7 text-[10px]' : 'size-9 text-[11px]',
        className,
      )}
      style={{ backgroundColor: accentSurface(accent), color: ACCENT_COLOR[accent] }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}
