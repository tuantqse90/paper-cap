import { by, LOGO, usd, ratio, got, head, tail, nav, footer, ROOT, WRAP, PAPER, HOT, MUTE, LINE } from './lib.mjs';
const o = by('WIF'), q = o.q;
// small exit curve for the Curve view
const CW = 472, CH = 150, L0 = 3, L1 = Math.log10(2.5e7), YM = q * 1.16;
const X = (s) => (Math.log10(s) - L0) / (L1 - L0) * CW, Y = (v) => 8 + (1 - v / YM) * (CH - 16);
const pts = (f, to) => { const a = []; for (let i = 0; i <= 80; i++) { const s = 10 ** (L0 + i / 80 * (L1 - L0)); if (s > to) break; a.push(X(s).toFixed(1) + ' ' + Y(f(s)).toFixed(1)); } return 'M' + a.join(' L'); };
const realPath = pts((s) => got(q, s), 1e12), paperPath = pts((s) => s, YM);
const pct = (q / o.mcap * 100).toFixed(2);
const wbar = (h) => `<div style="position: relative; height: ${h}px; box-sizing: border-box; border: 1.5px solid {{fg}}; background: {{hatch}}"><div style="position: absolute; left: 0; top: 0; bottom: 0; width: ${pct}%; min-width: 3px; background: ${HOT}"></div></div>`;
const whead = `<div style="display: flex; align-items: center; gap: 10px"><img src="${LOGO.WIF}" alt="" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover"><span style="font-size: 20px; font-weight: 800; letter-spacing: -0.02em">WIF</span><span style="margin-left: auto; font-size: 13px; color: {{mut}}">Paper Cap, data by CoinGecko</span></div>`;
const seg = `height: 44px; padding: 0 16px; border-radius: 10px; border: 0; font-size: 15px; font-weight: 600; cursor: pointer`;
const field = (label, inner) => `<div style="display: flex; flex-direction: column; gap: 10px"><span style="color: ${MUTE}; font-size: 14px">${label}</span>${inner}</div>`;
export const H = 840;
export default () => head('Paper Cap embed') + `
<div style="${ROOT}">
<div style="${WRAP}">
${nav('embed')}
<section style="padding: 64px 0 48px">
<h1 style="margin: 0; font-size: clamp(40px, 6vw, 80px); line-height: 1; letter-spacing: -0.04em; font-weight: 800">Embed it</h1>
</section>
<section style="display: flex; flex-wrap: wrap; gap: 56px; align-items: flex-start">
<div style="flex: 999 1 520px; min-width: 0; display: flex; justify-content: center; padding: 56px 24px; border: 1px solid ${LINE}; box-sizing: border-box">
<div style="width: 100%; max-width: 520px; box-sizing: border-box; padding: 24px; display: flex; flex-direction: column; gap: 20px; font-variant-numeric: tabular-nums; background: {{bg}}; color: {{fg}}">
${whead}
<sc-if value="{{isCard}}" hint-placeholder-val="{{ true }}"><div style="display: flex; flex-direction: column; gap: 20px">
<div style="font-size: 40px; line-height: 1; font-weight: 800; letter-spacing: -0.04em">${usd(o.mcap)} on paper.<br><span style="color: ${HOT}">${usd(q)} can leave.</span></div>
${wbar(36)}
</div></sc-if>
<sc-if value="{{isCurve}}" hint-placeholder-val="{{ false }}"><div style="display: flex; flex-direction: column; gap: 14px">
<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 12px"><span style="font-size: 28px; font-weight: 800; letter-spacing: -0.03em; color: ${HOT}">${usd(q)} can leave</span><span style="font-size: 28px; font-weight: 800; letter-spacing: -0.03em">${ratio(o.mcap / q)}</span></div>
<svg viewBox="0 0 ${CW} ${CH}" role="img" aria-label="Cash received against the size of the sale" style="width: 100%; height: auto; display: block">
<path d="${paperPath}" fill="none" stroke="{{fg}}" stroke-opacity="0.55" stroke-width="1.5" stroke-dasharray="5 5"></path>
<path d="${realPath}" fill="none" stroke="${HOT}" stroke-width="3" stroke-linejoin="round"></path>
</svg>
<div style="display: flex; justify-content: space-between; font-size: 12px; color: {{mut}}"><span>Sell $1K</span><span>Sell $25M</span></div>
</div></sc-if>
<sc-if value="{{isStrip}}" hint-placeholder-val="{{ false }}"><div style="display: flex; flex-direction: column; gap: 12px">
${wbar(24)}
<div style="display: flex; justify-content: space-between; font-size: 15px; font-weight: 700"><span style="color: ${HOT}">${usd(q)} can leave</span><span>${usd(o.mcap)} on paper</span></div>
</div></sc-if>
</div>
</div>
<div style="flex: 1 1 380px; min-width: 0; display: flex; flex-direction: column; gap: 28px">
${field('View', `<div style="display: flex; gap: 4px"><sc-for list="{{views}}" as="v" hint-placeholder-count="3"><button onClick="{{v.pick}}" style="${seg}; background: {{v.bg}}; color: {{v.fg}}">{{v.label}}</button></sc-for></div>`)}
${field('Theme', `<div style="display: flex; gap: 4px"><sc-for list="{{themes}}" as="v" hint-placeholder-count="2"><button onClick="{{v.pick}}" style="${seg}; background: {{v.bg}}; color: {{v.fg}}">{{v.label}}</button></sc-for></div>`)}
${field('Code', `<pre style="margin: 0; padding: 16px; border: 1px solid #3A3A36; border-radius: 12px; font-family: 'Geist Mono', ui-monospace, monospace; font-size: 13px; line-height: 1.6; white-space: pre-wrap; word-break: break-all; color: ${PAPER}">{{code}}</pre>`)}
<button onClick="{{copy}}" style="height: 52px; border-radius: 12px; border: 0; background: ${HOT}; color: #0A0A0A; font-size: 16px; font-weight: 700; cursor: pointer">{{copyLabel}}</button>
</div>
</section>
${footer()}
</div>
</div>
` + tail({ $preview: { width: 1440, height: H } }, `class Component extends DCLogic {
renderVals() {
const st = this.state || {}, view = st.view || 'card', theme = st.theme || 'dark', dark = theme === 'dark';
const on = { bg: '${PAPER}', fg: '#0A0A0A' }, off = { bg: 'transparent', fg: '${MUTE}' };
const views = [['card', 'Card'], ['curve', 'Curve'], ['strip', 'Strip']].map(([id, label]) => ({ label, pick: () => this.setState({ view: id, copied: false }), ...(view === id ? on : off) }));
const themes = [['dark', 'Dark'], ['light', 'Light']].map(([id, label]) => ({ label, pick: () => this.setState({ theme: id, copied: false }), ...(theme === id ? on : off) }));
const size = { card: 260, curve: 320, strip: 150 }[view];
const line = dark ? 'rgba(242,239,230,0.18)' : 'rgba(10,10,10,0.2)';
return { views, themes, isCard: view === 'card', isCurve: view === 'curve', isStrip: view === 'strip',
bg: dark ? '#141413' : '${PAPER}', fg: dark ? '${PAPER}' : '#0A0A0A', mut: dark ? '${MUTE}' : '#5E5B54',
hatch: 'repeating-linear-gradient(135deg, ' + line + ' 0 1.5px, transparent 1.5px 9px)',
code: '<' + 'iframe src="https://[YOUR DOMAIN]/embed/wif?view=' + view + '&theme=' + theme + '" width="520" height="' + size + '" style="border:0"></' + 'iframe>',
copyLabel: st.copied ? 'Copied' : 'Copy code', copy: () => this.setState({ copied: true }) };
}
}`);
