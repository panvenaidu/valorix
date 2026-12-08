'use client';

import type { Accent } from '@/lib/preview-data';
import { ACCENT_COLOR, accentSurface } from '@/lib/accents';
import { cn } from '@/utils/cn';
import { useState } from 'react';

interface AgentTileProps {
  initials: string;
  accent: Accent;
  size?: 'sm' | 'md';
  className?: string;
  image?: string;
}

export function AgentTile({ initials, accent, size = 'md', className, image }: AgentTileProps) {
  const [imageFailed, setImageFailed] = useState(false);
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
      {image && !imageFailed ? (
        <img
          src={image}
          alt=""
          className="size-full rounded-[inherit] object-cover"
          onError={() => setImageFailed(true)}
        />
      ) : initials}
    </span>
  );
}
