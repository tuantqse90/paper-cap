// Manual check against the live APIs: npx tsx --env-file=.env.local scripts/live.mts [what]
import { board, liquidity, search, token, wallet } from '../src/lib/data';
import { cgCallsToday } from '../src/lib/cg';
import { ratio, usd } from '../src/lib/fmt';

const what = process.argv[2] || 'all';
const WIF = 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm';
const MEL = 'FUAfBo2jgks6gB4Z4LfZkqSZgzNucisEHqnNebaRxM1P';
const t0 = Date.now();
const lap = (s: string) => console.log(`\n== ${s}  [${((Date.now() - t0) / 1000).toFixed(1)}s, ${cgCallsToday()} calls]`);

if (what === 'all' || what === 'liq') {
  for (const [n, a] of [['WIF', WIF], ['MELANIA', MEL], ['BONK', 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'], ['TRUMP', '6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN'], ['PENGU', '2zMMhcVQEXDtdE6vsFS7S7D5oUodfJHE8vd1gnBouauv']] as const) {
    const l = await liquidity(a);
    lap(`liquidity ${n}`);
    console.log('cash', usd(l.cash), 'reserve', usd(l.reserve), 'estimated', usd(l.estimatedCash), 'pools', l.pools.length, 'more', l.more);
    for (const p of l.pools.slice(0, 6)) console.log('  ', p.name.padEnd(18), p.dex.padEnd(14), 'res', usd(p.reserveUsd).padStart(8), 'cash', usd(p.cash).padStart(8), 'token', usd(p.tokenSide).padStart(8), p.against, p.estimated ? 'EST' : '');
  }
}
if (what === 'all' || what === 'token') {
  const t = await token(WIF);
  lap('token WIF');
  console.log(t.symbol, t.name, 'price', t.price, 'cap', usd(t.cap), t.capBasis, 'fdv', usd(t.fdv), 'ratio', ratio(t.ratio), 'cash', usd(t.liq.cash));
  console.log('change', t.change, 'ath', t.ath, t.athChange, 'holders', t.holdersCount, 'dist', JSON.stringify(t.distribution), 'mint', t.mintAuthority, 'freeze', t.freezeAuthority);
  console.log('main', t.main?.name, t.main?.dex, 'h4', t.h4.length, 'd1', t.d1.length, 'holders', t.holders.length, 'chart', t.holdersChart.length, 'cex', t.cex && usd(t.cex.bids), t.cex?.venues, t.cex?.top.map((x) => x.name + ' ' + usd(x.bids)).join(', '));
  for (const h of t.holders.slice(0, 5)) console.log('  #' + h.rank, h.address.slice(0, 6), h.label, h.pool ? 'POOL' : '', h.share.toFixed(2) + '%', usd(h.paper), usd(h.got), Math.round(h.cut * 100) + '%');
}
if (what === 'all' || what === 'search') {
  const s = await search('bonk');
  lap('search bonk');
  console.log(s.map((h) => `${h.symbol} ${h.address.slice(0, 6)} ${usd(h.reserve)}`).join(' | '));
}
if (what === 'all' || what === 'wallet') {
  const w = await wallet(process.argv[3] || 'CLNEVwuSAiGsvPtE74yLhda4beNfd8qfZXVKkUcAJZDL');
  lap('wallet');
  console.log('paper', usd(w.paper), 'got', usd(w.got), 'cashHeld', usd(w.cashHeld), 'bags', w.bags.length, 'noMarket', w.noMarket, 'truncated', w.truncated);
  for (const b of w.bags.slice(0, 10)) console.log('  ', b.symbol.padEnd(10), usd(b.paper).padStart(8), usd(b.got).padStart(8), Math.round(b.cut * 100) + '%', 'rank', b.rank);
}
if (what === 'all' || what === 'board') {
  const b = await board(process.argv[3] || 'memes');
  lap('board ' + b.set);
  console.log('rows', b.rows.length, 'skipped', b.skipped, 'cap', usd(b.totals.cap), 'cash', usd(b.totals.cash), 'median', ratio(b.totals.median), 'over100', b.totals.over100, 'pools', b.totals.pools);
  for (const r of b.rows.slice(0, 25)) console.log('  ', r.symbol.padEnd(10), usd(r.cap).padStart(8), usd(r.cash).padStart(8), ratio(r.ratio).padStart(7), 'cex', usd(r.cex).padStart(8), r.estimated ? 'EST' : '', r.pools);
}
