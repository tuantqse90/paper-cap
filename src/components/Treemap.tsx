'use client';
import Link from 'next/link';
import type { Bag } from '@/lib/data';
import { usd } from '@/lib/fmt';
import { treemap } from '@/lib/treemap';
import { useSize } from './useWidth';

/** Each box is a bag, sized by its paper value. The solid part is the share that can leave. */
export default function Treemap({ bags }: { bags: Bag[] }) {
  const [ref, { w: W, h: H }] = useSize<HTMLDivElement>(1120, 480);
  const boxes = treemap(bags.map((b) => ({ ...b, v: b.paper })), W, H);
  return (
    <div ref={ref} className="treemap">
      {boxes.map((r) => {
        const share = r.paper > 0 ? r.got / r.paper : 0;
        const area = r.w * r.h;
        // The label sits on the hatched part, or on the solid part in dark ink when the solid part fills the box.
        const at = share > 0.6 ? { bottom: 8, color: '#0A0A0A' } : { top: 8, color: '#F2EFE6' };
        let label = null;
        if (area > 150000 && r.w > 300 && r.h > 150) {
          label = (
            <span className="lab" style={{ left: 20, top: 18, gap: 6 }}>
              <span style={{ fontSize: 44, fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1 }}>{r.symbol}</span>
              <span style={{ fontSize: 18 }}>{usd(r.paper)} on paper</span>
              <span className="hot" style={{ fontSize: 18, fontWeight: 600 }}>{usd(r.got)} can leave</span>
            </span>
          );
        } else if (area > 16000 && r.w > 90 && r.h > 60) {
          label = (
            <span className="lab" style={at}>
              <span style={{ fontSize: 17, fontWeight: 800, letterSpacing: '-0.02em' }}>{r.symbol}</span>
              <span style={{ fontSize: 13 }}>{usd(r.paper)}</span>
            </span>
          );
        } else if (area > 3600 && r.w > 14 + r.symbol.length * 9 && r.h > 34) {
          label = <span className="lab" style={{ ...at, fontSize: 12, fontWeight: 700 }}>{r.symbol}</span>;
        }
        return (
          <div key={r.mint} className="box" style={{ left: (r.x / W) * 100 + '%', top: (r.y / H) * 100 + '%', width: (r.w / W) * 100 + '%', height: (r.h / H) * 100 + '%' }}>
            <Link prefetch={false} href={'/token/' + r.mint} aria-label={`${r.symbol}: ${usd(r.paper)} on paper, ${usd(r.got)} can leave`}>
              <i style={{ height: share * 100 + '%' }} />
              {label}
            </Link>
          </div>
        );
      })}
    </div>
  );
}
