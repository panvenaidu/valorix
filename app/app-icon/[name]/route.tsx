import { appIcon } from '@/lib/app-icon';

const SIZES: Record<string, number> = { '192': 192, '512': 512, maskable: 512 };

export const dynamic = 'force-static';
export function generateStaticParams() {
  return Object.keys(SIZES).map((name) => ({ name }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const size = SIZES[(await params).name] ?? 192;
  return appIcon(size);
}
