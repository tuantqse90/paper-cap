// Finds wallets that sit in the top holders of several tokens, for the Wallet screen sample.
import fs from 'node:fs';
// The key comes from the environment: node --env-file=../.env.local wallets.mjs
const KEY = process.env.COINGECKO_API_KEY;
if (!KEY) throw new Error('COINGECKO_API_KEY is not set');
const B = 'https://pro-api.coingecko.com/api/v3';
const get = async (p) => { const r = await fetch(B+p,{headers:{'x-cg-pro-api-key':KEY}}); if(!r.ok) return {__err:r.status,__body:(await r.text()).slice(0,200)}; return r.json(); };
const { ALL, got, usd } = await import('./lib.mjs');
const seen = {};
for (const o of ALL){
  const h = await get(`/onchain/networks/solana/tokens/${o.addr}/top_holders?holders=40`);
  const hs = h?.data?.attributes?.holders;
  if (!hs){ console.log('ERR', o.symbol, JSON.stringify(h).slice(0,160)); continue; }
  for (const x of hs){ const paper = +x.amount*o.oc.price; (seen[x.address] ||= []).push({sym:o.symbol,name:o.name,rank:x.rank,label:x.label,pct:+x.percentage,amt:+x.amount,paper,got:got(o.q,paper)}); }
}
fs.writeFileSync('wallets.json', JSON.stringify(seen));
const top = Object.entries(seen).map(([a,l])=>({a,l,n:l.length,paper:l.reduce((s,x)=>s+x.paper,0),got:l.reduce((s,x)=>s+x.got,0)})).sort((x,y)=>y.n-x.n).slice(0,14);
for (const w of top) console.log(w.a.slice(0,8), 'tokens',w.n,'paper',usd(w.paper),'exit',usd(w.got), w.l.map(x=>x.sym+(x.label?'('+x.label+')':'')).join(' ').slice(0,150));
