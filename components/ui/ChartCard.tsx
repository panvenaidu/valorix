import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface ChartCardProps {
  title: string;

  meta?: string;
  children: ReactNode;
  className?: string;
}

export function ChartCard({ title, meta, children, className }: ChartCardProps) {
  return (
    <div className={cn('border-border bg-surface rounded-lg border p-4', className)}>
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <span className="text-text-secondary text-xs font-medium">{title}</span>
        {meta ? <span className="text-text-tertiary shrink-0 text-[10px]">{meta}</span> : null}
      </div>
      {children}
    </div>
  );
}
