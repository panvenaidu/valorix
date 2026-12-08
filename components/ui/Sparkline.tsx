import { buildSmoothPath, scalePoints } from '@/utils/chart';
import { cn } from '@/utils/cn';

interface SparklineProps {
  values: number[];

  color?: string;
  className?: string;
}

const WIDTH = 72;
const HEIGHT = 22;

export function Sparkline({ values, color = 'var(--color-text-tertiary)', className }: SparklineProps) {
  const points = scalePoints(values, { width: WIDTH, height: HEIGHT, padding: 3 });
  const path = buildSmoothPath(points);
  if (!path) return null;

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className={cn('h-[22px] w-[72px] shrink-0 overflow-visible', className)}
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path d={path} stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
