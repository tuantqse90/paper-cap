import fs from 'node:fs';
import { ALL, TOK, LOGO, NAMES, usd, ratio, head, tail, nav, footer, bar, ROOT, WRAP, PAPER, HOT, MUTE, LINE } from './lib.mjs';
const EX = JSON.parse(fs.readFileSync(new URL('./extra.json', import.meta.url), 'utf8'));
const T = ALL.reduce((s, o) => s + o.mcap, 0), Q = ALL.reduce((s, o) => s + o.q, 0);
const rs = ALL.map((o) => o.mcap / o.q).sort((a, b) => a - b), median = (rs[19] + rs[20]) / 2;
const over = rs.filter((r) => r >= 100).length, vol = ALL.reduce((s, o) => s + (o.oc.vol24 || 0), 0), npools = ALL.reduce((s, o) => s + o.pools.length, 0);
const rows = TOK.map((o) => ({ sym: o.symbol, name: NAMES[o.symbol], logo: LOGO[o.symbol], cap: Math.round(o.mcap), q: Math.round(o.q), vol: Math.round(o.oc.vol24 || 0), s: EX.spark[o.symbol].s }));
// Scatter: market cap against pool cash, both on log scales. The diagonals are equal paper ratios.
const SW = 1200, SH = 480, X0 = Math.log10(4e6), X1 = Math.log10(4e8), Y0 = Math.log10(7e3), Y1 = Math.log10(1e7);
const sx = (v) => (Math.log10(v) - X0) / (X1 - X0), sy = (v) => 1 - (Math.log10(v) - Y0) / (Y1 - Y0);
const iso = [1, 10, 100, 1000, 10000].map((r) => {
  let a = X0, b = X1; // y = x - log r, clipped to the box
  a = Math.max(a, Y0 + Math.log10(r)); b = Math.min(b, Y1 + Math.log10(r));
  if (a >= b) return '';
  const p = (lx) => [((lx - X0) / (X1 - X0) * SW).toFixed(1), ((1 - (lx - Math.log10(r) - Y0) / (Y1 - Y0)) * SH).toFixed(1)];
  const [x1, y1] = p(a), [x2, y2] = p(b);
  const top = +y2 < 6;
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${r === 1 ? PAPER : '#34342F'}" stroke-opacity="${r === 1 ? 0.6 : 1}" stroke-width="1" stroke-dasharray="${r === 1 ? '0' : '3 6'}"></line><text x="${top ? +x2 - 8 : +x2 - 10}" y="${top ? 20 : +y2 - 8}" fill="${MUTE}" font-size="13" text-anchor="end">${r}x</text>`;
}).join('\n');
const dots = ALL.filter((o) => !TOK.includes(o)).map((o) => `<circle cx="${(sx(o.mcap) * SW).toFixed(1)}" cy="${(sy(o.q) * SH).toFixed(1)}" r="5" fill="${PAPER}" fill-opacity="0.5"></circle>`).join('');
const xt = [[1e7, '$10M'], [1e8, '$100M']].map(([v, l]) => `<text x="${(sx(v) * SW).toFixed(1)}" y="${SH - 10}" fill="${MUTE}" font-size="13" text-anchor="middle">${l}</text><line x1="${(sx(v) * SW).toFixed(1)}" y1="0" x2="${(sx(v) * SW).toFixed(1)}" y2="${SH - 30}" stroke="${LINE}" stroke-width="1"></line>`).join('');
const yt = [[1e4, '$10K'], [1e5, '$100K'], [1e6, '$1M']].map(([v, l]) => `<text x="8" y="${(sy(v) * SH - 8).toFixed(1)}" fill="${MUTE}" font-size="13">${l}</text><line x1="0" y1="${(sy(v) * SH).toFixed(1)}" x2="${SW}" y2="${(sy(v) * SH).toFixed(1)}" stroke="${LINE}" stroke-width="1"></line>`).join('');
const pins = TOK.map((o) => ({ sym: o.symbol, logo: LOGO[o.symbol], left: (sx(o.mcap) * 100).toFixed(2) + '%', top: (sy(o.q) * 100).toFixed(2) + '%', cap: usd(o.mcap), q: usd(o.q), ratio: ratio(o.mcap / o.q) }));
const tile = (value, label, color = PAPER) => `<div style="display: flex; flex-direction: column; gap: 6px"><div style="font-size: 44px; line-height: 1; font-weight: 800; letter-spacing: -0.03em; color: ${color}">${value}</div><div style="color: ${MUTE}; font-size: 15px">${label}</div></div>`;
const seg = `height: 44px; border-radius: 10px; border: 0; font-size: 15px; font-weight: 600; cursor: pointer`;
export const H = 2440;
export default () => head('Paper Cap tokens') + `
<div style="${ROOT}">
<div style="${WRAP}">
${nav('tokens')}
<section style="padding: 72px 0 56px; display: flex; flex-direction: column; gap: 36px">
<h1 style="margin: 0; font-size: clamp(44px, 8.6vw, 124px); line-height: 0.95; letter-spacing: -0.045em; font-weight: 800">${usd(T)} on paper.<br><span style="color: ${HOT}">${usd(Q)} can leave.</span></h1>
${bar((Q / T * 100).toFixed(1))}
<div style="display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; color: ${MUTE}; font-size: 14px"><span>${ALL.length} largest Solana memecoins</span><span>13 Dec 2026, 16:31 UTC</span></div>
</section>
<section style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: 32px; padding: 8px 0 72px">
${tile(ratio(median), 'Median paper ratio')}
${tile(over + ' of ' + ALL.length, 'Above 100x')}
${tile(usd(vol), 'DEX volume, 24h')}
${tile(npools.toLocaleString('en-US'), 'Pools read')}
</section>
<section style="display: flex; flex-direction: column; gap: 20px; padding-bottom: 80px">
<div style="display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 8px">
<h2 style="margin: 0; font-size: 28px; font-weight: 700; letter-spacing: -0.02em">Cap against cash</h2>
<div style="display: flex; gap: 20px; color: ${MUTE}; font-size: 14px"><span>Across: on paper</span><span>Up: can leave</span></div>
</div>
<div style="position: relative; aspect-ratio: ${SW} / ${SH}; border: 1px solid ${LINE}; box-sizing: border-box">
<svg viewBox="0 0 ${SW} ${SH}" preserveAspectRatio="none" aria-hidden="true" style="position: absolute; inset: 0; width: 100%; height: 100%; font-family: 'Geist', system-ui, sans-serif">
${xt}
${yt}
${iso}
${dots}
</svg>
<sc-for list="{{pins}}" as="p" hint-placeholder-count="12"><a href="Token.dc.html" aria-label="{{p.sym}}" onMouseEnter="{{p.over}}" onMouseLeave="{{p.out}}" style="position: absolute; width: 34px; height: 34px; margin: -17px 0 0 -17px; border-radius: 50%; overflow: hidden; display: block; left: {{p.left}}; top: {{p.top}}; outline: {{p.ring}}"><img src="{{p.logo}}" alt="" style="width: 100%; height: 100%; object-fit: cover; display: block"></a></sc-for>
<sc-if value="{{tip.on}}" hint-placeholder-val="{{ false }}"><div style="position: absolute; pointer-events: none; transform: {{tip.shift}}; background: ${PAPER}; color: #0A0A0A; padding: 12px 14px; display: flex; flex-direction: column; gap: 4px; min-width: 150px; font-size: 14px; z-index: 2; left: {{tip.left}}; top: {{tip.top}}"><div style="font-weight: 800; font-size: 16px">{{tip.sym}}</div><div style="display: flex; justify-content: space-between; gap: 16px"><span>On paper</span><span style="font-weight: 600">{{tip.cap}}</span></div><div style="display: flex; justify-content: space-between; gap: 16px"><span>Can leave</span><span style="font-weight: 600">{{tip.q}}</span></div><div style="display: flex; justify-content: space-between; gap: 16px"><span>Ratio</span><span style="font-weight: 800">{{tip.ratio}}</span></div></div></sc-if>
</div>
</section>
<section>
<div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px; padding-bottom: 20px">
<div style="display: flex; gap: 4px">
<sc-for list="{{tabs}}" as="t" hint-placeholder-count="3"><button onClick="{{t.pick}}" style="${seg}; padding: 0 16px; background: {{t.bg}}; color: {{t.fg}}">{{t.label}}</button></sc-for>
</div>
<div style="display: flex; align-items: center; gap: 4px">
<span style="color: ${MUTE}; font-size: 14px; padding-right: 8px">Sell</span>
<sc-for list="{{sizes}}" as="z" hint-placeholder-count="3"><button onClick="{{z.pick}}" style="${seg}; padding: 0 14px; background: {{z.bg}}; color: {{z.fg}}">{{z.label}}</button></sc-for>
</div>
</div>
<div style="overflow-x: auto">
<table class="t" style="width: 100%; min-width: 980px; font-size: 16px">
<thead>
<tr>
<th scope="col" style="width: 4%; text-align: left">#</th>
<th scope="col" style="width: 23%; text-align: left">Token</th>
<th scope="col" style="width: 11%; text-align: left">7 days</th>
<th scope="col" style="width: 10%; text-align: right">On paper</th>
<th scope="col" style="width: 10%; text-align: right">Can leave</th>
<th scope="col" style="width: 10%; text-align: right">Paper ratio</th>
<th scope="col" style="width: 13%"><br></th>
<th scope="col" style="width: 9%; text-align: right">Volume</th>
<th scope="col" style="width: 10%; text-align: right">Price drop</th>
</tr>
</thead>
<tbody>
<sc-for list="{{rows}}" as="r" hint-placeholder-count="12">
<tr>
<td style="color: ${MUTE}">{{r.rank}}</td>
<th scope="row" style="text-align: left"><a href="Token.dc.html" style="display: flex; align-items: center; gap: 12px; color: ${PAPER}; text-decoration: none; min-height: 44px"><img src="{{r.logo}}" alt="" style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover; flex: none"><span style="font-weight: 700">{{r.sym}}</span><span style="color: ${MUTE}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{{r.name}}</span></a></th>
<td><svg viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true" style="width: 100%; height: 28px; display: block; overflow: visible"><path d="{{r.spark}}" fill="none" stroke="${PAPER}" stroke-opacity="0.8" stroke-width="1.5" vector-effect="non-scaling-stroke"></path></svg></td>
<td style="text-align: right">{{r.capText}}</td>
<td style="text-align: right; color: ${HOT}">{{r.qText}}</td>
<td style="text-align: right; font-weight: 800; font-size: 20px; letter-spacing: -0.02em">{{r.ratioText}}</td>
<td><div style="position: relative; height: 14px; border: 1px solid rgba(242,239,230,0.45); background: repeating-linear-gradient(135deg, rgba(242,239,230,0.18) 0 1px, transparent 1px 6px); box-sizing: border-box"><div style="position: absolute; left: 0; top: 0; bottom: 0; min-width: 2px; background: ${HOT}; width: {{r.w}}"></div></div></td>
<td style="text-align: right; color: ${MUTE}">{{r.volText}}</td>
<td style="text-align: right">{{r.dropText}}</td>
</tr>
</sc-for>
</tbody>
</table>
</div>
</section>
${footer()}
</div>
</div>
` + tail({ $preview: { width: 1440, height: H } }, `class Component extends DCLogic {
tok() { return ${JSON.stringify(rows)}; }
pins() { return ${JSON.stringify(pins)}; }
usd(n) { return n < 1000 ? '$' + Math.round(n) : n >= 1e9 ? '$' + (n / 1e9).toFixed(2) + 'B' : n >= 1e7 ? '$' + (n / 1e6).toFixed(1) + 'M' : n >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'M' : n >= 1e5 ? '$' + Math.round(n / 1e3) + 'K' : '$' + (n / 1e3).toFixed(1) + 'K'; }
renderVals() {
const st = this.state || {};
const sort = st.sort || 'paper', size = st.size || 100000;
const on = { bg: '${PAPER}', fg: '#0A0A0A' }, off = { bg: 'transparent', fg: '${MUTE}' };
const tabs = [['paper', 'Most paper'], ['real', 'Most real'], ['big', 'Biggest']].map(([id, label]) => ({ label, pick: () => this.setState({ sort: id }), ...(sort === id ? on : off) }));
const sizes = [[10000, '$10K'], [100000, '$100K'], [1000000, '$1M']].map(([v, label]) => ({ label, pick: () => this.setState({ size: v }), ...(size === v ? on : off) }));
const list = this.tok().map((o) => ({ ...o, ratio: o.cap / o.q }));
list.sort((a, b) => sort === 'paper' ? b.ratio - a.ratio : sort === 'real' ? a.ratio - b.ratio : b.cap - a.cap);
const rows = list.map((o, i) => {
const d = 1 - Math.pow(o.q / (o.q + size), 2);
const lo = Math.min.apply(null, o.s), hi = Math.max.apply(null, o.s);
const spark = 'M' + o.s.map((v, k) => (k / (o.s.length - 1) * 100).toFixed(1) + ' ' + (26 - (v - lo) / (hi - lo || 1) * 24).toFixed(1)).join(' L');
return { rank: i + 1, sym: o.sym, name: o.name, logo: o.logo, spark, capText: this.usd(o.cap), qText: this.usd(o.q), volText: this.usd(o.vol), ratioText: o.ratio >= 10 ? Math.round(o.ratio) + 'x' : o.ratio.toFixed(1) + 'x', w: Math.min(100, o.q / o.cap * 100).toFixed(2) + '%', dropText: (d * 100 >= 10 ? Math.round(d * 100) : (d * 100).toFixed(1)) + '%' };
});
const all = this.pins();
const pins = all.map((p) => ({ ...p, ring: st.hover === p.sym ? '2px solid ${HOT}' : '2px solid #0A0A0A', over: () => this.setState({ hover: p.sym }), out: () => this.setState({ hover: null }) }));
const h = all.find((p) => p.sym === st.hover);
const tip = h ? { on: true, ...h, shift: parseFloat(h.left) > 70 ? 'translate(calc(-100% - 26px), -50%)' : 'translate(26px, -50%)' } : { on: false };
return { tabs, sizes, rows, pins, tip };
}
}`);
