'use client';

import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { memo, useEffect, useState } from 'react';

/*
 * Polygon outlines, all drawn in a shared 0–100 viewBox so a single `size`
 * scales them. Strokes are non-scaling, so every shape keeps a hairline edge
 * whatever size it is drawn at.
 */
const POLYGON = {
  triangle: '50,4 96,88 4,88',
  hexagon: '50,3 91,26 91,74 50,97 9,74 9,26',
  pentagon: '50,4 96,38 78,92 22,92 4,38',
  diamond: '50,2 94,50 50,98 6,50',
  quadA: '12,20 88,6 96,72 26,94',
  quadB: '6,34 62,4 94,44 40,96',
} as const;

interface GeoShape {
  id: string;
  points: string;
  /** Position within the fixed viewport layer. Values outside 0–100% clip at the edges. */
  left: string;
  top: string;
  /** Rendered edge length in px. */
  size: number;
  /** Parallax multiplier applied to scrollY — larger reads as nearer. */
  depth: number;
  /** Seconds for one full rotation. */
  spin: number;
  reverse?: boolean;
  stroke: string;
}

/*
 * Eight shapes at four depths. Slower shapes sit high in the viewport and
 * barely move; faster ones start low or below the fold and drift up through
 * the page as it scrolls.
 */
const DESKTOP_SHAPES: GeoShape[] = [
  { id: 'g-1', points: POLYGON.hexagon, left: '-7%', top: '54%', size: 460, depth: 0.1, spin: 76, stroke: 'rgba(255,70,85,0.11)' },
  { id: 'g-2', points: POLYGON.triangle, left: '68%', top: '70%', size: 520, depth: 0.16, spin: 62, reverse: true, stroke: 'rgba(255,70,85,0.1)' },
  { id: 'g-3', points: POLYGON.quadA, left: '22%', top: '96%', size: 300, depth: 0.24, spin: 48, stroke: 'rgba(255,70,85,0.09)' },
  { id: 'g-4', points: POLYGON.pentagon, left: '82%', top: '16%', size: 600, depth: 0.06, spin: 84, reverse: true, stroke: 'rgba(255,70,85,0.1)' },
  { id: 'g-5', points: POLYGON.diamond, left: '44%', top: '36%', size: 240, depth: 0.2, spin: 44, stroke: 'rgba(255,70,85,0.09)' },
  { id: 'g-6', points: POLYGON.quadB, left: '-12%', top: '10%', size: 420, depth: 0.08, spin: 70, stroke: 'rgba(255,70,85,0.11)' },
  { id: 'g-7', points: POLYGON.hexagon, left: '56%', top: '112%', size: 340, depth: 0.3, spin: 52, reverse: true, stroke: 'rgba(255,70,85,0.08)' },
  { id: 'g-8', points: POLYGON.triangle, left: '4%', top: '84%', size: 220, depth: 0.18, spin: 56, stroke: 'rgba(255,70,85,0.09)' },
];

/*
 * Below 768px: three shapes, all slow. Fewer composited layers and shorter
 * transforms keep the scroll cheap on a phone.
 */
const MOBILE_SHAPES: GeoShape[] = [
  { id: 'g-1', points: POLYGON.hexagon, left: '-18%', top: '58%', size: 300, depth: 0.06, spin: 76, stroke: 'rgba(255,70,85,0.06)' },
  { id: 'g-4', points: POLYGON.pentagon, left: '68%', top: '12%', size: 340, depth: 0.04, spin: 84, reverse: true, stroke: 'rgba(255,70,85,0.05)' },
  { id: 'g-8', points: POLYGON.triangle, left: '10%', top: '96%', size: 220, depth: 0.1, spin: 56, stroke: 'rgba(255,70,85,0.05)' },
];

const DESKTOP_QUERY = '(min-width: 768px)';

/**
 * Fixed field of thin-stroked polygons behind the page. Each shape drifts at
 * its own rate as the page scrolls and rotates on its own slow cycle.
 * Decorative only — never hit-tested, never announced.
 */
export const BackgroundGeometry = memo(function BackgroundGeometry() {
  const { scrollY } = useScroll();
  const reduceMotion = useReducedMotion();

  /*
   * Starts on the mobile set so the server and the first client render agree,
   * then widens once the media query can actually be read.
   */
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const query = window.matchMedia(DESKTOP_QUERY);
    const sync = () => setIsDesktop(query.matches);

    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  const shapes = isDesktop ? DESKTOP_SHAPES : MOBILE_SHAPES;

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {shapes.map((shape) => (
        <GeometryShape
          key={shape.id}
          shape={shape}
          scrollY={scrollY}
          reduceMotion={reduceMotion ?? false}
        />
      ))}
    </div>
  );
});

interface GeometryShapeProps {
  shape: GeoShape;
  /** Owned by the parent — `useScroll` is called once for the whole layer. */
  scrollY: MotionValue<number>;
  reduceMotion: boolean;
}

function GeometryShape({ shape, scrollY, reduceMotion }: GeometryShapeProps) {
  const y = useTransform(scrollY, (value) => (reduceMotion ? 0 : value * -shape.depth));

  return (
    <motion.div
      className="absolute"
      style={{
        y,
        left: shape.left,
        top: shape.top,
        width: shape.size,
        height: shape.size,
      }}
    >
      <svg
        viewBox="0 0 100 100"
        className="geo-spin h-full w-full"
        style={{
          animationDuration: `${shape.spin}s`,
          animationDirection: shape.reverse ? 'reverse' : 'normal',
        }}
        fill="none"
        focusable="false"
      >
        <polygon
          points={shape.points}
          stroke={shape.stroke}
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </motion.div>
  );
}
