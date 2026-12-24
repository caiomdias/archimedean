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
  /** Veio sem sinal, e só como negativo os valores cabem. */
  inferredNegative: boolean;
}

/** O sinal como a carta mostra. No Recuo, o lado bom é o menos. */
export function shownSign({ slug, positive }: Pick<EvaluatedEntry, 'slug' | 'positive'>): '+' | '-' {
  return positive !== (slug === 'recoil') ? '+' : '-';
}

/** Dano contra facção aparece como x1.45 ou x0.55: o próprio número já diz o lado. */
export function isSignLocked(slug: string, weaponClass: WeaponClass): boolean {
  return signOf(slug, weaponClass) !== 'both' || ATTRIBUTES[slug]!.unit === 'faction';
}

const SIGN = /^\s*([+\-−–])\s*/;
const explicitSign = (raw: string) => {
  const sign = SIGN.exec(raw)?.[1];
  return sign === undefined ? null : sign === '+' ? '+' : '-';
};

/** O valor sem o sinal, que aparece ao lado do campo. Sinal proibido continua visível, para a mensagem de erro fazer sentido. */
export function withoutSign({ raw, issue }: Pick<EvaluatedEntry, 'raw' | 'issue'>): string {
  return issue === 'cannot-be-negative' ? raw : raw.replace(SIGN, '');
}

export function toggleSign(entry: Pick<EvaluatedEntry, 'slug' | 'raw' | 'positive'>): string {
  return `${shownSign(entry) === '+' ? '-' : '+'}${entry.raw.replace(SIGN, '')}`;
}

/** Junta ao que foi digitado o sinal já escolhido. Digitar + ou - troca o sinal. */
export function typeValue(entry: Pick<EvaluatedEntry, 'slug' | 'raw' | 'value' | 'positive'>, text: string, weaponClass: WeaponClass): string {
  // Apagar tudo apaga também o sinal.
  if (!text || isSignLocked(entry.slug, weaponClass) || SIGN.test(text)) return text;
  // O cursor costuma estar no fim do número: "94.3-" também troca o sinal.
  const atEnd = /^(.*?)\s*([+\-−–])\s*$/.exec(text);
  if (atEnd) return `${atEnd[2]}${atEnd[1]}`;
  // Recuo vazio já mostra o menos: o número digitado precisa ficar com ele.
  const sign = explicitSign(entry.raw) ?? (entry.slug === 'recoil' && entry.value === null ? shownSign(entry) : '');
  return `${sign}${text}`;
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

/** Existe algum formato e rank em que todos os valores cabem? */
function plausible(entries: Reading[], weaponClass: WeaponClass): boolean {
  const config = rollConfig(entries);
  return [config, ...GROWS_TO[config]].some((c) => RANKS.some((r) => fits(entries, weaponClass, c, r)))
    || MIDDLE_RANKS.some((r) => fits(entries, weaponClass, config, r));
}

interface Reading extends DraftEntry {
  value: number | null;
  positive: boolean;
  issue: EntryIssue | null;
  inferredNegative: boolean;
}

function canBeUnsignedNegative(slug: string, weaponClass: WeaponClass): boolean {
  return signOf(slug, weaponClass) === 'both' && ATTRIBUTES[slug]!.unit !== 'faction' && slug !== 'recoil';
}

function readEntries(draft: DraftEntry[], weaponClass: WeaponClass): Reading[] {
  const entries = draft.map(({ slug, raw }): Reading => {
    const inferredNegative = false;
    const value = parseValue(raw);
    const attr = ATTRIBUTES[slug]!;
    const sign = signOf(slug, weaponClass);
    if (value === null) {
      const chosen = isSignLocked(slug, weaponClass) ? null : explicitSign(raw);
      const positive = chosen ? readSign(slug, chosen === '+' ? 1 : -1, weaponClass) : sign !== 'negative';
      return { slug, raw, value, positive, inferredNegative, issue: raw.replace(SIGN, '').trim() ? 'invalid-number' : null };
    }
    const wrongSign = sign === 'positive' && (attr.unit === 'faction' ? value < 1 : value < 0);
    // Atributo que só existe negativo pode vir sem o sinal.
    const fixed = sign === 'negative' ? -Math.abs(value) : value;
    return { slug, raw, value: fixed, positive: readSign(slug, value, weaponClass), inferredNegative, issue: wrongSign ? 'cannot-be-negative' : null };
  });

  const flip = (index: number, inferredNegative = false) =>
    entries.map((e, i) => (i === index ? { ...e, positive: false, value: e.value === null ? null : -e.value, inferredNegative } : e));
  // Quem escolheu o + não quer que o app troque.
  const options = entries.map((_, i) => i).reverse().filter((i) => canBeUnsignedNegative(entries[i]!.slug, weaponClass) && explicitSign(entries[i]!.raw) === null);

  // Riven tem no máximo 3 positivos: o quarto, digitado sem sinal, é o negativo.
  // Vale o que faz os quatro valores caberem; sem isso, o último, que é onde a carta mostra o negativo.
  if (entries.length === MAX_ATTRIBUTES && entries.every((e) => e.positive)) {
    const match = options.find((i) => entries[i]!.value !== null && [...RANKS, ...MIDDLE_RANKS].some((r) => fits(flip(i), weaponClass, FULL, r)));
    const chosen = match ?? options.find((i) => i === MAX_ATTRIBUTES - 1);
    if (chosen !== undefined) return flip(chosen, chosen === match);
  }
  // Com três, pode ser 3+ ou 2+1-: só vira negativo se for a única leitura em que os valores cabem.
  if (entries.length === 3 && entries.every((e) => e.positive && e.value !== null && !e.issue) && !plausible(entries, weaponClass)) {
    const matches = options.filter((i) => plausible(flip(i), weaponClass));
    if (matches.length === 1) return flip(matches[0]!, true);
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
