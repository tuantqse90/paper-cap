'use client';
import { useEffect, useRef, useState } from 'react';

/**
 * A token's logo. Until the image is there, and when it is missing or broken,
 * the circle holds the first letter of the symbol.
 */
export default function Coin({ src, symbol, size = 36 }: { src: string | null | undefined; symbol: string; size?: number }) {
  const [state, setState] = useState<'wait' | 'ok' | 'broken'>('wait');
  const img = useRef<HTMLImageElement>(null);
  // An image that finished (or failed) before the page woke up fires no event: ask it.
  useEffect(() => {
    const el = img.current;
    if (el && el.complete) setState(el.naturalWidth > 0 ? 'ok' : 'broken');
  }, [src]);
  const shown = !!src && state !== 'broken';
  return (
    <span className={shown ? (state === 'ok' ? 'coin' : 'coin wait') : 'coin blank'} style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }} aria-hidden="true">
      {state !== 'ok' && symbol.replace(/[^A-Za-z0-9]/g, '').slice(0, 1).toUpperCase()}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {shown && <img ref={img} src={src} alt="" width={size} height={size} loading="lazy" referrerPolicy="no-referrer" onLoad={() => setState('ok')} onError={() => setState('broken')} />}
    </span>
  );
}
