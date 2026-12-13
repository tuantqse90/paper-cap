import fs from 'node:fs';
const out = new URL('./canvas/project/', import.meta.url);
const pages = [['Main.dc.html', './main.mjs', 1440, { title: 'Tokens', expand: 'fill', is_interactive: true }]];
const extra = [['Token.dc.html', './token.mjs', 1440, { title: 'Token', expand: 'fill', is_interactive: true }], ['Wallet.dc.html', './wallet.mjs', 1440, { title: 'Wallet', expand: 'fill', is_interactive: true }], ['Card.dc.html', './card.mjs', 1200, { title: 'Share card' }], ['Embed.dc.html', './embed.mjs', 1440, { title: 'Embed', expand: 'fill', is_interactive: true }], ['Phone.dc.html', './phone.mjs', 390, { title: 'Phone', is_interactive: true }]];
for (const e of extra) if (fs.existsSync(new URL(e[1], import.meta.url))) pages.push(e);
const boards = {}, order = [];
let x = 0;
for (const [file, mod, w, opt] of pages) {
  const m = await import(mod);
  fs.writeFileSync(new URL(file, out), m.default());
  boards[file] = { x, y: 0, w, h: m.H, ...opt };
  order.push(file); x += w + 80;
}
const idxPath = new URL('canvas.json', out);
const idx = { v: 3, createdOnFiles: { v: 1, at: '2026-12-13T16:45:00Z' }, title: 'Paper Cap', launch: { view: 'canvas' }, pages: [], boards, order, notes: {}, designSystems: [] };
fs.writeFileSync(idxPath, JSON.stringify(idx, null, 1));
console.log(order.map((f) => f + ' ' + fs.statSync(new URL(f, out)).size).join('\n'));
