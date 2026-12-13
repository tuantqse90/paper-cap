'use client';
import Link from 'next/link';
import type { Row } from '@/lib/data';
import { ratio, usd } from '@/lib/fmt';
import { useSize } from './useWidth';

const TICKS = [1e3, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9, 1e10, 1e11];

/** Market cap across, cash that can leave up, both on log scales. Each diagonal is one paper ratio. */
/** A round axis value: $10K, $1M, $1B. */
const tick = (v: number) => (v >= 1e9 ? `$${v / 1e9}B` : v >= 1e6 ? `$${v / 1e6}M` : v >= 1e3 ? `$${v / 1e3}K` : `$${v}`);

export default function Scatter({ rows, on, onHover }: { rows: Row[]; on: string | null; onHover: (address: string | null) => void }) {
  // The height comes from the stylesheet (it follows the screen); the drawing follows the box.
  const [ref, { w: W, h: H }] = useSize<HTMLDivElement>(1200, 540);
  const small = W < 600, wide = W > 1500;
  const setOn = onHover;
  const fs = wide ? 15 : 13;
  const pts = rows.filter((r) => r.cap > 0);
  if (pts.length < 2) return null;
  const caps = pts.map((r) => r.cap), cash = pts.map((r) => Math.max(r.cash, 1));
  const X0 = Math.log10(Math.min(...caps)) - 0.15, X1 = Math.log10(Math.max(...caps)) + 0.2;
  // A handful of tokens with next to no cash would stretch the chart: they sit on the bottom edge instead.
  const sorted = [...cash].sort((a, b) => a - b);
  const floor = Math.max(100, sorted[Math.floor(sorted.length * 0.06)] / 3);
  const Y0 = Math.log10(floor) - 0.25, Y1 = Math.max(Math.log10(Math.max(...cash)) + 0.3, Y0 + 1);
  const sx = (v: number) => (Math.log10(v) - X0) / (X1 - X0);
  const sy = (v: number) => 1 - (Math.log10(Math.max(v, floor)) - Y0) / (Y1 - Y0);
  const logos = new Set([...pts].sort((a, b) => b.cap - a.cap).slice(0, small ? 8 : wide ? 20 : 14).map((r) => r.address));
  const hit = pts.find((r) => r.address === on);

  const iso = [1, 10, 100, 1000, 10000, 100000].map((r) => {
    const lr = Math.log10(r);
    const a = Math.max(X0, Y0 + lr), b = Math.min(X1, Y1 + lr);
    if (a >= b) return null;
    const p = (lx: number) => [((lx - X0) / (X1 - X0)) * W, (1 - (lx - lr - Y0) / (Y1 - Y0)) * H] as const;
    const [x1, y1] = p(a), [x2, y2] = p(b);
    const top = y2 < 6;
    return (
      <g key={r}>
        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={r === 1 ? '#F2EFE6' : '#34342F'} strokeOpacity={r === 1 ? 0.6 : 1} strokeWidth="1" strokeDasharray={r === 1 ? undefined : '3 6'} />
        <text x={top ? x2 - 8 : x2 - 10} y={top ? 20 : y2 - 8} fill="#9A968C" fontSize={fs} textAnchor="end">
          {r >= 1000 ? r / 1000 + 'Kx' : r + 'x'}
        </text>
      </g>
    );
  });

  return (
    <div ref={ref} className="plot scatter">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
        {TICKS.filter((v) => Math.log10(v) > X0 + 0.05 && Math.log10(v) < X1 - 0.05).map((v) => (
          <g key={'x' + v}>
            <line x1={sx(v) * W} y1="0" x2={sx(v) * W} y2={H - 30} stroke="#1E1E1C" strokeWidth="1" />
            <text x={sx(v) * W} y={H - 10} fill="#9A968C" fontSize={fs} textAnchor="middle">{tick(v)}</text>
          </g>
        ))}
        {TICKS.filter((v) => Math.log10(v) > Y0 + 0.05 && Math.log10(v) < Y1 - 0.05).map((v) => (
          <g key={'y' + v}>
            <line x1="0" y1={sy(v) * H} x2={W} y2={sy(v) * H} stroke="#1E1E1C" strokeWidth="1" />
            <text x="8" y={sy(v) * H - 8} fill="#9A968C" fontSize={fs}>{tick(v)}</text>
          </g>
        ))}
        {iso}
      </svg>
      {pts.map((r, i) => {
        const big = logos.has(r.address);
        const size = big ? (small ? 26 : wide ? 46 : 34) : small ? 8 : wide ? 13 : 10;
        return (
          <Link
            prefetch={false}
            key={r.address}
            href={'/token/' + r.address}
            // Each point lands a moment after the one before it.
            data-i={i}
            aria-label={`${r.symbol}: ${usd(r.cap)} on paper, ${usd(r.cash)} can leave`}
            className={big ? 'pin' : 'pin dot'}
            data-on={on === r.address ? '1' : '0'}
            onMouseEnter={() => setOn(r.address)}
            onMouseLeave={() => setOn(null)}
            onFocus={() => setOn(r.address)}
            onBlur={() => setOn(null)}
            style={{ width: size, height: size, margin: `${-size / 2}px 0 0 ${-size / 2}px`, left: sx(r.cap) * 100 + '%', top: sy(r.cash) * 100 + '%', zIndex: big ? 2 : 1, animationDelay: Math.min(i * 9, 900) + 'ms' }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {big && <img src={r.image} alt="" width={34} height={34} loading="lazy" referrerPolicy="no-referrer" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
          </Link>
        );
      })}
      {hit && (
        <div className="tip" style={{ left: sx(hit.cap) * 100 + '%', top: sy(hit.cash) * 100 + '%', transform: sx(hit.cap) > 0.7 ? 'translate(calc(-100% - 26px), -50%)' : 'translate(26px, -50%)' }}>
          <b>{hit.symbol}</b>
          <div><span>On paper</span><span>{usd(hit.cap)}</span></div>
          <div><span>Can leave</span><span>{usd(hit.cash)}</span></div>
          <div><span>Ratio</span><span style={{ fontWeight: 800 }}>{ratio(hit.ratio)}</span></div>
        </div>
      )}
    </div>
  );
}
