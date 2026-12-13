import { NextResponse } from 'next/server';
import { cg, CgError } from '@/lib/cg';
import { isAddress } from '@/lib/fmt';

/** An address can be a token or a wallet: send it to the right page. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get('q') || '').trim();
  const to = (path: string) => NextResponse.redirect(new URL(path, url.origin), 307);
  if (!isAddress(q)) return to('/');
  try {
    await cg(`/onchain/networks/solana/tokens/${q}`, 120);
    return to('/token/' + q);
  } catch (err) {
    if (err instanceof CgError && err.status === 404) return to('/wallet/' + q);
    return to('/token/' + q);
  }
}
