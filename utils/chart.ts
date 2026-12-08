export interface ChartPoint {
  x: number;
  y: number;
}

interface ScaleOptions {
  width: number;
  height: number;

  padding: number;
}

const round = (n: number) => Math.round(n * 100) / 100;

export function scalePoints(values: number[], options: ScaleOptions): ChartPoint[] {
  if (values.length === 0) return [];

  const { width, height, padding } = options;
  const min = Math.min(...values);
  const max = Math.max(...values);

  const span = max - min || 1;

  const innerWidth = width - padding * 2;
  const innerHeight = height - padding * 2;
  const step = values.length > 1 ? innerWidth / (values.length - 1) : 0;

  return values.map((value, index) => ({
    x: round(padding + step * index),
    y: round(padding + innerHeight - ((value - min) / span) * innerHeight),
  }));
}

export function buildSmoothPath(points: ChartPoint[], tension = 0.8): string {
  const first = points[0];
  if (!first) return '';
  if (points.length === 1) return `M ${first.x} ${first.y}`;

  let path = `M ${first.x} ${first.y}`;

  for (let i = 0; i < points.length - 1; i += 1) {
    const current = points[i];
    const next = points[i + 1];
    if (!current || !next) break;

    // Clamp the neighbour lookups at the ends of the series.
    const previous = points[i - 1] ?? current;
    const after = points[i + 2] ?? next;

    const c1x = current.x + ((next.x - previous.x) / 6) * tension;
    const c1y = current.y + ((next.y - previous.y) / 6) * tension;
    const c2x = next.x - ((after.x - current.x) / 6) * tension;
    const c2y = next.y - ((after.y - current.y) / 6) * tension;

    path += ` C ${round(c1x)} ${round(c1y)}, ${round(c2x)} ${round(c2y)}, ${next.x} ${next.y}`;
  }

  return path;
}

/** Close a line path down to the baseline so it can be filled as an area. */
export function buildAreaPath(points: ChartPoint[], baselineY: number, tension = 0.8): string {
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last) return '';

  return `${buildSmoothPath(points, tension)} L ${last.x} ${baselineY} L ${first.x} ${baselineY} Z`;
}

/**
 * Plain-language summary of a series' start, end and direction — for a
 * LineChart's `aria-label`. `subject` names what's being charted (e.g.
 * "Combat score trend"); `span` names the window it covers (e.g. "across
 * the last 10 matches").
 */
export function describeSeriesTrend(values: number[], subject: string, span: string): string {
  const first = values[0];
  const last = values[values.length - 1];
  if (first === undefined || last === undefined) return `${subject}, ${span}.`;

  const direction = last > first ? 'rising' : last < first ? 'falling' : 'holding steady';
  return `${subject}, ${span}, ${direction} from ${first} to ${last}.`;
}
