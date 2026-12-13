import Link from 'next/link';
import Nav from '@/components/Nav';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="wrap">
      <Nav />
      <main>{children}</main>
      <footer className="foot">
        <Link href="/method">Solana DEX pools only</Link>
        <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">
          Powered by CoinGecko API
        </a>
      </footer>
    </div>
  );
}
