import { describe, expect, it } from 'vitest';
import { attributeRange, checkAttribute, checkRoll, rollConfig } from './roll.ts';
import type { WeaponClass } from '../types/index.ts';

describe('attributeRange', () => {
  // Ranges publicados na Overview Table de https://wiki.warframe.com/w/Riven_Mods
  it.each<[string, WeaponClass, Parameters<typeof attributeRange>[2], boolean, number, number]>([
    ['critical_chance', 'rifle', '3+1-', true, 151.9, 185.6],
    ['critical_chance', 'rifle', '2+1-', true, 200.5, 245.0],
    ['critical_chance', 'rifle', '3+', true, 121.5, 148.5],
    ['critical_chance', 'rifle', '2+', true, 160.4, 196.0],
    ['critical_chance', 'rifle', '3+1-', false, -148.5, -121.5],
    ['critical_chance', 'rifle', '2+1-', false, -98.0, -80.2],
    ['weak_point_damage', 'rifle', '3+1-', true, 227.8, 278.4],
    ['cold_damage', 'archgun', '2+1-', true, 160.0, 195.5],
    ['combo_duration', 'melee', '2+1-', true, 10.8, 13.2],
    ['range', 'melee', '3+1-', false, -1.9, -1.6],
    ['channeling_damage', 'melee', '3+', true, 19.8, 24.2],
    ['recoil', 'rifle', '3+1-', true, -91.1, -111.4],
    ['recoil', 'rifle', '3+1-', false, 89.1, 72.9],
  ])('%s em %s, %s (positivo: %s)', (slug, weaponClass, config, positive, worst, best) => {
    const range = attributeRange(slug, weaponClass, config, positive);
    expect(Math.abs(range.worst - worst)).toBeLessThan(0.1);
    expect(Math.abs(range.best - best)).toBeLessThan(0.1);
  });

  it('trata dano contra facção como multiplicador', () => {
    const good = attributeRange('damage_vs_grineer', 'rifle', '3+1-', true);
    expect(good.worst).toBeCloseTo(1.456, 2);
    expect(good.best).toBeCloseTo(1.557, 2);
    const bad = attributeRange('damage_vs_grineer', 'rifle', '3+1-', false);
    expect(bad.worst).toBeCloseTo(0.555, 2);
    expect(bad.best).toBeCloseTo(0.6355, 2);
  });

  it('no rank 0 vale um nono do rank 8', () => {
    const r8 = attributeRange('multishot', 'rifle', '3+', true);
    const r0 = attributeRange('multishot', 'rifle', '3+', true, 0);
    expect(r0.best).toBeCloseTo(r8.best / 9);
  });

  it.each([
    ['atributo desconhecido', 'nope', 'rifle', true, 8],
    ['atributo de outra classe', 'range', 'rifle', true, 8],
    ['elemental negativo', 'heat_damage', 'rifle', false, 8],
    ['combo count positivo', 'chance_to_gain_combo_count', 'melee', true, 8],
    ['rank fora de 0 a 8', 'multishot', 'rifle', true, 9],
  ] as const)('rejeita %s', (_, slug, weaponClass, positive, rank) => {
    expect(() => attributeRange(slug, weaponClass, '3+1-', positive, rank)).toThrow();
  });

  it('rejeita negativo em configuração sem negativo', () => {
    expect(() => attributeRange('zoom', 'rifle', '3+', false)).toThrow();
  });
});

describe('checkAttribute', () => {
  it('dá qualidade 100 ao melhor roll, inclusive no negativo', () => {
    const best = attributeRange('zoom', 'rifle', '3+1-', false).best;
    expect(checkAttribute({ slug: 'zoom', value: best, positive: false }, 'rifle', '3+1-').quality).toBeCloseTo(100);
    const recoil = attributeRange('recoil', 'rifle', '3+1-', true).best;
    expect(checkAttribute({ slug: 'recoil', value: recoil, positive: true }, 'rifle', '3+1-').quality).toBeCloseTo(100);
  });

  it('aceita o arredondamento do jogo e recusa o que passa dele', () => {
    const check = (value: number) => checkAttribute({ slug: 'critical_chance', value, positive: true }, 'rifle', '3+1-').inRange;
    expect(check(185.6)).toBe(true);
    expect(check(185.8)).toBe(false);
    expect(check(151.9)).toBe(true);
    expect(check(151.7)).toBe(false);
  });
});

describe('checkRoll', () => {
  it('confere um Riven real de Torid', () => {
    const { config, attributes } = checkRoll({
      attributes: [
        { slug: 'critical_chance', value: 169.9, positive: true },
        { slug: 'toxin_damage', value: 95.5, positive: true },
        { slug: 'base_damage_/_melee_damage', value: 192.6, positive: true },
        { slug: 'magazine_capacity', value: -48.2, positive: false },
      ],
    }, 'rifle');
    expect(config).toBe('3+1-');
    expect(attributes.every((a) => a.inRange)).toBe(true);
  });

  it('rejeita atributo repetido e mais de um splice', () => {
    const a = (slug: string) => ({ slug, value: 1, positive: true });
    expect(() => checkRoll({ attributes: [a('zoom'), a('zoom')] }, 'rifle')).toThrow(/repetido/);
    expect(() => checkRoll({ attributes: [a('viral'), a('gas')] }, 'rifle')).toThrow(/splicing/);
  });

  it('rejeita configuração inexistente', () => {
    expect(() => rollConfig([{ positive: true }])).toThrow();
    expect(() => rollConfig([{ positive: true }, { positive: true }, { positive: false }, { positive: false }])).toThrow();
  });
});
