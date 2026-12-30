import { describe, expect, it } from 'vitest';
import { WEAPONS } from '../data/weapons.ts';
import { readRivenHash, rivenHash } from './link.ts';

const akarius = WEAPONS.find((w) => w.slug === 'akarius')!;
const draft = [{ slug: 'multishot', raw: '144.7' }, { slug: 'base_damage_/_melee_damage', raw: '+192,6' }, { slug: 'status_duration', raw: '-94.3' }];

describe('link do Riven', () => {
  it('abre o mesmo Riven que gerou o link, na mesma ordem', () => {
    expect(readRivenHash(rivenHash(akarius, draft), WEAPONS)).toEqual({ weapon: akarius, draft });
  });

  it('aceita só o nome', () => {
    expect(readRivenHash('#riven=akarius', WEAPONS)).toEqual({ weapon: akarius, draft: [] });
  });

  it.each(['', '#', '#riven=nada', '#multishot=90'])('ignora %j', (hash) => expect(readRivenHash(hash, WEAPONS)).toBeNull());

  it('descarta o que não serve para o Riven', () => {
    const hash = '#riven=akarius&range=2&constructor=1&multishot=90&multishot=80&zoom=<b>&viral=90&gas=90&heat_damage=90&cold_damage=90';
    expect(readRivenHash(hash, WEAPONS)?.draft).toEqual([
      { slug: 'multishot', raw: '90' }, { slug: 'zoom', raw: '' }, { slug: 'viral', raw: '90' }, { slug: 'heat_damage', raw: '90' },
    ]);
  });
});
