'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { Row } from '@/lib/data';
import { pct, ratio, usd } from '@/lib/fmt';
import { drop } from '@/lib/model';
import { Bar, Coin } from './ui';

const SORTS = [
  { id: 'big', label: 'Biggest' },
  { id: 'paper', label: 'Most paper' },
  { id: 'real', label: 'Most real' },
] as const;
const SIZES = [
  { v: 10_000, label: '$10K' },
  { v: 100_000, label: '$100K' },
  { v: 1_000_000, label: '$1M' },
];
const FIRST = 25;

function spark(s: number[]): string {
  if (s.length < 2) return '';
  const lo = Math.min(...s), hi = Math.max(...s);
  return 'M' + s.map((v, k) => ((k / (s.length - 1)) * 100).toFixed(1) + ' ' + (26 - ((v - lo) / (hi - lo || 1)) * 24).toFixed(1)).join(' L');
}
// A token with no cash at all has no ratio: it sorts as the most paper there is.
const rank = (r: Row) => r.ratio ?? Infinity;

export default function Board({ rows, on, onHover }: { rows: Row[]; on?: string | null; onHover?: (address: string | null) => void }) {
  const [sort, setSort] = useState<(typeof SORTS)[number]['id']>('big');
  const [size, setSize] = useState(100_000);
  const [all, setAll] = useState(false);
  const list = useMemo(() => {
    const l = [...rows];
    l.sort((a, b) => (sort === 'paper' ? rank(b) - rank(a) : sort === 'real' ? rank(a) - rank(b) : b.cap - a.cap));
    return l;
  }, [rows, sort]);
  const shown = all ? list : list.slice(0, FIRST);

  return (
    <section className="explore-list">
      <div className="between" style={{ alignItems: 'center', gap: 16, paddingBottom: 20 }}>
        <div className="segs">
          {SORTS.map((s) => (
            <button key={s.id} className="seg" aria-pressed={sort === s.id} onClick={() => setSort(s.id)}>
              {s.label}
            </button>
          ))}
        </div>
        <div className="segs">
          <span className="note" style={{ paddingRight: 8 }}>Sell</span>
          {SIZES.map((s) => (
            <button key={s.v} className="seg" aria-pressed={size === s.v} onClick={() => setSize(s.v)}>
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <div className="scroll">
        <table className="t fit" style={{ minWidth: 980 }}>
          <thead>
            <tr>
              <th scope="col" className="hm" style={{ width: '4%' }}>#</th>
              <th scope="col" style={{ width: '23%' }}>Token</th>
              <th scope="col" className="hm" style={{ width: '11%' }}>7 days</th>
              <th scope="col" className="r" style={{ width: '10%' }}>On paper</th>
              <th scope="col" className="r" style={{ width: '10%' }}>Can leave</th>
              <th scope="col" className="r" style={{ width: '10%' }}>Paper ratio</th>
              <th scope="col" className="hm" style={{ width: '12%' }}><span className="sr">Share that can leave</span></th>
              <th scope="col" className="r hm" style={{ width: '10%' }}>Price drop</th>
              <th scope="col" className="r hm" style={{ width: '10%' }}>Exchange bids</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={r.address} data-on={on === r.address ? '1' : undefined} onMouseEnter={() => onHover?.(r.address)} onMouseLeave={() => onHover?.(null)}>
                <td className="mute hm">{i + 1}</td>
                <th scope="row">
                  <Link className="tok" prefetch={false} href={'/token/' + r.address}>
                    <Coin src={r.image} symbol={r.symbol} />
                    <b>{r.symbol}</b>
                    <span>{r.name}</span>
                  </Link>
                </th>
                <td className="hm">
                  <svg viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true" style={{ width: '100%', height: 28, display: 'block', overflow: 'visible' }}>
                    <path d={spark(r.spark)} fill="none" stroke="#F2EFE6" strokeOpacity="0.8" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                  </svg>
                </td>
                <td className="r">{usd(r.cap)}</td>
                <td className="r hot">{usd(r.cash)}</td>
                <td className="r big">{r.ratio == null ? 'No cash' : ratio(r.ratio)}</td>
                <td className="hm"><Bar thin share={r.cap > 0 ? r.cash / r.cap : 0} /></td>
                <td className="r hm">{pct(drop(r.cash, size))}</td>
                <td className="r mute hm">{r.cex && r.cex >= 1 ? usd(r.cex) : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!all && list.length > FIRST && (
        <div style={{ paddingTop: 20 }}>
          <button className="btn" onClick={() => setAll(true)}>Show all {list.length}</button>
        </div>
      )}
    </section>
  );
}
