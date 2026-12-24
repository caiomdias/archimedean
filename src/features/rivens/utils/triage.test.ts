import { describe, expect, it } from 'vitest';
import { triage } from './triage.ts';
import type { PriceStats, RivenWeapon } from '../types/index.ts';

const price = (median: number, extra: Partial<PriceStats> = {}): PriceStats => ({ median, min: 1, max: 500, stddev: 30, pop: 10, ...extra });
const weapon = (unrolled: PriceStats | null, incarnon = false): RivenWeapon => ({
  slug: 'x', name: 'X', weaponClass: 'rifle', incarnon, critChance: null, statusChance: null, unrolled, rerolled: null,
});

describe('triage', () => {
  it.each([
    [19.9, 'transmute'],
    [20, 'god-roll-only'],
    [49.9, 'god-roll-only'],
    [50, 'keep'],
  ])('mediana %s vira %s', (median, verdict) => {
    expect(triage(weapon(price(median))).verdict).toBe(verdict);
  });

  it('Incarnon sem roll informado é guardar, mesmo barata', () => {
    expect(triage(weapon(price(5), true))).toEqual({ verdict: 'keep', reasons: ['incarnon'] });
  });

  it.each([
    [5, 'S', 'keep'],
    [5, 'A', 'keep'],
    [5, 'B', 'reroll'],
    [5, 'C', 'reroll'],
    [30, 'C', 'reroll'],
    [80, 'C', 'keep'],
  ] as const)('Incarnon com mediana %s e roll %s vira %s', (median, tier, verdict) => {
    expect(triage(weapon(price(median), true), tier).verdict).toBe(verdict);
  });

  it('Incarnon nunca vai para a transmutação, e preço alto duvidoso não segura roll fraco', () => {
    expect(triage(weapon(null, true), 'C').verdict).toBe('reroll');
    expect(triage(weapon(price(4600, { stddev: 0, pop: 1 }), true), 'C').verdict).toBe('reroll');
  });

  it('nunca manda transmutar sem preço', () => {
    expect(triage(weapon(null)).verdict).toBe('check-market');
    expect(triage(weapon(null), 'C').verdict).toBe('check-market');
  });

  it.each([{ pop: 1 }, { stddev: 0 }])('preço baixo com amostra mínima (%o) não basta para transmutar', (extra) => {
    expect(triage(weapon(price(5, extra)))).toEqual({ verdict: 'check-market', reasons: ['low-price', 'thin-data'] });
    expect(triage(weapon(price(5, extra)), 'C')).toEqual({ verdict: 'check-market', reasons: ['low-price', 'thin-data', 'weak-roll'] });
  });

  it('preço alto com amostra mínima não basta para guardar', () => {
    expect(triage(weapon(price(4600, { stddev: 0, pop: 1 })))).toEqual({ verdict: 'check-market', reasons: ['high-price', 'thin-data'] });
  });

  it.each([
    [30, 'S', 'keep'],
    [30, 'A', 'keep'],
    [30, 'B', 'reroll'],
    [30, 'C', 'reroll'],
    [5, 'S', 'check-market'],
    [5, 'A', 'check-market'],
    [5, 'B', 'transmute'],
    [80, 'C', 'keep'],
  ] as const)('mediana %s com roll %s vira %s', (median, tier, verdict) => {
    expect(triage(weapon(price(median)), tier).verdict).toBe(verdict);
  });

  it('com o roll conhecido, nunca responde "só com roll excelente"', () => {
    for (const w of [weapon(null), weapon(price(5)), weapon(price(30)), weapon(price(90, { pop: 1 })), weapon(price(90))]) {
      for (const tier of ['S', 'A', 'B', 'C'] as const) expect(triage(w, tier).verdict).not.toBe('god-roll-only');
    }
  });
});
