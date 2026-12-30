import { describe, expect, it } from 'vitest';
import snapshot from './snapshot.json' with { type: 'json' };
import type { RivenSnapshot } from '../types/index.ts';
import { parseWeekly, resolveClass } from '../../../../scripts/sources.ts';

const { weapons } = snapshot as RivenSnapshot;
const find = (slug: string) => weapons.find((w) => w.slug === slug);

describe('snapshot', () => {
  it('não repete arma e cobre preço da maioria', () => {
    expect(new Set(weapons.map((w) => w.slug)).size).toBe(weapons.length);
    expect(weapons.filter((w) => w.unrolled).length).toBeGreaterThan(200);
  });

  it('marca Incarnon adaptado (Genesis) e nativo', () => {
    for (const slug of ['torid', 'magistar', 'phenmor', 'praedos', 'thalys']) expect(find(slug)?.incarnon, slug).toBe(true);
    expect(find('acceltra')?.incarnon).toBe(false);
  });

  it('usa o crítico da forma Incarnon quando é o maior', () => {
    const crit = (slug: string) => weapons.find((w) => w.slug === slug)!.critChance;
    expect(crit('strun')).toBeGreaterThan(0.4);
    // A forma Incarnon da Soma tem crítico menor que o da arma normal.
    expect(crit('soma')).toBeGreaterThanOrEqual(0.3);
  });

  it('mede o dano físico por ataque e ignora arma montada em peças', () => {
    expect(find('nukor')?.physical).toEqual({ impact: 0, puncture: 0, slash: 0 });
    // A Dread só chega a 25% de Colisivo na forma Incarnon.
    expect(find('dread')?.physical?.impact).toBe(0.25);
    expect(find('plague_kripath')?.physical).toBeNull();
    expect(find('tombfinger')?.physical).toBeNull();
  });

  it('traz crítico e status das armas de companheiro', () => {
    // 36% é da Verglas Prime, a maior entre as variantes.
    expect(find('verglas')).toMatchObject({ critChance: 0.14, statusChance: 0.36 });
    expect(find('akaten')?.statusChance).toBe(0.15);
  });

  it('deixa crítico e status sem dado em arma montada em peças', () => {
    for (const slug of ['ooltha', 'plague_kripath', 'tombfinger']) {
      expect(find(slug), slug).toMatchObject({ critChance: null, statusChance: null });
    }
  });

  it('usa a classe oficial para arch-gun e kitgun', () => {
    expect(find('imperator')?.weaponClass).toBe('archgun');
    expect(find('tombfinger')?.weaponClass).toBe('pistol');
  });
});

describe('fontes', () => {
  it('lê o formato semanal da DE, inclusive com apóstrofo e dois-pontos', () => {
    const text = "[\n  {\n    itemType: 'Rifle Riven Mod',\n    compatibility: 'A's b: c',\n    rerolled: false,\n    avg: 10.5\n  },\n  {\n    itemType: 'Rifle Riven Mod',\n    compatibility: null\n  }\n]";
    expect(parseWeekly(text)).toEqual([
      { itemType: 'Rifle Riven Mod', compatibility: "A's b: c", rerolled: false, avg: 10.5 },
      { itemType: 'Rifle Riven Mod', compatibility: null },
    ]);
  });

  it('secundária de dispersão sem preço continua pistola', () => {
    expect(resolveClass(undefined, 'secondary', 'shotgun')).toBe('pistol');
    expect(resolveClass(undefined, 'archgun', 'rifle')).toBe('archgun');
  });
});
