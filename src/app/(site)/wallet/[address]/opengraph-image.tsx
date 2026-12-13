import { card, cardSize } from '@/lib/card';
import { wallet } from '@/lib/data';
import { day, isAddress, short, usd } from '@/lib/fmt';

export const alt = 'What a wallet holds on paper, and what it could sell for';
export const size = cardSize;
export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  const w = isAddress(address) ? await wallet(address).catch(() => null) : null;
  if (!w || !w.bags.length) return card({ label: 'Paper Cap', paper: 'Market cap', real: 'Cash', share: 0.03, left: 'Solana wallets', right: 'Data by CoinGecko' });
  return card({
    label: short(address),
    paper: usd(w.paper),
    real: usd(w.got),
    share: w.paper > 0 ? w.got / w.paper : 0,
    leftStrong: Math.round((1 - w.got / w.paper) * 100) + '%',
    left: `haircut on ${w.bags.length} bags`,
    right: `${day(w.at, { year: true })}, data by CoinGecko`,
  });
}
