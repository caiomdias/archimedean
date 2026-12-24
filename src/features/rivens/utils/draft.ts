import { ATTRIBUTES } from '../data/attributes.ts';
import type { RivenAttribute, RivenWeapon } from '../types/index.ts';
import { attributeRange, checkAttribute, MAX_RANK, MULTIPLIERS, rollConfig, type AttributeRange, type RollConfig } from './roll.ts';
import { scoreRoll, type RollScore } from './score.ts';
import { attributesFor } from './search.ts';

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
  /** Só existe com tudo preenchido e dentro do range: erro de digitação não gera nota. */
  score: RollScore | null;
  tooManyNegatives: boolean;
}

/** Aceita "169,9", "+169.9%", "x1.5" e o sinal de menos tipográfico. */
export function parseValue(raw: string): number | null {
  const text = raw.trim().replace(/[−–]/g, '-').replace(',', '.').replace(/^x/i, '').replace(/(%|m|s)$/i, '').trim();
  return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(text) ? Number(text) : null;
}

function readSign(slug: string, value: number): boolean {
  const attr = ATTRIBUTES[slug]!;
  if (attr.sign !== 'both') return attr.sign === 'positive';
  if (attr.unit === 'faction') return value >= 1;
  // Recuo invertido: menos recuo é o lado bom.
  return slug === 'recoil' ? value <= 0 : value >= 0;
}

function readEntries(draft: DraftEntry[]) {
  const entries = draft.map(({ slug, raw }) => {
    const value = parseValue(raw);
    const attr = ATTRIBUTES[slug]!;
    if (value === null) {
      return { slug, raw, value, positive: attr.sign !== 'negative', issue: raw.trim() ? ('invalid-number' as const) : null };
    }
    const wrongSign = attr.sign === 'positive' && (attr.unit === 'faction' ? value < 1 : value < 0);
    // Atributo que só existe negativo pode vir sem o sinal.
    const fixed = attr.sign === 'negative' ? -Math.abs(value) : value;
    return { slug, raw, value: fixed, positive: readSign(slug, value), issue: wrongSign ? ('cannot-be-negative' as const) : null };
  });

  // Riven tem no máximo 3 positivos: o quarto, digitado sem sinal, é o negativo.
  if (entries.length === MAX_ATTRIBUTES && entries.every((e) => e.positive)) {
    const last = entries[MAX_ATTRIBUTES - 1]!;
    const attr = ATTRIBUTES[last.slug]!;
    if (attr.sign === 'both' && attr.unit !== 'faction' && last.slug !== 'recoil') {
      last.positive = false;
      if (last.value !== null) last.value = -last.value;
    }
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
    .filter((slug) => canAdd(draft, slug) && ATTRIBUTES[slug]!.sign !== (positive ? 'negative' : 'positive'))
    .flatMap((slug) => {
      const { worst, best } = attributeRange(slug, weapon.weaponClass, config, positive, rank);
      return [worst, best].map((value) => scoreRoll({ attributes: [...known, { slug, value, positive }], rank }, weapon));
    })
    .sort((a, b) => a.score - b.score);
  return scores.length ? { worst: scores[0]!, best: scores.at(-1)! } : null;
}

export function evaluateDraft(draft: DraftEntry[], weapon: RivenWeapon): EvaluatedDraft {
  const read = readEntries(draft);
  const negatives = read.filter((e) => !e.positive).length;
  const positives = read.length - negatives;
  const current = positives >= 2 && positives <= MAX_POSITIVES && negatives <= 1 ? rollConfig(read) : null;

  const filled = read.filter((e): e is typeof e & { value: number } => e.value !== null && e.issue === null);
  const fits = (candidate: RollConfig, r: number) =>
    filled.length > 0 && filled.every((e) => checkAttribute(e, weapon.weaponClass, candidate, r).inRange);

  // O jogo mostra valores do rank atual; Riven recém-aberto está no 0.
  let config = current;
  let rank = MAX_RANK;
  if (current) {
    const candidates = [MAX_RANK, 0].flatMap((r) => [current, ...GROWS_TO[current]].map((c) => ({ c, r })));
    const match = candidates.find(({ c, r }) => fits(c, r));
    if (match) ({ c: config, r: rank } = match);
  }
  const incomplete = config !== current;

  const entries = read.map((e): EvaluatedEntry => {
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
  return { entries, config, missing, rank, score: complete ? scoreRoll({ attributes, rank }, weapon) : null, tooManyNegatives: negatives > 1 };
}

/** Um Riven aceita 4 atributos e só um de splicing. */
export function canAdd(draft: DraftEntry[], slug: string): boolean {
  if (draft.length >= MAX_ATTRIBUTES || draft.some((e) => e.slug === slug)) return false;
  return !(ATTRIBUTES[slug]?.spliced && draft.some((e) => ATTRIBUTES[e.slug]?.spliced));
}
