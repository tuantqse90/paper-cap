// Extra pulls for the charts: sparklines, pool stats, OHLCV, holders over time, recent trades.
import fs from 'node:fs';
// The key comes from the environment: node --env-file=../.env.local pull2.mjs
const KEY = process.env.COINGECKO_API_KEY;
if (!KEY) throw new Error('COINGECKO_API_KEY is not set');
const B = 'https://pro-api.coingecko.com/api/v3';
const get = async (p) => { const r = await fetch(B+p,{headers:{'x-cg-pro-api-key':KEY}}); if(!r.ok) return {__err:r.status,__body:(await r.text()).slice(0,240)}; return r.json(); };
const data = JSON.parse(fs.readFileSync('data.json','utf8'));
const out = {};
const m = await get(`/coins/markets?vs_currency=usd&category=solana-meme-coins&order=market_cap_desc&per_page=40&page=1&sparkline=true&price_change_percentage=24h,7d,30d`);
out.spark = Object.fromEntries((m.__err?[]:m).map(c=>[c.symbol.toUpperCase(),{s:c.sparkline_in_7d?.price?.filter((_,i)=>i%4===0).map(v=>+v.toPrecision(5)),d7:c.price_change_percentage_7d_in_currency,d30:c.price_change_percentage_30d_in_currency,d1:c.price_change_percentage_24h_in_currency,vol:c.total_volume,ath:c.ath,athChg:c.ath_change_percentage}]));
console.log('spark', Object.keys(out.spark).length, m.__err||'');
const wif = data.find(o=>o.symbol==='WIF');
const pools = [...wif.pools].sort((a,b)=>b.reserve-a.reserve).slice(0,5);
out.pools = [];
for (const p of pools){
  const d = await get(`/onchain/networks/solana/pools/${p.addr}?include=dex`);
  const a = d?.data?.attributes; if(!a){ console.log('pool err', JSON.stringify(d).slice(0,200)); continue; }
  out.pools.push({addr:p.addr,dex:p.dex,a});
}
console.log('POOL ATTR KEYS', Object.keys(out.pools[0].a).join(','));
console.log(JSON.stringify(out.pools[0].a).slice(0,1800));
const main = pools[0].addr;
for (const [k,path] of [['day',`/onchain/networks/solana/pools/${main}/ohlcv/day?limit=120`],['hour',`/onchain/networks/solana/pools/${main}/ohlcv/hour?aggregate=4&limit=180`]]){
  const d = await get(path); out[k] = d?.data?.attributes?.ohlcv_list || null; console.log(k, out[k]?.length, d.__err?JSON.stringify(d):'', JSON.stringify(out[k]?.slice(0,2)));
}
const hc = await get(`/onchain/networks/solana/tokens/${wif.addr}/holders_chart?days=30`);
console.log('holders_chart', JSON.stringify(hc).slice(0,400));
out.holdersChart = hc?.data?.attributes?.holders_list || hc;
const tr = await get(`/onchain/networks/solana/pools/${main}/trades?trade_volume_in_usd_greater_than=2000`);
out.trades = (tr?.data||[]).map(t=>t.attributes);
console.log('trades', out.trades.length, JSON.stringify(out.trades[0]||tr).slice(0,500));
const info = await get(`/onchain/networks/solana/pools/${main}/info`);
console.log('pool info', JSON.stringify(info).slice(0,700));
out.poolInfo = info;
const ti = await get(`/onchain/networks/solana/tokens/${wif.addr}/info`);
console.log('token info', JSON.stringify(ti?.data?.attributes).slice(0,900));
out.tokenInfo = ti?.data?.attributes;
fs.writeFileSync('extra.json', JSON.stringify(out));
