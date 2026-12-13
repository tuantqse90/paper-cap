import fs from 'node:fs';
// The key comes from the environment: node --env-file=../.env.local holders.mjs
const KEY = process.env.COINGECKO_API_KEY;
if (!KEY) throw new Error('COINGECKO_API_KEY is not set');
const B = 'https://pro-api.coingecko.com/api/v3';
const get = async (p) => { const r = await fetch(B+p,{headers:{'x-cg-pro-api-key':KEY}}); if(!r.ok) return {__err:r.status,__body:(await r.text()).slice(0,300)}; return r.json(); };
const data = JSON.parse(fs.readFileSync('data.json','utf8'));
const f = n => n==null?'-':n>=1e9?(n/1e9).toFixed(2)+'B':n>=1e6?(n/1e6).toFixed(2)+'M':n>=1e3?(n/1e3).toFixed(1)+'K':n.toFixed(0);
const want = ['WIF','FARTCOIN','USELESS','DOG','TRUMP','BONK','PENGU','MELANIA'];
let first = true;
for (const o of data){
  const R = o.pools.reduce((s,p)=>s+(p.reserve||0),0);
  o.Q = R/2; o.exit10 = o.Q*(1-Math.sqrt(0.9)); o.exit25=o.Q*(1-Math.sqrt(0.75)); o.exit50=o.Q*(1-Math.sqrt(0.5));
  o.ratio = o.mcap/o.exit25; o.npools=o.pools.length;
  o.xTok = o.Q/o.oc.price;
  if (!want.includes(o.symbol)) continue;
  const h = await get(`/onchain/networks/solana/tokens/${o.addr}/top_holders?holders=10`);
  const info = await get(`/onchain/networks/solana/tokens/${o.addr}/info`);
  if (first){ console.log('RAW top_holders sample:', JSON.stringify(h).slice(0,900)); console.log('RAW info.holders:', JSON.stringify(info?.data?.attributes?.holders)); first=false; }
  const hs = h?.data?.attributes?.holders || [];
  o.holderCount = info?.data?.attributes?.holders?.count; o.dist = info?.data?.attributes?.holders?.distribution_percentage;
  o.holders = hs.map(x=>{ const amt=+x.amount; const paper=amt*o.oc.price; const got=o.Q*amt/(o.xTok+amt); const after=(o.xTok/(o.xTok+amt))**2; return {rank:x.rank,address:x.address,label:x.label,pct:+x.percentage,amt,paper,got,drop:1-after,value:+x.value}; });
  console.log('\n'+o.symbol,'holders',o.holderCount,'dist',JSON.stringify(o.dist), h.__err?JSON.stringify(h):'');
  for (const x of o.holders) console.log('  #'+x.rank, (x.address||'').slice(0,6), String(x.label||'').slice(0,22).padEnd(22), x.pct.toFixed(2)+'%','paper',f(x.paper).padStart(8),'exit',f(x.got).padStart(8),'drop',(x.drop*100).toFixed(0)+'%');
}
console.log('\nSYMBOL       mcap     Q(quote)  exit10   exit25   exit50  ratio25 chg24');
for (const o of data) console.log(o.symbol.padEnd(10),f(o.mcap).padStart(8),f(o.Q).padStart(9),f(o.exit10).padStart(8),f(o.exit25).padStart(8),f(o.exit50).padStart(8),(o.ratio.toFixed(0)+'x').padStart(8),(o.chg24||0).toFixed(1));
const T = data.reduce((s,o)=>s+o.mcap,0), E=data.reduce((s,o)=>s+o.exit25,0), QQ=data.reduce((s,o)=>s+o.Q,0);
console.log('\nTOTAL mcap',f(T),'exit25',f(E),'quote',f(QQ),'ratio',(T/E).toFixed(0));
fs.writeFileSync('data2.json',JSON.stringify(data,null,1));
