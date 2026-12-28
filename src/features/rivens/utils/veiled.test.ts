import { describe, expect, it } from 'vitest';
import { VEILED, WEAPONS } from '../data/weapons.ts';
import { matchVeiled } from './veiled.ts';

describe('matchVeiled', () => {
  it.each([
    ['velado', 'exact'], ['Velados', 'exact'], ['Riven velado', 'exact'], ['kitgun veiled', 'exact'], ['Rifle Riven Mod', 'exact'],
    ['vel', 'prefix'], ['veil', 'prefix'], ['riven', 'prefix'],
    ['ve', null], ['', null], ['Velox', null], ['Akarius 144.7Multi', null],
  ])('%s: %s', (text, expected) => {
    expect(matchVeiled(text)).toBe(expected);
  });

  it('nome completo de arma nunca é tomado por velado', () => {
    expect(WEAPONS.filter((w) => matchVeiled(w.name)).map((w) => w.name)).toEqual([]);
  });
});

describe('preço dos velados', () => {
  it('traz os tipos principais, sem repetir, do mais caro ao mais barato', () => {
    const types = VEILED.map((v) => v.type);
    expect(types).toEqual(expect.arrayContaining(['rifle', 'pistol', 'melee']));
    expect(new Set(types).size).toBe(types.length);
    const medians = VEILED.map((v) => v.price.median);
    expect(medians).toEqual(medians.toSorted((a, b) => b - a));
  });
});
