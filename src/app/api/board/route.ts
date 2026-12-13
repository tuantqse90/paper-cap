import { NextResponse } from 'next/server';
import { board, boardKey } from '@/lib/data';
import { refreshing } from '@/lib/cache';

export const dynamic = 'force-dynamic';

/** The leaderboard as JSON: /api/board?set=memes. With &meta=1, only when it was built and whether a rebuild runs. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const set = q.get('set') || undefined;
  try {
    const b = await board(set);
    if (q.get('meta')) return NextResponse.json({ at: b.at, refreshing: refreshing(boardKey(set)) }, { headers: { 'cache-control': 'no-store' } });
    return NextResponse.json({ ...b, source: 'CoinGecko API' }, { headers: { 'cache-control': 'public, max-age=300', 'access-control-allow-origin': '*' } });
  } catch (err) {
    console.error('[api/board]', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'No data right now' }, { status: 503 });
  }
}
