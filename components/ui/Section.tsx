import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface SectionProps {
  children: ReactNode;
  className?: string;
  id?: string;
  'aria-labelledby'?: string;
}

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
