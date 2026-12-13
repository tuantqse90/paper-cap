import type { Metadata } from 'next';
import { Coin } from '@/components/ui';
import { NotAToken, token } from '@/lib/data';
import { isAddress, ratio, usd } from '@/lib/fmt';
import { got } from '@/lib/model';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Paper Cap widget', robots: { index: false } };
const SITE = process.env.NEXT_PUBLIC_SITE_URL || '';

type Props = { params: Promise<{ address: string }>; searchParams: Promise<{ view?: string; theme?: string }> };

/** The embeddable widget: a page meant to sit in an iframe. It links back to the full token page. */
export default async function Page({ params, searchParams }: Props) {
  const { address } = await params;
  const { view = 'card', theme = 'dark' } = await searchParams;
  const dark = theme !== 'light';
  const c = dark ? { bg: '#141413', fg: '#F2EFE6', mute: '#9A968C', line: 'rgba(242,239,230,0.18)' } : { bg: '#F2EFE6', fg: '#0A0A0A', mute: '#5E5B54', line: 'rgba(10,10,10,0.2)' };
  const shell = { minHeight: '100vh', background: c.bg, color: c.fg, padding: 24, display: 'flex', flexDirection: 'column' as const, gap: 20, textDecoration: 'none' };

  let t;
  try {
    if (!isAddress(address)) throw new NotAToken(address);
    t = await token(address);
  } catch {
    return <div style={shell}><span style={{ color: c.mute, fontSize: 15 }}>No data for this token</span></div>;
  }
  const cash = t.liq.cash;
  const share = t.cap > 0 ? Math.min(1, cash / t.cap) : 0;
  const bar = (h: number) => (
    <div style={{ position: 'relative', height: h, border: `1.5px solid ${c.fg}`, background: `repeating-linear-gradient(135deg, ${c.line} 0 1.5px, transparent 1.5px 9px)` }}>
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: share * 100 + '%', minWidth: 3, background: '#FF5A1F' }} />
    </div>
  );
  // the exit curve, drawn once
  const CW = 472, CH = 150, L0 = 3, L1 = Math.log10(Math.max(cash * 15, 1e6)), YM = cash * 1.16;
  const X = (s: number) => ((Math.log10(s) - L0) / (L1 - L0)) * CW, Y = (v: number) => 8 + (1 - v / YM) * (CH - 16);
  const line = (f: (s: number) => number, cap: number) => {
    const a: string[] = [];
    for (let i = 0; i <= 80; i++) { const s = 10 ** (L0 + (i / 80) * (L1 - L0)); const v = f(s); if (v > cap) break; a.push(X(s).toFixed(1) + ' ' + Y(v).toFixed(1)); }
    return a.length ? 'M' + a.join(' L') : '';
  };

  return (
    <a href={`${SITE}/token/${t.address}`} target="_blank" rel="noreferrer" style={shell}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <Coin src={t.image} symbol={t.symbol} size={32} />
        <span style={{ fontSize: 20, fontWeight: 800, letterSpacing: '-0.02em' }}>{t.symbol}</span>
        <span style={{ marginLeft: 'auto', fontSize: 13, color: c.mute }}>Paper Cap, data by CoinGecko</span>
      </div>
      {view === 'curve' && cash >= 1 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
            <span style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.03em', color: '#FF5A1F' }}>{usd(cash)} can leave</span>
            <span style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.03em' }}>{ratio(t.ratio)}</span>
          </div>
          <svg viewBox={`0 0 ${CW} ${CH}`} role="img" aria-label="Cash received against the size of the sale" style={{ width: '100%', height: 'auto', display: 'block' }}>
            <path d={line((s) => s, YM)} fill="none" stroke={c.fg} strokeOpacity="0.55" strokeWidth="1.5" strokeDasharray="5 5" />
            <path d={line((s) => got(cash, s), Infinity)} fill="none" stroke="#FF5A1F" strokeWidth="3" strokeLinejoin="round" />
          </svg>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: c.mute }}>
            <span>Sell $1K</span>
            <span>Sell {usd(10 ** L1)}</span>
          </div>
        </div>
      ) : view === 'strip' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {bar(24)}
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 700 }}>
            <span style={{ color: '#FF5A1F' }}>{usd(cash)} can leave</span>
            <span>{usd(t.cap)} on paper</span>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ fontSize: 40, lineHeight: 1, fontWeight: 800, letterSpacing: '-0.04em' }}>
            {usd(t.cap)} on paper.
            <br />
            <span style={{ color: '#FF5A1F' }}>{usd(cash)} can leave.</span>
          </div>
          {bar(36)}
        </div>
      )}
    </a>
  );
}
