import { ATTRIBUTES, signOf } from '../data/attributes.ts';
import type { RivenWeapon } from '../types/index.ts';
import { attributeRange, MULTIPLIERS, type RollConfig } from './roll.ts';
import { attributesFor, isUnlikely } from './search.ts';

/** Do valor mais perto de zero ao mais longe, como o jogo mostra. */
export type Span = [from: number, to: number];

export interface RangeRow {
  slug: string;
  positive: Span | null;
  /** Null quando o atributo não tem esse lado, ou o formato não tem negativo. */
  negative: Span | null;
  unlikely: boolean;
}

/** Faixas de todos os atributos que a arma aceita. Os de splicing ficam no fim. */
export function rangeRows(weapon: RivenWeapon, config: RollConfig, rank: number): RangeRow[] {
  const slugs = attributesFor(weapon);
  return [...slugs.filter((s) => !ATTRIBUTES[s]!.spliced), ...slugs.filter((s) => ATTRIBUTES[s]!.spliced)].map((slug) => {
    const sign = signOf(slug, weapon.weaponClass);
    const range = (positive: boolean) => attributeRange(slug, weapon.weaponClass, config, positive, rank);
    const good = sign === 'negative' ? null : range(true);
    const bad = sign === 'positive' || MULTIPLIERS[config].negative === 0 ? null : range(false);
    return { slug, positive: good && [good.worst, good.best], negative: bad && [bad.best, bad.worst], unlikely: isUnlikely(slug, weapon) };
  });
}
