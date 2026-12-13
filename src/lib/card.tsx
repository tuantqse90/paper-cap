// The share card: one 1200 x 630 image, drawn with next/og.
import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const cardSize = { width: 1200, height: 630 };
const INK = '#0A0A0A', PAPER = '#F2EFE6', HOT = '#FF5A1F', MUTE = '#9A968C';

let fonts: Promise<{ name: string; data: Buffer; weight: 500 | 800; style: 'normal' }[]> | null = null;
const loadFonts = () =>
  (fonts ??= Promise.all([
    readFile(join(process.cwd(), 'assets/fonts/Geist-Medium.ttf')),
    readFile(join(process.cwd(), 'assets/fonts/Geist-ExtraBold.ttf')),
  ]).then(([m, b]) => [
    { name: 'Geist', data: m, weight: 500 as const, style: 'normal' as const },
    { name: 'Geist', data: b, weight: 800 as const, style: 'normal' as const },
  ]));

async function inline(url: string | null | undefined): Promise<string | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    const type = res.headers.get('content-type') || 'image/png';
    if (!/^image\/(png|jpe?g|gif)/.test(type)) return null;
    return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`;
  } catch {
    return null;
  }
}

export type CardInput = { label: string; image?: string | null; paper: string; real: string; share: number; left: string; leftStrong?: string; right: string };

export async function card(c: CardInput): Promise<ImageResponse> {
  const [f, logo] = await Promise.all([loadFonts(), inline(c.image)]);
  const share = Math.max(0, Math.min(1, c.share));
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '52px 64px', background: INK, color: PAPER, fontFamily: 'Geist' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
          {logo && <img src={logo} width={60} height={60} style={{ borderRadius: 30, marginRight: 18 }} />}
          <div style={{ display: 'flex', fontSize: 44, fontWeight: 800, letterSpacing: '-0.03em' }}>{c.label}</div>
          <div style={{ display: 'flex', alignItems: 'center', marginLeft: 'auto', fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em' }}>
            <div style={{ display: 'flex', width: 24, height: 24, border: `2px solid ${PAPER}`, marginRight: 12, alignItems: 'flex-end' }}>
              <div style={{ display: 'flex', width: 8, height: 8, background: HOT }} />
            </div>
            Paper Cap
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', fontSize: 100, lineHeight: 0.98, letterSpacing: '-0.045em', fontWeight: 800 }}>
          <div style={{ display: 'flex' }}>{c.paper} on paper.</div>
          <div style={{ display: 'flex', color: HOT }}>{c.real} can leave.</div>
        </div>
        <div style={{ display: 'flex', height: 52, border: '2px solid rgba(242,239,230,0.6)', backgroundImage: 'repeating-linear-gradient(135deg, rgba(242,239,230,0.18) 0px, rgba(242,239,230,0.18) 2px, transparent 2px, transparent 10px)' }}>
          <div style={{ display: 'flex', width: `${Math.max(0.4, share * 100)}%`, height: '100%', background: HOT }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontSize: 22, fontWeight: 500, color: MUTE }}>
          <div style={{ display: 'flex' }}>
            {c.leftStrong && <span style={{ color: PAPER, fontWeight: 800, marginRight: 8 }}>{c.leftStrong}</span>}
            {c.left}
          </div>
          <div style={{ display: 'flex' }}>{c.right}</div>
        </div>
      </div>
    ),
    { ...cardSize, fonts: f },
  );
}
