import { card, cardSize } from '@/lib/card';
import { token } from '@/lib/data';
import { day, isAddress, ratio, usd } from '@/lib/fmt';

export const alt = 'What the token is worth on paper, and the cash that can leave';
export const size = cardSize;
export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  if (!isAddress(address)) return card({ label: 'Paper Cap', paper: 'Market cap', real: 'Cash', share: 0.03, left: 'Solana tokens', right: 'Data by CoinGecko' });
  const t = await token(address);
  return card({
    label: t.symbol,
    image: t.image,
    paper: usd(t.cap),
    real: usd(t.liq.cash),
    share: t.cap > 0 ? t.liq.cash / t.cap : 0,
    leftStrong: t.ratio == null ? 'No cash' : ratio(t.ratio),
    left: t.ratio == null ? 'in the pools' : 'paper ratio',
    right: `${day(t.at, { year: true })}, data by CoinGecko`,
  });
}
