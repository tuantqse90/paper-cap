import fs from 'node:fs';
import { by, LOGO, usd, ratio, candles, head, tail, mark, bar, PAPER, HOT, MUTE, INK, LINE } from './lib.mjs';
const EX = JSON.parse(fs.readFileSync(new URL('./extra.json', import.meta.url), 'utf8'));
const o = by('WIF'), q = o.q, sp = EX.spark.WIF;
const wk = [...EX.hour].reverse().slice(-42), c = candles(wk, 358, 6, 112, 124, 156);
const up = sp.d1 >= 0;
const mini = (label, hole, color) => `<div style="display: flex; flex-direction: column; gap: 4px"><span style="color: ${MUTE}; font-size: 13px">${label}</span><span style="font-size: 22px; font-weight: 800; letter-spacing: -0.02em; color: ${color}">{{${hole}}}</span></div>`;
export const H = 844;
export default () => head('Paper Cap on a phone') + `
<div style="width: 390px; height: 844px; box-sizing: border-box; padding: 0 16px 20px; background: ${INK}; color: ${PAPER}; font-family: 'Geist', system-ui, sans-serif; font-variant-numeric: tabular-nums; display: flex; flex-direction: column; gap: 18px">
<header style="display: flex; align-items: center; justify-content: space-between; height: 56px; flex: none">
<a href="Main.dc.html" style="display: flex; align-items: center; gap: 10px; color: ${PAPER}; text-decoration: none; font-weight: 800; font-size: 17px; letter-spacing: -0.02em; height: 44px">${mark()}Paper Cap</a>
<button aria-label="Search" style="width: 44px; height: 44px; border: 0; background: transparent; cursor: pointer; display: flex; align-items: center; justify-content: flex-end; padding: 0"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 16 16" fill="none" stroke="${PAPER}" stroke-width="1.6" stroke-linecap="round"><circle cx="7" cy="7" r="5"></circle><path d="M11 11l3.5 3.5"></path></svg></button>
</header>
<div style="display: flex; align-items: center; gap: 12px">
<img src="${LOGO.WIF}" alt="" style="width: 40px; height: 40px; border-radius: 50%; object-fit: cover">
<h1 style="margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.03em">WIF</h1>
<span style="margin-left: auto; font-size: 17px; font-weight: 600">$${o.oc.price.toFixed(4)}</span>
<span style="display: inline-flex; align-items: center; gap: 4px; font-size: 14px; font-weight: 600; color: ${up ? PAPER : HOT}"><svg aria-hidden="true" width="9" height="9" viewBox="0 0 10 10"><path d="${up ? 'M5 1.5L9 8.5H1z' : 'M5 8.5L9 1.5H1z'}" fill="${up ? PAPER : HOT}"></path></svg>${Math.abs(sp.d1).toFixed(2)}%</span>
</div>
<div style="display: flex; justify-content: space-between; align-items: flex-end; gap: 12px">
<div style="display: flex; flex-direction: column; gap: 10px">
<div style="display: flex; flex-direction: column; gap: 2px"><span style="color: ${MUTE}; font-size: 13px">On paper</span><span style="font-size: 36px; line-height: 1; font-weight: 800; letter-spacing: -0.04em">${usd(o.mcap)}</span></div>
<div style="display: flex; flex-direction: column; gap: 2px"><span style="color: ${MUTE}; font-size: 13px">Can leave</span><span style="font-size: 36px; line-height: 1; font-weight: 800; letter-spacing: -0.04em; color: ${HOT}">${usd(q)}</span></div>
</div>
<span style="font-size: 84px; line-height: 0.9; font-weight: 800; letter-spacing: -0.05em">${ratio(o.mcap / q)}</span>
</div>
${bar((q / o.mcap * 100).toFixed(2), 36)}
<svg viewBox="0 0 358 156" role="img" aria-label="WIF price over one week" style="width: 100%; height: auto; display: block; flex: none">
<line x1="0" y1="118" x2="358" y2="118" stroke="${LINE}" stroke-width="1"></line>
<path d="${c.vol}" fill="#33332F"></path>
<path d="${c.up}" fill="${PAPER}"></path>
<path d="${c.dn}" fill="${HOT}"></path>
</svg>
<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px">
${mini('Sell', 'sell', PAPER)}
${mini('You get', 'get', HOT)}
${mini('Price drop', 'drop', PAPER)}
</div>
<input type="range" min="0" max="1000" step="1" value="{{pos}}" onChange="{{slide}}" aria-label="Sale size" style="width: 100%; height: 44px; margin: 0; flex: none">
<a href="Card.dc.html" style="margin-top: auto; height: 52px; border-radius: 12px; background: ${HOT}; color: #0A0A0A; font-size: 16px; font-weight: 700; display: flex; align-items: center; justify-content: center; text-decoration: none; flex: none">Share</a>
</div>
` + tail({ $preview: { width: 390, height: H } }, `class Component extends DCLogic {
usd(n) { return n < 1000 ? '$' + Math.round(n) : n >= 1e7 ? '$' + (n / 1e6).toFixed(1) + 'M' : n >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'M' : n >= 1e5 ? '$' + Math.round(n / 1e3) + 'K' : n >= 1e4 ? '$' + (n / 1e3).toFixed(1) + 'K' : '$' + (n / 1e3).toFixed(2) + 'K'; }
renderVals() {
const st = this.state || {}, Q = ${Math.round(q)}, L0 = 3, L1 = ${Math.log10(2.5e7)};
const s = st.amt != null ? st.amt : 100000;
const g = Q * s / (Q + s), d = 1 - Math.pow(Q / (Q + s), 2);
return { pos: Math.round((Math.log10(s) - L0) / (L1 - L0) * 1000), sell: this.usd(s), get: this.usd(g), drop: (d * 100 >= 10 ? Math.round(d * 100) : (d * 100).toFixed(1)) + '%', slide: (e) => this.setState({ amt: Math.pow(10, L0 + Number(e.target.value) / 1000 * (L1 - L0)) }) };
}
}`);
