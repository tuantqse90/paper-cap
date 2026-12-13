'use client';
import { useEffect, useState } from 'react';
import Search from './Search';

const VIEWS = [
  { id: 'card', label: 'Card', h: 250 },
  { id: 'curve', label: 'Curve', h: 330 },
  { id: 'strip', label: 'Strip', h: 150 },
] as const;
const THEMES = [
  { id: 'dark', label: 'Dark' },
  { id: 'light', label: 'Light' },
] as const;

export default function EmbedBuilder({ token, symbol }: { token: string; symbol: string }) {
  const [mint, setMint] = useState(token);
  const [name, setName] = useState(symbol);
  const [view, setView] = useState<(typeof VIEWS)[number]['id']>('card');
  const [theme, setTheme] = useState<(typeof THEMES)[number]['id']>('dark');
  const [origin, setOrigin] = useState('');
  const [copied, setCopied] = useState(false);
  useEffect(() => setOrigin(window.location.origin), []);

  const h = VIEWS.find((v) => v.id === view)!.h;
  const path = `/widget/${mint}?view=${view}&theme=${theme}`;
  const code = `<iframe src="${origin}${path}" width="520" height="${h}" style="border:0;max-width:100%" loading="lazy" title="Paper Cap"></iframe>`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {}
  };

  return (
    <section className="cols" style={{ alignItems: 'flex-start' }}>
      <div className="main embed-prev" style={{ alignItems: 'center', justifyContent: 'center', border: '1px solid var(--line)' }}>
        <iframe key={path} src={path} width={520} height={h} title="Widget preview" style={{ border: 0, maxWidth: '100%', display: 'block' }} />
      </div>
      <div className="side" style={{ flexBasis: 380, gap: 28 }}>
        <div className="stack" style={{ gap: 10 }}>
          <span className="note">Token</span>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            {name && <b style={{ fontSize: 20, letterSpacing: '-0.02em' }}>{name}</b>}
            <div style={{ flex: 1, minWidth: 200, display: 'flex' }}>
              <Search placeholder="Change token" onPick={(hit) => { setMint(hit.address); setName(hit.symbol); setCopied(false); }} />
            </div>
          </div>
        </div>
        <div className="stack" style={{ gap: 10 }}>
          <span className="note">View</span>
          <div className="segs">
            {VIEWS.map((v) => (
              <button key={v.id} className="seg" aria-pressed={view === v.id} onClick={() => { setView(v.id); setCopied(false); }}>{v.label}</button>
            ))}
          </div>
        </div>
        <div className="stack" style={{ gap: 10 }}>
          <span className="note">Theme</span>
          <div className="segs">
            {THEMES.map((v) => (
              <button key={v.id} className="seg" aria-pressed={theme === v.id} onClick={() => { setTheme(v.id); setCopied(false); }}>{v.label}</button>
            ))}
          </div>
        </div>
        <div className="stack" style={{ gap: 10 }}>
          <span className="note">Code</span>
          <pre className="mono" style={{ margin: 0, padding: 16, border: '1px solid var(--edge)', borderRadius: 12, fontSize: 13, lineHeight: 1.6, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{code}</pre>
        </div>
        <button className="btn hot big" onClick={copy}>{copied ? 'Copied' : 'Copy code'}</button>
      </div>
    </section>
  );
}
