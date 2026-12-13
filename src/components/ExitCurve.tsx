'use client';
import { useMemo, useState } from 'react';
import { pct, usd } from '@/lib/fmt';
import { drop, got } from '@/lib/model';
import { useWidth } from './useWidth';

const TOP = 28, BOT = 36, L0 = 3;
const TICKS: [number, string][] = [[1e3, '$1K'], [1e4, '$10K'], [1e5, '$100K'], [1e6, '$1M'], [1e7, '$10M'], [1e8, '$100M'], [1e9, '$1B']];

/**
 * What a sale gets against its size. The dashed line is the paper value, the solid one the cash received;
 * the gap between them is the haircut. Rings are the top holders, placed at the size of their bags.
 */
export default function ExitCurve({ cash, holders, compact = false }: { cash: number; holders: { paper: number; got: number }[]; compact?: boolean }) {
  const [ref, W] = useWidth<HTMLDivElement>(1120);
  const H = W < 600 ? 240 : Math.round(Math.min(Math.max(300, W * 0.2), 520));
  const fs = W > 1500 ? 15 : 13;
  const biggest = holders.length ? Math.max(...holders.map((h) => h.paper)) : 0;
  const L1 = Math.log10(Math.max(biggest * 1.3, cash * 15, 1e6));
  const YM = cash * 1.16;
  const X = (s: number) => ((Math.log10(Math.max(s, 10 ** L0)) - L0) / (L1 - L0)) * W;
  const Y = (v: number) => TOP + (1 - v / YM) * (H - TOP - BOT);
  const [amt, setAmt] = useState(100_000);
  const pos = Math.round(((Math.log10(amt) - L0) / (L1 - L0)) * 1000);

  const paths = useMemo(() => {
    const line = (f: (s: number) => number, cap: number) => {
      const a: string[] = [];
      for (let i = 0; i <= 120; i++) {
        const s = 10 ** (L0 + (i / 120) * (L1 - L0));
        const v = f(s);
        if (v > cap) break;
        a.push(X(s).toFixed(1) + ' ' + Y(v).toFixed(1));
      }
      return a.length ? 'M' + a.join(' L') : '';
    };
    return { real: line((s) => got(cash, s), Infinity), paper: line((s) => s, YM) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cash, L1, W, H]);

  if (!(cash >= 1)) return <div className="note">No cash sits in this token&apos;s pools: a sale has nothing to take</div>;
  const g = got(cash, amt);
  const presets: [number, string][] = [[10_000, '$10K'], [100_000, '$100K'], [1_000_000, '$1M']];
  if (biggest > 0) presets.push([biggest, 'Top holder']);

  return (
    <div ref={ref} className="stack" style={{ gap: 28 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))', gap: 24 }}>
        <div className="tile"><div className="k">Sell</div><div className="v">{usd(amt)}</div></div>
        <div className="tile"><div className="k">You get</div><div className="v hot">{usd(g)}</div></div>
        <div className="tile"><div className="k">Price drop</div><div className="v">{pct(drop(cash, amt))}</div></div>
      </div>
      {!compact && (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Cash received against the size of the sale" style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}>
          <line x1="0" y1={Y(0)} x2={W} y2={Y(0)} stroke="#1E1E1C" strokeWidth="1" />
          <line x1="0" y1={Y(cash)} x2={W} y2={Y(cash)} stroke="#3A3A36" strokeWidth="1" strokeDasharray="3 5" />
          <text x={W} y={Y(cash) - 9} fill="#9A968C" fontSize={fs} textAnchor="end">{usd(cash)} in the pools</text>
          <path d={paths.paper} fill="none" stroke="#F2EFE6" strokeOpacity="0.55" strokeWidth="1.5" strokeDasharray="5 5" />
          <text x={X(YM) - 12} y={TOP + 4} fill="#F2EFE6" fontSize={fs} textAnchor="end">On paper</text>
          <path d={paths.real} fill="none" stroke="#FF5A1F" strokeWidth="3" strokeLinejoin="round" />
          {holders.map((h, i) => (
            <circle key={i} cx={X(h.paper)} cy={Y(h.got)} r="4.5" fill="#0A0A0A" stroke="#F2EFE6" strokeWidth="1.5" />
          ))}
          <line x1={X(amt)} y1={TOP} x2={X(amt)} y2={Y(0)} stroke="#FF5A1F" strokeOpacity="0.5" strokeWidth="1" />
          <circle cx={X(amt)} cy={Y(g)} r="8" fill="#FF5A1F" stroke="#0A0A0A" strokeWidth="3" />
          {TICKS.filter(([s]) => Math.log10(s) <= L1 - 0.12).map(([s, l]) => (
            <text key={s} x={X(s)} y={H - 10} fill="#9A968C" fontSize={fs} textAnchor={s === 1e3 ? 'start' : 'middle'}>{l}</text>
          ))}
        </svg>
      )}
      <input type="range" min={0} max={1000} step={1} value={pos} aria-label="Sale size" onChange={(e) => setAmt(10 ** (L0 + (Number(e.target.value) / 1000) * (L1 - L0)))} />
      <div className="segs" style={{ gap: 8 }}>
        {presets.map(([v, label]) => (
          <button key={label} className="btn" onClick={() => setAmt(v)}>{label}</button>
        ))}
      </div>
    </div>
  );
}
