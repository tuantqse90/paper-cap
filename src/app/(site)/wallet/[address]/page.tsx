import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import CountUp from '@/components/CountUp';
import Treemap from '@/components/Treemap';
import WalletForm from '@/components/WalletForm';
import { Bar, Coin, KV, Stat } from '@/components/ui';
import { wallet, type WalletPage } from '@/lib/data';
import { count, isAddress, short, usd } from '@/lib/fmt';

export const dynamic = 'force-dynamic';
const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3210';
type Props = { params: Promise<{ address: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { address } = await params;
  if (!isAddress(address)) return {};
  try {
    const w = await wallet(address);
    return { title: `${short(address)}: ${usd(w.paper)} on paper, ${usd(w.got)} can leave`, description: `${w.bags.length} tokens held by ${short(address)} on Solana.` };
  } catch {
    return { title: short(address) };
  }
}

export default async function Page({ params }: Props) {
  const { address } = await params;
  if (!isAddress(address)) notFound();
  let w: WalletPage | null = null;
  try {
    w = await wallet(address);
  } catch {}
  const shareUrl = w ? `https://x.com/intent/post?text=${encodeURIComponent(`${short(address)}: ${usd(w.paper)} on paper, ${usd(w.got)} can leave.`)}&url=${encodeURIComponent(`${SITE}/wallet/${address}`)}` : '';

  return (
    <>
      <section style={{ padding: '40px 0 48px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <h1 className="title small">Check a wallet</h1>
        <WalletForm initial={address} />
      </section>
      {!w && <div className="note" style={{ paddingBottom: 120, fontSize: 17 }}>This wallet could not be read right now</div>}
      {w && w.bags.length === 0 && (
        <div className="stack" style={{ gap: 20, paddingBottom: 120, maxWidth: 520 }}>
          <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.02em' }}>No tokens with a market</div>
          <div className="stack">
            <KV k="Already cash">{usd(w.cashHeld)}</KV>
            <KV k="Left out, no market">{count(w.noMarket)}</KV>
          </div>
        </div>
      )}
      {w && w.bags.length > 0 && (
        <>
          <section className="stats" style={{ paddingBottom: 36 }}>
            <Stat k="On paper" v={<CountUp text={usd(w.paper)} />} />
            <Stat k="Can leave" v={<CountUp text={usd(w.got)} delay={140} />} hot />
            <Stat k="Haircut" v={w.paper > 0 ? <CountUp text={Math.round((1 - w.got / w.paper) * 100) + '%'} delay={280} /> : 'n/a'} />
          </section>
          <Bar share={w.paper > 0 ? w.got / w.paper : 0} />

          <div className="section explore">
          <section className="explore-map stack" style={{ gap: 20 }}>
            <div className="between" style={{ alignItems: 'center' }}>
              <h2>{w.bags.length} bags</h2>
              <div className="row">
                <span className="mono mute" style={{ fontSize: 15 }}>{short(address)}</span>
                <a className="btn hot" href={shareUrl} target="_blank" rel="noreferrer">Share</a>
              </div>
            </div>
            <Treemap bags={w.bags} />
          </section>

          <section className="explore-list">
            <div className="scroll">
              <table className="t fit" style={{ minWidth: 820 }}>
                <thead>
                  <tr>
                    <th scope="col" style={{ width: '28%' }}>Token</th>
                    <th scope="col" className="r hm" style={{ width: '12%' }}>Holder rank</th>
                    <th scope="col" className="r" style={{ width: '14%' }}>On paper</th>
                    <th scope="col" className="r" style={{ width: '14%' }}>Can leave</th>
                    <th scope="col" className="r" style={{ width: '12%' }}>Haircut</th>
                    <th scope="col" className="hm" style={{ width: '20%' }}><span className="sr">Share that can leave</span></th>
                  </tr>
                </thead>
                <tbody>
                  {w.bags.map((b) => (
                    <tr key={b.mint}>
                      <th scope="row">
                        <Link className="tok" prefetch={false} href={'/token/' + b.mint}>
                          <Coin src={b.image} symbol={b.symbol} />
                          <b>{b.symbol}</b>
                          <span>{b.name}</span>
                        </Link>
                      </th>
                      <td className="r mute hm">{b.rank ?? ''}</td>
                      <td className="r">{usd(b.paper)}</td>
                      <td className="r hot">{usd(b.got)}</td>
                      <td className="r big">{Math.round(b.cut * 100)}%</td>
                      <td className="hm"><Bar thin share={b.paper > 0 ? b.got / b.paper : 0} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="stack" style={{ maxWidth: 420, paddingTop: 32 }}>
              <KV k="Already cash">{usd(w.cashHeld)}</KV>
              {w.noMarket > 0 && <KV k="Left out, no market">{count(w.noMarket)}</KV>}
            </div>
          </section>
          </div>
        </>
      )}
    </>
  );
}
