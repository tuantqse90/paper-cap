// What the pages show, assembled from CoinGecko API calls and the model.
/* eslint-disable @typescript-eslint/no-explicit-any */
import fs from 'node:fs';
import path from 'node:path';
import { cached } from './cache';
import { cg, CgError } from './cg';
import { CASH, got, haircut, isCash, median, paperRatio, poolCash } from './model';
import { walletTokens } from './solana';

const NET = '/onchain/networks/solana';
const num = (v: unknown): number => {
  const n = typeof v === 'string' ? parseFloat(v) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) ? n : 0;
};
const numOrNull = (v: unknown): number | null => (v == null || v === '' ? null : Number.isFinite(Number(v)) ? Number(v) : null);
const strip = (id: string | undefined) => (id || '').replace(/^solana_/, '');
const chunk = <T,>(xs: T[], n: number): T[][] => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));

// ---------------------------------------------------------------- pools

export type Pool = {
  address: string;
  name: string;
  dex: string;
  base: string;
  quote: string;
  reserveUsd: number;
  baseUsd: number | null;
  quoteUsd: number | null;
  volume24: number;
  buys: number;
  sells: number;
  traders: number;
  locked: number | null;
  createdAt: string | null;
  feePct: number | null;
  change24: number | null;
  cash: number;
  tokenSide: number;
  against: 'cash' | 'token' | 'none';
  estimated: boolean;
};

export type Liquidity = {
  /** Cash that can leave: the SOL and stablecoin side of every pool read. */
  cash: number;
  /** Total reserves CoinGecko reports for those pools, both sides. */
  reserve: number;
  /** Cash that had to be assumed for lack of balances. */
  estimatedCash: number;
  pools: Pool[];
  /** True when the token has more pools than were read. */
  more: boolean;
};

const DEX_NAME: Record<string, string> = { pumpswap: 'PumpSwap', 'raydium-clmm': 'Raydium CLMM', 'meteora-damm-v2': 'Meteora DAMM v2', 'meteora-dbc': 'Meteora DBC', 'pump-fun': 'Pump.fun', 'raydium-launchlab': 'Raydium LaunchLab', 'orca': 'Orca', 'raydium': 'Raydium', 'meteora': 'Meteora' };
function dexName(id: string, included: any[] | undefined): string {
  const hit = included?.find((i) => i.type === 'dex' && i.id === id)?.attributes?.name;
  if (hit) return hit;
  if (DEX_NAME[id]) return DEX_NAME[id];
  return id ? id.replace(/(^|-)([a-z])/g, (_, a, b) => (a ? ' ' : '') + b.toUpperCase()) : 'Unknown';
}

function parsePool(d: any, included: any[] | undefined, token: string): Pool {
  const a = d.attributes || {};
  const rel = d.relationships || {};
  const t = a.transactions?.h24 || {};
  const dex = rel.dex?.data?.id || '';
  const sides = {
    base: strip(rel.base_token?.data?.id),
    quote: strip(rel.quote_token?.data?.id),
    reserveUsd: num(a.reserve_in_usd),
    baseUsd: numOrNull(a.base_token_liquidity_usd),
    quoteUsd: numOrNull(a.quote_token_liquidity_usd),
  };
  return {
    address: a.address,
    name: String(a.name || '').replace(/\$/g, ''),
    dex: dexName(dex, included),
    ...sides,
    volume24: num(a.volume_usd?.h24),
    buys: t.buys || 0,
    sells: t.sells || 0,
    traders: t.unique_traders ?? (t.buyers || 0) + (t.sellers || 0),
    locked: numOrNull(a.locked_liquidity_percentage),
    createdAt: a.pool_created_at || null,
    feePct: numOrNull(a.pool_fee_percentage),
    change24: numOrNull(a.price_change_percentage?.h24),
    ...poolCash(sides, token),
  };
}

/**
 * The pools of a token and the cash in them.
 *
 * CoinGecko lists a token's pools by volume, 20 a page, and serves 10 pages. Some of the largest pools of a token
 * trade nothing in a day and sit on the last pages, so every page is read. Every pool read then gets its real
 * balances, 40 pools a call. A pool whose balances do not come back is assumed to be half cash, and counted as such.
 */
export function liquidity(token: string, opt: { low?: boolean } = {}): Promise<Liquidity> {
  const low = opt.low;
  return cached(`liq:${token}`, 1800, async () => {
    // The raw pages are not cached: the result below is.
    const page = (pg: number) => cg(`${NET}/tokens/${token}/pools?page=${pg}&include=base_token,quote_token,dex`, 0, { low });
    const full = (r: any) => (r.data || []).length === 20;
    const got: any[] = [await page(1)];
    if (full(got[0])) got.push(...(await Promise.all([2, 3].map(page))));
    if (got.length === 3 && full(got[2])) got.push(...(await Promise.all([4, 5, 6, 7, 8, 9, 10].map((pg) => page(pg).catch(() => ({ data: [] }))))));
    const listed = got.flatMap((r) => r.data || []);
    const inc = got.flatMap((r) => r.included || []);
    const more = got.length === 10 && full(got[9]);
    const seen = new Set<string>();
    const uniq = listed.filter((d) => d.attributes?.address && !seen.has(d.attributes.address) && seen.add(d.attributes.address));
    uniq.sort((x, y) => num(y.attributes.reserve_in_usd) - num(x.attributes.reserve_in_usd));
    // Dust is not worth a call: pools under a dollar keep the half-cash assumption.
    const worth = uniq.filter((d) => num(d.attributes.reserve_in_usd) >= 1).map((d) => d.attributes.address as string);
    const comp = new Map<string, any>();
    await Promise.all(
      chunk(worth, 40).map(async (part) => {
        try {
          const r = await cg(`${NET}/pools/multi/${part.join(',')}?include=base_token,quote_token,dex&include_composition=true`, 0, { low });
          for (const d of r.data || []) comp.set(d.attributes.address, d);
          inc.push(...(r.included || []));
        } catch (err) {
          if (!(err instanceof CgError) || err.status === 429) throw err;
        }
      }),
    );
    const pools = uniq.map((d) => parsePool(comp.get(d.attributes.address) || d, inc, token));
    pools.sort((x, y) => y.cash - x.cash || y.reserveUsd - x.reserveUsd);
    return {
      cash: pools.reduce((s, p) => s + p.cash, 0),
      reserve: pools.reduce((s, p) => s + p.reserveUsd, 0),
      estimatedCash: pools.reduce((s, p) => s + (p.estimated ? p.cash : 0), 0),
      pools,
      more,
    };
  }, { disk: true, staleSec: 6 * 3600 });
}

// ---------------------------------------------------------------- exchanges

export type CexDepth = { bids: number; asks: number; venues: number; top: { name: string; pair: string; bids: number }[] };

/** Order book depth within 2% on centralised exchanges, as the exchanges report it to CoinGecko. */
export function cexDepth(coinId: string, opt: { low?: boolean } = {}): Promise<CexDepth | null> {
  return cached(`cex:${coinId}`, 12 * 3600, async () => {
    const r = await cg(`/coins/${coinId}/tickers?depth=true&order=volume_desc&page=1`, 0, { low: opt.low });
    const rows = (r.tickers || []).filter((t: any) => !t.is_stale && !t.is_anomaly && String(t.base).length <= 12 && String(t.target).length <= 12 && num(t.cost_to_move_down_usd) > 0);
    if (!rows.length) return null;
    const top = [...rows].sort((a: any, b: any) => num(b.cost_to_move_down_usd) - num(a.cost_to_move_down_usd)).slice(0, 5);
    return {
      bids: rows.reduce((s: number, t: any) => s + num(t.cost_to_move_down_usd), 0),
      asks: rows.reduce((s: number, t: any) => s + num(t.cost_to_move_up_usd), 0),
      venues: new Set(rows.map((t: any) => t.market?.identifier)).size,
      top: top.map((t: any) => ({ name: t.market?.name || '', pair: `${t.base}/${t.target}`, bids: num(t.cost_to_move_down_usd) })),
    };
  }, { disk: true, staleSec: 7 * 86400 });
}

// ---------------------------------------------------------------- the board

export const SETS = [
  { id: 'memes', label: 'Memecoins', category: 'solana-meme-coins', noun: 'Solana memecoins' },
  { id: 'pump', label: 'Pump.fun', category: 'pump-fun', noun: 'Pump.fun tokens' },
  { id: 'bonk', label: 'LetsBonk', category: 'letsbonk-fun-ecosystem', noun: 'LetsBonk tokens' },
  { id: 'believe', label: 'Believe', category: 'believe-app-ecosystem', noun: 'Believe tokens' },
  { id: 'moonshot', label: 'Moonshot', category: 'moonshot-ecosystem', noun: 'Moonshot tokens' },
] as const;
export type SetId = (typeof SETS)[number]['id'];
export const setOf = (id: string | undefined) => SETS.find((s) => s.id === id) || SETS[0];

export type Row = {
  id: string;
  address: string;
  symbol: string;
  name: string;
  image: string;
  price: number;
  cap: number;
  d1: number | null;
  d7: number | null;
  spark: number[];
  volume: number;
  cash: number;
  /** What screeners show as liquidity: both sides of every pool. */
  reserve: number;
  ratio: number | null;
  pools: number;
  estimated: boolean;
  cex: number | null;
};

export type Board = {
  set: string;
  label: string;
  noun: string;
  at: number;
  rows: Row[];
  /** Coins of the category left out, and why. */
  skipped: { otherChain: number; noAddress: number; failed: number };
  totals: { cap: number; cash: number; reserve: number; median: number | null; over100: number; pools: number; volume: number };
};

type Meta = { solana: string | null; native: string | null };
/** Where a coin lives: its Solana mint and its home chain. Changes rarely, so it is kept for a week. */
function coinMeta(id: string): Promise<Meta> {
  return cached(`meta:${id}`, 7 * 86400, async () => {
    const d = await cg(`/coins/${id}?localization=false&tickers=false&market_data=false&community_data=false&developer_data=false&sparkline=false`, 0, { low: true });
    return { solana: d.platforms?.solana || null, native: d.asset_platform_id || null };
  }, { disk: true, staleSec: 30 * 86400 });
}

export async function buildBoard(setId: string): Promise<Board> {
  const set = setOf(setId);
  const markets: any[] = await cg(`/coins/markets?vs_currency=usd&category=${set.category}&order=market_cap_desc&per_page=100&page=1&sparkline=true&price_change_percentage=24h,7d`, 0, { low: true });
  const skipped = { otherChain: 0, noAddress: 0, failed: 0 };
  /** One coin of the category as a row, null when it does not belong on the board. Throws when the data did not come. */
  const rowOf = async (c: any): Promise<Row | null> => {
    const cap = num(c.market_cap) || num(c.fully_diluted_valuation);
    if (!(cap > 0)) return null;
    const meta = await coinMeta(c.id);
    if (!meta.solana) return skipped.noAddress++, null;
    // A token whose home is another chain keeps its liquidity there: its Solana pools say nothing about it.
    if (meta.native !== 'solana') return skipped.otherChain++, null;
    if (isCash(meta.solana)) return null;
    const [liq, cex] = await Promise.all([liquidity(meta.solana, { low: true }), cexDepth(c.id, { low: true }).catch(() => null)]);
    const spark: number[] = (c.sparkline_in_7d?.price || []).filter((_: number, i: number) => i % 4 === 0).map((v: number) => +v.toPrecision(5));
    return {
      id: c.id,
      address: meta.solana,
      symbol: String(c.symbol || '').toUpperCase(),
      name: c.name,
      image: c.image,
      price: num(c.current_price),
      cap,
      d1: numOrNull(c.price_change_percentage_24h_in_currency),
      d7: numOrNull(c.price_change_percentage_7d_in_currency),
      spark,
      volume: num(c.total_volume),
      cash: liq.cash,
      reserve: liq.reserve,
      ratio: paperRatio(cap, liq.cash),
      pools: liq.pools.length,
      estimated: liq.estimatedCash > liq.cash * 0.2,
      cex: cex?.bids ?? null,
    };
  };
  const again: any[] = [];
  const rows = (await Promise.all(markets.map((c) => rowOf(c).catch(() => (again.push(c), null))))).filter((r): r is Row => r !== null);
  // A coin that failed gets one more try, one at a time, before it is left out and counted.
  for (const c of again) {
    try {
      const r = await rowOf(c);
      if (r) rows.push(r);
    } catch {
      skipped.failed++;
    }
  }
  rows.sort((a, b) => b.cap - a.cap);
  const ratios = rows.map((r) => r.ratio).filter((r): r is number => r != null);
  return {
    set: set.id,
    label: set.label,
    noun: set.noun,
    at: Date.now(),
    rows,
    skipped,
    totals: {
      cap: rows.reduce((s, r) => s + r.cap, 0),
      cash: rows.reduce((s, r) => s + r.cash, 0),
      reserve: rows.reduce((s, r) => s + r.reserve, 0),
      median: median(ratios),
      over100: rows.filter((r) => r.ratio == null || r.ratio >= 100).length,
      pools: rows.reduce((s, r) => s + r.pools, 0),
      volume: rows.reduce((s, r) => s + r.volume, 0),
    },
  };
}

/** How long a board is served before it is rebuilt. A rebuild reads about 1,500 CoinGecko responses. */
export const BOARD_TTL = Number(process.env.BOARD_TTL_SEC || 6 * 3600);
export const boardKey = (setId?: string) => `board:${setOf(setId).id}`;

/** The snapshot shipped in data/seed: real numbers with their own timestamp, shown until live data is in. */
function seedOf(setId: string): { at: number; value: unknown } | null {
  try {
    const b = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'seed', `board-${setId}.json`), 'utf8')) as Board;
    return b?.rows?.length ? { at: b.at, value: b } : null;
  } catch {
    return null;
  }
}

export function board(setId?: string): Promise<Board> {
  const set = setOf(setId);
  return cached(boardKey(set.id), BOARD_TTL, () => buildBoard(set.id), { disk: true, staleSec: 3 * 86400, seed: () => seedOf(set.id) });
}

// ---------------------------------------------------------------- one token

export type Candle = [time: number, open: number, high: number, low: number, close: number, volume: number];
export type Holder = { rank: number; address: string; label: string | null; share: number; paper: number; got: number; cut: number; pool: boolean };
export type TokenPage = {
  address: string;
  symbol: string;
  name: string;
  image: string | null;
  coinId: string | null;
  price: number;
  cap: number;
  capBasis: 'Market cap' | 'Fully diluted';
  fdv: number | null;
  volume24: number;
  change: { d1: number | null; d7: number | null; d30: number | null };
  ath: number | null;
  athChange: number | null;
  holdersCount: number | null;
  distribution: { label: string; share: number }[];
  mintAuthority: boolean | null;
  freezeAuthority: boolean | null;
  liq: Liquidity;
  ratio: number | null;
  main: Pool | null;
  h4: Candle[];
  d1: Candle[];
  holders: Holder[];
  holdersChart: [number, number][];
  cex: CexDepth | null;
  at: number;
};

const candles = (r: any): Candle[] =>
  [...(r?.data?.attributes?.ohlcv_list || [])].reverse().map((c: number[]) => [c[0], +c[1].toPrecision(6), +c[2].toPrecision(6), +c[3].toPrecision(6), +c[4].toPrecision(6), Math.round(c[5])] as Candle);

const authority = (v: unknown): boolean | null => (v == null || v === 'unknown' ? null : !(v === 'no' || v === false));

export class NotAToken extends Error {}

async function buildToken(address: string): Promise<TokenPage> {
  let tok: any;
  try {
    tok = await cg(`${NET}/tokens/${address}`, 120);
  } catch (err) {
    if (err instanceof CgError && err.status === 404) throw new NotAToken(address);
    throw err;
  }
  const a = tok.data.attributes;
  const [info, liq, holdersRaw, chartRaw] = await Promise.all([
    cg(`${NET}/tokens/${address}/info`, 3600).catch(() => null),
    liquidity(address),
    cg(`${NET}/tokens/${address}/top_holders?holders=40`, 900).catch(() => null),
    cg(`${NET}/tokens/${address}/holders_chart?days=30`, 3600).catch(() => null),
  ]);
  const ia = info?.data?.attributes || {};
  const coinId: string | null = a.coingecko_coin_id || ia.coingecko_coin_id || null;
  const main = liq.pools[0] || null;
  const [h4, d1, coin, cex] = await Promise.all([
    main ? cg(`${NET}/pools/${main.address}/ohlcv/hour?aggregate=4&limit=180`, 300).catch(() => null) : null,
    main ? cg(`${NET}/pools/${main.address}/ohlcv/day?limit=120`, 900).catch(() => null) : null,
    coinId ? cg(`/coins/${coinId}?localization=false&tickers=false&community_data=false&developer_data=false&sparkline=false`, 600).catch(() => null) : null,
    coinId ? cexDepth(coinId).catch(() => null) : null,
  ]);
  const price = num(a.price_usd);
  const md = coin?.market_data;
  const capCg = num(md?.market_cap?.usd) || num(a.market_cap_usd);
  const fdv = numOrNull(a.fdv_usd);
  const cap = capCg || fdv || 0;
  const day = candles(d1);
  const back = (n: number): number | null => (day.length > n && day[day.length - 1 - n][4] > 0 ? (day[day.length - 1][4] / day[day.length - 1 - n][4] - 1) * 100 : null);
  const dist = ia.holders?.distribution_percentage;
  const holders: Holder[] = (holdersRaw?.data?.attributes?.holders || []).map((h: any) => {
    const paper = num(h.amount) * price;
    const pool = h.label === 'LP' || liq.pools.some((p) => p.address === h.address);
    return { rank: h.rank, address: h.address, label: h.label && h.label !== 'LP' ? String(h.label) : null, share: num(h.percentage), paper, got: got(liq.cash, paper), cut: haircut(liq.cash, paper), pool };
  });
  return {
    address,
    symbol: String(a.symbol || '').replace(/\$/g, '').toUpperCase(),
    name: a.name || ia.name || '',
    image: ia.image_url && ia.image_url !== 'missing.png' ? ia.image_url : a.image_url && a.image_url !== 'missing.png' ? a.image_url : null,
    coinId,
    price,
    cap,
    capBasis: capCg ? 'Market cap' : 'Fully diluted',
    fdv,
    volume24: num(a.volume_usd?.h24),
    change: {
      d1: numOrNull(md?.price_change_percentage_24h) ?? main?.change24 ?? null,
      d7: numOrNull(md?.price_change_percentage_7d) ?? back(7),
      d30: numOrNull(md?.price_change_percentage_30d) ?? back(30),
    },
    ath: numOrNull(md?.ath?.usd),
    athChange: numOrNull(md?.ath_change_percentage?.usd),
    holdersCount: numOrNull(ia.holders?.count),
    distribution: dist
      ? [
          { label: 'Top 10', share: num(dist.top_10) },
          { label: '11 to 20', share: num(dist['11_20']) },
          { label: '21 to 40', share: num(dist['21_40']) },
          { label: 'Everyone else', share: num(dist.rest) },
        ]
      : [],
    mintAuthority: authority(ia.mint_authority),
    freezeAuthority: authority(ia.freeze_authority),
    liq,
    ratio: paperRatio(cap, liq.cash),
    main,
    h4: candles(h4),
    d1: day,
    holders,
    holdersChart: (chartRaw?.data?.attributes?.token_holders_list || []).map((r: [string, number]) => [Date.parse(r[0]), r[1]] as [number, number]),
    cex,
    at: Date.now(),
  };
}

export function token(address: string): Promise<TokenPage> {
  return cached(`token:${address}`, 600, () => buildToken(address), { staleSec: 3600 });
}

// ---------------------------------------------------------------- a wallet

export type Bag = { mint: string; symbol: string; name: string; image: string | null; amount: number; price: number; paper: number; cash: number; got: number; cut: number; rank: number | null };
export type WalletPage = {
  address: string;
  at: number;
  bags: Bag[];
  paper: number;
  got: number;
  /** SOL and stablecoins held: already cash. */
  cashHeld: number;
  /** Token balances with no market to speak of, left out. */
  noMarket: number;
  /** True when the wallet holds more tokens than were priced. */
  truncated: boolean;
};

const MAX_MINTS = 900;
const MAX_BAGS = 30;

async function buildWallet(address: string): Promise<WalletPage> {
  const w = await walletTokens(address);
  const sol = num((await cg('/simple/price?ids=solana&vs_currencies=usd', 120)).solana?.usd);
  const mints = w.holdings.slice(0, MAX_MINTS);
  const prices = new Map<string, number>();
  await Promise.all(
    chunk(mints, 30).map(async (part) => {
      try {
        const r = await cg(`/onchain/simple/networks/solana/token_price/${part.map((h) => h.mint).join(',')}`, 120);
        for (const [mint, p] of Object.entries(r.data?.attributes?.token_prices || {})) prices.set(mint, num(p));
      } catch {}
    }),
  );
  let cashHeld = (w.lamports / 1e9) * sol;
  const valued = mints
    .map((h) => ({ ...h, price: prices.get(h.mint) || 0, paper: h.amount * (prices.get(h.mint) || 0) }))
    .filter((h) => {
      if (isCash(h.mint)) return (cashHeld += h.paper), false;
      return h.paper >= 1;
    })
    .sort((x, y) => y.paper - x.paper);
  const top = valued.slice(0, MAX_BAGS + 10);
  const meta = new Map<string, any>();
  await Promise.all(
    chunk(top, 30).map(async (part) => {
      try {
        const r = await cg(`${NET}/tokens/multi/${part.map((h) => h.mint).join(',')}`, 300);
        for (const d of r.data || []) meta.set(d.attributes.address, d.attributes);
      } catch {}
    }),
  );
  let noMarket = valued.length - top.length;
  const live = top.filter((h) => {
    const m = meta.get(h.mint);
    if (m && num(m.total_reserve_in_usd) >= 100) return true;
    return noMarket++, false;
  });
  const picked = live.slice(0, MAX_BAGS);
  noMarket += live.length - picked.length;
  const bags = (
    await Promise.all(
      picked.map(async (h, i): Promise<Bag | null> => {
        const m = meta.get(h.mint);
        try {
          const liq = await liquidity(h.mint);
          let rank: number | null = null;
          if (i < 8) {
            const hs = await cg(`${NET}/tokens/${h.mint}/top_holders?holders=40`, 900).catch(() => null);
            rank = hs?.data?.attributes?.holders?.find((x: any) => x.address === address)?.rank ?? null;
          }
          return {
            mint: h.mint,
            symbol: String(m.symbol || '').replace(/\$/g, '').toUpperCase(),
            name: m.name || '',
            image: m.image_url && m.image_url !== 'missing.png' ? m.image_url : null,
            amount: h.amount,
            price: h.price,
            paper: h.paper,
            cash: liq.cash,
            got: got(liq.cash, h.paper),
            cut: haircut(liq.cash, h.paper),
            rank,
          };
        } catch {
          return null;
        }
      }),
    )
  ).filter((b): b is Bag => b !== null);
  bags.sort((x, y) => y.paper - x.paper);
  return {
    address,
    at: Date.now(),
    bags,
    paper: bags.reduce((s, b) => s + b.paper, 0),
    got: bags.reduce((s, b) => s + b.got, 0),
    cashHeld,
    noMarket,
    truncated: w.holdings.length > MAX_MINTS,
  };
}

export function wallet(address: string): Promise<WalletPage> {
  return cached(`wallet:${address}`, 300, () => buildWallet(address), { staleSec: 1800 });
}

// ---------------------------------------------------------------- search

export type Hit = { address: string; symbol: string; name: string; image: string | null; reserve: number };

export function search(q: string): Promise<Hit[]> {
  const query = q.trim().slice(0, 60);
  if (query.length < 2) return Promise.resolve([]);
  return cached(`search:${query.toLowerCase()}`, 300, async () => {
    const r = await cg(`/onchain/search/pools?query=${encodeURIComponent(query)}&network=solana&include=base_token&page=1`, 300);
    const tokens = new Map<string, any>();
    for (const i of r.included || []) if (i.type === 'token') tokens.set(i.id, i.attributes);
    const out = new Map<string, Hit>();
    for (const p of r.data || []) {
      const t = tokens.get(p.relationships?.base_token?.data?.id);
      if (!t || isCash(t.address)) continue;
      const reserve = num(p.attributes?.reserve_in_usd);
      const cur = out.get(t.address);
      if (cur) cur.reserve += reserve;
      else out.set(t.address, { address: t.address, symbol: String(t.symbol || '').replace(/\$/g, ''), name: t.name || '', image: t.image_url && t.image_url !== 'missing.png' ? t.image_url : null, reserve });
    }
    return [...out.values()].sort((x, y) => y.reserve - x.reserve).slice(0, 8);
  });
}

export { CASH };
