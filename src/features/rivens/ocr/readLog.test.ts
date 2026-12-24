import { describe, expect, it, vi } from 'vitest';
import { WEAPONS } from '../data/weapons.ts';
import { interpret } from '../utils/interpret.ts';
import { corrections, LOG_AVAILABLE, logRead, readProperties } from './readLog.ts';

const read = [{ slug: 'toxin_damage', raw: '8.4' }, { slug: 'damage_vs_corpus', raw: '4' }];

describe('corrections', () => {
  it('mostra só o que mudou', () => {
    expect(corrections(read, [read[0]!, { slug: 'damage_vs_corpus', raw: '1.04' }]))
      .toEqual([{ slug: 'damage_vs_corpus', read: '4', corrected: '1.04' }]);
  });

  it('atributo trocado aparece como um removido e um novo', () => {
    expect(corrections(read, [read[0]!, { slug: 'multishot', raw: '4' }])).toEqual([
      { slug: 'damage_vs_corpus', read: '4', corrected: null },
      { slug: 'multishot', read: null, corrected: '4' },
    ]);
  });

  it('nada mudado, carta esvaziada ou valor em branco não contam', () => {
    expect(corrections(read, [...read])).toEqual([]);
    expect(corrections(read, [])).toEqual([]);
    expect(corrections(read, [read[0]!, { slug: 'damage_vs_corpus', raw: '' }])).toEqual([]);
  });
});

describe('registro', () => {
  it('leva o texto, a arma e os valores lidos', () => {
    const text = 'Dual Viciss +8,4% Toxin x1,04 Damage to Corpus';
    const properties = readProperties(text, interpret(text, WEAPONS, null)[0]!.reading!);
    expect(properties).toMatchObject({ result: 'ok', text, weapon: 'dual_viciss', doubt: false });
    expect(Object.keys(properties.stats as object)).toEqual(['toxin_damage', 'damage_vs_corpus']);
  });

  it('fora do site publicado, não envia nada', () => {
    const spy = vi.spyOn(globalThis, 'fetch');
    logRead('x', 10, 'empty');
    expect(LOG_AVAILABLE).toBe(false);
    expect(spy).not.toHaveBeenCalled();
  });
});
