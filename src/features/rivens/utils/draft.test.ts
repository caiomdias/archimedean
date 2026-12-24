import { describe, expect, it } from 'vitest';
import type { RivenWeapon } from '../types/index.ts';
import { canAdd, evaluateDraft, parseValue } from './draft.ts';

const rifle: RivenWeapon = {
  slug: 'torid', name: 'Torid', weaponClass: 'rifle', incarnon: true, critChance: 0.15, statusChance: 0.23, unrolled: null, rerolled: null,
};
const melee: RivenWeapon = { ...rifle, slug: 'magistar', weaponClass: 'melee' };
const draft = (...pairs: [string, string][]) => pairs.map(([slug, raw]) => ({ slug, raw }));

describe('parseValue', () => {
  it.each([
    ['169.9', 169.9], ['169,9', 169.9], ['+169.9%', 169.9], ['−48.2', -48.2], ['-48.2%', -48.2], ['x1.5', 1.5], ['2.7m', 2.7], ['8,1s', 8.1], [' 90 ', 90],
    ['', null], ['-', null], ['abc', null], ['1.2.3', null],
  ])('%j vira %j', (raw, expected) => expect(parseValue(raw)).toBe(expected));
});

describe('evaluateDraft', () => {
  const torid = draft(['critical_chance', '169.9'], ['toxin_damage', '95.5'], ['base_damage_/_melee_damage', '192.6'], ['magazine_capacity', '-48.2']);

  it('avalia um Riven real de Torid', () => {
    const r = evaluateDraft(torid, rifle);
    expect(r).toMatchObject({ config: '3+1-', rank: 8 });
    expect(r.score).not.toBeNull();
  });

  it('entende o quarto atributo sem sinal como o negativo', () => {
    const r = evaluateDraft([...torid.slice(0, 3), { slug: 'magazine_capacity', raw: '48.2' }], rifle);
    expect(r.entries[3]).toMatchObject({ positive: false, value: -48.2, issue: null });
  });

  it('já mostra o quarto como negativo antes de digitar', () => {
    const r = evaluateDraft([...torid.slice(0, 3), { slug: 'zoom', raw: '' }], rifle);
    expect(r.config).toBe('3+1-');
    expect(r.score).toBeNull();
    expect(r.entries[3]!.range!.best).toBeLessThan(0);
  });

  it('detecta rank 0', () => {
    const r = evaluateDraft(draft(['critical_chance', '18.8'], ['toxin_damage', '10.6'], ['base_damage_/_melee_damage', '21.4'], ['magazine_capacity', '-5.4']), rifle);
    expect(r.rank).toBe(0);
    expect(r.score).not.toBeNull();
  });

  it('não dá nota com valor impossível', () => {
    const r = evaluateDraft([{ slug: 'critical_chance', raw: '1699' }, ...torid.slice(1)], rifle);
    expect(r.entries[0]!.issue).toBe('out-of-range');
    expect(r.score).toBeNull();
  });

  it('percebe pelos valores que ainda falta um atributo', () => {
    const r = evaluateDraft(torid.slice(0, 3), rifle);
    expect(r).toMatchObject({ config: '3+1-', missing: {}, score: null });
    expect(r.entries.every((e) => e.issue === null)).toBe(true);
    expect(evaluateDraft(torid, rifle).missing).toBeNull();
  });

  it('lê os sinais especiais', () => {
    const recoil = evaluateDraft(draft(['recoil', '-100'], ['multishot', '100'], ['damage_vs_corpus', '0.6']), rifle);
    expect(recoil.entries.map((e) => e.positive)).toEqual([true, true, false]);
    const combo = evaluateDraft(draft(['range', '2.8'], ['critical_chance', '260'], ['chance_to_gain_combo_count', '60']), melee);
    expect(combo.entries[2]).toMatchObject({ positive: false, value: -60 });
    expect(combo.score).not.toBeNull();
  });

  it('recusa sinal negativo em elemental', () => {
    expect(evaluateDraft(draft(['heat_damage', '-90']), rifle).entries[0]!.issue).toBe('cannot-be-negative');
  });

  it('avisa quando há dois negativos', () => {
    expect(evaluateDraft(draft(['multishot', '90'], ['zoom', '-50'], ['reload_speed', '-40']), rifle)).toMatchObject({ config: null, tooManyNegatives: true });
  });

  it('com um atributo só ainda não há configuração', () => {
    expect(evaluateDraft(draft(['multishot', '100']), rifle)).toMatchObject({ config: null, score: null });
    expect(evaluateDraft([], rifle).config).toBeNull();
  });
});

describe('quarto atributo digitado sem sinal', () => {
  const nukor: RivenWeapon = { ...rifle, slug: 'nukor', weaponClass: 'pistol' };
  const three: [string, string][] = [['multishot', '122'], ['base_damage_/_melee_damage', '240'], ['status_chance', '92']];

  it('acha o negativo pelo valor, em qualquer posição', () => {
    for (let i = 0; i < 4; i++) {
      const rows = [...three];
      rows.splice(i, 0, ['magazine_capacity', '45']);
      const result = evaluateDraft(draft(...rows), nukor);
      expect(result.score).not.toBeNull();
      expect(result.entries.filter((e) => !e.positive).map((e) => e.slug)).toEqual(['magazine_capacity']);
    }
  });

  it('aponta o atributo que não cabe e o que ele poderia ser', () => {
    const { score, tooManyPositives } = evaluateDraft(draft(...three, ['toxin_damage', '51']), nukor);
    expect(score).toBeNull();
    expect(tooManyPositives?.suspect).toMatchObject({ slug: 'toxin_damage', raw: '51' });
    expect(tooManyPositives?.suspect?.couldBe).not.toContain('toxin_damage');
  });

  it('sem os quatro valores, só avisa do limite de positivos', () => {
    expect(evaluateDraft(draft(...three, ['toxin_damage', '']), nukor).tooManyPositives).toEqual({ suspect: null });
    expect(evaluateDraft(draft(...three), nukor).tooManyPositives).toBeNull();
  });
});

describe('canAdd', () => {
  it('limita a 4, sem repetir e com um splice', () => {
    expect(canAdd(draft(['zoom', '']), 'zoom')).toBe(false);
    expect(canAdd(draft(['viral', '']), 'gas')).toBe(false);
    expect(canAdd(draft(['viral', '']), 'zoom')).toBe(true);
    expect(canAdd(draft(['a', ''], ['b', ''], ['c', ''], ['d', '']), 'zoom')).toBe(false);
  });
});
