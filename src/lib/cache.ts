// A small cache: memory first, optionally a JSON file under .cache so a restart is warm.
// Stale entries are served while one refresh runs, and kept if the refresh fails.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

type Entry = { at: number; value: unknown; pending?: Promise<unknown>; keepMs: number; seeded?: boolean };
const g = globalThis as unknown as { __pcCache?: Map<string, Entry>; __pcSweep?: ReturnType<typeof setInterval> };
const mem: Map<string, Entry> = g.__pcCache ?? (g.__pcCache = new Map());
const DIR = process.env.CACHE_DIR || path.join(process.cwd(), '.cache');
// Bump when the shape of anything kept on disk changes.
const VERSION = 'v3';
const file = (key: string) => path.join(DIR, createHash('sha1').update(VERSION + key).digest('hex').slice(0, 24) + '.json');

// Entries past their stale window are dropped, so memory holds what is in use and no more.
if (!g.__pcSweep) {
  g.__pcSweep = setInterval(() => {
    const now = Date.now();
    for (const [key, e] of mem) if (!e.pending && !e.seeded && now - e.at > e.keepMs) mem.delete(key);
  }, 5 * 60_000);
  g.__pcSweep.unref?.();
}

export type CacheOpt = {
  /** Also keep the value in a file, so a restart starts warm. */
  disk?: boolean;
  /** How long past its ttl a value may still be served while a refresh runs. */
  staleSec?: number;
  /** A snapshot shipped with the app: shown at once on a cold start, however old, while live data loads. */
  seed?: () => { at: number; value: unknown } | null;
};

export async function cached<T>(key: string, ttlSec: number, load: () => Promise<T>, opt: CacheOpt = {}): Promise<T> {
  if (!(ttlSec > 0)) return load();
  const keepMs = (ttlSec + (opt.staleSec ?? 0)) * 1000;
  let e = mem.get(key);
  if (!e && opt.disk) {
    try {
      const j = JSON.parse(fs.readFileSync(file(key), 'utf8'));
      e = { at: j.at, value: j.value, keepMs };
      mem.set(key, e);
    } catch {}
  }
  if (!e && opt.seed) {
    const s = opt.seed();
    if (s) {
      e = { at: s.at, value: s.value, keepMs, seeded: true };
      mem.set(key, e);
    }
  }
  const age = e && e.value !== undefined ? (Date.now() - e.at) / 1000 : Infinity;
  if (age < ttlSec) return e!.value as T;

  const refresh = (): Promise<T> => {
    const cur = mem.get(key);
    if (cur?.pending) return cur.pending as Promise<T>;
    const p = load().then(
      (value) => {
        const at = Date.now();
        mem.set(key, { at, value, keepMs });
        if (opt.disk) {
          try {
            fs.mkdirSync(DIR, { recursive: true });
            fs.writeFileSync(file(key), JSON.stringify({ at, key, value }));
          } catch {}
        }
        return value;
      },
      (err) => {
        const c = mem.get(key);
        if (c) c.pending = undefined;
        if (c && c.value === undefined) mem.delete(key);
        throw err;
      },
    );
    if (cur) cur.pending = p;
    else mem.set(key, { at: 0, value: undefined, pending: p, keepMs });
    return p;
  };

  if (e && e.value !== undefined && (age < ttlSec + (opt.staleSec ?? 0) || e.seeded)) {
    refresh().catch(() => {});
    return e.value as T;
  }
  try {
    return await refresh();
  } catch (err) {
    if (e && e.value !== undefined) return e.value as T;
    throw err;
  }
}

/** True while a refresh of `key` is running. */
export const refreshing = (key: string) => Boolean(mem.get(key)?.pending);
