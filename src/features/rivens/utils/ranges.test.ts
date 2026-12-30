import { describe, expect, it } from 'vitest';
import { WEAPONS } from '../data/weapons.ts';
import { rangeRows } from './ranges.ts';
import { rollLetter } from './roll.ts';

const verglas = WEAPONS.find((w) => w.slug === 'verglas')!;
const row = (slug: string, ...args: ['3+1-' | '3+', number]) => rangeRows(verglas, ...args).find((r) => r.slug === slug)!;

describe('rangeRows', () => {
  it('traz os dois lados, do mais perto de zero ao mais longe', () => {
    const { positive, negative } = row('critical_chance', '3+1-', 8);
    expect(positive!.map((v) => v.toFixed(1))).toEqual(['151.9', '185.6']);
    expect(negative!.map((v) => v.toFixed(1))).toEqual(['-121.5', '-148.5']);
  });

  it('não inventa o lado que não existe', () => {
    expect(row('heat_damage', '3+1-', 8).negative).toBeNull();
    expect(row('critical_chance', '3+', 8).negative).toBeNull();
  });

  it('acompanha o rank', () => {
    expect(row('critical_chance', '3+1-', 0).positive![0]).toBeCloseTo(151.9 / 9, 1);
  });

  it('funciona em toda arma e deixa splicing no fim', () => {
    for (const w of WEAPONS) expect(rangeRows(w, '2+1-', 8).length).toBeGreaterThan(20);
    expect(rangeRows(verglas, '3+', 8)[0]!.slug).toBe('multishot');
  });
});

describe('rollLetter', () => {
  it.each([[100, 'S'], [97.4, 'A+'], [80, 'A'], [50, 'B'], [42.4, 'B-'], [2.5, 'C-'], [0, 'F']] as const)('%d é %s', (q, letter) => expect(rollLetter(q)).toBe(letter));
});
