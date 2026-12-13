'use client';
import { useEffect, useRef, useState, type RefObject } from 'react';

/** The rendered size of an element, so a chart is drawn at its real size and its labels stay legible on any screen. */
export function useSize<T extends HTMLElement>(w: number, h: number): [RefObject<T | null>, { w: number; h: number }] {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w, h });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = (nw: number, nh: number) => setSize((cur) => (nw > 0 && (Math.abs(nw - cur.w) >= 1 || Math.abs(nh - cur.h) >= 1) ? { w: Math.round(nw), h: Math.round(nh) } : cur));
    const box = el.getBoundingClientRect();
    set(box.width, box.height);
    const ro = new ResizeObserver((entries) => set(entries[0].contentRect.width, entries[0].contentRect.height));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size];
}

/** The rendered width of an element. */
export function useWidth<T extends HTMLElement>(fallback: number): [RefObject<T | null>, number] {
  const [ref, size] = useSize<T>(fallback, 0);
  return [ref, size.w];
}

/** The size of the window, for charts that should fill what the screen has to give. */
export function useViewport(): { w: number; h: number } {
  const [v, setV] = useState({ w: 1440, h: 900 });
  useEffect(() => {
    const on = () => setV({ w: window.innerWidth, h: window.innerHeight });
    on();
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return v;
}
