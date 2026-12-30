import { ATTRIBUTES } from '../data/attributes.ts';
import type { RivenWeapon } from '../types/index.ts';
import { canAdd, parseValue, type DraftEntry } from './draft.ts';

/** O Riven fica depois do #, que o navegador não envia ao servidor: `#riven=akarius&multishot=144.7`. */
export function rivenHash(weapon: Pick<RivenWeapon, 'slug'>, draft: DraftEntry[]): string {
  return `#${new URLSearchParams([['riven', weapon.slug], ...draft.map(({ slug, raw }) => [slug, raw.trim()])])}`;
}

/** Link pode vir cortado ou editado: o que não serve para este Riven é ignorado. */
export function readRivenHash(hash: string, weapons: RivenWeapon[]): { weapon: RivenWeapon; draft: DraftEntry[] } | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const weapon = weapons.find((w) => w.slug === params.get('riven'));
  if (!weapon) return null;
  const draft: DraftEntry[] = [];
  for (const [slug, raw] of params) {
    if (!Object.hasOwn(ATTRIBUTES, slug) || ATTRIBUTES[slug]!.base[weapon.weaponClass] === undefined || !canAdd(draft, slug)) continue;
    draft.push({ slug, raw: parseValue(raw) === null ? '' : raw });
  }
  return { weapon, draft };
}
