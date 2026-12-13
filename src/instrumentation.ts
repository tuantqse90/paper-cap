// On a production server the default board is built before the first visitor asks, and rebuilt when it ages.
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || process.env.NODE_ENV !== 'production' || process.env.WARM === '0') return;
  const { board, BOARD_TTL } = await import('./lib/data');
  const warm = () => void board().catch(() => {});
  setTimeout(warm, 5_000);
  setInterval(warm, (BOARD_TTL + 60) * 1000).unref?.();
}
