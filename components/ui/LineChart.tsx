import type { SeriesPoint } from '@/lib/preview-data';
import { buildAreaPath, buildSmoothPath, scalePoints } from '@/utils/chart';
import { cn } from '@/utils/cn';

interface LineChartProps {
  points: SeriesPoint[];
  /** Stroke/fill colour as a CSS value. */
  color?: string;
  /** Draw a soft gradient fill under the line. */
  showArea?: boolean;
  /** Mark the final point with a dot. */
  markLast?: boolean;
  /** Unique id — required so multiple gradients on one page do not collide. */
  gradientId: string;
  /**
   * What the chart shows, for screen readers — e.g. "Combat score trend
   * across the last 10 matches, rising from 198 to 301." Required, since a
   * generic fallback can't know the unit or the story the numbers tell.
   */
  ariaLabel: string;
  className?: string;
}

const WIDTH = 320;
const HEIGHT = 132;
const PADDING = 12;
const AXIS_ROOM = 18;

/**
 * Line/area chart drawn by hand. Horizontal grid lines, a smooth path, and
 * sparse x labels — restrained enough to read as real product UI.
 */
export function LineChart({
  points,
  color = 'var(--color-brand)',
  showArea = true,
  markLast = true,
  gradientId,
  ariaLabel,
  className,
}: LineChartProps) {
  const values = points.map((point) => point.value);
  const scaled = scalePoints(values, {
    width: WIDTH,
    height: HEIGHT - AXIS_ROOM,
    padding: PADDING,
  });

  const linePath = buildSmoothPath(scaled);
  if (!linePath) return null;

  const baselineY = HEIGHT - AXIS_ROOM - PADDING;
  const areaPath = buildAreaPath(scaled, baselineY);
  const lastPoint = scaled[scaled.length - 1];

  // Label the first, middle and last ticks only — a full axis is too noisy here.
  const labelIndexes = new Set([0, Math.floor((points.length - 1) / 2), points.length - 1]);

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className={cn('h-auto w-full', className)}
      fill="none"
      role="img"
      aria-label={ariaLabel}
      focusable="false"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Horizontal grid */}
      {[0, 0.5, 1].map((fraction) => {
        const y = PADDING + (baselineY - PADDING) * fraction;
        return (
          <line
            key={fraction}
            x1={PADDING}
            y1={y}
            x2={WIDTH - PADDING}
            y2={y}
            stroke="var(--color-border)"
            strokeWidth="1"
          />
        );
      })}

      {showArea ? <path d={areaPath} fill={`url(#${gradientId})`} /> : null}

      <path d={linePath} stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

      {markLast && lastPoint ? (
        <>
          <circle cx={lastPoint.x} cy={lastPoint.y} r="4" fill="var(--color-bg-primary)" />
          <circle cx={lastPoint.x} cy={lastPoint.y} r="3" fill={color} />
        </>
      ) : null}

      {/* Sparse x-axis labels */}
      {points.map((point, index) => {
        const scaledPoint = scaled[index];
        if (!scaledPoint || !labelIndexes.has(index)) return null;
        const anchor = index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle';
        return (
          <text
            key={point.label}
            x={scaledPoint.x}
            y={HEIGHT - 4}
            textAnchor={anchor}
            fill="var(--color-text-tertiary)"
            fontSize="9"
          >
            {point.label}
          </text>
        );
      })}
    </svg>
  );
}
