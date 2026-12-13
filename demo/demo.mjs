// The demo, start to finish: what is pointed at, what is clicked, what is said.
//
//   node demo.mjs [--url https://papercap.nerfdev.com/] [--out runs/live]
//
// It drives the public site like a visitor would. The first twenty seconds
// stay on the map and the list (what the project is for); the rest walks
// through every part of it: boards, sorting, search, a token page, a wallet,
// the share card, the widget, the method.
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { createRecorder, demoRoot } from "./lib/recorder.mjs";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const url = arg("url", "https://papercap.nerfdev.com/");
const out = join(demoRoot, arg("out", "runs/live"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const WALLET = "3gd3dqgtJ4jWfBfLYTX67DALFetjc5iS72sCgRhCkW2u";
const narration = join(demoRoot, "narration.en.json");
const spoken = JSON.parse(readFileSync(narration, "utf-8")).lines;

// The pages the demo opens are read once before the picture starts, the way a busy site has them ready.
const board = await (await fetch(url + "api/board?set=memes")).json();
const mint = Object.fromEntries(board.rows.map((r) => [r.symbol, r.address]));
const TOKEN = mint.WIF;
const warm = [`token/${TOKEN}`, `wallet/${WALLET}`, "?set=pump", "?set=bonk", "embed", "method",
  ...["card", "curve", "strip"].flatMap((v) => ["dark", "light"].map((t) => `widget/${TOKEN}?view=${v}&theme=${t}`))];
await Promise.all(warm.map(async (path) => {
  const start = Date.now();
  const res = await fetch(url + path, { signal: AbortSignal.timeout(240_000) });
  await res.arrayBuffer();
  console.log("warm", res.status, ((Date.now() - start) / 1000).toFixed(1) + "s", path.slice(0, 60));
  if (!res.ok) throw new Error(`${path} answered ${res.status}`);
}));

const rec = await createRecorder({ url, out, narration });
const { page } = rec;
const say = (id, opts) => rec.say(id, opts);
const log = (...a) => console.log(`[${rec.t().toFixed(1)}s]`, ...a);

const pin = (symbol) => page.locator(`.scatter a.pin[href="/token/${mint[symbol]}"]`);
const row = (n) => page.locator(".explore-list tbody tr").nth(n - 1);
const button = (name) => page.getByRole("button", { name, exact: true });
const navLink = (label) => page.locator("header.nav nav a", { hasText: label });
const h2 = (text) => page.locator("h2", { hasText: text });
const headline = () => page.evaluate(() => document.querySelector(".hero-h")?.textContent ?? "");
const settled = () => page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'), null, { timeout: 60_000 });

/** Open another board and wait for its numbers. */
async function tab(label) {
  const before = await headline();
  await rec.click(page.locator(".segs a.seg.small", { hasText: label }), { reveal: false });
  await page.waitForFunction((b) => {
    const h = document.querySelector(".hero-h");
    return !!h && h.textContent !== b && !document.querySelector('[aria-busy="true"]');
  }, before, { timeout: 60_000 });
}
/** Run the pointer down one column of a table, a row at a time. */
async function down(rows, cell, from, to, ms = 380) {
  for (let n = from; n <= to; n++) {
    const target = rows.nth(n - 1).locator(cell).first();
    if (!(await target.count())) break;
    await rec.hover(target, { reveal: false, ms: n === from ? undefined : ms });
  }
}

try {
  await rec.start(async () => {
    await page.waitForSelector(".explore .scatter a.pin", { timeout: 60_000 });
    await page.evaluate(() => document.fonts.ready);
    // The voice reads the two totals: they have to be the ones on the page.
    const top = await headline();
    for (const money of spoken.hero1.match(/\$[\d.,]+[BMK]/g) ?? []) {
      if (!top.includes(money)) throw new Error(`The page reads "${top}" but the voice says ${money}: update narration.en.json and run tts.py`);
    }
    await page.evaluate(() => {
      const el = document.querySelector(".explore");
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 20);
    });
    await sleep(2200);
  });
  rec.note("board", { at: board.at, tokens: board.rows.length });

  // 1. What it is for: twenty seconds on the map and the list.
  await sleep(600);
  let s = say("vision1");
  await sleep(1000);
  await rec.hover(pin("TRUMP"), { reveal: false, ms: 1000 });
  await sleep(1700);
  await rec.hover(pin("BONK"), { reveal: false, ms: 800 });
  await s;
  await sleep(500);
  s = say("vision2");
  await sleep(500);
  await rec.hover(pin("MELANIA"), { reveal: false, ms: 900 });
  await sleep(1300);
  await rec.hover(pin("BOME"), { reveal: false, ms: 700 });
  await s;
  await sleep(500);
  s = say("vision3");
  await down(page.locator(".explore-list tbody tr"), "td.big", 1, 10, 420);
  await s;
  await sleep(500);
  s = say("vision4");
  await rec.hover(pin("WIF"), { reveal: false, ms: 1100 });
  await s;
  await rec.until(20.0);
  log("vision done");

  // 2. The headline and the boards.
  await rec.scrollToY(0, 1200);
  s = say("hero1");
  await sleep(2600);
  await rec.hover(".hero .bar", { at: [0.02, 0.5], reveal: false, ms: 1000 });
  await sleep(1500);
  await rec.hover(".hero .bar", { at: [0.5, 0.5], reveal: false, ms: 1500 });
  await s;
  await sleep(300);
  s = say("hero2");
  await sleep(1500);
  await tab("Pump.fun");
  await sleep(1500);
  await tab("LetsBonk");
  await sleep(1500);
  await s;
  await tab("Memecoins");
  await sleep(1600);
  log("boards done");

  // 3. The list: order and sale size.
  await rec.scrollTo(".explore", { top: 20 });
  await sleep(300);
  s = say("board1");
  await rec.click(button("Most paper"), { reveal: false });
  await sleep(1300);
  await rec.click(button("Most real"), { reveal: false });
  await s;
  await sleep(900);
  s = say("board2");
  await rec.click(button("$1M"), { reveal: false });
  await sleep(600);
  await down(page.locator(".explore-list tbody tr"), "td:nth-child(8)", 1, 5, 300);
  await s;
  await rec.click(button("$10K"), { reveal: false });
  await sleep(1100);
  log("list done");

  // 4. Search, then a token page.
  s = say("search1");
  await rec.type(".nav .search input", "wif", { delay: 150 });
  await page.waitForSelector(".nav .hits a", { timeout: 20_000 });
  await s;
  await sleep(300);
  await rec.click(page.locator(".nav .hits a").first(), { reveal: false });
  await rec.waitFast("Reading the pools", async () => {
    await page.waitForSelector(".hd h1", { timeout: 120_000 });
    await settled();
  });
  s = say("token1");
  await sleep(1700);
  await rec.hover("main .bar:not(.thin)", { at: [0.012, 0.5], reveal: false, ms: 900 });
  await s;
  await sleep(300);

  s = say("token2");
  await rec.scrollTo(".px", { top: 36 });
  const candles = page.locator('svg[aria-label$="price candles and volume"]');
  await rec.hover(candles, { at: [0.3, 0.42], reveal: false });
  await rec.hover(candles, { at: [0.82, 0.38], reveal: false, ms: 1700 });
  await rec.click(page.locator(".cols .main button.seg", { hasText: "4M" }), { reveal: false });
  await sleep(500);
  await down(page.locator(".cols .side .kv"), "*", 6, 12, 260);
  await s;
  await sleep(300);

  s = say("token3");
  await rec.scrollTo(h2("Main pool"), { top: 48 });
  for (let i = 0; i < 6; i++) await rec.hover(page.locator(".tiles.six .tile").nth(i).locator(".v"), { reveal: false, ms: i ? 460 : undefined });
  await s;
  await sleep(300);

  s = say("sell1");
  await rec.scrollTo(h2("Sell it"), { top: 36 });
  await rec.click(button("$1M"), { reveal: false });
  await sleep(500);
  const slider = page.locator('input[aria-label="Sale size"]');
  const at = Number(await slider.inputValue()) / 1000;
  await rec.drag(slider, at, Math.min(0.9, at + 0.2), { ms: 1900 });
  await s;
  await sleep(300);
  s = say("sell2");
  await rec.click(button("Top holder"), { reveal: false });
  await s;
  await sleep(700);

  s = say("pools1");
  await rec.scrollTo(".duo", { top: 36 });
  await down(page.locator(".duo > section").nth(0).locator("tbody tr"), "td.hot", 1, 6, 330);
  await down(page.locator(".duo > section").nth(1).locator("tbody tr"), "td:last-child", 1, 5, 330);
  await s;
  await sleep(300);

  s = say("holders1");
  await rec.scrollTo(h2("Top holders"), { top: 36 });
  await down(h2("Top holders").locator("xpath=..").locator("tbody tr"), "td.hot", 1, 9, 300);
  await s;
  await sleep(500);
  log("token done");

  // 5. A whole wallet.
  s = say("wallet1");
  await rec.click(navLink("Wallet"));
  const field = page.locator('input[aria-label="Solana wallet address"]');
  await rec.click(field);
  await page.keyboard.insertText(WALLET);
  await sleep(500);
  await rec.hover(button("Connect wallet"));
  await s;
  await sleep(350);
  await rec.click(button("Check"));
  await rec.waitFast("Reading the wallet from Solana", async () => {
    await page.waitForSelector(".treemap .box", { timeout: 180_000 });
    await settled();
  });
  const bags = await h2("bags").first().textContent();
  rec.note("wallet", bags);
  // The card a shared link shows, fetched now so that it is ready when it is shown.
  const card = await page.evaluate(async () => {
    const html = await (await fetch(location.href)).text();
    const m = html.match(/property="og:image" content="([^"]+)"/);
    if (!m) return null;
    const src = m[1].replace(/&amp;/g, "&");
    await new Promise((done) => { const img = new Image(); img.onload = img.onerror = done; img.src = src; });
    return src;
  });
  s = say("wallet2");
  await sleep(1300);
  await rec.scrollTo(".explore-map", { top: 20 });
  const boxes = page.locator(".treemap .box a");
  await rec.hover(boxes.nth(0), { at: [0.5, 0.75], reveal: false });
  await sleep(700);
  await rec.hover(boxes.nth(1), { at: [0.5, 0.8], reveal: false, ms: 700 });
  await sleep(600);
  await rec.hover(boxes.nth(6), { at: [0.5, 0.7], reveal: false, ms: 700 });
  await s;
  await down(page.locator(".explore-list tbody tr"), "td.big", 1, 8, 280);
  await sleep(300);

  s = say("share1");
  await rec.hover(page.locator(".explore-map a.btn.hot"), { reveal: false });
  await sleep(500);
  if (card) {
    await rec.card(card);
    await s;
    await sleep(1900);
    await rec.card(null);
    await sleep(500);
  } else {
    log("no share card found");
    await s;
  }
  log("wallet done");

  // 6. The widget.
  s = say("embed1");
  await rec.click(navLink("Embed"));
  await page.waitForSelector('iframe[title="Widget preview"]', { timeout: 60_000 });
  await sleep(1100);
  await rec.click(button("Curve"));
  await sleep(700);
  await rec.click(button("Strip"));
  await sleep(600);
  await rec.click(button("Light"));
  await s;
  await sleep(500);
  await rec.click(button("Card"));
  await sleep(500);
  await rec.click(button("Copy code"));
  await sleep(1100);
  log("widget done");

  // 7. The method.
  s = say("method1");
  await rec.click(navLink("Method"));
  await page.waitForSelector(".method", { timeout: 60_000 });
  await sleep(900);
  await rec.scrollBy(760, 4200);
  await s;
  await sleep(300);

  // 8. Back to the two numbers.
  await rec.click(".nav .brand");
  await page.waitForSelector(".hero-h", { timeout: 60_000 });
  s = say("outro1");
  await rec.glide(1560, 104, 1100);
  await s;
  await sleep(1800);

  const timeline = await rec.stop();
  console.log(`recorded ${timeline.duration.toFixed(1)}s, ${timeline.frames} frames (${timeline.screencastFrames} from the screen), ${timeline.problems.length} page problems`);
} catch (err) {
  await rec.abort(err);
  process.exit(1);
}
