import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://loepkbtbbtjfsfrwwnas.supabase.co';
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_V0sShRK3RlYyZ3stX9tqNA_f9N-s7uh';

/** Daily cron: one tiny read so the free Supabase project is never paused for inactivity. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const response = await fetch(`${SUPABASE}/rest/v1/lineups?select=id&limit=1`, {
    headers: { apikey: KEY },
    cache: 'no-store',
  }).catch(() => null);
  return NextResponse.json({ ok: Boolean(response?.ok) }, { headers: { 'Cache-Control': 'no-store' } });
}
