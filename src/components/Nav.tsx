'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Search from './Search';

const LINKS = [
  { href: '/', label: 'Tokens', match: (p: string) => p === '/' || p.startsWith('/token') },
  { href: '/wallet', label: 'Wallet', match: (p: string) => p.startsWith('/wallet') },
  { href: '/embed', label: 'Embed', match: (p: string) => p.startsWith('/embed') },
  { href: '/method', label: 'Method', match: (p: string) => p.startsWith('/method') },
];

export default function Nav() {
  const path = usePathname() || '/';
  return (
    <header className="nav">
      <Link href="/" className="brand">
        <span className="mark" aria-hidden="true" />
        Paper Cap
      </Link>
      <nav>
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} aria-current={l.match(path) ? 'page' : undefined}>
            {l.label}
          </Link>
        ))}
      </nav>
      <Search />
    </header>
  );
}
