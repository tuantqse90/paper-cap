import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const geist = Geist({ subsets: ['latin'], variable: '--font-geist', display: 'swap' });
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', display: 'swap' });
const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3210';

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'Paper Cap', template: '%s | Paper Cap' },
  description: 'What a Solana token is worth on paper, against the cash that can actually leave through its pools.',
  openGraph: { siteName: 'Paper Cap', type: 'website' },
  twitter: { card: 'summary_large_image' },
};
export const viewport: Viewport = { themeColor: '#0A0A0A', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
