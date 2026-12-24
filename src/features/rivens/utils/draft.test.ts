import { describe, expect, it } from 'vitest';
import type { RivenWeapon } from '../types/index.ts';
import { attributeRange } from './roll.ts';
import { canAdd, evaluateDraft, isSignLocked, parseValue, shownSign, toggleSign, typeValue, withoutSign } from './draft.ts';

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

describe('regras da arma', () => {
  it('Dano em corpo a corpo nunca é negativo', () => {
    const rows = draft(['range', '2.2'], ['critical_chance', '200'], ['status_chance', '100'], ['base_damage_/_melee_damage', '-150']);
    expect(evaluateDraft(rows, melee).entries[3]!.issue).toBe('cannot-be-negative');
    const gun = evaluateDraft(draft(['multishot', '100'], ['critical_chance', '170'], ['base_damage_/_melee_damage', '-150']), rifle);
    expect(gun.entries[2]).toMatchObject({ positive: false, issue: null });
  });

  it('avisa do dano físico que a arma quase não tem, sem bloquear', () => {
    const boar: RivenWeapon = { ...rifle, slug: 'boar', weaponClass: 'shotgun', physical: { impact: 0.65, puncture: 0.249, slash: 0.25 } };
    const rows = draft(['multishot', '135'], ['puncture_damage', '200'], ['slash_damage', '200'], ['impact_damage', '-160']);
    const result = evaluateDraft(rows, boar);
    expect(result.entries.map((e) => e.unlikely)).toEqual([false, true, false, false]);
    expect(result.score).not.toBeNull();
    expect(evaluateDraft(rows, { ...boar, physical: null }).entries.some((e) => e.unlikely)).toBe(false);
  });
});

describe('ranks 1 a 7', () => {
  /** Valores do centro da faixa em 3+1-. */
  const at = (rank: number) => {
    const middle = (slug: string, positive: boolean) => {
      const { worst, best } = attributeRange(slug, 'rifle', '3+1-', positive, rank);
      return ((worst + best) / 2).toFixed(1);
    };
    return draft(['critical_chance', middle('critical_chance', true)], ['toxin_damage', middle('toxin_damage', true)], ['multishot', middle('multishot', true)], ['zoom', middle('zoom', false)]);
  };

  it.each([1, 2, 3, 4, 5, 6, 7])('reconhece o rank %i', (rank) => {
    const result = evaluateDraft(at(rank), rifle);
    expect([result.rank, ...result.otherRanks]).toContain(rank);
    expect(result.score).not.toBeNull();
  });

  it('não adivinha rank com valor faltando nem com valor que destoa', () => {
    const rows = at(4);
    expect(evaluateDraft([...rows.slice(0, 3), { slug: 'zoom', raw: '' }], rifle).rank).toBe(8);
    expect(evaluateDraft([{ slug: 'critical_chance', raw: '169.9' }, ...rows.slice(1)], rifle).score).toBeNull();
  });
});

describe('sinal', () => {
  const akarius: RivenWeapon = { ...rifle, slug: 'akarius', weaponClass: 'pistol' };
  const one = (slug: string, raw: string, weapon = rifle) => evaluateDraft(draft([slug, raw]), weapon).entries[0]!;

  it('aparece ao lado e sai do campo', () => {
    const entry = one('zoom', '-48.2');
    expect([shownSign(entry), withoutSign(entry)]).toEqual(['-', '48.2']);
    expect(typeValue(entry, '', 'rifle')).toBe('');
    expect(toggleSign(entry)).toBe('+48.2');
    expect(typeValue(entry, '50', 'rifle')).toBe('-50');
    expect(typeValue(entry, '+50', 'rifle')).toBe('+50');
    expect(typeValue(entry, '48.2+', 'rifle')).toBe('+48.2');
  });

  it('pode ser escolhido antes do número', () => {
    const entry = one('zoom', '-');
    expect(entry).toMatchObject({ positive: false, value: null, issue: null });
    expect(typeValue(entry, '4', 'rifle')).toBe('-4');
  });

  it('no Recuo, o lado bom mostra menos', () => {
    const empty = one('recoil', '');
    expect([empty.positive, shownSign(empty)]).toEqual([true, '-']);
    expect(typeValue(empty, '9', 'rifle')).toBe('-9');
    expect(one('recoil', '+90').positive).toBe(false);
  });

  it('não muda onde só existe um lado', () => {
    expect(isSignLocked('toxin_damage', 'rifle')).toBe(true);
    expect(isSignLocked('damage_vs_corpus', 'rifle')).toBe(true);
    expect(isSignLocked('base_damage_/_melee_damage', 'melee')).toBe(true);
    expect(isSignLocked('base_damage_/_melee_damage', 'rifle')).toBe(false);
    expect(withoutSign(one('toxin_damage', '-51'))).toBe('-51');
  });

  it('respeita o + escolhido no quarto atributo', () => {
    const rows: [string, string][] = [['multishot', '144.7'], ['viral', '104.5'], ['critical_chance', '170'], ['zoom', '+75']];
    expect(evaluateDraft(draft(...rows), akarius).entries[3]!.positive).toBe(true);
  });

  it('com três sem sinal, acha o negativo se só assim couber', () => {
    const r = evaluateDraft(draft(['multishot', '144.7'], ['viral', '104.5'], ['status_duration', '94.3']), akarius);
    expect(r).toMatchObject({ config: '3+1-', missing: { positives: 1, negatives: 0 } });
    expect(r.entries[2]).toMatchObject({ positive: false, value: -94.3, inferredNegative: true });
    const three = evaluateDraft(draft(['multishot', '105'], ['viral', '80'], ['status_duration', '94.3']), akarius);
    expect(three.entries.every((e) => e.positive)).toBe(true);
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
