/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unnecessary-type-assertion */
import { createHash } from 'crypto';

/** Fixed HP-8.4A seed for reproducible benchmark distributions. */
export const HP84_BENCHMARK_SEED = 0x4850_8434;

/** Mulberry32 PRNG — deterministic from a 32-bit seed. */
export function createRng(seed: number) {
  let state = seed >>> 0;

  return {
    next(): number {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },

    int(min: number, max: number): number {
      return Math.floor(this.next() * (max - min + 1)) + min;
    },

    pick<T>(items: readonly T[]): T {
      return items[this.int(0, items.length - 1)]!;
    },

    /** Weighted pick — weights need not sum to 1. */
    weightedPick<T>(items: readonly T[], weights: readonly number[]): T {
      const total = weights.reduce((sum, weight) => sum + weight, 0);
      let roll = this.next() * total;

      for (let index = 0; index < items.length; index += 1) {
        roll -= weights[index] ?? 0;
        if (roll <= 0) {
          return items[index]!;
        }
      }

      return items[items.length - 1]!;
    },
  };
}

export function deterministicUuid(namespace: string, index: number): string {
  const hash = createHash('sha256')
    .update(`${namespace}:${index}`)
    .digest('hex');

  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-${hash.slice(12, 16)}-${hash.slice(16, 20)}-${hash.slice(20, 32)}`;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 140);
}
