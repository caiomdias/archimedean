import { ATTRIBUTES, signOf } from '../data/attributes.ts';
import type { RivenAttribute, RivenWeapon, WeaponClass } from '../types/index.ts';
import { attributeRange, checkAttribute, MAX_RANK, MULTIPLIERS, rollConfig, type AttributeRange, type RollConfig } from './roll.ts';
import { scoreRoll, type RollScore } from './score.ts';
import { attributesFor, isUnlikely } from './search.ts';

export const MAX_ATTRIBUTES = 4;
const MAX_POSITIVES = 3;

/** Uma linha do formulário: o atributo escolhido e o texto como foi digitado. */
export interface DraftEntry {
  slug: string;
  raw: string;
}

export type EntryIssue = 'invalid-number' | 'cannot-be-negative' | 'out-of-range';

export interface EvaluatedEntry extends DraftEntry {
  positive: boolean;
  value: number | null;
  range: AttributeRange | null;
  quality: number | null;
  issue: EntryIssue | null;
  /** A arma tem pouco desse dano físico para receber o atributo. */
  unlikely: boolean;
}

export interface Missing {
  positives: number;
  negatives: number;
  /** Pior e melhor nota possíveis. Só com um atributo faltando e o resto válido. */
  scores: { worst: RollScore; best: RollScore } | null;
}

export interface EvaluatedDraft {
  entries: EvaluatedEntry[];
  config: RollConfig | null;
  /** Os valores só cabem num Riven com mais atributos do que os já escolhidos: ainda não digitados ou ocultos (???). */
  missing: Missing | null;
  rank: number;
  /** Outro rank em que os mesmos valores também cabem. Só entre 1 e 7. */
  otherRanks: number[];
  /** Só existe com tudo preenchido e dentro do range: erro de digitação não gera nota. */
  score: RollScore | null;
  tooManyNegatives: boolean;
  /** Quatro positivos não existem. `suspect` é o que não cabe junto dos outros três. */
  tooManyPositives: { suspect: Suspect | null } | null;
}

export interface Suspect {
  slug: string;
  raw: string;
  /** Atributos cujo lado negativo aceita esse valor. */
  couldBe: string[];
}

/** Aceita "169,9", "+169.9%", "x1.5" e o sinal de menos tipográfico. */
export function parseValue(raw: string): number | null {
  const text = raw.trim().replace(/[−–]/g, '-').replace(',', '.').replace(/^x/i, '').replace(/(%|m|s)$/i, '').trim();
  return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(text) ? Number(text) : null;
}

function readSign(slug: string, value: number, weaponClass: WeaponClass): boolean {
  const attr = ATTRIBUTES[slug]!;
  const sign = signOf(slug, weaponClass);
  if (sign !== 'both') return sign === 'positive';
  if (attr.unit === 'faction') return value >= 1;
  // Recuo invertido: menos recuo é o lado bom.
  return slug === 'recoil' ? value <= 0 : value >= 0;
}

/** Riven à venda ou em uso costuma estar no 8 ou no 0. */
const RANKS = [MAX_RANK, 0];
const MIDDLE_RANKS = [7, 6, 5, 4, 3, 2, 1];
const FULL: RollConfig = '3+1-';

function fits(entries: { slug: string; value: number | null; positive: boolean }[], weaponClass: WeaponClass, config: RollConfig, rank: number) {
  return entries.every((e) => e.value === null || checkAttribute({ slug: e.slug, value: e.value, positive: e.positive }, weaponClass, config, rank).inRange);
}

function canBeUnsignedNegative(slug: string, weaponClass: WeaponClass): boolean {
  return signOf(slug, weaponClass) === 'both' && ATTRIBUTES[slug]!.unit !== 'faction' && slug !== 'recoil';
}

function readEntries(draft: DraftEntry[], weaponClass: WeaponClass) {
  const entries = draft.map(({ slug, raw }) => {
    const value = parseValue(raw);
    const attr = ATTRIBUTES[slug]!;
    const sign = signOf(slug, weaponClass);
    if (value === null) {
      return { slug, raw, value, positive: sign !== 'negative', issue: raw.trim() ? ('invalid-number' as const) : null };
    }
    const wrongSign = sign === 'positive' && (attr.unit === 'faction' ? value < 1 : value < 0);
    // Atributo que só existe negativo pode vir sem o sinal.
    const fixed = sign === 'negative' ? -Math.abs(value) : value;
    return { slug, raw, value: fixed, positive: readSign(slug, value, weaponClass), issue: wrongSign ? ('cannot-be-negative' as const) : null };
  });

  // Riven tem no máximo 3 positivos: o quarto, digitado sem sinal, é o negativo.
  // Vale o que faz os quatro valores caberem; sem isso, o último, que é onde a carta mostra o negativo.
  if (entries.length === MAX_ATTRIBUTES && entries.every((e) => e.positive)) {
    const flip = (index: number) => entries.map((e, i) => (i === index ? { ...e, positive: false, value: e.value === null ? null : -e.value } : e));
    const options = [3, 2, 1, 0].filter((i) => canBeUnsignedNegative(entries[i]!.slug, weaponClass));
    const match = options.find((i) => entries[i]!.value !== null && [...RANKS, ...MIDDLE_RANKS].some((r) => fits(flip(i), weaponClass, FULL, r)));
    const chosen = match ?? options.find((i) => i === MAX_ATTRIBUTES - 1);
    if (chosen !== undefined) return flip(chosen);
  }
  return entries;
}

/** Configurações a que o Riven ainda pode chegar com mais atributos. */
const GROWS_TO: Record<RollConfig, RollConfig[]> = {
  '2+': ['2+1-', '3+1-', '3+'],
  '3+': ['3+1-'],
  '2+1-': ['3+1-'],
  '3+1-': [],
};

const POSITIVES: Record<RollConfig, number> = { '2+': 2, '2+1-': 2, '3+': 3, '3+1-': 3 };

/** Testa cada atributo que ainda cabe no Riven, no pior e no melhor valor. */
function possibleScores(known: RivenAttribute[], positive: boolean, config: RollConfig, rank: number, weapon: RivenWeapon): Missing['scores'] {
  const draft = known.map((a) => ({ slug: a.slug, raw: '' }));
  const scores = attributesFor(weapon)
    .filter((slug) => canAdd(draft, slug) && signOf(slug, weapon.weaponClass) !== (positive ? 'negative' : 'positive'))
    .flatMap((slug) => {
      const { worst, best } = attributeRange(slug, weapon.weaponClass, config, positive, rank);
      return [worst, best].map((value) => scoreRoll({ attributes: [...known, { slug, value, positive }], rank }, weapon));
    })
    .sort((a, b) => a.score - b.score);
  return scores.length ? { worst: scores[0]!, best: scores.at(-1)! } : null;
}

/** Com três valores certos e um que não cabe, o erro está nesse: aponta o que ele poderia ser. */
function findSuspect(entries: ReturnType<typeof readEntries>, weapon: RivenWeapon): Suspect | null {
  if (entries.some((e) => e.value === null || e.issue)) return null;
  for (const rank of RANKS) {
    const suspects = entries.filter((e) => fits(entries.filter((o) => o !== e), weapon.weaponClass, FULL, rank));
    if (suspects.length !== 1) continue;
    const { slug, raw, value } = suspects[0]!;
    const couldBe = attributesFor(weapon).filter((s) => canBeUnsignedNegative(s, weapon.weaponClass) && !isUnlikely(s, weapon) && !entries.some((e) => e.slug === s)
      && checkAttribute({ slug: s, value: -value!, positive: false }, weapon.weaponClass, FULL, rank).inRange);
    return { slug, raw, couldBe };
  }
  return null;
}

export function evaluateDraft(draft: DraftEntry[], weapon: RivenWeapon): EvaluatedDraft {
  const read = readEntries(draft, weapon.weaponClass);
  const negatives = read.filter((e) => !e.positive).length;
  const positives = read.length - negatives;
  const current = positives >= 2 && positives <= MAX_POSITIVES && negatives <= 1 ? rollConfig(read) : null;

  const filled = read.filter((e): e is typeof e & { value: number } => e.value !== null && e.issue === null);

  // O jogo mostra valores do rank atual; Riven recém-aberto está no 0.
  let config = current;
  let rank = MAX_RANK;
  let otherRanks: number[] = [];
  if (current) {
    const candidates = RANKS.flatMap((r) => [current, ...GROWS_TO[current]].map((c) => ({ c, r })));
    const match = filled.length > 0 && candidates.find(({ c, r }) => fits(filled, weapon.weaponClass, c, r));
    if (match) ({ c: config, r: rank } = match);
    // As faixas de ranks vizinhos se sobrepõem: só com tudo preenchido dá para confiar num rank intermediário.
    else if (filled.length === read.length) {
      const [first, ...rest] = MIDDLE_RANKS.filter((r) => fits(filled, weapon.weaponClass, current, r));
      if (first !== undefined) { rank = first; otherRanks = rest; }
    }
  }
  const incomplete = config !== current;

  const entries = read.map((entry): EvaluatedEntry => {
    const e = { ...entry, unlikely: isUnlikely(entry.slug, weapon) };
    if (!config || (!e.positive && MULTIPLIERS[config].negative === 0)) return { ...e, range: null, quality: null };
    const range = attributeRange(e.slug, weapon.weaponClass, config, e.positive, rank);
    if (e.value === null || e.issue) return { ...e, range, quality: null };
    const check = checkAttribute({ slug: e.slug, value: e.value, positive: e.positive }, weapon.weaponClass, config, rank);
    return { ...e, range, quality: check.inRange ? check.quality : null, issue: check.inRange ? null : 'out-of-range' };
  });

  const valid = config !== null && entries.every((e) => e.value !== null && e.issue === null);
  const complete = valid && !incomplete;
  const attributes: RivenAttribute[] = valid ? entries.map((e) => ({ slug: e.slug, value: e.value!, positive: e.positive })) : [];
  let missing: Missing | null = null;
  if (config && incomplete) {
    const gap = { positives: POSITIVES[config] - positives, negatives: (config.endsWith('1-') ? 1 : 0) - negatives };
    const single = gap.positives + gap.negatives === 1;
    missing = { ...gap, scores: valid && single ? possibleScores(attributes, gap.positives === 1, config, rank, weapon) : null };
  }
  return { entries, config, missing, rank, otherRanks, score: complete ? scoreRoll({ attributes, rank }, weapon) : null, tooManyNegatives: negatives > 1,
    tooManyPositives: positives > MAX_POSITIVES ? { suspect: findSuspect(read, weapon) } : null };
}

/** Um Riven aceita 4 atributos e só um de splicing. */
export function canAdd(draft: DraftEntry[], slug: string): boolean {
  if (draft.length >= MAX_ATTRIBUTES || draft.some((e) => e.slug === slug)) return false;
  return !(ATTRIBUTES[slug]?.spliced && draft.some((e) => ATTRIBUTES[e.slug]?.spliced));
}
