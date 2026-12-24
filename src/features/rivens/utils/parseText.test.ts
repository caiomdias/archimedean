import { describe, expect, it } from 'vitest';
import { WEAPONS } from '../data/weapons.ts';
import { attributeName } from '../data/attributeNames.ts';
import { ATTRIBUTES } from '../data/attributes.ts';
import { evaluateDraft } from './draft.ts';
import { parseRivenText } from './parseText.ts';
import { attributeRange } from './roll.ts';
import { attributesFor } from './search.ts';

const parse = (text: string) => {
  const r = parseRivenText(text, WEAPONS);
  return { weapon: r.weapon?.slug, draft: r.draft.map((e) => `${e.slug} ${e.raw}`), guesses: r.guesses.length, unread: r.unread };
};
const TORID = {
  weapon: 'torid',
  draft: ['critical_chance 169.9', 'toxin_damage 95.5', 'base_damage_/_melee_damage 192.6', 'magazine_capacity -48.2'],
  guesses: 0,
  unread: [],
};

describe('parseRivenText', () => {
  it('lê comando de bot com tudo grudado', () => {
    expect(parse('a/grade Akarius 144.7Multi 104.5ViralDamage -94.3StatusD ')).toEqual({
      weapon: 'akarius', draft: ['multishot 144.7', 'viral 104.5', 'status_duration -94.3'], guesses: 0, unread: [],
    });
  });

  it.each([
    ['texto da carta', 'Torid Visi-critatox\n+169.9% Critical Chance\n+95.5% Toxin\n+192.6% Damage\n-48.2% Magazine Capacity\nMR 11'],
    ['carta em português', 'Torid Visi-critatox\n+169,9% Chance Crítica\n+95,5% Tóxico\n+192,6% Dano\n-48,2% Capacidade do Carregador'],
    ['nome antes do valor', 'torid cc 169.9 tox 95.5 dmg 192.6 mag -48.2'],
    ['tudo numa linha só', 'Torid +169.9%CritChance+95.5%Toxin+192.6%Damage-48.2%MagCap'],
    ['menos tipográfico e solto', 'Torid\n169.9 Critical Chance\n95.5 Toxin\n192.6 Damage\n− 48.2 Magazine Capacity'],
    ['erro de OCR', 'Torld\n+169.9% Critlcal Chance\n+95.5% Toxin\n+192.6% Damage\n-48.2% Magazine Capaclty'],
  ])('lê %s', (name, text) => {
    const result = parse(text);
    expect({ ...result, guesses: name === 'erro de OCR' ? 0 : result.guesses }).toEqual(TORID);
  });

  it.each(['torid', 'boar', 'lex', 'imperator', 'magistar'])('lê todo atributo de %s pelo nome completo, em PT e EN, grudado ou não', (slug) => {
    const weapon = WEAPONS.find((w) => w.slug === slug)!;
    for (const attr of attributesFor(weapon)) {
      const { worst } = attributeRange(attr, weapon.weaponClass, '3+1-', ATTRIBUTES[attr]!.sign !== 'negative');
      for (const lang of ['pt', 'en'] as const) {
        const name = attributeName(attr, lang, weapon.weaponClass);
        for (const text of [`${weapon.name} ${worst.toFixed(2)} ${name}`, `${weapon.name} ${worst.toFixed(2)}%${name.replaceAll(' ', '')}`]) {
          expect(parseRivenText(text, WEAPONS).draft[0]?.slug, text).toBe(attr);
        }
      }
    }
  });

  it('acha arma de nome composto e variante', () => {
    expect(parse('Dual Toxocyst 120 Multishot').weapon).toBe('dual_toxocyst');
    expect(parse('Kuva Karak 100 Multishot').weapon).toBe('karak');
    expect(parse('Ack & Brunt 200 Crit Chance').weapon).toBe('ack_and_brunt');
  });

  it('lê facção, metros, segundos e observação entre parênteses', () => {
    expect(parse('Magistar x1.5 Damage to Grineer 2.3m Range +200% Critical Chance (x2 for Heavy Attacks) -7.2s Combo Duration').draft).toEqual([
      'damage_vs_grineer 1.5', 'range 2.3', 'critical_chance 200', 'combo_duration -7.2',
    ]);
  });

  it('usa a arma já aberta quando o texto não traz uma', () => {
    const torid = WEAPONS.find((w) => w.slug === 'torid')!;
    expect(parseRivenText('+100% Multishot', WEAPONS, torid)).toMatchObject({ weapon: { slug: 'torid' }, weaponAssumed: true, draft: [{ slug: 'multishot' }] });
    expect(parseRivenText('Lex 100 Multishot', WEAPONS, torid)).toMatchObject({ weapon: { slug: 'lex' }, weaponAssumed: false });
    expect(parseRivenText('+100% Multishot', WEAPONS).weapon).toBeNull();
  });

  it('devolve o que não entendeu, sem inventar', () => {
    expect(parse('Torid 100 Multishot 50 Banana').unread).toEqual(['50 Banana']);
    expect(parse('Torid 100 Multishot 90 Multishot')).toMatchObject({ draft: ['multishot 100'], unread: ['90 Multishot'] });
    expect(parse('')).toMatchObject({ draft: [] });
  });

  it('marca como palpite quando o valor não desempata', () => {
    // 105 cabe em Dano de Status e em Duração de Status.
    expect(parse('Akarius 105 StatusD').guesses).toBe(1);
  });

  it('o exemplo do bot denuncia o atributo que falta', () => {
    const r = parseRivenText('a/grade Akarius 144.7Multi 104.5ViralDamage -94.3StatusD', WEAPONS);
    expect(evaluateDraft(r.draft, r.weapon!)).toMatchObject({ config: '3+1-', incomplete: true });
  });
});
