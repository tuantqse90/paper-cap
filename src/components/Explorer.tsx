'use client';
import { useState } from 'react';
import type { Row } from '@/lib/data';
import Board from './Board';
import Scatter from './Scatter';

/** The chart and the table of one board, side by side on a wide screen. Pointing at a token in one lights it in the other. */
export default function Explorer({ rows }: { rows: Row[] }) {
  const [on, setOn] = useState<string | null>(null);
  return (
    <div className="explore">
      <section className="explore-map">
        <div className="between" style={{ paddingBottom: 20 }}>
          <h2>Cap against cash</h2>
          <div className="note" style={{ display: 'flex', gap: 20 }}>
            <span>Across: on paper</span>
            <span>Up: can leave</span>
          </div>
        </div>
        <Scatter rows={rows} on={on} onHover={setOn} />
      </section>
      <Board rows={rows} on={on} onHover={setOn} />
    </div>
  );
}
