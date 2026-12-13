'use client';
import { getWallets } from '@wallet-standard/app';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { isAddress } from '@/lib/fmt';

type StdWallet = ReturnType<ReturnType<typeof getWallets>['get']>[number];
type Connect = { connect: (input?: { silent?: boolean }) => Promise<{ accounts: readonly { address: string }[] }> };

/** Paste an address, or connect a Solana wallet (any Wallet Standard wallet: Phantom, Solflare, Backpack). */
export default function WalletForm({ initial = '' }: { initial?: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [wallets, setWallets] = useState<StdWallet[]>([]);
  const [menu, setMenu] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const api = getWallets();
    const read = () => setWallets(api.get().filter((w) => w.chains.some((c) => c.startsWith('solana:')) && 'standard:connect' in w.features));
    read();
    const offA = api.on('register', read);
    const offB = api.on('unregister', read);
    return () => { offA(); offB(); };
  }, []);

  const check = () => {
    const a = value.trim();
    if (!isAddress(a)) return setNote('That is not a Solana address');
    setNote('');
    setBusy(true);
    router.push('/wallet/' + a);
  };
  const connect = async (w: StdWallet) => {
    setMenu(false);
    setNote('');
    try {
      const res = await (w.features['standard:connect'] as Connect).connect();
      const a = res.accounts[0]?.address || w.accounts[0]?.address;
      if (!a) return setNote('The wallet shared no account');
      setValue(a);
      setBusy(true);
      router.push('/wallet/' + a);
    } catch {
      setNote('The wallet did not connect');
    }
  };
  const onConnect = () => {
    if (wallets.length === 0) return setNote('No Solana wallet found in this browser');
    if (wallets.length === 1) return void connect(wallets[0]);
    setMenu(!menu);
  };

  return (
    <div className="stack wform" style={{ gap: 12 }}>
      <form style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }} onSubmit={(e) => { e.preventDefault(); check(); }}>
        <input className="field mono" aria-label="Solana wallet address" placeholder="Solana address" value={value} spellCheck={false} autoComplete="off" onChange={(e) => { setValue(e.target.value); setBusy(false); }} style={{ flex: '999 1 420px' }} />
        <button type="submit" className="btn hot big" disabled={busy}>{busy ? 'Checking' : 'Check'}</button>
        <div style={{ position: 'relative' }}>
          <button type="button" className="btn big" onClick={onConnect} aria-expanded={menu}>Connect wallet</button>
          {menu && (
            <div className="hits" style={{ top: 64, left: 'auto', right: 0, minWidth: 220 }}>
              {wallets.map((w) => (
                <a key={w.name} href="#" onClick={(e) => { e.preventDefault(); void connect(w); }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={w.icon} alt="" width={24} height={24} style={{ borderRadius: 6 }} />
                  <b>{w.name}</b>
                </a>
              ))}
            </div>
          )}
        </div>
      </form>
      {note && <div className="note" role="status">{note}</div>}
    </div>
  );
}
