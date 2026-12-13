import { card, cardSize } from '@/lib/card';
import { board } from '@/lib/data';
import { day, usd } from '@/lib/fmt';

export const alt = 'Solana memecoins: market cap on paper against the cash that can leave';
export const size = cardSize;
export const contentType = 'image/png';
export const dynamic = 'force-dynamic';

export default async function Image() {
  const b = await board();
  const t = b.totals;
  return card({
    label: 'Solana memecoins',
    paper: usd(t.cap),
    real: usd(t.cash),
    share: t.cap > 0 ? t.cash / t.cap : 0,
    leftStrong: String(b.rows.length),
    left: 'tokens',
    right: `${day(b.at, { year: true })}, data by CoinGecko`,
  });
}
