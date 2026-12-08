'use client';

import Link from 'next/link';
import { FUTURE_FEATURES } from '@/lib/constants';
import { AnalyticsMockup } from '@/components/preview/AnalyticsMockup';
import { DashboardMockup } from '@/components/preview/DashboardMockup';
import { InsightsMockup } from '@/components/preview/InsightsMockup';
import { MatchHistoryMockup } from '@/components/preview/MatchHistoryMockup';
import { ProfileMockup } from '@/components/preview/ProfileMockup';
import { ProgressMockup } from '@/components/preview/ProgressMockup';
import { FeatureSection } from '@/components/ui/FeatureSection';
import { GlassCard } from '@/components/ui/GlassCard';
import { RevealOnScroll } from '@/components/ui/RevealOnScroll';
import { Section } from '@/components/ui/Section';
import { useEntranceAnimation } from '@/hooks/useEntranceAnimation';

export interface AgentMetadata {
  image: string;
  role: string;
}

export function VisionPreview({ agentMetadata }: { agentMetadata: Record<string, AgentMetadata> }) {
  const headingRef = useEntranceAnimation<HTMLHeadingElement>({
    variant: 'scale',
    duration: 1200,
    delay: 200,
  });

  return (
    <>
      <Section className="max-w-6xl">
        <div
          className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2"
          aria-hidden="true"
        >
          <div className="bg-brand/5 h-[420px] w-[680px] max-w-[90vw] rounded-full blur-[120px]" />
        </div>

        <div className="relative z-10 mx-auto max-w-2xl text-center">
          <RevealOnScroll>
            <p className="text-brand text-xs font-semibold tracking-[0.18em] uppercase">
              Product preview
            </p>
            <h1
              ref={headingRef}
              className="text-text-primary mt-4 text-3xl font-semibold tracking-tight text-balance sm:text-4xl md:text-5xl"
            >
              This is what Valorix looks like
            </h1>
          </RevealOnScroll>

          <RevealOnScroll delay={0.1}>
            <p className="text-text-secondary mx-auto mt-5 max-w-xl text-base leading-relaxed sm:text-lg">
              The screens below are the real interface. The numbers in them are placeholder data —
              Riot API access is still pending.
            </p>
          </RevealOnScroll>
        </div>

        <RevealOnScroll className="relative z-10 mt-12 sm:mt-16" y={32} delay={0.2}>
          <div className="origin-top [transform:perspective(2400px)_rotateX(7deg)]">
            <DashboardMockup />
          </div>
        </RevealOnScroll>
      </Section>

      <Section aria-labelledby="what-heading">
        <div className="mx-auto max-w-3xl">
          <RevealOnScroll>
            <h2
              id="what-heading"
              className="text-brand text-xs font-semibold tracking-[0.18em] uppercase"
            >
              What Valorix does
            </h2>
          </RevealOnScroll>

          <RevealOnScroll delay={0.1}>
            <p className="text-text-primary mt-5 text-xl leading-relaxed font-medium text-balance sm:text-2xl">
              Valorix is a VALORANT improvement platform, not a stats tracker. It reads your match
              history and turns it into things you can act on — where rounds go wrong, which habits
              cost you games, and whether the fixes are working. The statistics are the input, not
              the point.
            </p>
          </RevealOnScroll>
        </div>
      </Section>

      <FeatureSection
        id="profile"
        eyebrow="Player profile"
        title="Your rank, your agents, your numbers"
        description="Rank progress, the agents you actually play, and the handful of figures worth watching — on one screen, without digging through tabs."
        mockup={<ProfileMockup agentMetadata={agentMetadata} />}
      />

      <FeatureSection
        id="matches"
        eyebrow="Match history"
        title="Every match, with the detail that matters"
        description="A filterable history with round score, K/D/A and combat score on every row. Enough to find the specific game you have in mind, and enough to see the shape of a session."
        mockup={<MatchHistoryMockup />}
        reversed
      />

      <FeatureSection
        id="analytics"
        eyebrow="Performance analytics"
        title="Charts that answer one question each"
        description="Combat score over time, where your shots actually land, and which maps you win on. Every chart earns its place by answering something specific."
        mockup={<AnalyticsMockup />}
      />

      <FeatureSection
        id="insights"
        eyebrow="Insights"
        title="Observations, written in plain language"
        description="Valorix looks for patterns across your matches and states them as sentences. Each observation carries the sample size it came from, so you can judge how much to trust it."
        mockup={<InsightsMockup />}
        reversed
      />

      <FeatureSection
        id="progress"
        eyebrow="Progress tracking"
        title="Whether you are actually improving"
        description="Rank rating across the act, with the milestones you have passed and the next one still ahead. A slower, more honest read than a number that swings after every game."
        mockup={<ProgressMockup />}
      />

      <Section aria-labelledby="later-heading" className="max-w-6xl">
        <div className="mb-8">
          <RevealOnScroll>
            <h2 id="later-heading" className="text-text-secondary text-sm font-semibold">
              Coming later
            </h2>
          </RevealOnScroll>

          <RevealOnScroll delay={0.1}>
            <p className="text-text-tertiary mt-2 max-w-lg text-sm leading-relaxed">
              Explored after production approval, and only once the core above is solid.
            </p>
          </RevealOnScroll>
        </div>

        <div className="grid gap-8 sm:grid-cols-2">
          {FUTURE_FEATURES.map((feature, index) => (
            <RevealOnScroll key={feature.title} delay={index * 0.08}>
              <GlassCard title={feature.title} description={feature.description} locked />
            </RevealOnScroll>
          ))}
        </div>
      </Section>

      <Section
        aria-labelledby="status-heading"
        className="flex flex-col items-center gap-8 text-center"
      >
        <div className="mx-auto max-w-xl">
          <RevealOnScroll>
            <h2 id="status-heading" className="text-text-secondary text-sm font-semibold">
              Where things stand
            </h2>
          </RevealOnScroll>

          <RevealOnScroll delay={0.1}>
            <p className="text-text-tertiary mt-3 text-sm leading-relaxed">
              Valorix uses Riot&apos;s official API, and our production access request is still
              under review. Everything on this page is a preview of planned functionality rather
              than live data. When approval lands, these screens fill with your matches.
            </p>
          </RevealOnScroll>
        </div>

        <RevealOnScroll delay={0.1}>
          <Link
            href="/"
            className="border-border bg-surface/50 text-text-secondary hover:bg-surface hover:text-text-primary hover:border-border-hover rounded-full border px-6 py-2.5 text-sm font-medium transition-colors"
          >
            &larr; Back home
          </Link>
        </RevealOnScroll>
        <RevealOnScroll delay={0.16}>
          <Link
            href="/catalog"
            className="border-border bg-surface/50 text-text-secondary hover:bg-surface hover:text-text-primary hover:border-border-hover rounded-full border px-6 py-2.5 text-sm font-medium transition-colors"
          >
            Browse the VALORANT catalog &rarr;
          </Link>
        </RevealOnScroll>
      </Section>
    </>
  );
}
