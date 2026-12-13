'use client';
import { useEffect, useState } from 'react';

const NUM = /\d[\d,]*(?:\.\d+)?/;

/**
 * A figure that counts up to its value when the page opens: "$1.46B" runs from $0.00B. The final text keeps its
 * place the whole time, so nothing around it moves. Later changes of the value are shown at once.
 */
export default function CountUp({ text, ms = 1200, delay = 0 }: { text: string; ms?: number; delay?: number }) {
  const [now, setNow] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const m = text.match(NUM);
    if (!m || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setDone(true);
    const raw = m[0], target = Number(raw.replace(/,/g, '')), dec = (raw.split('.')[1] || '').length, grouped = raw.includes(',');
    const show = (v: number) => text.replace(NUM, grouped ? v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec));
    const t0 = performance.now() + delay;
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / ms));
      if (k >= 1) return setDone(true);
      setNow(show(target * (1 - Math.pow(1 - k, 4))));
      raf = requestAnimationFrame(tick);
    };
    setNow(show(0));
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // Runs once: the count is for the moment the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (done) return <>{text}</>;
  return (
    <span className="cu" data-live={now != null ? '' : undefined}>
      <span className="cu-final">{text}</span>
      <span className="cu-now" aria-hidden="true">{now}</span>
    </span>
  );
}
