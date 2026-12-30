import { ATTRIBUTES, signOf, type AttributeUnit } from '../data/attributes.ts';
import type { RivenAttribute, RivenRoll, WeaponClass } from '../types/index.ts';

/** Desde o Hotfix 44.1.3 (2026-10-22) toda arma usa a mesma constante. */
export const DISPOSITION = 1.2;
export const MAX_RANK = 8;
const VARIANCE_MIN = 0.9;
const VARIANCE_MAX = 1.1;

export type RollConfig = '2+' | '3+' | '2+1-' | '3+1-';

export const MULTIPLIERS: Record<RollConfig, { positive: number; negative: number }> = {
  '2+': { positive: 0.99, negative: 0 },
  '3+': { positive: 0.75, negative: 0 },
  '2+1-': { positive: 1.2375, negative: 0.495 },
  '3+1-': { positive: 0.9375, negative: 0.75 },
};

/** Metade da última casa que o jogo exibe em cada unidade. */
const ROUNDING: Record<AttributeUnit, number> = { percent: 0.05, faction: 0.005, flat: 0.05 };

export interface AttributeRange {
  /** Pior roll possível, no formato em que o jogo exibe. */
  worst: number;
  /** Melhor roll possível. Em atributo negativo, é o de menor penalidade. */
  best: number;
}

export interface AttributeCheck extends AttributeRange {
  slug: string;
  positive: boolean;
  value: number;
  inRange: boolean;
  /** 0 a 100, onde 100 é o melhor roll possível para o jogador. */
  quality: number;
}

/** Nota mínima de cada letra, em qualidade de 0 a 100. É a escala da comunidade, em passos de 1% do valor central. */
const LETTERS = [[97.5, 'S'], [87.5, 'A+'], [77.5, 'A'], [67.5, 'A-'], [57.5, 'B+'], [42.5, 'B'], [32.5, 'B-'], [22.5, 'C+'], [12.5, 'C'], [2.5, 'C-']] as const;
export type RollLetter = (typeof LETTERS)[number][1] | 'F';

/** Quão alto o valor saiu dentro da faixa. Não diz se o atributo serve para a arma. */
export function rollLetter(quality: number): RollLetter {
  return LETTERS.find(([min]) => quality >= min)?.[1] ?? 'F';
}

export function rollConfig(attributes: Pick<RivenAttribute, 'positive'>[]): RollConfig {
  const positives = attributes.filter((a) => a.positive).length;
  const negatives = attributes.length - positives;
  const key = `${positives}+${negatives ? `${negatives}-` : ''}`;
  if (!(key in MULTIPLIERS)) throw new Error(`Configuração de Riven inválida: ${key}`);
  return key as RollConfig;
}

function magnitudes(slug: string, weaponClass: WeaponClass, config: RollConfig, positive: boolean, rank: number) {
  const attr = ATTRIBUTES[slug];
  if (!attr) throw new Error(`Atributo desconhecido: ${slug}`);
  const base = attr.base[weaponClass];
  if (base === undefined) throw new Error(`${slug} não existe em ${weaponClass}`);
  const sign = signOf(slug, weaponClass);
  if (sign !== 'both' && (sign === 'positive') !== positive) {
    throw new Error(`${slug} não pode ser ${positive ? 'positivo' : 'negativo'}`);
  }
  if (!Number.isInteger(rank) || rank < 0 || rank > MAX_RANK) throw new Error(`Rank inválido: ${rank}`);
  const multiplier = MULTIPLIERS[config][positive ? 'positive' : 'negative'];
  if (multiplier === 0) throw new Error(`${config} não tem atributo negativo`);
  const center = base * DISPOSITION * multiplier * ((rank + 1) / (MAX_RANK + 1));
  return { unit: attr.unit, min: center * VARIANCE_MIN, max: center * VARIANCE_MAX };
}

function display(magnitude: number, slug: string, unit: AttributeUnit, positive: boolean): number {
  if (unit === 'faction') return positive ? 1 + magnitude : 1 - magnitude;
  // Recuo é invertido: o atributo bom aparece com sinal de menos.
  return positive !== (slug === 'recoil') ? magnitude : -magnitude;
}

export function attributeRange(
  slug: string,
  weaponClass: WeaponClass,
  config: RollConfig,
  positive: boolean,
  rank = MAX_RANK,
): AttributeRange {
  const { unit, min, max } = magnitudes(slug, weaponClass, config, positive, rank);
  const [worst, best] = positive ? [min, max] : [max, min];
  return { worst: display(worst, slug, unit, positive), best: display(best, slug, unit, positive) };
}

export function checkAttribute(
  attribute: RivenAttribute,
  weaponClass: WeaponClass,
  config: RollConfig,
  rank = MAX_RANK,
): AttributeCheck {
  const { slug, value, positive } = attribute;
  const { worst, best } = attributeRange(slug, weaponClass, config, positive, rank);
  const tolerance = ROUNDING[ATTRIBUTES[slug]!.unit] + 1e-9;
  const inRange = value >= Math.min(worst, best) - tolerance && value <= Math.max(worst, best) + tolerance;
  const quality = Math.min(1, Math.max(0, (value - worst) / (best - worst))) * 100;
  return { slug, positive, value, worst, best, inRange, quality };
}

export function checkRoll(roll: RivenRoll, weaponClass: WeaponClass): { config: RollConfig; attributes: AttributeCheck[] } {
  const slugs = roll.attributes.map((a) => a.slug);
  if (new Set(slugs).size !== slugs.length) throw new Error('Atributo repetido no Riven');
  if (slugs.filter((s) => ATTRIBUTES[s]?.spliced).length > 1) throw new Error('Riven só pode ter um atributo de splicing');
  const config = rollConfig(roll.attributes);
  return { config, attributes: roll.attributes.map((a) => checkAttribute(a, weaponClass, config, roll.rank)) };
}
