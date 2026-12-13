<p align="center">
  <a href="https://papercap.nerfdev.com"><img src="docs/screens/hero.png" alt="Paper Cap: $1.46B on paper. $56.8M can leave." width="100%"></a>
</p>

<h1 align="center">Paper Cap</h1>

<p align="center">
  A market cap is a number on paper.<br>
  Paper Cap puts next to it the cash that can actually leave through a token's Solana pools.
</p>

<p align="center">
  <a href="https://papercap.nerfdev.com"><b>Live app</b></a>
  &nbsp;&nbsp;&nbsp;&nbsp;
  <a href="docs/papercap-demo.mp4"><b>Demo video, 2:25</b></a>
  &nbsp;&nbsp;&nbsp;&nbsp;
  <a href="https://papercap.nerfdev.com/method"><b>Method</b></a>
  &nbsp;&nbsp;&nbsp;&nbsp;
  <a href="#run-it"><b>Run it</b></a>
</p>

<p align="center">
  <img src="docs/demo.gif" alt="The map and the list: point at a token in one and it lights up in the other" width="100%">
</p>

## The finding

<div align="center">
<table>
  <tr>
    <td align="center" width="190"><h2>$1.46B</h2>on paper</td>
    <td align="center" width="190"><h2>$56.8M</h2>can leave</td>
    <td align="center" width="190"><h2>20x</h2>median paper ratio</td>
    <td align="center" width="190"><h2>9 of 94</h2>above 100x</td>
    <td align="center" width="190"><h2>10,575</h2>pools read</td>
  </tr>
</table>
</div>

The 94 largest Solana memecoins, 13 December 2026. Their market caps added up to $1.46B. The cash in all of their pools added up to $56.8M. For every dollar that could leave, the median token showed 20 dollars of market cap.

Screeners show a pool's liquidity as both sides added together, and half of that is the token itself. Paper Cap asks CoinGecko what each side of each pool holds and counts the cash alone.

Built for the Long Tail hackathon (CoinGecko API x Superteam), track Analytics, Data & Media.

## What it does

### A board for every launchpad

Memecoins, Pump.fun, LetsBonk, Believe, Moonshot. Every token gets its cap on paper, the cash that can leave, the ratio between the two, what a $10K, $100K or $1M sale does to the price, and the bids waiting on exchanges. The map puts cap against cash on log scales, so each diagonal is one paper ratio. Point at a token on the map and its row lights up, and the other way round.

![The map and the list](docs/screens/board.png)

### A token, pool by pool

Paste any Solana mint. Candles and volume of the main pool, supply and authorities, every pool with its cash side and its token side, and the top holders with what each of them could really sell for. **Sell it** prices an exit of any size: what you get, how far the price falls, and the gap to the paper value.

<p align="center">
  <img src="docs/screens/token.png" alt="Token page" width="49%">
  <img src="docs/screens/sell.png" alt="Sell it, pools and exchanges" width="49%">
</p>

### A whole wallet

Paste an address or connect a wallet. Every bag is priced twice: on paper, and after selling it into the pools. In the treemap the size of a box is the bag on paper, and the orange part is what can leave.

![Wallet page](docs/screens/wallet.png)

### Share it, embed it

Every token and wallet page has a share card image. Any token can be embedded on another site as a live widget: card, curve or strip, dark or light.

<p align="center">
  <img src="docs/screens/card.png" alt="Share card" width="49%">
  <img src="docs/screens/embed.png" alt="Embed builder" width="49%">
</p>

### On a phone

<p align="center">
  <img src="docs/screens/phone-home.png" alt="Board on a phone" width="30%">
  &nbsp;
  <img src="docs/screens/phone-token.png" alt="Token page on a phone" width="30%">
  &nbsp;
  <img src="docs/screens/phone-wallet.png" alt="Wallet page on a phone" width="30%">
</p>

### As JSON

`/api/board?set=memes` and `/api/token/<mint>` return what the pages show.

## How it fits together

```mermaid
flowchart LR
  V([Visitor]) --> A[Next.js app]
  W([Solana wallet]) -. public address only .-> A
  A --> M[Model<br/>cash, haircut, price drop]
  A --> C[(Cache<br/>memory, disk, snapshots)]
  C --> G[CoinGecko API<br/>pools, balances, candles,<br/>holders, exchange bids]
  A --> S[Solana RPC<br/>what a wallet holds]
```

The boards open at once from snapshots and are rebuilt from live data in the background. A rebuild runs in a slower lane, so a visitor never waits behind it.

## How the CoinGecko API is used

Every number on every page comes from the CoinGecko API. The client is [`src/lib/cg.ts`](src/lib/cg.ts) (key, rate, retries, a daily cap), and [`src/lib/data.ts`](src/lib/data.ts) turns the answers into pages.

| Endpoint | What it gives the app |
|---|---|
| `/coins/markets?category=…&sparkline=true` | The tokens of a board: market cap, price, 24 hour and 7 day change, the 7 day line, volume. |
| `/coins/{id}` | The Solana mint of a coin and its home chain (a token bridged from elsewhere is left off the board), all time high, fully diluted value. |
| `/coins/{id}/tickers?depth=true` | Bids within 2% of the price on centralised exchanges. |
| `/onchain/networks/solana/tokens/{mint}` and `/info` | Price, supply, holder count, holder distribution, mint and freeze authority. |
| `/onchain/networks/solana/tokens/{mint}/pools` | Every pool of the token, ten pages, up to 200 pools. |
| `/onchain/networks/solana/pools/multi/{pools}?include_composition=true` | The balance of each side of each pool. **This is the core of the product**: it separates the cash from the token itself. Also locked liquidity, trades, buyers and sellers. |
| `/onchain/networks/solana/pools/{pool}/ohlcv/hour` and `/day` | Candles and volume of the main pool. |
| `/onchain/networks/solana/tokens/{mint}/top_holders` | The largest holders, and where a wallet ranks among them. |
| `/onchain/networks/solana/tokens/{mint}/holders_chart` | Holder count over 30 days. |
| `/onchain/simple/networks/solana/token_price/{mints}` | The price of every token in a wallet. |
| `/onchain/networks/solana/tokens/multi/{mints}` | Name, logo and pool reserve of the tokens in a wallet. |
| `/onchain/search/pools` | Token search. |
| `/simple/price` | The price of SOL. |

One board reads about 10,000 pools in roughly 1,600 calls. A token page takes about 22 calls. Answers are cached in memory and on disk, links to data pages are not prefetched, and crawlers are kept off the pages that cost the most calls.

Attribution: every page, widget and share card says the data is by CoinGecko.

## How Solana is used

- The whole product is about Solana: SPL tokens, and the pools of Raydium, Orca, Meteora, PumpSwap and the other Solana DEXes that CoinGecko indexes.
- Cash is defined by Solana mints: SOL, USDC, USDT, PYUSD, USDS, USD1, USDG, FDUSD, and the liquid staked SOL tokens JitoSOL, mSOL, JupSOL, bSOL, BNSOL, bbSOL, INF and dSOL ([`src/lib/model.ts`](src/lib/model.ts)).
- The wallet page reads the chain directly over Solana JSON RPC: `getBalance`, and `getTokenAccountsByOwner` for the Token program and for Token-2022 ([`src/lib/solana.ts`](src/lib/solana.ts)).
- Connect wallet uses the Solana Wallet Standard, so Phantom, Solflare, Backpack and any other standard wallet work. It only reads the public address. Nothing is signed and nothing is sent.
- A token page shows whether the mint authority and the freeze authority of the mint are still live.

## The model

For a token, **can leave** is the cash side of all its pools added up, call it `Q`. A sale of size `S` is treated as a sale into one constant product pool that holds `Q` of cash:

```
you get      = Q * S / (Q + S)
price drop   = 1 - (Q / (Q + S))^2
haircut      = 1 - you get / S
paper ratio  = market cap / Q
```

This is exact for constant product pools, which arbitrage keeps at one price. In concentrated pools a small sale does better than this, so the haircut shown is the worst case, while the ceiling `Q` holds in every case: nobody takes out more cash than the pools hold. The code is [`src/lib/model.ts`](src/lib/model.ts), with tests in [`tests/model.test.ts`](tests/model.test.ts).

### Where the count stops

- Solana DEX pools only. Bids on centralised exchanges are shown next to the count and not added to it.
- CoinGecko serves up to 200 pools of a token. A token with more has a little more cash than shown.
- A pool whose balances do not come back is counted as half cash. Pools under one dollar are counted that way too.
- Tokens whose home is another chain are left off the boards: their Solana pools say little about them.
- Top holders include exchange and pool accounts, which are not sellers in the usual sense. Pool accounts are marked.
- A token paired only against another token that is not cash shows no cash, even if that other token can itself be sold.

The [Method page](https://papercap.nerfdev.com/method) of the app says the same in plain words.

## Run it

You need Node 20.9 or newer and a CoinGecko API key on a paid plan (Analyst or higher: pool composition and top holders are not on the free Demo plan).

```bash
git clone https://github.com/tuantqse90/paper-cap.git && cd paper-cap
cp .env.example .env.local      # put your key in COINGECKO_API_KEY
npm install
npm run dev                     # http://localhost:3210
```

The boards open at once from the snapshots in `data/seed/`, and are rebuilt from live data in the background when a snapshot is older than six hours. The page swaps to the new numbers by itself.

```bash
npm test                        # the model: 15 tests
npm run typecheck
npm run seed                    # rebuild the snapshots (about 4,000 CoinGecko calls for the five boards)
npm run seed -- moonshot        # or one board
npm run build && npm start      # production build
```

With Docker:

```bash
cp .env.example deploy/service.env   # put your key in it
docker compose -f deploy/compose.yml up -d --build   # serves on 127.0.0.1:7713
```

### Settings

| Variable | What it is |
|---|---|
| `COINGECKO_API_KEY` | Required. Read on the server only, never sent to the browser. |
| `COINGECKO_PLAN` | `pro` (default) or `demo`. |
| `SOLANA_RPC_URL` | Mainnet RPC used to read a wallet. The public endpoint works and rations requests. |
| `NEXT_PUBLIC_SITE_URL` | The public address, written into share cards and embed code. |
| `BOARD_TTL_SEC` | A board older than this is rebuilt in the background. Default 21600. |
| `CG_BACKGROUND_RPM` | How fast a background rebuild may call CoinGecko. Default 300 a minute. |
| `CG_DAILY_CAP` | Stop calling CoinGecko after this many calls in one UTC day. Default 40000. |

## Layout

```
src/lib/model.ts     the arithmetic
src/lib/cg.ts        CoinGecko client: key, rate, retries, daily cap
src/lib/data.ts      boards, token pages, wallets, built from API calls
src/lib/cache.ts     memory and disk cache, stale answers while a rebuild runs
src/lib/solana.ts    Solana RPC: what a wallet holds
src/app              pages, API routes, the widget, share card images
src/components       charts and tables, drawn as SVG without a chart library
scripts/seed.mts     writes data/seed, the snapshots the boards start from
deploy/              Dockerfile, compose file and Caddy site block of the hosted instance
design/              the generator of the design boards the app was built from
docs/                screenshots and the demo clip
demo/                the script that records the demo clip from the live site
```

## License

MIT. Geist is by Vercel under the SIL Open Font License (`assets/fonts/OFL.txt`).
