import { by, LOGO, usd, ratio, head, tail, mark, bar, PAPER, HOT, MUTE, INK } from './lib.mjs';
const o = by('WIF'), q = o.q;
export const H = 630;
export default () => head('Paper Cap share card') + `
<div style="width: 1200px; height: 630px; box-sizing: border-box; padding: 52px 64px; background: ${INK}; color: ${PAPER}; font-family: 'Geist', system-ui, sans-serif; font-variant-numeric: tabular-nums; display: flex; flex-direction: column; justify-content: space-between">
<div style="display: flex; align-items: center; gap: 18px">
<img src="${LOGO.WIF}" alt="" style="width: 60px; height: 60px; border-radius: 50%; object-fit: cover">
<span style="font-size: 44px; font-weight: 800; letter-spacing: -0.03em">WIF</span>
<span style="margin-left: auto; display: flex; align-items: center; gap: 12px; font-size: 24px; font-weight: 800; letter-spacing: -0.02em">${mark(24, 8)}Paper Cap</span>
</div>
<h1 style="margin: 0; font-size: 100px; line-height: 0.98; letter-spacing: -0.045em; font-weight: 800">${usd(o.mcap)} on paper.<br><span style="color: ${HOT}">${usd(q)} can leave.</span></h1>
${bar((q / o.mcap * 100).toFixed(2), 52)}
<div style="display: flex; justify-content: space-between; align-items: baseline; font-size: 22px; color: ${MUTE}">
<span><span style="color: ${PAPER}; font-weight: 800">${ratio(o.mcap / q)}</span> paper ratio</span>
<span>13 Dec 2026, data by CoinGecko</span>
</div>
</div>
` + tail({ $preview: { width: 1200, height: H } }, `class Component extends DCLogic {
renderVals() { return {}; }
}`);
