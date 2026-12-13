'use client';
import { useMemo, useState } from 'react';
import type { Candle } from '@/lib/data';
import { day, price, usd } from '@/lib/fmt';
import { useViewport, useWidth } from './useWidth';

const P0 = 12;
const rect = (x: number, y: number, w: number, h: number) => `M${x.toFixed(1)} ${y.toFixed(1)}h${w.toFixed(1)}v${h.toFixed(1)}h${(-w).toFixed(1)}z`;

/** Price candles over volume for the token's main pool. Hover reads one candle. */
export default function Candles({ h4, d1, symbol }: { h4: Candle[]; d1: Candle[]; symbol: string }) {
  const frames = useMemo(
    () =>
      [
        { id: '1W', src: h4.slice(-42), clock: true },
        { id: '1M', src: h4, clock: true },
        { id: '4M', src: d1, clock: false },
      ].filter((f) => f.src.length >= 2),
    [h4, d1],
  );
  const [ref, W] = useWidth<HTMLDivElement>(1120);
  // Price on top, volume under it. Shorter on a phone, where the chart is as wide as the screen.
  const { h: vh } = useViewport();
  const H = W < 600 ? 300 : Math.round(Math.min(Math.max(400, W * 0.36), Math.max(400, vh * 0.58))), P1 = H - Math.round(H * 0.29), V0 = P1 + 28, V1 = H - 8;
  const [tf, setTf] = useState('1M');
  const [hi, setHi] = useState<number | null>(null);
  const frame = frames.find((f) => f.id === tf) || frames[0];

  const view = useMemo(() => {
    if (!frame) return null;
    const src = frame.src;
    let lo = Infinity, top = -Infinity, vm = 0;
    for (const c of src) { lo = Math.min(lo, c[3]); top = Math.max(top, c[2]); vm = Math.max(vm, c[5]); }
    if (!(top > lo)) { top = lo * 1.01 + 1e-12; lo = lo * 0.99; }
    const y = (p: number) => P0 + ((top - p) / (top - lo)) * (P1 - P0);
    const step = W / src.length, bw = Math.max(1.5, step * 0.62);
    let up = '', dn = '', vol = '';
    src.forEach((c, i) => {
      const cx = (i + 0.5) * step, x = cx - bw / 2, yo = y(c[1]), yc = y(c[4]);
      const seg = rect(cx - 0.6, y(c[2]), 1.2, Math.max(1, y(c[3]) - y(c[2]))) + rect(x, Math.min(yo, yc), bw, Math.max(1.2, Math.abs(yo - yc)));
      if (c[4] >= c[1]) up += seg; else dn += seg;
      const vh = vm > 0 ? Math.max(1, (c[5] / vm) * (V1 - V0)) : 1;
      vol += rect(x, V1 - vh, bw, vh);
    });
    return { src, lo, top, step, up, dn, vol, lastY: y(src[src.length - 1][4]) };
  }, [frame, W, H, P1, V0, V1]);

  if (!frame || !view) return <div ref={ref} className="note">No price history for this pool yet</div>;
  const n = view.src.length;
  const at = hi != null && hi < n ? hi : n - 1;
  const k = view.src[at];

  return (
    <div className="stack" style={{ gap: 14 }}>
      <div className="between" style={{ alignItems: 'center', gap: 12 }}>
        <div className="mono" style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13, minHeight: 18 }}>
          <span className="mute">{day(k[0], { clock: frame.clock })}</span>
          {(['O', 'H', 'L', 'C'] as const).map((l, i) => (
            <span key={l} style={{ display: 'inline-flex', gap: 6 }}>
              <span className="mute">{l}</span>
              <span>{price(k[i + 1]).slice(1)}</span>
            </span>
          ))}
          <span style={{ display: 'inline-flex', gap: 6 }}>
            <span className="mute">Vol</span>
            <span>{usd(k[5])}</span>
          </span>
        </div>
        <div className="segs">
          {frames.map((f) => (
            <button key={f.id} className="seg small" aria-pressed={f.id === frame.id} onClick={() => { setTf(f.id); setHi(null); }}>
              {f.id}
            </button>
          ))}
        </div>
      </div>
      <div
        ref={ref}
        style={{ position: 'relative', cursor: 'crosshair' }}
        onMouseMove={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          const i = Math.max(0, Math.min(n - 1, Math.floor(((e.clientX - b.left) / b.width) * n)));
          if (i !== hi) setHi(i);
        }}
        onMouseLeave={() => setHi(null)}
      >
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${symbol} price candles and volume`} style={{ width: '100%', height: 'auto', display: 'block' }}>
          <line x1="0" y1={P1 + 8} x2={W} y2={P1 + 8} stroke="#1E1E1C" strokeWidth="1" />
          <line x1="0" y1={view.lastY} x2={W} y2={view.lastY} stroke="#F2EFE6" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="2 5" />
          <path d={view.vol} fill="#33332F" />
          <path d={view.up} fill="#F2EFE6" />
          <path d={view.dn} fill="#FF5A1F" />
          {hi != null && hi < n && <line x1={(hi + 0.5) * view.step} y1="0" x2={(hi + 0.5) * view.step} y2={V1} stroke="#F2EFE6" strokeOpacity="0.5" strokeWidth="1" />}
        </svg>
        <span className="mono mute" style={{ position: 'absolute', right: 0, top: 0, padding: '2px 0 2px 8px', background: '#0A0A0A', fontSize: 12 }}>{price(view.top)}</span>
        <span className="mono mute" style={{ position: 'absolute', right: 0, top: P1 - 12, padding: '2px 0 2px 8px', background: '#0A0A0A', fontSize: 12 }}>{price(view.lo)}</span>
      </div>
      <div className="between note" style={{ fontSize: 13 }}>
        <span>{day(view.src[0][0])}</span>
        <span>{day(view.src[n - 1][0])}</span>
      </div>
    </div>
  );
}
