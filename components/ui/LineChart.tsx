import type { SeriesPoint } from '@/lib/preview-data';
import { buildAreaPath, buildSmoothPath, scalePoints } from '@/utils/chart';
import { cn } from '@/utils/cn';

interface LineChartProps {
  points: SeriesPoint[];

  color?: string;

  showArea?: boolean;

  markLast?: boolean;

  gradientId: string;

  ariaLabel: string;
  className?: string;
}

const WIDTH = 320;
const HEIGHT = 132;
const PADDING = 12;
const AXIS_ROOM = 18;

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

      <path d={linePath} pathLength={1} className="chart-once" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

      {markLast && lastPoint ? (
        <>
          <circle cx={lastPoint.x} cy={lastPoint.y} r="4" fill="var(--color-bg-primary)" />
          <circle cx={lastPoint.x} cy={lastPoint.y} r="3" fill={color} />
        </>
      ) : null}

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
