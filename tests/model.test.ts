import { describe, expect, it } from 'vitest';
import { drop, got, haircut, median, paperRatio, poolCash, sizeForDrop } from '../src/lib/model';
import { price, ratio, usd } from '../src/lib/fmt';

const SOL = 'So11111111111111111111111111111111111111112';
const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const T = 'TokenMint1111111111111111111111111111111111';
const OTHER = 'OtherMeme111111111111111111111111111111111';

describe('poolCash', () => {
  it('takes the cash side when the token is the base', () => {
    const c = poolCash({ base: T, quote: SOL, reserveUsd: 3_220_000, baseUsd: 1_611_000, quoteUsd: 1_608_000 }, T);
    expect(c).toEqual({ cash: 1_608_000, tokenSide: 1_611_000, against: 'cash', estimated: false });
  });
  it('takes the cash side when the token is the quote', () => {
    const c = poolCash({ base: USDC, quote: T, reserveUsd: 100, baseUsd: 40, quoteUsd: 60 }, T);
    expect(c.cash).toBe(40);
    expect(c.tokenSide).toBe(60);
  });
  it('counts nothing for a pool against another token', () => {
    const c = poolCash({ base: T, quote: OTHER, reserveUsd: 500_000, baseUsd: 250_000, quoteUsd: 250_000 }, T);
    expect(c.cash).toBe(0);
    expect(c.against).toBe('token');
  });
  it('a one sided pool has no cash however large its reserve', () => {
    const c = poolCash({ base: T, quote: USDC, reserveUsd: 6_630_000, baseUsd: 6_629_000, quoteUsd: 1_000 }, T);
    expect(c.cash).toBe(1_000);
  });
  it('assumes half the reserve when balances are missing, and says so', () => {
    const c = poolCash({ base: T, quote: SOL, reserveUsd: 1000, baseUsd: null, quoteUsd: null }, T);
    expect(c).toMatchObject({ cash: 500, estimated: true });
  });
  it('ignores pools the token is not in', () => {
    expect(poolCash({ base: OTHER, quote: SOL, reserveUsd: 10, baseUsd: 5, quoteUsd: 5 }, T).cash).toBe(0);
  });
});

describe('selling', () => {
  it('never returns more than the pool holds', () => {
    for (const s of [1, 1e3, 1e6, 1e9, 1e12]) expect(got(1_000_000, s)).toBeLessThan(1_000_000);
  });
  it('a small sale gets nearly its paper value', () => {
    expect(got(1_000_000, 100)).toBeCloseTo(99.99, 2);
    expect(haircut(1_000_000, 100)).toBeLessThan(0.001);
  });
  it('selling as much as the pool holds gets half and quarters the price', () => {
    expect(got(1_000_000, 1_000_000)).toBe(500_000);
    expect(drop(1_000_000, 1_000_000)).toBeCloseTo(0.75, 10);
    expect(haircut(1_000_000, 1_000_000)).toBeCloseTo(0.5, 10);
  });
  it('matches a constant product pool exactly', () => {
    // pool: 1000 tokens against 2000 cash, price 2. Sell 250 tokens (paper 500).
    const x = 1000, y = 2000, dx = 250;
    const out = y - (x * y) / (x + dx);
    const after = ((x * y) / (x + dx)) / (x + dx);
    expect(got(y, dx * 2)).toBeCloseTo(out, 9);
    expect(drop(y, dx * 2)).toBeCloseTo(1 - after / 2, 9);
  });
  it('no cash means nothing comes out', () => {
    expect(got(0, 1000)).toBe(0);
    expect(drop(0, 1000)).toBe(1);
    expect(haircut(0, 1000)).toBe(1);
  });
  it('sizeForDrop inverts drop', () => {
    for (const d of [0.02, 0.1, 0.25, 0.5, 0.9]) expect(drop(3_000_000, sizeForDrop(3_000_000, d))).toBeCloseTo(d, 9);
  });
});

describe('summaries', () => {
  it('paper ratio', () => {
    expect(paperRatio(113_000_000, 1_690_000)).toBeCloseTo(66.86, 1);
    expect(paperRatio(100, 0)).toBeNull();
  });
  it('median', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
    expect(median([])).toBeNull();
  });
  it('formats', () => {
    expect(usd(1_450_000_000)).toBe('$1.45B');
    expect(usd(112_960_000)).toBe('$113.0M');
    expect(usd(1_690_000)).toBe('$1.69M');
    expect(usd(311_500)).toBe('$312K');
    expect(usd(86_900)).toBe('$86.9K');
    expect(usd(87)).toBe('$87');
    expect(ratio(66.9)).toBe('67x');
    expect(ratio(1.09)).toBe('1.1x');
    expect(price(0.1127)).toBe('$0.1127');
    expect(price(0.00001234)).toBe('$0.00001234');
  });
});
