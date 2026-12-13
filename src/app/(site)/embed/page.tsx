import type { Metadata } from 'next';
import EmbedBuilder from '@/components/EmbedBuilder';
import { token } from '@/lib/data';
import { isAddress } from '@/lib/fmt';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Embed', description: 'A live Paper Cap widget for any Solana token, for a newsletter or a blog.' };
const WIF = 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm';

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const q = (await searchParams).token;
  const mint = q && isAddress(q) ? q : WIF;
  let symbol = '';
  try {
    symbol = (await token(mint)).symbol;
  } catch {}
  return (
    <>
      <section style={{ padding: '64px 0 48px' }}>
        <h1 className="title">Embed it</h1>
      </section>
      <EmbedBuilder token={mint} symbol={symbol} />
    </>
  );
}
