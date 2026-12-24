import { ATTRIBUTE_NAMES, attributeName } from '../data/attributeNames.ts';
import { ATTRIBUTES } from '../data/attributes.ts';
import type { RivenWeapon } from '../types/index.ts';
import { canAdd, type DraftEntry } from './draft.ts';
import { checkAttribute, MAX_RANK, MULTIPLIERS, type RollConfig } from './roll.ts';
import { attributesFor, normalize } from './search.ts';

/**
 * Lê um Riven de texto corrido: comando de bot, anúncio de chat ou saída de OCR.
 * Não sabe de onde o texto veio; quem extrai de imagem só precisa entregar a string.
 */
export interface ParsedRiven {
  weapon: RivenWeapon | null;
  /** O texto não trazia arma conhecida e valeu a que já estava aberta. */
  weaponAssumed: boolean;
  draft: DraftEntry[];
  /** Rótulos que davam margem a mais de um atributo, e o que foi escolhido. */
  guesses: { label: string; slug: string }[];
  /** Trechos com número que não viraram atributo. */
  unread: string[];
}

interface NumberToken {
  raw: string;
  value: number;
  start: number;
  end: number;
}

const compact = (text: string) => normalize(text).replace(/[^a-z0-9]/g, '');

function clean(text: string): string {
  return text
    .replace(/[−–—]/g, '-')
    // O jogo escreve "(x2 for Bows)" ao lado do nome.
    .replace(/\([^)]*\)/g, ' ')
    // Requisito de maestria e contagem de rerolls não são atributos.
    .replace(/\b(MR|mastery rank|rerolls?|rolls?|rank|maestria)\s*:?\s*\d+/gi, ' ')
    .replace(/^(\s*)([+-])\s+(?=\d)/gm, '$1$2')
    .replace(/(\d),(\d)/g, '$1.$2');
}

function findNumbers(text: string): NumberToken[] {
  // A unidade "m" ou "s" só conta se não for o começo do nome ("104.5Multi").
  const pattern = /([+-]?)x?(\d+(?:\.\d+)?)(?:\s*%|[msx](?![a-z]))?/gi;
  return [...text.matchAll(pattern)].map((m) => {
    const raw = `${m[1] === '-' ? '-' : ''}${m[2]}`;
    return { raw, value: Number(raw), start: m.index, end: m.index + m[0].length };
  });
}

function editDistance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length]!;
}

/** Um erro a cada 5 letras é tolerável; nome curto precisa vir certo. */
const isTypo = (a: string, b: string) => a.length >= 5 && editDistance(a, b) <= Math.floor(b.length / 5);

/** Acha a arma no texto e devolve também o que sobra depois dela. */
function findWeapon(header: string, weapons: RivenWeapon[], exactOnly = false): { weapon: RivenWeapon | null; rest: string } {
  const words = [...header.matchAll(/[\p{L}\p{N}&]+/gu)].map((m) => ({ text: compact(m[0]), end: m.index + m[0].length }));
  const byName = new Map(weapons.map((w) => [compact(w.name), w]));
  let typo: { weapon: RivenWeapon; rest: string } | null = null;
  // Do trecho mais longo para o mais curto: "Dual Toxocyst" antes de "Dual".
  for (let size = Math.min(4, words.length); size > 0; size--) {
    for (let i = 0; i + size <= words.length; i++) {
      const name = words.slice(i, i + size).map((w) => w.text).join('');
      const rest = header.slice(words[i + size - 1]!.end);
      const exact = byName.get(name);
      if (exact) return { weapon: exact, rest };
      const near: [string, RivenWeapon] | undefined = typo || exactOnly ? undefined : [...byName].find(([key]) => isTypo(name, key));
      if (near) typo = { weapon: near[1], rest };
    }
  }
  return typo ?? { weapon: null, rest: header };
}

/**
 * "statusd" casa com ["status", "duration"]: um começo de cada palavra, na ordem.
 * Com `skip`, pode pular palavras: "heavyeff" casa com ["heavy", "attack", "efficiency"].
 */
function abbreviates(label: string, words: string[], skip = false): boolean {
  if (!label) return true;
  const [word, ...others] = words;
  if (!word) return false;
  for (let n = Math.min(label.length, word.length); n > 0; n--) {
    if (label.slice(0, n) === word.slice(0, n) && abbreviates(label.slice(n), others, skip)) return true;
  }
  return skip && abbreviates(label, others, skip);
}

/** Quanto menor, mais seguro. Null quando não tem relação. */
function matchLevel(label: string, slug: string, weapon: RivenWeapon): number | null {
  const names = [attributeName(slug, 'en', weapon.weaponClass), attributeName(slug, 'pt', weapon.weaponClass)];
  const aliases = (ATTRIBUTE_NAMES[slug]?.aliases ?? '').split(' ').filter(Boolean).map(compact);
  if (aliases.includes(label) || names.some((n) => compact(n) === label)) return 0;
  // "ViralDamage", "Dano Tóxico": elemento com a palavra dano junto.
  const withoutDamage = label.replace(/^(danode|dano)|(damage|dmg)$/g, '');
  if (withoutDamage && withoutDamage !== label && names.some((n) => compact(n) === withoutDamage)) return 0;
  const words = names.map((n) => normalize(n).split(/[^a-z0-9]+/).filter(Boolean));
  if (words.some((w) => abbreviates(label, w))) return 1;
  if (label.length >= 4 && (names.some((n) => compact(n).includes(label)) || words.some((w) => abbreviates(label, w, true)))) return 2;
  // Sobra de OCR grudada no fim do nome.
  if (names.some((n) => compact(n).length >= 4 && label.startsWith(compact(n)))) return 3;
  if (names.some((n) => isTypo(label, compact(n)))) return 4;
  return null;
}

function fitsSomeRoll(slug: string, value: number, weapon: RivenWeapon): boolean {
  return (Object.keys(MULTIPLIERS) as RollConfig[]).some((config) =>
    [MAX_RANK, 0].some((rank) =>
      [true, false].some((positive) => {
        try {
          return checkAttribute({ slug, value, positive }, weapon.weaponClass, config, rank).inRange;
        } catch {
          return false;
        }
      }),
    ),
  );
}

/** Abreviações que não são o começo da palavra, então a busca por prefixo não pega. */
const SHORTHANDS: [RegExp, string][] = [
  [/dmg/g, 'damage'],
  [/spd/g, 'speed'],
  [/atk/g, 'attack'],
  [/vs/g, 'to'],
  [/weakpt|wkpt/g, 'weakpoint'],
  [/^slidecrit(chance)?$/, 'slide'],
];

function readLabel(text: string, value: number, weapon: RivenWeapon): { slugs: string[]; ambiguous: boolean } | null {
  const label = SHORTHANDS.reduce((l, [from, to]) => l.replace(from, to), compact(text));
  if (!label) return null;
  const matches = attributesFor(weapon)
    .map((slug) => ({ slug, level: matchLevel(label, slug, weapon) }))
    .filter((m): m is { slug: string; level: number } => m.level !== null);
  if (!matches.length) return null;
  const best = Math.min(...matches.map((m) => m.level));
  let slugs = matches.filter((m) => m.level === best).map((m) => m.slug);
  if (best === 3) {
    const longest = Math.max(...slugs.map((s) => compact(attributeName(s, 'en', weapon.weaponClass)).length));
    slugs = slugs.filter((s) => compact(attributeName(s, 'en', weapon.weaponClass)).length === longest);
  }
  // O valor desempata: "StatusD -94.3" não pode ser Dano de Status, que nunca é negativo.
  const possible = slugs.filter((slug) => fitsSomeRoll(slug, value, weapon));
  const pool = possible.length ? possible : slugs;
  return { slugs: pool, ambiguous: pool.length > 1 || best === 4 };
}

export function parseRivenText(input: string, weapons: RivenWeapon[], current: RivenWeapon | null = null): ParsedRiven {
  let text = clean(input);
  let numbers = findNumbers(text);
  const header = numbers.length ? text.slice(0, numbers[0]!.start) : text;
  let found = findWeapon(header, weapons);
  if (!found.weapon) {
    // Na carta, o dreno do mod ("18") aparece antes do nome da arma.
    const later = findWeapon(text, weapons, true);
    if (later.weapon) {
      text = later.rest;
      numbers = findNumbers(text);
      found = { weapon: later.weapon, rest: numbers.length ? text.slice(0, numbers[0]!.start) : text };
    }
  }
  const weapon = found.weapon ?? current;
  const empty: ParsedRiven = { weapon, weaponAssumed: !found.weapon && weapon !== null, draft: [], guesses: [], unread: [] };
  if (!weapon) return empty;

  const between = (i: number) => text.slice(numbers[i]!.end, numbers[i + 1]?.start ?? text.length);
  const read = (labels: string[]) => {
    const result: ParsedRiven = { ...empty, draft: [], guesses: [], unread: [] };
    const items = numbers.flatMap((n, i) => {
      const label = labels[i]!.trim().replace(/^[\s:,;|/+-]+|[\s:,;|/+-]+$/g, '');
      return label ? [{ n, label, match: readLabel(label, n.value, weapon), slug: null as string | null }] : [];
    });
    // Os rótulos certos entram antes: "StatusD" só pode ser Dano de Status se nenhum outro for de splicing.
    const chosen: DraftEntry[] = [];
    for (const item of [...items].sort((a, b) => (a.match?.slugs.length ?? 0) - (b.match?.slugs.length ?? 0))) {
      item.slug = item.match?.slugs.find((slug) => canAdd(chosen, slug)) ?? null;
      if (item.slug) chosen.push({ slug: item.slug, raw: item.n.raw });
    }
    for (const { n, label, match, slug } of items) {
      if (!slug) { result.unread.push(`${n.raw} ${label}`); continue; }
      result.draft.push({ slug, raw: n.raw });
      if (match!.ambiguous) result.guesses.push({ label, slug });
    }
    return result;
  };

  // "144.7 Multi" (jogo, bots) ou "Multi 144.7" (chat): vale a leitura que reconhece mais.
  const valueFirst = read(numbers.map((_, i) => between(i)));
  const labelFirst = read(numbers.map((_, i) => (i === 0 ? found.rest : between(i - 1))));
  return labelFirst.draft.length > valueFirst.draft.length ? labelFirst : valueFirst;
}
