// Squarified treemap: rectangles whose areas follow the values, kept as square as they will go.
export type Box<T> = T & { x: number; y: number; w: number; h: number };

export function treemap<T extends { v: number }>(items: T[], W: number, H: number): Box<T>[] {
  const total = items.reduce((s, i) => s + i.v, 0);
  if (!(total > 0)) return [];
  const scale = (W * H) / total;
  const rest = items.filter((i) => i.v > 0).map((i) => ({ item: i, a: i.v * scale }));
  const out: Box<T>[] = [];
  let x = 0, y = 0, w = W, h = H;
  let row: typeof rest = [];
  const worst = (r: typeof rest, side: number) => {
    const s = r.reduce((t, k) => t + k.a, 0);
    const mx = Math.max(...r.map((k) => k.a)), mn = Math.min(...r.map((k) => k.a));
    return Math.max((side * side * mx) / (s * s), (s * s) / (side * side * mn));
  };
  const lay = (r: typeof rest) => {
    const s = r.reduce((t, k) => t + k.a, 0);
    if (w >= h) {
      const cw = s / h;
      let cy = y;
      for (const k of r) { const ch = k.a / cw; out.push({ ...k.item, x, y: cy, w: cw, h: ch }); cy += ch; }
      x += cw; w -= cw;
    } else {
      const ch = s / w;
      let cx = x;
      for (const k of r) { const cw = k.a / ch; out.push({ ...k.item, x: cx, y, w: cw, h: ch }); cx += cw; }
      y += ch; h -= ch;
    }
  };
  while (rest.length) {
    const side = Math.min(w, h), next = rest[0];
    if (!row.length || worst([...row, next], side) <= worst(row, side)) { row.push(next); rest.shift(); }
    else { lay(row); row = []; }
  }
  if (row.length) lay(row);
  return out;
}
