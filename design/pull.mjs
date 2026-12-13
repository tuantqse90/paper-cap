import fs from 'node:fs';
// The key comes from the environment: node --env-file=../.env.local pull.mjs
const KEY = process.env.COINGECKO_API_KEY;
if (!KEY) throw new Error('COINGECKO_API_KEY is not set');
const B = 'https://pro-api.coingecko.com/api/v3';
const get = async (p) => {
  for (let i=0;i<4;i++){
    const r = await fetch(B+p,{headers:{'x-cg-pro-api-key':KEY,accept:'application/json'}});
    if (r.status===429){ await new Promise(s=>setTimeout(s,1500)); continue; }
    if (!r.ok) return {__err:r.status, __body:(await r.text()).slice(0,200)};
    return r.json();
  }
  return {__err:429};
};
const cats = ['solana-meme-coins'];
let coins = [];
for (const c of cats){
  const m = await get(`/coins/markets?vs_currency=usd&category=${c}&order=market_cap_desc&per_page=40&page=1`);
  if (m.__err){ console.log('markets err',c,m); continue; }
  coins.push(...m);
}
console.log('markets:',coins.length);
const out = [];
for (const c of coins){
  const d = await get(`/coins/${c.id}?localization=false&tickers=false&market_data=false&community_data=false&developer_data=false&sparkline=false`);
  const addr = d?.platforms?.solana;
  if (!addr){ continue; }
  const t = await get(`/onchain/networks/solana/tokens/${addr}`);
  const a = t?.data?.attributes;
  if (!a){ console.log('token err',c.symbol,t.__err); continue; }
  const pools = [];
  for (let pg=1; pg<=2; pg++){
    const p = await get(`/onchain/networks/solana/tokens/${addr}/pools?page=${pg}&sort=h24_volume_usd_desc`);
    if (p.__err || !p.data?.length) break;
    for (const x of p.data) pools.push({name:x.attributes.name, dex:x.relationships?.dex?.data?.id, reserve:+x.attributes.reserve_in_usd, vol:+x.attributes.volume_usd?.h24, addr:x.attributes.address});
    if (p.data.length<20) break;
  }
  out.push({id:c.id,symbol:c.symbol.toUpperCase(),name:c.name,image:c.image,mcap:c.market_cap,fdv:c.fully_diluted_valuation,price:c.current_price,chg24:c.price_change_percentage_24h,addr,
    oc:{price:+a.price_usd,fdv:+a.fdv_usd,mcap:a.market_cap_usd?+a.market_cap_usd:null,totalReserve:+a.total_reserve_in_usd,supply:a.normalized_total_supply?+a.normalized_total_supply:null,decimals:a.decimals,vol24:+a.volume_usd?.h24}, pools});
}
fs.writeFileSync('data.json',JSON.stringify(out,null,1));
const f = n => n>=1e9?(n/1e9).toFixed(2)+'B':n>=1e6?(n/1e6).toFixed(1)+'M':n>=1e3?(n/1e3).toFixed(0)+'K':n.toFixed(0);
for (const o of out){
  const R = o.pools.reduce((s,p)=>s+(p.reserve||0),0);
  console.log(o.symbol.padEnd(10), 'mcap',f(o.mcap).padStart(8),'poolsum',f(R).padStart(8),'totRes',f(o.oc.totalReserve).padStart(8),'pools',String(o.pools.length).padStart(3),'top',o.pools[0]?.dex, f(o.pools[0]?.reserve||0));
}
