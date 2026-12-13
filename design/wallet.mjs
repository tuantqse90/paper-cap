import fs from 'node:fs';
import { LOGO, NAMES, usd, short, treemap, head, tail, nav, footer, bar, ROOT, WRAP, PAPER, HOT, MUTE, LINE, HATCH } from './lib.mjs';
const WL = JSON.parse(fs.readFileSync(new URL('./wallets.json', import.meta.url), 'utf8'));
const ADDR = Object.keys(WL).find((a) => a.startsWith('CLNEVwuS'));
const bags = [...WL[ADDR]].sort((a, b) => b.paper - a.paper);
const P = bags.reduce((s, b) => s + b.paper, 0), G = bags.reduce((s, b) => s + b.got, 0);
const TW = 1120, TH = 440;
const boxes = treemap(bags.map((b) => ({ ...b, v: b.paper })), TW, TH).map((r) => {
  const share = r.got / r.paper, area = r.w * r.h, low = share > 0.6;
  let label = '';
  const at = low ? `left: 10px; bottom: 8px; color: #0A0A0A` : `left: 10px; top: 8px; color: ${PAPER}`;
  if (area > 150000) label = `<div style="position: absolute; left: 20px; top: 18px; display: flex; flex-direction: column; gap: 6px"><span style="font-size: 44px; font-weight: 800; letter-spacing: -0.04em; line-height: 1">${r.sym}</span><span style="font-size: 18px">${usd(r.paper)} on paper</span><span style="font-size: 18px; color: ${HOT}; font-weight: 600">${usd(r.got)} can leave</span></div>`;
  else if (area > 16000 && r.w > 90) label = `<div style="position: absolute; ${at}; display: flex; flex-direction: column; gap: 2px"><span style="font-size: 17px; font-weight: 800; letter-spacing: -0.02em">${r.sym}</span><span style="font-size: 13px">${usd(r.paper)}</span></div>`;
  else if (area > 5200 && r.w > 62 && r.h > 34) label = `<div style="position: absolute; ${at}; font-size: 12px; font-weight: 700">${r.sym}</div>`;
  return `<div style="position: absolute; left: ${(r.x / TW * 100).toFixed(3)}%; top: ${(r.y / TH * 100).toFixed(3)}%; width: ${(r.w / TW * 100).toFixed(3)}%; height: ${(r.h / TH * 100).toFixed(3)}%; padding: 2px; box-sizing: border-box"><div style="position: relative; width: 100%; height: 100%; border: 1px solid rgba(242,239,230,0.5); background: ${HATCH}; box-sizing: border-box; overflow: hidden"><div style="position: absolute; left: 0; right: 0; bottom: 0; height: ${(share * 100).toFixed(1)}%; background: ${HOT}"></div>${label}</div></div>`;
}).join('\n');
const stat = (label, value, color) => `<div style="display: flex; flex-direction: column; gap: 6px"><div style="color: ${MUTE}; font-size: 15px">${label}</div><div style="font-size: clamp(44px, 6vw, 84px); line-height: 1; font-weight: 800; letter-spacing: -0.04em; color: ${color}">${value}</div></div>`;
const btn = `height: 56px; padding: 0 24px; border-radius: 12px; font-size: 16px; font-weight: 700; cursor: pointer; box-sizing: border-box`;
export const H = 2000;
export default () => head('Paper Cap wallet') + `
<div style="${ROOT}">
<div style="${WRAP}">
${nav('wallet')}
<section style="padding: 64px 0 56px; display: flex; flex-direction: column; gap: 28px">
<h1 style="margin: 0; font-size: clamp(40px, 6vw, 80px); line-height: 1; letter-spacing: -0.04em; font-weight: 800">Check a wallet</h1>
<div style="display: flex; gap: 10px; flex-wrap: wrap">
<input aria-label="Solana wallet address" value="{{addr}}" onChange="{{type}}" placeholder="Solana address" style="flex: 999 1 420px; min-width: 0; height: 56px; padding: 0 18px; border: 1px solid #3A3A36; border-radius: 12px; background: transparent; color: ${PAPER}; font-family: 'Geist Mono', ui-monospace, monospace; font-size: 15px; outline: 0; box-sizing: border-box">
<button style="${btn}; border: 0; background: ${HOT}; color: #0A0A0A">Check</button>
<button style="${btn}; border: 1px solid #3A3A36; background: transparent; color: ${PAPER}">Connect wallet</button>
</div>
</section>
<section style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr)); gap: 32px; padding-bottom: 36px">
${stat('On paper', usd(P), PAPER)}
${stat('Can leave', usd(G), HOT)}
${stat('Haircut', Math.round((1 - G / P) * 100) + '%', PAPER)}
</section>
${bar((G / P * 100).toFixed(1), 56)}
<section style="padding-top: 72px; display: flex; flex-direction: column; gap: 20px">
<div style="display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 8px"><h2 style="margin: 0; font-size: 28px; font-weight: 700; letter-spacing: -0.02em">${bags.length} bags</h2><span style="color: ${MUTE}; font-size: 15px; font-family: 'Geist Mono', ui-monospace, monospace">${short(ADDR)}</span></div>
<div style="position: relative; aspect-ratio: ${TW} / ${TH}">
${boxes}
</div>
</section>
<section style="padding-top: 56px">
<div style="overflow-x: auto">
<table class="t" style="width: 100%; min-width: 820px; font-size: 16px">
<thead>
<tr>
<th scope="col" style="width: 28%; text-align: left">Token</th>
<th scope="col" style="width: 12%; text-align: right">Holder rank</th>
<th scope="col" style="width: 14%; text-align: right">On paper</th>
<th scope="col" style="width: 14%; text-align: right">Can leave</th>
<th scope="col" style="width: 12%; text-align: right">Haircut</th>
<th scope="col" style="width: 20%"><br></th>
</tr>
</thead>
<tbody>
${bags.slice(0, 8).map((b) => `<tr>
<th scope="row" style="text-align: left"><a href="Token.dc.html" style="display: flex; align-items: center; gap: 12px; color: ${PAPER}; text-decoration: none; min-height: 44px"><img src="${LOGO[b.sym]}" alt="" style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover; flex: none"><span style="font-weight: 700">${b.sym}</span><span style="color: ${MUTE}">${NAMES[b.sym]}</span></a></th>
<td style="text-align: right; color: ${MUTE}">${b.rank}</td>
<td style="text-align: right">${usd(b.paper)}</td>
<td style="text-align: right; color: ${HOT}">${usd(b.got)}</td>
<td style="text-align: right; font-weight: 800; font-size: 20px; letter-spacing: -0.02em">${Math.round((1 - b.got / b.paper) * 100)}%</td>
<td><div style="position: relative; height: 14px; border: 1px solid rgba(242,239,230,0.45); background: repeating-linear-gradient(135deg, rgba(242,239,230,0.18) 0 1px, transparent 1px 6px); box-sizing: border-box"><div style="position: absolute; left: 0; top: 0; bottom: 0; width: ${(b.got / b.paper * 100).toFixed(1)}%; min-width: 2px; background: ${HOT}"></div></div></td>
</tr>`).join('\n')}
</tbody>
</table>
</div>
<div style="padding-top: 20px"><button style="height: 44px; padding: 0 18px; border-radius: 10px; border: 1px solid #3A3A36; background: transparent; color: ${PAPER}; font-size: 15px; font-weight: 600; cursor: pointer">Show all ${bags.length}</button></div>
</section>
${footer()}
</div>
</div>
` + tail({ $preview: { width: 1440, height: H } }, `class Component extends DCLogic {
renderVals() {
const st = this.state || {};
return { addr: st.addr != null ? st.addr : '${ADDR}', type: (e) => this.setState({ addr: e.target.value }) };
}
}`);
