import { describe, expect, it } from 'vitest';
import { attributeRange, rollConfig } from './roll.ts';
import { attributeWeight, scoreRoll } from './score.ts';
import type { RivenRoll, RivenWeapon } from '../types/index.ts';

const weapon: RivenWeapon = {
  slug: 'x', name: 'X', weaponClass: 'rifle', incarnon: false, critChance: 0.3, statusChance: 0.1, unrolled: null, rerolled: null,
};

function roll(positives: string[], negative?: string, end: 'best' | 'worst' = 'best'): RivenRoll {
  const list = [...positives.map((slug) => ({ slug, positive: true })), ...(negative ? [{ slug: negative, positive: false }] : [])];
  const config = rollConfig(list);
  return { attributes: list.map((a) => ({ ...a, value: attributeRange(a.slug, 'rifle', config, a.positive)[end] })) };
}
const GOD = ['critical_chance', 'critical_damage', 'multishot'];

describe('scoreRoll', () => {
  it('dá 100 ao roll perfeito com negativo inofensivo', () => {
    expect(scoreRoll(roll(GOD, 'zoom'), weapon)).toMatchObject({ score: 100, tier: 'S', harmlessNegative: true });
  });

  it('negativo que tira atributo forte derruba o tier', () => {
    const bad = scoreRoll(roll(['critical_chance', 'critical_damage', 'heat_damage'], 'multishot'), weapon);
    expect(bad.harmlessNegative).toBe(false);
    expect(bad.score).toBeLessThan(scoreRoll(roll(['critical_chance', 'critical_damage', 'heat_damage'], 'zoom'), weapon).score - 25);
  });

  it('atributos sem valor ficam em C', () => {
    expect(scoreRoll(roll(['zoom', 'recoil', 'ammo_maximum']), weapon).tier).toBe('C');
  });

  it('roll baixo pontua menos que roll alto', () => {
    expect(scoreRoll(roll(GOD, 'zoom', 'worst'), weapon).score).toBeLessThan(scoreRoll(roll(GOD, 'zoom'), weapon).score);
  });

  it('crítico vale menos em arma de crítico baixo', () => {
    expect(attributeWeight('critical_chance', { ...weapon, critChance: 0.05 })).toBeLessThan(attributeWeight('critical_chance', weapon));
  });
});
