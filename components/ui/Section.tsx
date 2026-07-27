import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface SectionProps {
  children: ReactNode;
  className?: string;
  id?: string;
  'aria-labelledby'?: string;
}

/**
 * Consistent max-width, horizontal padding, and positioning context for a
 * page section. `py-16` is the 64px SECTION_GAP from lib/constants.ts,
 * baked in here so every section shares the same vertical rhythm without
 * each call site re-specifying it.
 */
export function Section({ children, className, id, ...rest }: SectionProps) {
  return (
    <section
      id={id}
      className={cn('relative mx-auto w-full max-w-5xl px-6 py-16', className)}
      {...rest}
    >
      {children}
    </section>
  );
}
