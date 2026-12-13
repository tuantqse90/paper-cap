'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { isAddress, usd } from '@/lib/fmt';
import type { Hit } from '@/lib/data';
import { Coin } from './ui';

/** Token search. `onPick` turns it into a picker; without it a pick opens the token page. */
export default function Search({ onPick, placeholder = 'Token or address' }: { onPick?: (hit: Hit) => void; placeholder?: string }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [on, setOn] = useState(0);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const query = q.trim();
    if (query.length < 2 || isAddress(query)) { setHits(null); return; }
    const ctl = new AbortController();
    const id = setTimeout(() => {
      fetch('/api/search?q=' + encodeURIComponent(query), { signal: ctl.signal })
        .then((r) => (r.ok ? r.json() : { hits: [] }))
        .then((j) => { setHits(j.hits || []); setOn(0); })
        .catch(() => {});
    }, 220);
    return () => { clearTimeout(id); ctl.abort(); };
  }, [q]);

  useEffect(() => {
    const away = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, []);

  const pick = (h: Hit) => {
    setOpen(false);
    setQ('');
    setHits(null);
    if (onPick) onPick(h);
    else router.push('/token/' + h.address);
  };
  const submit = () => {
    const query = q.trim();
    if (isAddress(query)) {
      if (onPick) onPick({ address: query, symbol: '', name: '', image: null, reserve: 0 });
      else router.push('/go?q=' + query);
      setQ('');
      setOpen(false);
    } else if (hits && hits[on]) pick(hits[on]);
  };

  return (
    <div className="search" ref={box}>
      <label>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#9A968C" strokeWidth="1.6" strokeLinecap="round">
          <circle cx="7" cy="7" r="5" />
          <path d="M11 11l3.5 3.5" />
        </svg>
        <input
          aria-label="Search a token or paste an address"
          placeholder={placeholder}
          value={q}
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit();
            else if (e.key === 'ArrowDown' && hits) { e.preventDefault(); setOn((on + 1) % Math.max(1, hits.length)); }
            else if (e.key === 'ArrowUp' && hits) { e.preventDefault(); setOn((on - 1 + hits.length) % Math.max(1, hits.length)); }
            else if (e.key === 'Escape') setOpen(false);
          }}
        />
      </label>
      {open && hits && (
        <div className="hits" role="listbox">
          {hits.length === 0 && <div className="none mute">No token found</div>}
          {hits.map((h, i) => (
            <a key={h.address} href={'/token/' + h.address} role="option" aria-selected={i === on} data-on={i === on ? '1' : '0'} onClick={(e) => { e.preventDefault(); pick(h); }} onMouseEnter={() => setOn(i)}>
              <Coin src={h.image} symbol={h.symbol} size={28} />
              <b>{h.symbol}</b>
              <span className="sub">{usd(h.reserve)}</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
