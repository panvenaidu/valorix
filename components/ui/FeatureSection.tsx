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
  /** Places the mockup on the right at lg and above. Sections alternate. */
  reversed?: boolean;
  className?: string;
}

/** Horizontal travel (px) for the mockup's entrance. */
const MOCKUP_TRAVEL = 40;

/**
 * One feature: a mockup on one side, copy on the other, alternating down the
 * page. Stacks to a single column below lg with the mockup always first.
 */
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
        {/* The mockup enters from whichever side it sits on. */}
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
