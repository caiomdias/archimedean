import { normalize } from './search.ts';

const TERMS = ['velado', 'veiled', 'riven velado', 'veiled riven'];
const MIN_PREFIX = 3;

/** 'exact' quando o texto só pode ser um velado; 'prefix' enquanto ainda pode ser o nome de uma arma, como "vel". */
export function matchVeiled(text: string): 'exact' | 'prefix' | null {
  const q = normalize(text);
  // "Rifle Riven Mod" é o nome do velado no jogo.
  if (/\b(velad[oa]s?|veiled)\b/.test(q) || /\briven mod$/.test(q)) return 'exact';
  return q.length >= MIN_PREFIX && TERMS.some((term) => term.startsWith(q)) ? 'prefix' : null;
}
