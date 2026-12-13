import type { ReactNode } from 'react';
import Coin from './Coin';

export { Coin };

/** The mark of the product: what is on paper is hollow, what can leave is solid. */
export function Bar({ share, height, thin = false }: { share: number; height?: number; thin?: boolean }) {
  const w = Math.max(0, Math.min(1, Number.isFinite(share) ? share : 0)) * 100;
  return (
    <div className={thin ? 'bar thin' : 'bar'} style={thin || height == null ? undefined : { height }} role="img" aria-label={`${w.toFixed(1)} percent can leave`}>
      <i style={{ width: w + '%' }} />
    </div>
  );
}

export function Chg({ v, size = 16 }: { v: number | null | undefined; size?: number }) {
  if (v == null || !Number.isFinite(v)) return <span className="mute">n/a</span>;
  const up = v >= 0;
  const a = Math.abs(v);
  return (
    <span className={up ? 'chg' : 'chg down'} style={{ fontSize: size }}>
      <svg aria-hidden="true" width="10" height="10" viewBox="0 0 10 10">
        <path d={up ? 'M5 1.5L9 8.5H1z' : 'M5 8.5L9 1.5H1z'} fill="currentColor" />
      </svg>
      <span className="sr">{up ? 'up ' : 'down '}</span>
      {a.toFixed(a >= 10 ? 1 : 2)}%
    </span>
  );
}

export const Stat = ({ k, v, hot }: { k: string; v: ReactNode; hot?: boolean }) => (
  <div className="stat">
    <div className="k">{k}</div>
    <div className={hot ? 'v hot' : 'v'}>{v}</div>
  </div>
);

export const Tile = ({ k, v }: { k: string; v: ReactNode }) => (
  <div className="tile">
    <div className="v">{v}</div>
    <div className="k">{k}</div>
  </div>
);

export const KV = ({ k, children }: { k: string; children: ReactNode }) => (
  <div className="kv">
    <span>{k}</span>
    <span>{children}</span>
  </div>
);

export function BuysSells({ buys, sells, height = 10 }: { buys: number; sells: number; height?: number }) {
  if (!buys && !sells) return <span className="mute">None</span>;
  return (
    <div className="bs" style={{ height }} role="img" aria-label={`${buys} buys, ${sells} sells`}>
      <i style={{ flex: `${buys} 1 0` }} />
      <i style={{ flex: `${sells} 1 0` }} />
    </div>
  );
}
