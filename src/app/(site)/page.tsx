import type { Metadata } from 'next';
import Link from 'next/link';
import CountUp from '@/components/CountUp';
import Explorer from '@/components/Explorer';
import Fit from '@/components/Fit';
import Fresh from '@/components/Fresh';
import { Bar, Tile } from '@/components/ui';
import { board, BOARD_TTL, SETS, setOf } from '@/lib/data';
import { count, day, ratio, usd } from '@/lib/fmt';

export const dynamic = 'force-dynamic';

type Props = { searchParams: Promise<{ set?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const set = setOf((await searchParams).set);
  try {
    const b = await board(set.id);
    const title = `${usd(b.totals.cap)} on paper. ${usd(b.totals.cash)} can leave.`;
    return { title: { absolute: `Paper Cap: ${title}` }, description: `${b.rows.length} ${b.noun}, the market cap they show and the cash in their pools.` };
  } catch {
    return {};
  }
}

export default async function Page({ searchParams }: Props) {
  const set = setOf((await searchParams).set);
  const b = await board(set.id);
  const t = b.totals;
  return (
    <>
      <div className="segs" style={{ paddingTop: 12 }}>
        {SETS.map((s) => (
          <Link key={s.id} className="seg small" prefetch={false} href={s.id === SETS[0].id ? '/' : '/?set=' + s.id} aria-current={s.id === set.id ? 'page' : undefined} scroll={false}>
            {s.label}
          </Link>
        ))}
      </div>
      <section className="hero">
        <Fit className="hero-h">
          <span className="line"><CountUp text={usd(t.cap)} /> on paper.</span>
          <span className="line hot"><CountUp text={usd(t.cash)} delay={160} /> can leave.</span>
        </Fit>
        <Bar share={t.cap > 0 ? t.cash / t.cap : 0} />
        <div className="between note">
          <span>{b.rows.length} {b.noun}</span>
          <span style={{ display: 'flex', gap: 16 }}>
            {Date.now() - b.at > BOARD_TTL * 1000 && <Fresh set={set.id} at={b.at} />}
            <span>{day(b.at, { clock: true, year: true })} UTC</span>
          </span>
        </div>
      </section>
      <section className="tiles lead">
        <Tile v={<CountUp text={ratio(t.median)} delay={240} />} k="Median paper ratio" />
        <Tile v={<><CountUp text={String(t.over100)} delay={300} /> of {b.rows.length}</>} k="Above 100x" />
        <Tile v={<CountUp text={usd(t.reserve)} delay={360} />} k="Shown as liquidity" />
        <Tile v={<CountUp text={count(t.pools)} delay={420} />} k="Pools read" />
      </section>
      <Explorer rows={b.rows} />
    </>
  );
}
