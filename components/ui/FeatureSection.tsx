import type { ReactNode } from 'react';
import { RevealOnScroll } from '@/components/ui/RevealOnScroll';
import { Section } from '@/components/ui/Section';
import { cn } from '@/utils/cn';

interface FeatureSectionProps {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  mockup: ReactNode;

  reversed?: boolean;
  className?: string;
}

const MOCKUP_TRAVEL = 40;

export function FeatureSection({
  id,
  eyebrow,
  title,
  description,
  mockup,
  reversed = false,
  className,
}: FeatureSectionProps) {
  const headingId = `${id}-heading`;

  return (
    <Section aria-labelledby={headingId} className={cn('max-w-6xl', className)}>
      <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">

        <RevealOnScroll
          x={reversed ? MOCKUP_TRAVEL : -MOCKUP_TRAVEL}
          y={0}
          className={cn('min-w-0', reversed && 'lg:order-2')}
        >
          {mockup}
        </RevealOnScroll>

        <div className={cn('min-w-0', reversed && 'lg:order-1')}>
          <RevealOnScroll>
            <p className="text-brand text-xs font-semibold tracking-[0.18em] uppercase">{eyebrow}</p>
            <h2
              id={headingId}
              className="text-text-primary mt-3 text-2xl font-semibold tracking-tight sm:text-3xl"
            >
              {title}
            </h2>
          </RevealOnScroll>

          <RevealOnScroll delay={0.1}>
            <p className="text-text-secondary mt-4 text-base leading-relaxed">{description}</p>
          </RevealOnScroll>
        </div>
      </div>
    </Section>
  );
}
