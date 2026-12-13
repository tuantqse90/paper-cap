// The Paper Cap model. Pure functions: no network, no clock.
//
// "Can leave" is the cash side of a token's pools: the SOL and stablecoins that sit opposite the token.
// Nobody can pull more than that out by selling, whatever the market cap says.
//
// To price a sale of a given size we treat that cash as one constant product pool at the current price.
// It is exact for constant product pools, which arbitrage keeps at one price. For concentrated pools it
// understates what a small sale gets, and the cap is still exact.

/** Tokens that count as cash when they sit on the other side of a pool. */
export const CASH: Record<string, string> = {
  So11111111111111111111111111111111111111112: 'SOL',
  EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v: 'USDC',
  Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB: 'USDT',
  '2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo': 'PYUSD',
  USDSwr9ApdHk5bvJKMjzff41FfuX8bSxdKcR81vTwcA: 'USDS',
  USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB: 'USD1',
  '2u1tszSeqZ3qBWF3uNGPFc8TzMk2tdiwknnRMWGWjGWH': 'USDG',
  J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn: 'JitoSOL',
  mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So: 'mSOL',
  jupSoLaHXQiZZTSfEWMTRRgpnyFm8f6sZdosWBjx93v: 'JupSOL',
  bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1: 'bSOL',
  BNso1VUJnh4zcfpZa6986Ea66P6TCp59hvtNJ8b1X85: 'BNSOL',
  Bybit2vBJGhPF52GBdNaQfUJ6ZpThSgHBobjWZpLPb4B: 'bbSOL',
  '5oVNBeEEQvYi1cX3ir8Dx5n1P7pdxydbGF2X4TxVusJm': 'INF',
  Dso1bDeDjCQxTrWHqUUi63oBvV7Mdm6WaobLbQ7gnPQ: 'dSOL',
  '9zNQRsGLjNKwCUU5Gq5LR8beUCPzQMVMqKAi3SSZh54u': 'FDUSD',
};
export const isCash = (mint: string) => mint in CASH;

export type PoolSides = {
  base: string;
  quote: string;
  reserveUsd: number;
  /** USD value of each side, from the pool's token balances. Null when CoinGecko has no composition for the pool. */
  baseUsd: number | null;
  quoteUsd: number | null;
};

export type PoolCash = {
  /** USD of cash a seller of the token can take out of this pool. */
  cash: number;
  /** USD of the token itself sitting in the pool. */
  tokenSide: number;
  /** What the token is paired with. */
  against: 'cash' | 'token' | 'none';
  /** True when the split had to be assumed (half of the reserve) for lack of balances. */
  estimated: boolean;
};

export function poolCash(p: PoolSides, token: string): PoolCash {
  const isBase = p.base === token;
  const isQuote = p.quote === token;
  if (!isBase && !isQuote) return { cash: 0, tokenSide: 0, against: 'none', estimated: false };
  const other = isBase ? p.quote : p.base;
  const otherUsd = isBase ? p.quoteUsd : p.baseUsd;
  const ownUsd = isBase ? p.baseUsd : p.quoteUsd;
  const reserve = Number.isFinite(p.reserveUsd) && p.reserveUsd > 0 ? p.reserveUsd : 0;
  if (!isCash(other)) {
    return { cash: 0, tokenSide: ownUsd ?? reserve / 2, against: 'token', estimated: ownUsd == null };
  }
  if (otherUsd == null || !Number.isFinite(otherUsd)) {
    return { cash: reserve / 2, tokenSide: reserve / 2, against: 'cash', estimated: true };
  }
  return { cash: Math.max(0, otherUsd), tokenSide: Math.max(0, ownUsd ?? 0), against: 'cash', estimated: false };
}

/** Cash received for selling `size` dollars of the token (at today's price) into `cash` dollars of pool cash. */
export function got(cash: number, size: number): number {
  if (!(cash > 0) || !(size > 0)) return 0;
  return (cash * size) / (cash + size);
}

/** How far the price falls after that sale, 0..1. */
export function drop(cash: number, size: number): number {
  if (!(size > 0)) return 0;
  if (!(cash > 0)) return 1;
  return 1 - (cash / (cash + size)) ** 2;
}

/** Share of the paper value lost by selling, 0..1. */
export function haircut(cash: number, size: number): number {
  if (!(size > 0)) return 0;
  return 1 - got(cash, size) / size;
}

/** The sale that moves the price down by `d` (0..1), in dollars of paper value. */
export function sizeForDrop(cash: number, d: number): number {
  if (!(cash > 0) || !(d > 0)) return 0;
  if (d >= 1) return Infinity;
  return cash * (1 / Math.sqrt(1 - d) - 1);
}

/** Market cap over the cash that can leave. Null when there is no cash to speak of (under a dollar). */
export function paperRatio(cap: number, cash: number): number | null {
  if (!(cap > 0)) return null;
  if (!(cash >= 1)) return null;
  return cap / cash;
}

export function median(xs: number[]): number | null {
  const a = xs.filter((x) => Number.isFinite(x)).sort((x, y) => x - y);
  if (!a.length) return null;
  const m = a.length >> 1;
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}
