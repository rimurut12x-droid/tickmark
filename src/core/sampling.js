import { hashOf } from './hash.js';

/**
 * Default sample-size table for a recurring, many-times-per-period control
 * such as change management. Firms tune this to their own methodology, so
 * the table is data, not logic, and the UI shows it next to every run.
 */
export const SAMPLE_TABLE = [
  { maxPopulation: 5, normal: 'all', elevated: 'all' },
  { maxPopulation: 20, normal: 5, elevated: 8 },
  { maxPopulation: 50, normal: 10, elevated: 15 },
  { maxPopulation: 250, normal: 15, elevated: 25 },
  { maxPopulation: Infinity, normal: 25, elevated: 40 },
];

export function sampleSize(population, risk = 'normal') {
  if (population <= 0) return 0;
  const row = SAMPLE_TABLE.find((r) => population <= r.maxPopulation);
  const size = risk === 'elevated' ? row.elevated : row.normal;
  return size === 'all' ? population : Math.min(size, population);
}

/** xmur3 string hash -> 32-bit seed. */
function seedFrom(text) {
  let h = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i += 1) {
    h = Math.imul(h ^ text.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
}

/** mulberry32 PRNG: small, fast, and identical in every JS runtime. */
function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Jira keys sorted by project then number, so order never depends on the search API. */
export function sortKeys(keys) {
  return [...new Set(keys)].sort((a, b) => {
    const [pa, na] = a.split('-');
    const [pb, nb] = b.split('-');
    if (pa !== pb) return pa < pb ? -1 : 1;
    return Number(na) - Number(nb);
  });
}

export function populationHash(keys) {
  return hashOf(sortKeys(keys));
}

/**
 * Reproducible random selection: same population + same seed = same sample,
 * so a reviewer can re-perform the selection months later.
 */
export function drawSample(keys, size, seed) {
  const sorted = sortKeys(keys);
  const n = Math.min(size, sorted.length);
  const rand = mulberry32(seedFrom(`${seed}|${populationHash(sorted)}`));
  const pool = [...sorted];
  for (let i = 0; i < n; i += 1) {
    const j = i + Math.floor(rand() * (pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return sortKeys(pool.slice(0, n));
}
