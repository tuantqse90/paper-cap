'use client';
import { useLayoutEffect, useRef, type ReactNode } from 'react';

/** A headline whose widest line spans the whole width it is given, on a phone and on a wall of a monitor alike. */
export default function Fit({ children, className, min = 28, max = 420 }: { children: ReactNode; className?: string; min?: number; max?: number }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const el = ref.current, box = el?.parentElement;
    if (!el || !box) return;
    let last = 0;
    const fit = (force = false) => {
      const room = box.getBoundingClientRect().width;
      if (!force && Math.abs(room - last) < 1) return;
      last = room;
      el.style.fontSize = '100px';
      const widest = Math.max(...Array.from(el.children).map((l) => l.getBoundingClientRect().width));
      el.style.fontSize = (widest > 0 ? Math.max(min, Math.min(max, (99.6 * room) / widest)) : min) + 'px';
    };
    fit(true);
    const ro = new ResizeObserver(() => fit());
    ro.observe(box);
    // The measure is of the real font: once it has loaded, measure again.
    document.fonts?.ready.then(() => fit(true));
    return () => ro.disconnect();
  }, [min, max]);
  return <h1 ref={ref} className={className}>{children}</h1>;
}
