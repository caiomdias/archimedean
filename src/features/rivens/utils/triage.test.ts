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

  it('Incarnon é sempre guardar, mesmo barata', () => {
    expect(triage(weapon(price(5), true))).toEqual({ verdict: 'keep', reasons: ['incarnon'] });
  });

  it('nunca manda transmutar sem preço', () => {
    expect(triage(weapon(null)).verdict).toBe('god-roll-only');
  });

  it('preço alto com amostra mínima não basta para guardar', () => {
    expect(triage(weapon(price(4600, { stddev: 0, pop: 1 })))).toEqual({ verdict: 'god-roll-only', reasons: ['high-price', 'thin-data'] });
  });

  it('roll S sobe um nível; roll A não', () => {
    expect(triage(weapon(price(5)), 'S').verdict).toBe('god-roll-only');
    expect(triage(weapon(price(30)), 'S').verdict).toBe('keep');
    expect(triage(weapon(price(5)), 'A').verdict).toBe('transmute');
  });
});
