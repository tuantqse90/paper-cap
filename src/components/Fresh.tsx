'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/** Shown while the board on screen is older than it should be: waits for the rebuild, then reloads the numbers. */
export default function Fresh({ set, at }: { set: string; at: number }) {
  const router = useRouter();
  useEffect(() => {
    let live = true;
    const id = setInterval(async () => {
      try {
        const j = await fetch(`/api/board?set=${set}&meta=1`, { cache: 'no-store' }).then((r) => r.json());
        if (live && j.at && j.at !== at) router.refresh();
      } catch {}
    }, 15_000);
    return () => { live = false; clearInterval(id); };
  }, [set, at, router]);
  return <span role="status">Updating</span>;
}
