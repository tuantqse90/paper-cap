// Number formats shared by pages, charts and share cards.
export function usd(n: number | null | undefined): string {
  if (n == null || !isFinite(n)) return 'n/a';
  const a = Math.abs(n);
  if (a >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
  if (a >= 1e7) return '$' + (n / 1e6).toFixed(1) + 'M';
  if (a >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M';
  if (a >= 1e5) return '$' + Math.round(n / 1e3) + 'K';
  if (a >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
  if (a >= 1) return '$' + Math.round(n);
  return a === 0 ? '$0' : '$' + n.toFixed(2);
}

export function ratio(r: number | null | undefined): string {
  if (r == null || !isFinite(r)) return 'n/a';
  if (r >= 10000) return Math.round(r / 1000) + 'Kx';
  if (r >= 10) return Math.round(r).toLocaleString('en-US') + 'x';
  return r.toFixed(1) + 'x';
}

export function pct(v: number, digits?: number): string {
  const p = v * 100;
  const d = digits ?? (Math.abs(p) >= 10 ? 0 : 1);
  return p.toFixed(d) + '%';
}

export function price(p: number | null | undefined): string {
  if (p == null || !isFinite(p)) return 'n/a';
  if (p >= 1000) return '$' + p.toLocaleString('en-US', { maximumFractionDigits: 0 });
  if (p >= 1) return '$' + p.toFixed(2);
  if (p >= 0.01) return '$' + p.toFixed(4);
  if (p === 0) return '$0';
  // small prices: four significant digits, no exponent
  const digits = Math.min(12, Math.max(4, 3 - Math.floor(Math.log10(p))));
  return '$' + p.toFixed(digits);
}

export const count = (n: number | null | undefined) => (n == null ? 'n/a' : Math.round(n).toLocaleString('en-US'));
export const short = (a: string) => (a.length <= 10 ? a : a.slice(0, 4) + '…' + a.slice(-4));
export const isAddress = (s: string) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function day(t: number | string | Date, opt: { clock?: boolean; year?: boolean } = {}): string {
  const d = new Date(typeof t === 'number' && t < 1e12 ? t * 1000 : t);
  let s = d.getUTCDate() + ' ' + MON[d.getUTCMonth()];
  if (opt.year) s += ' ' + d.getUTCFullYear();
  if (opt.clock) s += ' ' + String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0');
  return s;
}
export function monthYear(t: string | number | Date): string {
  const d = new Date(t);
  return MON[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
}
