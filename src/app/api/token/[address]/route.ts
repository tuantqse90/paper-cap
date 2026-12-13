import { NextResponse } from 'next/server';
import { NotAToken, token } from '@/lib/data';
import { isAddress } from '@/lib/fmt';

/** One token as JSON: cap, cash, pools, holders. */
export async function GET(_: Request, { params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  if (!isAddress(address)) return NextResponse.json({ error: 'Not a Solana address' }, { status: 400 });
  try {
    const t = await token(address);
    return NextResponse.json({ ...t, source: 'CoinGecko API' }, { headers: { 'cache-control': 'public, max-age=120', 'access-control-allow-origin': '*' } });
  } catch (err) {
    if (err instanceof NotAToken) return NextResponse.json({ error: 'No such token on Solana' }, { status: 404 });
    console.error('[api/token]', address, err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'No data right now' }, { status: 503 });
  }
}
