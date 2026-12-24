import { describe, expect, it } from 'vitest';
import { WEAPONS } from '../data/weapons.ts';
import { interpret } from '../utils/interpret.ts';
import { cleanOcr, withWeaponName, type OcrLine } from './cleanOcr.ts';

const line = (text: string, x: number, y: number, width = 200): OcrLine => ({
  text,
  poly: [[x - width / 2, y], [x + width / 2, y], [x + width / 2, y + 16], [x - width / 2, y + 16]],
});
const card = (x: number, texts: string[]) => texts.map((text, i) => line(text, x, 200 + i * 20));

describe('cleanOcr', () => {
  it('tira o ícone de elemento lido como caractere solto', () => {
    expect(cleanOcr(card(170, ['+9,3% 4 Electricity', '+8,4%@Toxin', '+11,6%本Cold', '+8,3% aToxin'])))
      .toBe('+9,3% Electricity\n+8,4% Toxin\n+11,6% Cold\n+8,3% Toxin');
  });

  it('mantém o sinal, o multiplicador e o parêntese', () => {
    const text = '-7,1% Chance to Gain\nx1,04 Damage to Corpus\n+94,9% Critical Chance\n+50% (x2 for Heavy Attacks)';
    expect(cleanOcr(card(170, text.split('\n')))).toBe(text);
  });

  it('descarta MR, rolls e sobras curtas', () => {
    expect(cleanOcr(card(170, ['18', 'Castanas Geli-visidra', '+27,5% Damage', 'MR10', 'O 87'])))
      .toBe('Castanas Geli-visidra\n+27,5% Damage');
  });

  it('ordena de cima para baixo', () => {
    const lines = card(170, ['Castanas Geli-visidra', '+27,5% Damage']);
    expect(cleanOcr(lines.toReversed())).toBe('Castanas Geli-visidra\n+27,5% Damage');
  });

  it('com texto de outra coluna no print, fica com o card', () => {
    const lines = [
      ...card(170, ['Castanas Geli-visidra', '+11,6% Cold', '+27,5% Damage', '-9,3% Ammo Maximum']),
      ...card(700, ['Critical Chance 24%', 'Buzlok']),
    ];
    const found = interpret(cleanOcr(lines), WEAPONS, null)[0]!;
    expect(found.weapon.name).toBe('Castanas');
    expect(found.reading!.draft).toHaveLength(3);
  });

  it('print sem atributo não quebra', () => {
    expect(cleanOcr([line('Qual é o seu Riven?', 300, 100)])).toBe('Qual é o seu Riven?');
    expect(cleanOcr([])).toBe('');
  });
});

describe('withWeaponName', () => {
  it('troca o nome lido errado e o texto continua legível', () => {
    const text = withWeaponName('Dual/iciss Vexi-\nmantitox\n+8,4% Toxin\nx1,04 Damage to Corpus', 'Dual Viciss');
    expect(text).toBe('Dual Viciss +8,4% Toxin x1,04 Damage to Corpus');
    const found = interpret(text, WEAPONS, null)[0]!;
    expect(found.weapon.name).toBe('Dual Viciss');
    expect(found.reading!.draft).toHaveLength(2);
  });

  it('não perde Alcance no começo, que não tem %', () => {
    expect(withWeaponName('Tenet Agendus Toxi-\nloctinus\n+0,2 Range\n-17% Impact', 'Tenet Agendus')).toBe('Tenet Agendus +0,2 Range -17% Impact');
  });
});
