import { NextResponse } from 'next/server';
import { cgCallsToday } from '@/lib/cg';

export const dynamic = 'force-dynamic';

/** For the container health check: is the server up, is a key set, how much of the day's budget is spent. */
export function GET() {
  return NextResponse.json({ ok: true, key: Boolean(process.env.COINGECKO_API_KEY), callsToday: cgCallsToday() });
}
