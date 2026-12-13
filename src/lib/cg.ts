// CoinGecko API client: one place for the key, the rate, retries and caching.
import { cached, type CacheOpt } from './cache';

const KEY = process.env.COINGECKO_API_KEY || '';
const PLAN = (process.env.COINGECKO_PLAN || 'pro').toLowerCase();
const BASE = PLAN === 'demo' ? 'https://api.coingecko.com/api/v3' : 'https://pro-api.coingecko.com/api/v3';
const HEADER = PLAN === 'demo' ? 'x-cg-demo-api-key' : 'x-cg-pro-api-key';
const MAX = Number(process.env.CG_CONCURRENCY || 6);
const DAILY_CAP = Number(process.env.CG_DAILY_CAP || 40000);
// Background work (rebuilding a board) is paced, so it never eats the whole rate limit of the key.
const LOW_GAP = 60_000 / Number(process.env.CG_BACKGROUND_RPM || 300);

export class CgError extends Error {
  constructor(public status: number, public path: string, message: string) {
    super(message);
    this.name = 'CgError';
  }
}

type State = { active: number; queue: (() => void)[]; low: (() => void)[]; day: string; calls: number; nextLow: number };
const g = globalThis as unknown as { __pcCg?: State };
const st: State = g.__pcCg ?? (g.__pcCg = { active: 0, queue: [], low: [], day: '', calls: 0, nextLow: 0 });
st.low ??= [];
st.nextLow ??= 0;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Two lanes share the slots: a page someone is waiting for goes ahead of a board being rebuilt in the background.
async function slot<T>(low: boolean, fn: () => Promise<T>): Promise<T> {
  if (st.active >= MAX) await new Promise<void>((r) => (low ? st.low : st.queue).push(r));
  st.active++;
  try {
    return await fn();
  } finally {
    st.active--;
    (st.queue.shift() ?? st.low.shift())?.();
  }
}

function spend(path: string) {
  const day = new Date().toISOString().slice(0, 10);
  if (st.day !== day) {
    st.day = day;
    st.calls = 0;
  }
  if (st.calls >= DAILY_CAP) throw new CgError(429, path, 'Daily CoinGecko call cap reached');
  st.calls++;
}

async function raw(path: string, low: boolean): Promise<unknown> {
  if (!KEY) throw new CgError(401, path, 'COINGECKO_API_KEY is not set');
  for (let attempt = 0; ; attempt++) {
    if (low) {
      const now = Date.now(), at = Math.max(now, st.nextLow);
      st.nextLow = at + LOW_GAP;
      if (at > now) await sleep(at - now);
    }
    const res = await slot(low, async () => {
      spend(path);
      return fetch(BASE + path, { headers: { [HEADER]: KEY, accept: 'application/json' }, cache: 'no-store', signal: AbortSignal.timeout(20000) });
    });
    if (res.status === 429 && attempt < 4) {
      await sleep(1200 * (attempt + 1));
      continue;
    }
    if (res.status >= 500 && attempt < 2) {
      await sleep(600);
      continue;
    }
    if (!res.ok) {
      const body = (await res.text()).slice(0, 200);
      throw new CgError(res.status, path, `CoinGecko ${res.status} for ${path.split('?')[0]}: ${body}`);
    }
    return res.json();
  }
}

/** GET a CoinGecko path. Cached for ttlSec; 0 means not at all. `low` queues behind interactive requests. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function cg(path: string, ttlSec: number, opt: CacheOpt & { low?: boolean } = {}): Promise<any> {
  return cached('cg:' + path, ttlSec, () => raw(path, Boolean(opt.low)), opt);
}

export const cgCallsToday = () => st.calls;
