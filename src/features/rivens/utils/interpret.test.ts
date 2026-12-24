import { describe, expect, it } from 'vitest';
import { WEAPONS } from '../data/weapons.ts';
import { interpret } from './interpret.ts';

const torid = WEAPONS.find((w) => w.slug === 'torid')!;
const read = (text: string, current = null as typeof torid | null) =>
  interpret(text, WEAPONS, current).map((i) => `${i.weapon.slug} ${i.reading?.draft.length ?? 'nome'}`);

describe('interpret', () => {
  it.each([
    ['akarius', 'akarius nome'],
    ['a/grade Akarius', 'akarius nome'],
    ['Akarus', 'akarius nome'],
    ['Akarius 144', 'akarius nome'],
    ['Akarius 144.7Multi', 'akarius 1'],
    ['a/grade Akarius 144.7Multi 104.5ViralDamage -94.3StatusD', 'akarius 3'],
    ['Vesper 77 100 Multishot', 'vesper_77 1'],
  ])('%s vira %s', (text, expected) => {
    expect(read(text)[0]).toBe(expected);
  });

  it.each(WEAPONS.map((w) => [w.name, w.slug]))('nome completo %s abre a própria arma', (name, slug) => {
    expect(read(name)[0]).toBe(`${slug} nome`);
  });

  it('texto sem arma usa a que está aberta, e nada quando não há', () => {
    expect(read('100 Multishot', torid)).toEqual(['torid 1']);
    expect(read('100 Multishot')).toEqual([]);
    expect(read('xablau', torid)).toEqual([]);
  });
});
