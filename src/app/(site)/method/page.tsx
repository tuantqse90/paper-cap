import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Method', description: 'How Paper Cap counts the cash that can leave a Solana token, and where the count stops.' };

export default function Page() {
  return (
    <section className="method">
      <h1 className="title">How it is counted</h1>
      <div className="prose">
        <p>
          A market cap is the last price times every token. It says what holders own on paper. It does not say what
          they could sell for, because selling needs someone on the other side with cash.
        </p>
        <p>
          On Solana that cash sits in pools. Paper Cap reads every pool of a token from the CoinGecko API and adds up
          the cash side: the SOL and stablecoins that sit opposite the token. That sum is what we call{' '}
          <b>can leave</b>. Nobody can take more out by selling, whatever the cap says.
        </p>

        <h2>Why not the liquidity figure</h2>
        <p>
          Screeners show a pool&apos;s liquidity as both sides added together, and half of it is the token itself. In a
          one sided pool almost all of it is. A token can show tens of millions of liquidity and hold a few hundred
          thousand dollars of cash. So we ask CoinGecko for each pool&apos;s balances and count the cash alone.
        </p>

        <h2>What counts as cash</h2>
        <p>
          SOL, USDC, USDT, PYUSD, USDS, USD1, USDG, FDUSD, and the liquid staked SOL tokens JitoSOL, mSOL, JupSOL, bSOL,
          BNSOL, bbSOL, INF and dSOL. A
          pool against any other token counts as zero: selling into it leaves you holding another token.
        </p>

        <h2>Pricing a sale</h2>
        <p>
          For a sale of a given size we treat the cash as one constant product pool at today&apos;s price. With cash{' '}
          <code>C</code> and a sale worth <code>S</code> on paper, the seller receives <code>C * S / (C + S)</code> and
          the price ends at <code>(C / (C + S))^2</code> of where it started. That is exact for constant product pools,
          which arbitrage keeps at one price. In concentrated pools a small sale does better than this, so the haircut
          we show is the worst case, and the ceiling <code>C</code> holds in every case.
        </p>

        <h2>Paper ratio</h2>
        <p>
          Market cap divided by the cash that can leave. At 100x, every dollar of cash stands behind a hundred dollars
          of cap. Where CoinGecko has no circulating cap for a token, the page uses the fully diluted figure and says
          so.
        </p>

        <h2>Where the count stops</h2>
        <p>
          Order books on centralised exchanges are not in the count. For a listed coin the token page shows the bids
          within 2% that exchanges report, as a separate line. Tokens whose home is another chain are left off the
          boards, since their Solana pools say little about them. CoinGecko serves up to 200 pools of a token, the
          most traded and the largest: every one of them is read with its balances. A token with more pools than that
          has a little more cash than shown. Top
          holders include exchange and pool accounts, which are not sellers in the usual sense: pool accounts are
          marked.
        </p>

        <h2>Data</h2>
        <p>
          Prices, market caps, pools, pool balances, candles, holders and exchange depth come from the{' '}
          <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">CoinGecko API</a>. A wallet&apos;s
          balances are read from Solana directly. The numbers are also served as JSON at{' '}
          <a href="/api/board">/api/board</a>.
        </p>
      </div>
    </section>
  );
}
