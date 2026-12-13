// Solana RPC: what a wallet holds. Plain JSON RPC, no SDK.
import { cached } from './cache';

const RPC = process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
const TOKEN = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const TOKEN_2022 = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';

export class RpcError extends Error {}

async function rpc<T>(method: string, params: unknown[]): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(RPC, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
      cache: 'no-store',
      signal: AbortSignal.timeout(25000),
    });
    if ((res.status === 429 || res.status >= 500) && attempt < 3) {
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
      continue;
    }
    if (!res.ok) throw new RpcError(`Solana RPC ${res.status}`);
    const j = await res.json();
    if (j.error) throw new RpcError(j.error.message || 'Solana RPC error');
    return j.result as T;
  }
}

export type Holding = { mint: string; amount: number; decimals: number };
export type WalletTokens = { lamports: number; holdings: Holding[]; accounts: number };

type Parsed = { value: { account: { data: { parsed: { info: { mint: string; tokenAmount: { uiAmount: number | null; decimals: number; amount: string } } } } } }[] };

/** Every fungible token balance of a wallet, both token programs, summed per mint. */
export function walletTokens(owner: string): Promise<WalletTokens> {
  return cached('rpc:wallet:' + owner, 120, async () => {
    const [bal, a, b] = await Promise.all([
      rpc<{ value: number }>('getBalance', [owner]),
      rpc<Parsed>('getTokenAccountsByOwner', [owner, { programId: TOKEN }, { encoding: 'jsonParsed' }]),
      rpc<Parsed>('getTokenAccountsByOwner', [owner, { programId: TOKEN_2022 }, { encoding: 'jsonParsed' }]),
    ]);
    const by = new Map<string, Holding>();
    const all = [...a.value, ...b.value];
    for (const acc of all) {
      const info = acc.account.data.parsed?.info;
      if (!info) continue;
      const t = info.tokenAmount;
      const amount = t.uiAmount ?? Number(t.amount) / 10 ** t.decimals;
      if (!(amount > 0) || t.decimals === 0) continue; // empty accounts and NFTs
      const cur = by.get(info.mint);
      if (cur) cur.amount += amount;
      else by.set(info.mint, { mint: info.mint, amount, decimals: t.decimals });
    }
    return { lamports: bal.value, holdings: [...by.values()], accounts: all.length };
  });
}
