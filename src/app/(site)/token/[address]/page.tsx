import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Candles from '@/components/Candles';
import CountUp from '@/components/CountUp';
import ExitCurve from '@/components/ExitCurve';
import { Bar, BuysSells, Chg, Coin, KV, Stat, Tile } from '@/components/ui';
import { NotAToken, token, type TokenPage } from '@/lib/data';
import { count, day, isAddress, monthYear, price, ratio, short, usd } from '@/lib/fmt';

export const dynamic = 'force-dynamic';
const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3210';

type Props = { params: Promise<{ address: string }> };

async function load(address: string): Promise<TokenPage> {
  if (!isAddress(address)) notFound();
  try {
    return await token(address);
  } catch (err) {
    if (err instanceof NotAToken) notFound();
    throw err;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { address } = await params;
  try {
    const t = await load(address);
    const line = `${usd(t.cap)} on paper. ${usd(t.liq.cash)} can leave.`;
    return { title: `${t.symbol}: ${line}`, description: `${t.name} on Solana. ${line} Paper ratio ${ratio(t.ratio)}.` };
  } catch {
    return {};
  }
}

const onOff = (v: boolean | null) => (v == null ? 'Unknown' : v ? 'On' : 'Off');
const lockedText = (v: number | null) => (v == null ? 'Unknown' : (v >= 99.95 || v < 0.05 ? v.toFixed(0) : v.toFixed(1)) + '%');

export default async function Page({ params }: Props) {
  const { address } = await params;
  const t = await load(address);
  const { liq, main } = t;
  const cashPools = liq.pools.filter((p) => p.cash > 0);
  const shownPools = (cashPools.length ? cashPools : liq.pools).slice(0, 8);
  const split = cashPools.slice(0, 2).map((p) => ({ label: p.dex, v: p.cash }));
  const restCash = liq.cash - split.reduce((s, x) => s + x.v, 0);
  if (cashPools.length > 2 && restCash > 0) split.push({ label: `${cashPools.length - 2} more`, v: restCash });
  const holders = t.holders.slice(0, 12);
  const sellers = t.holders.filter((h) => !h.pool).slice(0, 10);
  const hc = t.holdersChart;
  const hLo = Math.min(...hc.map((r) => r[1])), hHi = Math.max(...hc.map((r) => r[1]));
  const hPath = hc.length > 1 ? 'M' + hc.map((r, i) => ((i / (hc.length - 1)) * 300).toFixed(1) + ' ' + (8 + (1 - (r[1] - hLo) / (hHi - hLo || 1)) * 74).toFixed(1)).join(' L') : '';
  const shareText = `${t.symbol}: ${usd(t.cap)} on paper, ${usd(liq.cash)} can leave.`;
  const shareUrl = `https://x.com/intent/post?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(`${SITE}/token/${t.address}`)}`;

  return (
    <>
      <section className="hd">
        <Coin src={t.image} symbol={t.symbol} size={56} />
        <h1>{t.symbol}</h1>
        <span className="mute">{t.name}</span>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 10 }}>
          <a className="btn hot" href={shareUrl} target="_blank" rel="noreferrer">Share</a>
          <Link className="btn" prefetch={false} href={'/embed?token=' + t.address}>Embed</Link>
        </div>
      </section>

      <section className="stats" style={{ paddingBottom: 36 }}>
        <Stat k={t.capBasis === 'Market cap' ? 'On paper' : 'On paper, fully diluted'} v={<CountUp text={usd(t.cap)} />} />
        <Stat k="Can leave" v={<CountUp text={usd(liq.cash)} delay={140} />} hot />
        <Stat k="Paper ratio" v={t.ratio == null ? 'No cash' : <CountUp text={ratio(t.ratio)} delay={280} />} />
      </section>
      <Bar share={t.cap > 0 ? liq.cash / t.cap : 0} />

      <section className="section cols" style={{ flexDirection: 'row' }}>
        <div className="main" style={{ gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
            <span className="px">{price(t.price)}</span>
            <Chg v={t.change.d1} />
          </div>
          <Candles h4={t.h4} d1={t.d1} symbol={t.symbol} />
        </div>
        <div className="side" style={{ gap: 0 }}>
          <KV k="24 hours"><Chg v={t.change.d1} size={15} /></KV>
          <KV k="7 days"><Chg v={t.change.d7} size={15} /></KV>
          <KV k="30 days"><Chg v={t.change.d30} size={15} /></KV>
          {t.ath != null && <KV k="All time high">{price(t.ath)}</KV>}
          {t.athChange != null && <KV k="From the high"><Chg v={t.athChange} size={15} /></KV>}
          <KV k="Fully diluted">{usd(t.fdv)}</KV>
          <KV k="DEX volume, 24h">{usd(t.volume24)}</KV>
          <KV k="Shown as liquidity">{usd(liq.reserve)}</KV>
          {t.cex && <KV k="Exchange bids, 2%">{usd(t.cex.bids)}</KV>}
          <KV k="Holders">{count(t.holdersCount)}</KV>
          <KV k="Mint authority">{onOff(t.mintAuthority)}</KV>
          <KV k="Freeze authority">{onOff(t.freezeAuthority)}</KV>
        </div>
      </section>

      {main && (
        <section className="section" style={{ paddingTop: 72, gap: 24 }}>
          <div className="between">
            <h2>Main pool</h2>
            <span className="mute" style={{ fontSize: 15 }}>{main.name} on {main.dex}</span>
          </div>
          <div className="tiles six">
            <Tile v={<span className="hot">{usd(main.cash)}</span>} k="Cash" />
            <Tile v={usd(main.volume24)} k="Volume, 24h" />
            <Tile v={count(main.buys + main.sells)} k="Trades, 24h" />
            <Tile v={count(main.traders)} k="Traders, 24h" />
            <Tile v={lockedText(main.locked)} k="Locked" />
            <Tile v={main.createdAt ? monthYear(main.createdAt) : 'Unknown'} k="Since" />
          </div>
          {main.buys + main.sells > 0 && (
            <div className="row" style={{ gap: 14, fontSize: 14 }}>
              <span style={{ whiteSpace: 'nowrap' }}>{count(main.buys)} buys</span>
              <div style={{ flex: 1, minWidth: 0 }}><BuysSells buys={main.buys} sells={main.sells} height={12} /></div>
              <span className="hot" style={{ whiteSpace: 'nowrap' }}>{count(main.sells)} sells</span>
            </div>
          )}
        </section>
      )}

      <section className="section" style={{ gap: 28 }}>
        <h2>Sell it</h2>
        <ExitCurve cash={liq.cash} holders={sellers.map((h) => ({ paper: h.paper, got: h.got }))} />
      </section>

      <div className="section duo">
      <section className="stack" style={{ gap: 20 }}>
        <div className="between">
          <h2>Pools</h2>
          <span className="mute" style={{ fontSize: 15 }}>
            {liq.pools.length}{liq.more ? ' largest' : ''} pools show {usd(liq.reserve)} of liquidity. {usd(liq.cash)} is cash.
          </span>
        </div>
        {split.length > 0 && (
          <>
            <div className="split" role="img" aria-label="Where the cash sits">
              {split.map((s, i) => (
                <i key={i} style={{ flex: `${Math.max(0.5, (s.v / liq.cash) * 100)} 1 0`, opacity: [1, 0.55, 0.28][i] }} />
              ))}
            </div>
            <div className="note" style={{ display: 'flex', gap: 28, flexWrap: 'wrap' }}>
              {split.map((s, i) => (
                <span key={i}><b style={{ color: 'var(--paper)', fontWeight: 600 }}>{((s.v / liq.cash) * 100).toFixed(1)}%</b> {s.label}</span>
              ))}
            </div>
          </>
        )}
        <div className="scroll">
          <table className="t fit" style={{ minWidth: 940 }}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '17%' }}>Pair</th>
                <th scope="col" style={{ width: '13%' }}>DEX</th>
                <th scope="col" className="r" style={{ width: '11%' }}>Cash</th>
                <th scope="col" className="r hm" style={{ width: '11%' }}>Token side</th>
                <th scope="col" className="r" style={{ width: '12%' }}>Volume, 24h</th>
                <th scope="col" className="r hm" style={{ width: '9%' }}>Trades</th>
                <th scope="col" className="hm" style={{ width: '11%' }}>Buys, sells</th>
                <th scope="col" className="r hm" style={{ width: '8%' }}>Locked</th>
                <th scope="col" className="r hm" style={{ width: '8%' }}>Since</th>
              </tr>
            </thead>
            <tbody>
              {shownPools.map((p) => (
                <tr key={p.address}>
                  <th scope="row" style={{ fontWeight: 600 }}>{p.name}</th>
                  <td className="mute" style={{ whiteSpace: 'nowrap' }}>{p.dex}</td>
                  <td className="r hot">{usd(p.cash)}</td>
                  <td className="r hm">{usd(p.tokenSide)}</td>
                  <td className="r">{usd(p.volume24)}</td>
                  <td className="r hm">{count(p.buys + p.sells)}</td>
                  <td className="hm"><BuysSells buys={p.buys} sells={p.sells} /></td>
                  <td className={p.locked == null ? 'r mute hm' : 'r hm'}>{lockedText(p.locked)}</td>
                  <td className="r mute hm" style={{ whiteSpace: 'nowrap' }}>{p.createdAt ? monthYear(p.createdAt) : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {t.cex && (
        <section className="stack" style={{ gap: 20 }}>
          <div className="between">
            <h2>On exchanges</h2>
            <span className="mute" style={{ fontSize: 15 }}>{usd(t.cex.bids)} of bids within 2% on {t.cex.venues} exchanges</span>
          </div>
          <div className="scroll">
            <table className="t fit" style={{ minWidth: 480 }}>
              <thead>
                <tr>
                  <th scope="col" style={{ width: '45%' }}>Exchange</th>
                  <th scope="col" style={{ width: '25%' }}>Pair</th>
                  <th scope="col" className="r" style={{ width: '30%' }}>Bids within 2%</th>
                </tr>
              </thead>
              <tbody>
                {t.cex.top.map((x) => (
                  <tr key={x.name + x.pair}>
                    <th scope="row" style={{ fontWeight: 600 }}>{x.name}</th>
                    <td className="mute">{x.pair}</td>
                    <td className="r">{usd(x.bids)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      </div>

      {(holders.length > 0 || t.holdersCount != null) && (
        <section className="section cols" style={{ flexDirection: 'row' }}>
          <div className="main">
            <h2>Top holders</h2>
            <div className="scroll">
              <table className="t fit" style={{ minWidth: 600 }}>
                <thead>
                  <tr>
                    <th scope="col" className="hm" style={{ width: '7%' }}>#</th>
                    <th scope="col" style={{ width: '31%' }}>Wallet</th>
                    <th scope="col" className="r hm" style={{ width: '14%' }}>Share</th>
                    <th scope="col" className="r" style={{ width: '17%' }}>On paper</th>
                    <th scope="col" className="r" style={{ width: '17%' }}>Can leave</th>
                    <th scope="col" className="r" style={{ width: '14%' }}>Haircut</th>
                  </tr>
                </thead>
                <tbody>
                  {holders.map((h) => (
                    <tr key={h.address}>
                      <td className="mute hm">{h.rank}</td>
                      <th scope="row">
                        <Link prefetch={false} href={'/wallet/' + h.address} className="mono" style={{ fontSize: 15, textDecoration: 'none' }}>{short(h.address)}</Link>
                        {(h.pool || h.label) && <span className="mute" style={{ fontSize: 13, paddingLeft: 10 }}>{h.pool ? 'Pool' : h.label}</span>}
                      </th>
                      <td className="r mute hm">{h.share.toFixed(1)}%</td>
                      <td className="r">{usd(h.paper)}</td>
                      <td className="r hot">{h.pool ? '' : usd(h.got)}</td>
                      <td className="r" style={{ fontWeight: 700 }}>{h.pool ? '' : Math.round(h.cut * 100) + '%'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="side">
            <h2>Holders</h2>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 44, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1 }}>{count(t.holdersCount)}</span>
              {hc.length > 1 && <Chg v={(hc[hc.length - 1][1] / hc[0][1] - 1) * 100} size={15} />}
            </div>
            {hc.length > 1 && (
              <>
                <svg viewBox="0 0 300 90" preserveAspectRatio="none" role="img" aria-label="Holders over 30 days" style={{ width: '100%', height: 90, display: 'block', overflow: 'visible' }}>
                  <path d={hPath} fill="none" stroke="#F2EFE6" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                </svg>
                <div className="between note" style={{ fontSize: 13 }}>
                  <span>{day(hc[0][0])}</span>
                  <span>{day(hc[hc.length - 1][0])}</span>
                </div>
              </>
            )}
            {t.distribution.length > 0 && (
              <>
                <div className="split" style={{ marginTop: 24 }} role="img" aria-label="Who holds the supply">
                  {t.distribution.map((d, i) => (
                    <i key={d.label} style={{ flex: `${d.share} 1 0`, background: 'var(--paper)', opacity: [1, 0.62, 0.38, 0.18][i] }} />
                  ))}
                </div>
                <div className="stack">
                  {t.distribution.map((d) => (
                    <KV key={d.label} k={d.label}>{d.share.toFixed(1)}%</KV>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      )}

    </>
  );
}
