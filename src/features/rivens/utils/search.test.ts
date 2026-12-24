import { describe, expect, it } from 'vitest';
import { ATTRIBUTE_NAMES } from '../data/attributeNames.ts';
import { ATTRIBUTES } from '../data/attributes.ts';
import type { RivenWeapon } from '../types/index.ts';
import { attributesFor, searchAttributes, searchByName } from './search.ts';

const rifle: RivenWeapon = { slug: 'x', name: 'X', weaponClass: 'rifle', incarnon: false, critChance: 0.3, statusChance: 0.1, unrolled: null, rerolled: null };

describe('busca', () => {
  it('todo atributo tem nome', () => {
    expect(Object.keys(ATTRIBUTE_NAMES).sort()).toEqual(Object.keys(ATTRIBUTES).sort());
  });

  it('acha arma pelo começo do nome antes do meio', () => {
    const list = ['Dual Toxocyst', 'Torid', 'Boltor'].map((name) => ({ name }));
    expect(searchByName(list, 'tor').map((w) => w.name)).toEqual(['Torid', 'Boltor']);
  });

  it('acha atributo em português, inglês, sem acento e por sigla', () => {
    const slugs = attributesFor(rifle);
    for (const q of ['cc', 'critical ch', 'chance crit']) expect(searchAttributes(slugs, q, rifle)[0], q).toBe('critical_chance');
    expect(searchAttributes(slugs, 'igneo', rifle)[0]).toBe('heat_damage');
    expect(searchAttributes(slugs, 'zzz', rifle)).toEqual([]);
  });

  it('rifle não oferece Alcance', () => {
    expect(attributesFor(rifle)).not.toContain('range');
    expect(attributesFor({ ...rifle, weaponClass: 'melee' })).toContain('range');
  });
});
