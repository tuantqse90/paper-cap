// Shared pieces for the Paper Cap design canvas. Numbers come from data.json (CoinGecko API pull).
import fs from 'node:fs';
export const INK = '#0A0A0A', PAPER = '#F2EFE6', HOT = '#FF5A1F', MUTE = '#9A968C', LINE = '#1E1E1C';
export const LOGO = {
  TRUMP: '/_blob/9ca0aea8547894f06a6320d93a355157', PENGU: '/_blob/2a0cc9e69a9d317e25fb28e541994914',
  BONK: '/_blob/b5c49b570cb16fc1b76c95c57860c884', WIF: '/_blob/86400b041d1b0c2b1f485e0cad62b6b6',
  USELESS: '/_blob/cb814460e5caf35b467334139b6546ee', DOG: '/_blob/b85b209bd9f4b52d6564dcaff91a50e8',
  FARTCOIN: '/_blob/282e9ea50b4583558346a64aa7c29e94', BAN: '/_blob/45fac6e530f951e10ac6def6863de022',
  MELANIA: '/_blob/be3fd58d49ec33aaab353ae782051a11', BABYDOGE: '/_blob/c3d7b5fdd91408d1c1c0a211f41ef3c2',
  BOME: '/_blob/371747076e515dc357b1d7fa306f4ce1', SLERF: '/_blob/f4e650695f324b845f1279b92a8f5752',
};
export const NAMES = { TRUMP: 'Official Trump', PENGU: 'Pudgy Penguins', BONK: 'Bonk', WIF: 'dogwifhat', USELESS: 'Useless Coin', DOG: 'Dog', FARTCOIN: 'Fartcoin', BAN: 'Comedian', MELANIA: 'Melania Meme', BABYDOGE: 'Baby Doge Coin', BOME: 'Book of Meme', SLERF: 'Slerf' };
const raw = JSON.parse(fs.readFileSync(new URL('./data.json', import.meta.url), 'utf8'));
// Pool cash = the quote side of every pool = the most that can ever leave. First pass: half of total pool reserves.
export const ALL = raw.map((o) => {
  const sum = o.pools.reduce((s, p) => s + (p.reserve || 0), 0);
  const q = Math.max(sum, o.oc.totalReserve || 0) / 2;
  return { ...o, q };
});
export const TOK = ALL.filter((o) => LOGO[o.symbol] && o.symbol !== 'PIPPIN');
export const by = (s) => ALL.find((o) => o.symbol === s);
export const usd = (n) => n >= 1e9 ? '$' + (n / 1e9).toFixed(2) + 'B' : n >= 1e7 ? '$' + (n / 1e6).toFixed(1) + 'M' : n >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'M' : n >= 1e5 ? '$' + Math.round(n / 1e3) + 'K' : n >= 1e3 ? '$' + (n / 1e3).toFixed(1) + 'K' : '$' + Math.round(n);
export const ratio = (r) => r >= 10 ? Math.round(r) + 'x' : r.toFixed(1) + 'x';
export const got = (q, s) => q * s / (q + s);
export const drop = (q, s) => 1 - (q / (q + s)) ** 2;
export const short = (a) => a.slice(0, 4) + '…' + a.slice(-4);

export const head = (title) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700;800&family=Geist+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>
body{margin:0;background:${INK}}
a{color:${PAPER}}a:hover{color:${HOT}}
button{font:inherit}
.t{border-collapse:separate;border-spacing:0;overflow:clip}
.t th,.t td{padding:14px 12px;border-bottom:1px solid ${LINE};font-weight:400}
.t thead th{font-size:13px;font-weight:500;color:${MUTE}}
.t tbody tr:last-child td,.t tbody tr:last-child th{border-bottom:0}
input[type=range]{accent-color:${HOT}}
input::placeholder{color:#6F6C64}
</style>
</helmet>`;
export const tail = (props, logic) => `</x-dc>
<script type="text/x-dc" data-dc-script data-props='${JSON.stringify(props)}'>
${logic}
</script>
</body>
</html>
`;
export const ROOT = `min-height: 100vh; background: ${INK}; color: ${PAPER}; font-family: 'Geist', system-ui, sans-serif; font-variant-numeric: tabular-nums`;
export const WRAP = `max-width: 1200px; margin: 0 auto; padding: 0 40px; box-sizing: border-box`;
const navA = (href, label, on) => `<a href="${href}" style="color: ${on ? PAPER : MUTE}; text-decoration: none; font-weight: ${on ? 600 : 400}; height: 44px; display: flex; align-items: center">${label}</a>`;
export const mark = (size = 18, dot = 6) => `<span aria-hidden="true" style="width: ${size}px; height: ${size}px; border: 1.5px solid ${PAPER}; position: relative; display: block; box-sizing: border-box; flex: none"><span style="position: absolute; left: 0; bottom: 0; width: ${dot}px; height: ${dot}px; background: ${HOT}"></span></span>`;
export const nav = (active) => `<header style="display: flex; align-items: center; gap: 32px; min-height: 72px; flex-wrap: wrap">
<a href="Main.dc.html" style="display: flex; align-items: center; gap: 10px; color: ${PAPER}; text-decoration: none; font-weight: 800; font-size: 18px; letter-spacing: -0.02em; height: 44px">${mark()}Paper Cap</a>
<nav style="display: flex; gap: 24px; font-size: 15px">
${navA('Main.dc.html', 'Tokens', active === 'tokens')}
${navA('Wallet.dc.html', 'Wallet', active === 'wallet')}
${navA('Embed.dc.html', 'Embed', active === 'embed')}
</nav>
<label style="margin-left: auto; display: flex; align-items: center; gap: 10px; height: 44px; padding: 0 14px; border: 1px solid #2C2C29; border-radius: 10px; flex: 0 1 300px; box-sizing: border-box">
<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="${MUTE}" stroke-width="1.6" stroke-linecap="round"><circle cx="7" cy="7" r="5"></circle><path d="M11 11l3.5 3.5"></path></svg>
<input aria-label="Search a token or address" placeholder="Token or address" style="background: transparent; border: 0; outline: 0; color: ${PAPER}; font: inherit; font-size: 15px; flex: 1; min-width: 0">
</label>
</header>`;
export const footer = () => `<footer style="display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px; padding: 40px 0 48px; color: ${MUTE}; font-size: 14px">
<span>Solana DEX pools only</span>
<a href="https://www.coingecko.com/en/api" style="color: ${MUTE}">Data by CoinGecko</a>
</footer>`;
export const HATCH = `repeating-linear-gradient(135deg, rgba(242,239,230,0.18) 0 1.5px, transparent 1.5px 9px)`;
export const bar = (pct, h = 64) => `<div style="position: relative; height: ${h}px; border: 1.5px solid rgba(242,239,230,0.6); background: ${HATCH}; box-sizing: border-box"><div style="position: absolute; left: 0; top: 0; bottom: 0; width: ${pct}%; min-width: 3px; background: ${HOT}"></div></div>`;
LOGO.PIPPIN = '/_blob/e97257e46bcd70954de9aab2b4363404';
NAMES.PIPPIN = 'Pippin';
export const treemap = (items, W, H) => {
  const total = items.reduce((s, i) => s + i.v, 0), scale = W * H / total, rects = [];
  let x = 0, y = 0, w = W, h = H, row = [];
  const rest = items.map((i) => ({ ...i, a: i.v * scale }));
  const worst = (r, side) => { const s = r.reduce((t, k) => t + k.a, 0), mx = Math.max(...r.map((k) => k.a)), mn = Math.min(...r.map((k) => k.a)); return Math.max(side * side * mx / (s * s), s * s / (side * side * mn)); };
  const lay = (r) => { const s = r.reduce((t, k) => t + k.a, 0); if (w >= h) { const cw = s / h; let cy = y; for (const k of r) { const ch = k.a / cw; rects.push({ ...k, x, y: cy, w: cw, h: ch }); cy += ch; } x += cw; w -= cw; } else { const ch = s / w; let cx = x; for (const k of r) { const cw = k.a / ch; rects.push({ ...k, x: cx, y, w: cw, h: ch }); cx += cw; } y += ch; h -= ch; } };
  while (rest.length) { const side = Math.min(w, h), next = rest[0]; if (!row.length || worst([...row, next], side) <= worst(row, side)) { row.push(next); rest.shift(); } else { lay(row); row = []; } }
  if (row.length) lay(row);
  return rects;
};
// Candle and volume paths for a static chart. src rows: [time, open, high, low, close, volume], oldest first.
export const candles = (src, W, P0, P1, V0, V1) => {
  let lo = Infinity, hi = -Infinity, vm = 0;
  for (const c of src) { lo = Math.min(lo, c[3]); hi = Math.max(hi, c[2]); vm = Math.max(vm, c[5]); }
  const y = (p) => P0 + (hi - p) / (hi - lo) * (P1 - P0), step = W / src.length, bw = Math.max(1.5, step * 0.62);
  const r = (a, b, w, h) => 'M' + a.toFixed(1) + ' ' + b.toFixed(1) + 'h' + w.toFixed(1) + 'v' + h.toFixed(1) + 'h' + (-w).toFixed(1) + 'z';
  let up = '', dn = '', vol = '';
  src.forEach((c, i) => {
    const cx = (i + 0.5) * step, x = cx - bw / 2, yo = y(c[1]), yc = y(c[4]);
    const seg = r(cx - 0.6, y(c[2]), 1.2, Math.max(1, y(c[3]) - y(c[2]))) + r(x, Math.min(yo, yc), bw, Math.max(1.2, Math.abs(yo - yc)));
    if (c[4] >= c[1]) up += seg; else dn += seg;
    const vh = Math.max(1, c[5] / vm * (V1 - V0)); vol += r(x, V1 - vh, bw, vh);
  });
  return { up, dn, vol, lo, hi };
};
