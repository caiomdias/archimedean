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
    'Akarius 144.7Multi 104.5ViralDamage 94.3StatusD',
    'Akarius 94.3StatusD 104.5ViralDamage 144.7Multi',
  ])('não lê dois atributos de splicing: %s', (text) => {
    const { draft, guesses } = parse(text);
    expect(draft).toContain('status_duration 94.3');
    expect(guesses).toBe(1);
    const r = parseRivenText(text, WEAPONS);
    expect(() => evaluateDraft(r.draft, r.weapon!)).not.toThrow();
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

  it.each([
    ['torid', 'CritChance critical_chance, CritDmg critical_damage, CritDamage critical_damage, Dmg base_damage_/_melee_damage, Multi multishot, FireRate fire_rate_/_attack_speed, Reload reload_speed, ReloadSpd reload_speed, Mag magazine_capacity, MagCap magazine_capacity, Ammo ammo_maximum, AmmoMax ammo_maximum, Punch punch_through, ProjSpd projectile_speed, Recoil recoil, Zoom zoom, StatusC status_chance, StatusChance status_chance, StatusDur status_duration, Slash slash_damage, Punc puncture_damage, Impact impact_damage, Elec electric_damage, ToxinDmg toxin_damage, HeatDmg heat_damage, Corpus damage_vs_corpus, DmgVsGrineer damage_vs_grineer, DmgToInfested damage_vs_infested, WeakpointDmg weak_point_damage, WeakPointCritChance weak_point_critical_chance'],
    ['magistar', 'AttackSpeed fire_rate_/_attack_speed, AtkSpd fire_rate_/_attack_speed, MeleeDmg base_damage_/_melee_damage, Range range, InitCombo channeling_damage, InitialCombo channeling_damage, ComboDur combo_duration, HeavyEff channeling_efficiency, HeavyAttackEff channeling_efficiency, SlideCrit critical_chance_on_slide_attack, Finisher finisher_damage, SlamDmg slam_attack_damage'],
  ])('entende as abreviações comuns de %s', (slug, list) => {
    const wrong = list.split(', ').map((pair) => pair.split(' ') as [string, string]).filter(([label, attr]) => {
      const { worst } = attributeRange(attr, WEAPONS.find((w) => w.slug === slug)!.weaponClass, '3+1-', true);
      return parseRivenText(`${slug} ${worst.toFixed(2)}${label}`, WEAPONS).draft[0]?.slug !== attr;
    });
    expect(wrong).toEqual([]);
  });

  it('lê a Kuva Bramma do bot por inteiro', () => {
    expect(parse('a/grade Kuva Bramma 158.2CritChance 97.5ViralDamage 142.8CritDmg -44.2Reload')).toEqual({
      weapon: 'kuva_bramma', draft: ['critical_chance 158.2', 'viral 97.5', 'critical_damage 142.8', 'reload_speed -44.2'], guesses: 0, unread: [],
    });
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

  it('lê a carta com atributo oculto, dreno, maestria e rerolls', () => {
    expect(parse('18\nAkarius ???\n+144.7% Multishot\n◆ +104.5% Viral\n◆ ???\n-94.3% Status Duration\nMR 14 87')).toEqual({
      weapon: 'akarius', draft: ['multishot 144.7', 'viral 104.5', 'status_duration -94.3'], guesses: 0, unread: [],
    });
  });

  it('o exemplo do bot denuncia o atributo que falta', () => {
    const r = parseRivenText('a/grade Akarius 144.7Multi 104.5ViralDamage -94.3StatusD', WEAPONS);
    const { config, rank, missing, score } = evaluateDraft(r.draft, r.weapon!);
    expect({ config, rank, score }).toEqual({ config: '3+1-', rank: 8, score: null });
    expect(missing).toMatchObject({ positives: 1, negatives: 0 });
    expect(missing!.scores!.worst.score).toBeLessThan(missing!.scores!.best.score);
  });
});
