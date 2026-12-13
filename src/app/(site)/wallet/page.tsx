import type { Metadata } from 'next';
import WalletForm from '@/components/WalletForm';

export const metadata: Metadata = { title: 'Check a wallet', description: 'What a Solana wallet holds on paper, and what it could actually sell for.' };

export default function Page() {
  return (
    <section style={{ padding: '64px 0 120px', display: 'flex', flexDirection: 'column', gap: 28 }}>
      <h1 className="title">Check a wallet</h1>
      <WalletForm />
    </section>
  );
}
