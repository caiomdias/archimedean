import type { PriceStats, RivenWeapon } from '../types/index.ts';
import type { Tier } from './score.ts';

export type Verdict = 'keep' | 'god-roll-only' | 'transmute';
export type Reason = 'incarnon' | 'high-price' | 'mid-price' | 'low-price' | 'thin-data' | 'no-data' | 'excellent-roll';

export interface Triage {
  verdict: Verdict;
  reasons: Reason[];
}

/** Cortes em platina sobre a mediana sem reroll. Ponto de partida, a calibrar com uso. */
export const PRICE_CUTS = { keep: 50, transmute: 20 };

/**
 * A fonte não publica quantas trocas houve. Desvio zero (todas ao mesmo preço) ou
 * popularidade mínima indicam amostra pequena demais para sustentar um "guardar".
 */
export function isThinData(price: PriceStats): boolean {
  return price.stddev === 0 || price.pop <= 1;
}

function triageWeapon(weapon: RivenWeapon): Triage {
  if (weapon.incarnon) return { verdict: 'keep', reasons: ['incarnon'] };
  const price = weapon.unrolled;
  // Transmutar é irreversível: sem preço, nunca recomendar.
  if (!price) return { verdict: 'god-roll-only', reasons: ['no-data'] };
  if (price.median < PRICE_CUTS.transmute) return { verdict: 'transmute', reasons: ['low-price'] };
  if (price.median < PRICE_CUTS.keep) return { verdict: 'god-roll-only', reasons: ['mid-price'] };
  if (isThinData(price)) return { verdict: 'god-roll-only', reasons: ['high-price', 'thin-data'] };
  return { verdict: 'keep', reasons: ['high-price'] };
}

/** Sem `tier`, avalia só a arma (Riven ainda sem os atributos digitados). */
export function triage(weapon: RivenWeapon, tier?: Tier): Triage {
  const result = triageWeapon(weapon);
  if (tier !== 'S' || result.verdict === 'keep') return result;
  return {
    verdict: result.verdict === 'transmute' ? 'god-roll-only' : 'keep',
    reasons: [...result.reasons, 'excellent-roll'],
  };
}
