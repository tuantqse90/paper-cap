import fs from 'node:fs';
import { by, LOGO, NAMES, usd, ratio, got, short, head, tail, nav, footer, bar, ROOT, WRAP, PAPER, HOT, MUTE, LINE } from './lib.mjs';
const EX = JSON.parse(fs.readFileSync(new URL('./extra.json', import.meta.url), 'utf8'));
const o = by('WIF'), q = o.q, price = o.oc.price, sp = EX.spark.WIF, ti = EX.tokenInfo;
const DEX = { raydium: 'Raydium', orca: 'Orca', meteora: 'Meteora', 'raydium-clmm': 'Raydium CLMM', pumpswap: 'PumpSwap' };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const num = (n) => Math.round(n).toLocaleString('en-US');
const tri = (up, c) => `<svg aria-hidden="true" width="10" height="10" viewBox="0 0 10 10" style="flex: none"><path d="${up ? 'M5 1.5L9 8.5H1z' : 'M5 8.5L9 1.5H1z'}" fill="${c}"></path></svg>`;
const chg = (v, size = 16) => { const up = v >= 0, c = up ? PAPER : HOT; return `<span style="display: inline-flex; align-items: center; gap: 5px; color: ${c}; font-size: ${size}px; font-weight: 600">${tri(up, c)}${Math.abs(v).toFixed(Math.abs(v) >= 10 ? 1 : 2)}%</span>`; };
// exit curve
const W = 1120, HH = 300, TOP = 28, BOT = 36, L0 = 3, L1 = Math.log10(2.5e7), YM = q * 1.16;
const X = (s) => (Math.log10(s) - L0) / (L1 - L0) * W;
const Y = (v) => TOP + (1 - v / YM) * (HH - TOP - BOT);
const pts = (f, to) => { const a = []; for (let i = 0; i <= 120; i++) { const s = 10 ** (L0 + i / 120 * (L1 - L0)); if (s > to) break; a.push(X(s).toFixed(1) + ' ' + Y(f(s)).toFixed(1)); } return 'M' + a.join(' L'); };
const realPath = pts((s) => got(q, s), 1e12), paperPath = pts((s) => s, YM);
const holders = o.holders.map((h) => { const paper = h.amt * price, g = got(q, paper); return { ...h, paper, g, cut: 1 - g / paper }; });
const dots = holders.map((h) => `<circle cx="${X(h.paper).toFixed(1)}" cy="${Y(h.g).toFixed(1)}" r="4.5" fill="#0A0A0A" stroke="${PAPER}" stroke-width="1.5"></circle>`).join('');
const ticks = [[1e3, '$1K'], [1e4, '$10K'], [1e5, '$100K'], [1e6, '$1M'], [1e7, '$10M']].map(([s, l]) => `<text x="${X(s).toFixed(1)}" y="${HH - 10}" fill="${MUTE}" font-size="13" text-anchor="${s === 1e3 ? 'start' : 'middle'}">${l}</text>`).join('');
// candles, oldest first: [time, open, high, low, close, volume]
const pack = (l) => [...l].reverse().map((c) => [c[0], +c[1].toPrecision(5), +c[2].toPrecision(5), +c[3].toPrecision(5), +c[4].toPrecision(5), Math.round(c[5])]);
const H4 = pack(EX.hour), D1 = pack(EX.day);
// pools
const pools = EX.pools.map((p) => { const a = p.a, t = a.transactions.h24, d = new Date(a.pool_created_at); return { pair: a.name.replace(/\$/g, ''), dex: DEX[p.dex] || p.dex, res: +a.reserve_in_usd, vol: +a.volume_usd.h24, buys: t.buys, sells: t.sells, traders: t.unique_traders ?? (t.buyers + t.sellers), locked: a.locked_liquidity_percentage == null ? null : +a.locked_liquidity_percentage, since: MON[d.getUTCMonth()] + ' ' + d.getUTCFullYear(), ch: a.price_change_percentage }; });
const main = pools[0], sumRes = o.pools.reduce((s, p) => s + (p.reserve || 0), 0), rest = sumRes - pools.slice(0, 2).reduce((s, p) => s + p.res, 0);
const split = [[main.dex, main.res, 1], [pools[1].dex, pools[1].res, 0.55], [(o.pools.length - 2) + ' more', rest, 0.28]];
const bs = (b, s, h = 10) => `<div style="display: flex; height: ${h}px; gap: 2px"><div style="flex: ${b} 1 0; background: ${PAPER}; min-width: 2px"></div><div style="flex: ${s} 1 0; background: ${HOT}; min-width: 2px"></div></div>`;
// holders over 30 days
const hl = EX.holdersChart.data.attributes.token_holders_list.map((r) => r[1]), hmin = Math.min(...hl), hmax = Math.max(...hl);
const hPath = 'M' + hl.map((v, i) => (i / (hl.length - 1) * 300).toFixed(1) + ' ' + (8 + (1 - (v - hmin) / (hmax - hmin)) * 74).toFixed(1)).join(' L');
const dist = ti.holders.distribution_percentage, dseg = [['Top 10', +dist.top_10, 1], ['11 to 20', +dist['11_20'], 0.62], ['21 to 40', +dist['21_40'], 0.38], ['Everyone else', +dist.rest, 0.18]];
const stat = (label, value, color) => `<div style="display: flex; flex-direction: column; gap: 6px"><div style="color: ${MUTE}; font-size: 15px">${label}</div><div style="font-size: clamp(44px, 6vw, 84px); line-height: 1; font-weight: 800; letter-spacing: -0.04em; color: ${color}">${value}</div></div>`;
const live = (label, hole, color) => `<div style="display: flex; flex-direction: column; gap: 6px"><div style="color: ${MUTE}; font-size: 15px">${label}</div><div style="font-size: 44px; line-height: 1; font-weight: 800; letter-spacing: -0.03em; color: ${color}">{{${hole}}}</div></div>`;
const tile = (value, label) => `<div style="display: flex; flex-direction: column; gap: 6px"><div style="font-size: 32px; line-height: 1; font-weight: 800; letter-spacing: -0.03em">${value}</div><div style="color: ${MUTE}; font-size: 14px">${label}</div></div>`;
const kv = (k, v) => `<div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 11px 0; border-bottom: 1px solid ${LINE}; font-size: 15px"><span style="color: ${MUTE}">${k}</span><span style="font-weight: 600">${v}</span></div>`;
const h2 = (t) => `<h2 style="margin: 0; font-size: 28px; font-weight: 700; letter-spacing: -0.02em">${t}</h2>`;
const btn = `height: 44px; padding: 0 18px; border-radius: 10px; font-size: 15px; font-weight: 600; display: flex; align-items: center; text-decoration: none; box-sizing: border-box`;
const seg = `height: 36px; padding: 0 12px; border-radius: 8px; border: 0; font-size: 14px; font-weight: 600; cursor: pointer`;
const ohlc = (k, hole) => `<span style="display: inline-flex; gap: 6px"><span style="color: ${MUTE}">${k}</span><span>{{${hole}}}</span></span>`;
export const H = 3120;
export default () => head('Paper Cap token') + `
<div style="${ROOT}">
<div style="${WRAP}">
${nav('tokens')}
<section style="padding: 56px 0 44px; display: flex; align-items: center; gap: 18px; flex-wrap: wrap">
<img src="${LOGO.WIF}" alt="" style="width: 56px; height: 56px; border-radius: 50%; object-fit: cover">
<h1 style="margin: 0; font-size: 56px; line-height: 1; font-weight: 800; letter-spacing: -0.04em">WIF</h1>
<span style="color: ${MUTE}; font-size: 20px">${NAMES.WIF}</span>
<div style="margin-left: auto; display: flex; gap: 10px">
<a href="Card.dc.html" style="${btn}; background: ${HOT}; color: #0A0A0A">Share</a>
<a href="Embed.dc.html" style="${btn}; border: 1px solid #3A3A36; color: ${PAPER}">Embed</a>
</div>
</section>
<section style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr)); gap: 32px; padding-bottom: 36px">
${stat('On paper', usd(o.mcap), PAPER)}
${stat('Can leave', usd(q), HOT)}
${stat('Paper ratio', ratio(o.mcap / q), PAPER)}
</section>
${bar((q / o.mcap * 100).toFixed(2), 56)}
<section style="padding-top: 72px; display: flex; flex-wrap: wrap; gap: 48px">
<div style="flex: 999 1 620px; min-width: 0; display: flex; flex-direction: column; gap: 14px">
<div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px">
<div style="display: flex; align-items: baseline; gap: 14px"><span style="font-size: 32px; font-weight: 800; letter-spacing: -0.03em">$${price.toFixed(4)}</span>${chg(sp.d1)}</div>
<div style="display: flex; gap: 4px">
<sc-for list="{{tfs}}" as="t" hint-placeholder-count="3"><button onClick="{{t.pick}}" style="${seg}; background: {{t.bg}}; color: {{t.fg}}">{{t.label}}</button></sc-for>
</div>
</div>
<div style="display: flex; gap: 16px; flex-wrap: wrap; font-size: 13px; font-family: 'Geist Mono', ui-monospace, monospace; min-height: 18px"><span style="color: ${MUTE}">{{when}}</span>${ohlc('O', 'co')}${ohlc('H', 'ch')}${ohlc('L', 'cl')}${ohlc('C', 'cc')}${ohlc('Vol', 'cv')}</div>
<div onMouseMove="{{move}}" onMouseLeave="{{leave}}" style="position: relative; cursor: crosshair">
<svg viewBox="0 0 1120 400" role="img" aria-label="WIF price candles and volume" style="width: 100%; height: auto; display: block">
<line x1="0" y1="292" x2="1120" y2="292" stroke="${LINE}" stroke-width="1"></line>
<line x1="0" y1="{{lastY}}" x2="1120" y2="{{lastY}}" stroke="${PAPER}" stroke-opacity="0.35" stroke-width="1" stroke-dasharray="2 5"></line>
<path d="{{vol}}" fill="#33332F"></path>
<path d="{{up}}" fill="${PAPER}"></path>
<path d="{{dn}}" fill="${HOT}"></path>
<line x1="{{hx}}" y1="0" x2="{{hx}}" y2="392" stroke="${PAPER}" stroke-opacity="{{hop}}" stroke-width="1"></line>
</svg>
<span style="position: absolute; right: 0; top: 0; padding: 2px 0 2px 8px; background: #0A0A0A; font-size: 12px; color: ${MUTE}; font-family: 'Geist Mono', ui-monospace, monospace">{{hiText}}</span>
<span style="position: absolute; right: 0; top: 66%; padding: 2px 0 2px 8px; background: #0A0A0A; font-size: 12px; color: ${MUTE}; font-family: 'Geist Mono', ui-monospace, monospace">{{loText}}</span>
</div>
<div style="display: flex; justify-content: space-between; font-size: 13px; color: ${MUTE}"><span>{{from}}</span><span>{{to}}</span></div>
</div>
<div style="flex: 1 1 260px; min-width: 0; display: flex; flex-direction: column">
${kv('24 hours', chg(sp.d1, 15))}
${kv('7 days', chg(sp.d7, 15))}
${kv('30 days', chg(sp.d30, 15))}
${kv('All time high', '$' + sp.ath.toFixed(2))}
${kv('From the high', chg(sp.athChg, 15))}
${kv('Fully diluted', usd(o.oc.fdv))}
${kv('Volume, 24h', usd(o.oc.vol24))}
${kv('Holders', num(ti.holders.count))}
${kv('Mint authority', ti.mint_authority === 'no' ? 'Off' : 'On')}
${kv('Freeze authority', ti.freeze_authority === 'no' ? 'Off' : 'On')}
</div>
</section>
<section style="padding-top: 72px; display: flex; flex-direction: column; gap: 24px">
<div style="display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 8px">${h2('Main pool')}<span style="color: ${MUTE}; font-size: 15px">${main.pair} on ${main.dex}</span></div>
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(150px, 100%), 1fr)); gap: 28px">
${tile(usd(main.res), 'Liquidity')}
${tile(usd(main.vol), 'Volume, 24h')}
${tile(num(main.buys + main.sells), 'Trades, 24h')}
${tile(num(main.traders), 'Traders, 24h')}
${tile(main.locked.toFixed(1) + '%', 'Locked')}
${tile(main.since, 'Since')}
</div>
<div style="display: flex; align-items: center; gap: 14px; font-size: 14px"><span style="white-space: nowrap">${num(main.buys)} buys</span><div style="flex: 1; min-width: 0">${bs(main.buys, main.sells, 12)}</div><span style="white-space: nowrap; color: ${HOT}">${num(main.sells)} sells</span></div>
</section>
<section style="padding-top: 80px; display: flex; flex-direction: column; gap: 28px">
${h2('Sell it')}
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: 24px">
${live('Sell', 'sell', PAPER)}
${live('You get', 'get', HOT)}
${live('Price drop', 'drop', PAPER)}
</div>
<svg viewBox="0 0 ${W} ${HH}" role="img" aria-label="Cash received against the size of the sale" style="width: 100%; height: auto; display: block; overflow: visible; font-family: 'Geist', system-ui, sans-serif">
<line x1="0" y1="${Y(0).toFixed(1)}" x2="${W}" y2="${Y(0).toFixed(1)}" stroke="${LINE}" stroke-width="1"></line>
<line x1="0" y1="${Y(q).toFixed(1)}" x2="${W}" y2="${Y(q).toFixed(1)}" stroke="#3A3A36" stroke-width="1" stroke-dasharray="3 5"></line>
<text x="${W}" y="${(Y(q) - 9).toFixed(1)}" fill="${MUTE}" font-size="13" text-anchor="end">${usd(q)} in the pools</text>
<path d="${paperPath}" fill="none" stroke="${PAPER}" stroke-opacity="0.55" stroke-width="1.5" stroke-dasharray="5 5"></path>
<text x="${(X(YM) - 12).toFixed(1)}" y="${TOP + 4}" fill="${PAPER}" font-size="13" text-anchor="end">On paper</text>
<path d="${realPath}" fill="none" stroke="${HOT}" stroke-width="3" stroke-linejoin="round"></path>
${dots}
<line x1="{{mx}}" y1="${TOP}" x2="{{mx}}" y2="${Y(0).toFixed(1)}" stroke="${HOT}" stroke-opacity="0.5" stroke-width="1"></line>
<circle cx="{{mx}}" cy="{{my}}" r="8" fill="${HOT}" stroke="#0A0A0A" stroke-width="3"></circle>
${ticks}
</svg>
<input type="range" min="0" max="1000" step="1" value="{{pos}}" onChange="{{slide}}" aria-label="Sale size" style="width: 100%; height: 44px; margin: 0">
<div style="display: flex; gap: 8px; flex-wrap: wrap">
<sc-for list="{{presets}}" as="p" hint-placeholder-count="4"><button onClick="{{p.pick}}" style="height: 44px; padding: 0 16px; border-radius: 10px; border: 1px solid #3A3A36; background: transparent; color: ${PAPER}; font-size: 15px; font-weight: 600; cursor: pointer">{{p.label}}</button></sc-for>
</div>
</section>
<section style="padding-top: 80px; display: flex; flex-direction: column; gap: 20px">
<div style="display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 8px">${h2('Pools')}<span style="color: ${MUTE}; font-size: 15px">${o.pools.length} pools, ${usd(sumRes)} liquidity</span></div>
<div style="display: flex; height: 28px; gap: 2px">
${split.map(([, v, op]) => `<div style="flex: ${(v / sumRes * 100).toFixed(2)} 1 0; min-width: 3px; background: ${HOT}; opacity: ${op}"></div>`).join('\n')}
</div>
<div style="display: flex; gap: 28px; flex-wrap: wrap; font-size: 14px; color: ${MUTE}">
${split.map(([l, v]) => `<span><span style="color: ${PAPER}; font-weight: 600">${(v / sumRes * 100).toFixed(1)}%</span> ${l}</span>`).join('\n')}
</div>
<div style="overflow-x: auto">
<table class="t" style="width: 100%; min-width: 900px; font-size: 16px">
<thead>
<tr>
<th scope="col" style="width: 16%; text-align: left">Pair</th>
<th scope="col" style="width: 11%; text-align: left">DEX</th>
<th scope="col" style="width: 13%; text-align: right">Liquidity</th>
<th scope="col" style="width: 13%; text-align: right">Volume, 24h</th>
<th scope="col" style="width: 10%; text-align: right">Trades</th>
<th scope="col" style="width: 15%; text-align: left">Buys, sells</th>
<th scope="col" style="width: 10%; text-align: right">Locked</th>
<th scope="col" style="width: 12%; text-align: right">Since</th>
</tr>
</thead>
<tbody>
${pools.map((p) => `<tr>
<th scope="row" style="text-align: left; font-weight: 600">${p.pair}</th>
<td style="color: ${MUTE}">${p.dex}</td>
<td style="text-align: right; color: ${HOT}">${usd(p.res)}</td>
<td style="text-align: right">${usd(p.vol)}</td>
<td style="text-align: right">${num(p.buys + p.sells)}</td>
<td>${bs(p.buys, p.sells)}</td>
<td style="text-align: right; color: ${p.locked == null ? MUTE : PAPER}">${p.locked == null ? 'Unknown' : (p.locked >= 99.95 || p.locked === 0 ? p.locked.toFixed(0) : p.locked.toFixed(1)) + '%'}</td>
<td style="text-align: right; color: ${MUTE}">${p.since}</td>
</tr>`).join('\n')}
</tbody>
</table>
</div>
</section>
<section style="padding-top: 80px; display: flex; flex-wrap: wrap; gap: 56px">
<div style="flex: 999 1 620px; min-width: 0; display: flex; flex-direction: column; gap: 16px">
${h2('Top holders')}
<div style="overflow-x: auto">
<table class="t" style="width: 100%; min-width: 600px; font-size: 16px">
<thead>
<tr>
<th scope="col" style="width: 7%; text-align: left">#</th>
<th scope="col" style="width: 31%; text-align: left">Wallet</th>
<th scope="col" style="width: 14%; text-align: right">Share</th>
<th scope="col" style="width: 17%; text-align: right">On paper</th>
<th scope="col" style="width: 17%; text-align: right">Can leave</th>
<th scope="col" style="width: 14%; text-align: right">Haircut</th>
</tr>
</thead>
<tbody>
${holders.map((h) => `<tr>
<td style="color: ${MUTE}">${h.rank}</td>
<th scope="row" style="text-align: left"><span style="font-family: 'Geist Mono', ui-monospace, monospace; font-size: 15px">${short(h.address)}</span>${h.label === 'LP' ? ` <span style="color: ${MUTE}; font-size: 13px; padding-left: 8px">Pool</span>` : ''}</th>
<td style="text-align: right; color: ${MUTE}">${h.pct.toFixed(1)}%</td>
<td style="text-align: right">${usd(h.paper)}</td>
<td style="text-align: right; color: ${HOT}">${usd(h.g)}</td>
<td style="text-align: right; font-weight: 700">${Math.round(h.cut * 100)}%</td>
</tr>`).join('\n')}
</tbody>
</table>
</div>
</div>
<div style="flex: 1 1 300px; min-width: 0; display: flex; flex-direction: column; gap: 16px">
${h2('Holders')}
<div style="display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap"><span style="font-size: 44px; font-weight: 800; letter-spacing: -0.03em; line-height: 1">${num(ti.holders.count)}</span>${chg((hl[hl.length - 1] / hl[0] - 1) * 100, 15)}</div>
<svg viewBox="0 0 300 90" preserveAspectRatio="none" role="img" aria-label="Holders over 30 days" style="width: 100%; height: 90px; display: block; overflow: visible"><path d="${hPath}" fill="none" stroke="${PAPER}" stroke-width="2" vector-effect="non-scaling-stroke"></path></svg>
<div style="display: flex; justify-content: space-between; font-size: 13px; color: ${MUTE}"><span>14 Nov</span><span>13 Dec</span></div>
<div style="display: flex; height: 28px; gap: 2px; margin-top: 24px">
${dseg.map(([, v, op]) => `<div style="flex: ${v.toFixed(2)} 1 0; background: ${PAPER}; opacity: ${op}"></div>`).join('\n')}
</div>
<div style="display: flex; flex-direction: column">
${dseg.map(([l, v]) => kv(l, v.toFixed(1) + '%')).join('\n')}
</div>
</div>
</section>
${footer()}
</div>
</div>
` + tail({ $preview: { width: 1440, height: H } }, `class Component extends DCLogic {
h4() { return ${JSON.stringify(H4)}; }
d1() { return ${JSON.stringify(D1)}; }
usd(n) { return n < 1000 ? '$' + Math.round(n) : n >= 1e7 ? '$' + (n / 1e6).toFixed(1) + 'M' : n >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'M' : n >= 1e5 ? '$' + Math.round(n / 1e3) + 'K' : n >= 1e4 ? '$' + (n / 1e3).toFixed(1) + 'K' : '$' + (n / 1e3).toFixed(2) + 'K'; }
day(t, clock) { const d = new Date(t * 1000), m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()]; return d.getUTCDate() + ' ' + m + (clock ? ' ' + String(d.getUTCHours()).padStart(2, '0') + ':00' : ''); }
renderVals() {
const st = this.state || {};
const tf = st.tf || '1M';
const src = tf === '4M' ? this.d1() : tf === '1W' ? this.h4().slice(-42) : this.h4();
const n = src.length, W = 1120, P0 = 12, P1 = 284, V0 = 312, V1 = 392;
let lo = Infinity, hi = -Infinity, vm = 0;
src.forEach((c) => { if (c[3] < lo) lo = c[3]; if (c[2] > hi) hi = c[2]; if (c[5] > vm) vm = c[5]; });
const y = (p) => P0 + (hi - p) / (hi - lo) * (P1 - P0);
const step = W / n, bw = Math.max(1.5, step * 0.62);
const r = (a, b, w, h) => 'M' + a.toFixed(1) + ' ' + b.toFixed(1) + 'h' + w.toFixed(1) + 'v' + h.toFixed(1) + 'h' + (-w).toFixed(1) + 'z';
let up = '', dn = '', vol = '';
src.forEach((c, i) => {
const cx = (i + 0.5) * step, x = cx - bw / 2, yo = y(c[1]), yc = y(c[4]);
const seg = r(cx - 0.6, y(c[2]), 1.2, Math.max(1, y(c[3]) - y(c[2]))) + r(x, Math.min(yo, yc), bw, Math.max(1.2, Math.abs(yo - yc)));
if (c[4] >= c[1]) up += seg; else dn += seg;
const vh = Math.max(1, c[5] / vm * (V1 - V0));
vol += r(x, V1 - vh, bw, vh);
});
const hov = st.hi != null && st.hi < n;
const k = src[hov ? st.hi : n - 1];
const clock = tf !== '4M';
const tfs = ['1W', '1M', '4M'].map((id) => ({ label: id, pick: () => this.setState({ tf: id, hi: null }), bg: tf === id ? '${PAPER}' : 'transparent', fg: tf === id ? '#0A0A0A' : '${MUTE}' }));
const move = (e) => { const b = e.currentTarget.getBoundingClientRect(); const i = Math.max(0, Math.min(n - 1, Math.floor((e.clientX - b.left) / b.width * n))); if (i !== st.hi) this.setState({ hi: i }); };
const Q = ${Math.round(q)}, L0 = ${L0}, L1 = ${L1}, YM = ${YM};
const toPos = (s) => Math.round((Math.log10(s) - L0) / (L1 - L0) * 1000);
const s = st.amt != null ? st.amt : 1000000;
const pos = toPos(s);
const g = Q * s / (Q + s), d = 1 - Math.pow(Q / (Q + s), 2);
const presets = [[10000, '$10K'], [100000, '$100K'], [1000000, '$1M'], [${Math.round(holders[0].paper)}, 'Top holder']].map(([v, label]) => ({ label, pick: () => this.setState({ amt: v }) }));
return { tfs, up, dn, vol, move, leave: () => this.setState({ hi: null }), hx: hov ? ((st.hi + 0.5) * step).toFixed(1) : '0', hop: hov ? '0.5' : '0', lastY: y(src[n - 1][4]).toFixed(1),
when: this.day(k[0], clock), co: k[1].toFixed(4), ch: k[2].toFixed(4), cl: k[3].toFixed(4), cc: k[4].toFixed(4), cv: this.usd(k[5]), hiText: '$' + hi.toFixed(4), loText: '$' + lo.toFixed(4), from: this.day(src[0][0], false), to: this.day(src[n - 1][0], false),
pos, presets, sell: this.usd(s), get: this.usd(g), drop: (d * 100 >= 10 ? Math.round(d * 100) : (d * 100).toFixed(1)) + '%', mx: (pos / 1000 * ${W}).toFixed(1), my: (${TOP} + (1 - g / YM) * ${HH - TOP - BOT}).toFixed(1), slide: (e) => this.setState({ amt: Math.pow(10, L0 + Number(e.target.value) / 1000 * (L1 - L0)) }) };
}
}`);
