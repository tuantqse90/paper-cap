// Writes the snapshots the app starts from: data/seed/board-<set>.json, real numbers with their own timestamp.
// Run: npm run seed            (all boards, about 7,500 CoinGecko calls)
//      npm run seed -- memes   (one board)
import fs from 'node:fs';
import path from 'node:path';
import { buildBoard, SETS } from '../src/lib/data';
import { cgCallsToday } from '../src/lib/cg';

const want = process.argv.slice(2);
const sets = SETS.filter((s) => !want.length || want.includes(s.id));
fs.mkdirSync(path.join(process.cwd(), 'data', 'seed'), { recursive: true });
for (const set of sets) {
  const t0 = Date.now();
  const b = await buildBoard(set.id);
  fs.writeFileSync(path.join(process.cwd(), 'data', 'seed', `board-${set.id}.json`), JSON.stringify(b));
  console.log(`${set.id}: ${b.rows.length} tokens, skipped ${JSON.stringify(b.skipped)}, ${Math.round((Date.now() - t0) / 1000)}s, ${cgCallsToday()} calls so far`);
}
