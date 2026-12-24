import type { PriceStats, RivenWeapon } from '../types/index.ts';
import type { Tier } from './score.ts';

/**
 * `god-roll-only` fala da arma, enquanto o roll é desconhecido. Com a nota em mãos,
 * a decisão é sobre este Riven: guardar, rerolar, conferir o mercado ou transmutar.
 */
export type Verdict = 'keep' | 'god-roll-only' | 'check-market' | 'reroll' | 'transmute';
export type Reason = 'incarnon' | 'high-price' | 'mid-price' | 'low-price' | 'thin-data' | 'no-data' | 'good-roll' | 'weak-roll';

export interface Triage {
  verdict: Verdict;
  reasons: Reason[];
}

/** Cortes em platina sobre a mediana sem reroll. Ponto de partida, a calibrar com uso. */
export const PRICE_CUTS = { keep: 50, transmute: 20 };

/**
 * A fonte não publica quantas trocas houve. Desvio zero (todas ao mesmo preço) ou
 * popularidade mínima indicam amostra pequena demais para sustentar "guardar" ou "transmutar".
 */
export function isThinData(price: PriceStats): boolean {
  return price.stddev === 0 || price.pop <= 1;
}

/** Sem `tier`, avalia só a arma (Riven ainda sem os atributos digitados). */
export function triage(weapon: RivenWeapon, tier?: Tier): Triage {
  const price = weapon.unrolled;
  const roll: Reason[] = tier === undefined ? [] : isGoodRoll(tier) ? ['good-roll'] : ['weak-roll'];
  if (weapon.incarnon) {
    // A arma justifica o Kuva: roll fraco pede reroll, nunca transmutação. Se já vende caro como está, guardar.
    const sellsAsIs = price !== null && price.median >= PRICE_CUTS.keep && !isThinData(price);
    if (tier === undefined || isGoodRoll(tier)) return { verdict: 'keep', reasons: ['incarnon', ...roll] };
    return sellsAsIs ? { verdict: 'keep', reasons: ['high-price', ...roll] } : { verdict: 'reroll', reasons: ['incarnon', ...roll] };
  }

  // Transmutar é irreversível: sem preço, nunca recomendar.
  if (!price) return { verdict: 'check-market', reasons: ['no-data', ...roll] };

  if (price.median >= PRICE_CUTS.keep) {
    return isThinData(price)
      ? { verdict: 'check-market', reasons: ['high-price', 'thin-data', ...roll] }
      : { verdict: 'keep', reasons: ['high-price'] };
  }
  if (price.median >= PRICE_CUTS.transmute) {
    if (tier === undefined) return { verdict: 'god-roll-only', reasons: ['mid-price'] };
    return isGoodRoll(tier) ? { verdict: 'keep', reasons: roll } : { verdict: 'reroll', reasons: roll };
  }
  // Transmutar não tem volta: preço baixo vindo de poucas trocas não basta.
  if (isThinData(price)) return { verdict: 'check-market', reasons: ['low-price', 'thin-data', ...roll] };
  // Arma barata com roll bom ainda pode achar comprador; o fraco vai para a transmutação.
  return tier !== undefined && isGoodRoll(tier)
    ? { verdict: 'check-market', reasons: ['low-price', ...roll] }
    : { verdict: 'transmute', reasons: ['low-price'] };
}

const isGoodRoll = (tier: Tier) => tier === 'S' || tier === 'A';
