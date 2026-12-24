import { ATTRIBUTE_NAMES, attributeName } from '../data/attributeNames.ts';
import { ATTRIBUTES } from '../data/attributes.ts';
import type { RivenWeapon } from '../types/index.ts';
import { attributeWeight } from './score.ts';

export const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

/** Menor é melhor; null não casa. */
function rank(query: string, name: string): number | null {
  const n = normalize(name);
  if (n === query) return 0;
  if (n.startsWith(query)) return 1;
  if (n.split(/[\s-]+/).some((word) => word.startsWith(query))) return 2;
  return n.includes(query) ? 3 : null;
}

export function searchByName<T extends { name: string }>(items: T[], query: string, limit = 8): T[] {
  const q = normalize(query);
  if (!q) return [];
  return items
    .map((item) => ({ item, r: rank(q, item.name) }))
    .filter((x) => x.r !== null)
    .sort((a, b) => a.r! - b.r! || a.item.name.length - b.item.name.length)
    .slice(0, limit)
    .map((x) => x.item);
}

const PHYSICAL = { impact_damage: 'impact', puncture_damage: 'puncture', slash_damage: 'slash' } as const;
const MIN_PHYSICAL_SHARE = 0.25;

/** Arma com menos de 25% de um dano físico normalmente não recebe esse atributo. Há exceções, então só serve de aviso. */
export function isUnlikely(slug: string, weapon: RivenWeapon): boolean {
  const type = PHYSICAL[slug as keyof typeof PHYSICAL];
  return type !== undefined && weapon.physical != null && weapon.physical[type] < MIN_PHYSICAL_SHARE;
}

/** Atributos que a classe aceita, com os mais valiosos para a arma primeiro. */
export function attributesFor(weapon: RivenWeapon): string[] {
  return Object.keys(ATTRIBUTES)
    .filter((slug) => ATTRIBUTES[slug]!.base[weapon.weaponClass] !== undefined)
    .sort((a, b) => attributeWeight(b, weapon) - attributeWeight(a, weapon));
}

export function searchAttributes(slugs: string[], query: string, weapon: RivenWeapon): string[] {
  const q = normalize(query);
  if (!q) return slugs;
  return slugs
    .map((slug) => {
      const aliases = normalize(ATTRIBUTE_NAMES[slug]?.aliases ?? '');
      if (aliases.split(' ').includes(q)) return { slug, r: 0 };
      const ranks = [attributeName(slug, 'pt', weapon.weaponClass), attributeName(slug, 'en', weapon.weaponClass)]
        .map((name) => rank(q, name))
        .filter((r) => r !== null);
      if (aliases.includes(q)) ranks.push(3);
      return { slug, r: ranks.length ? Math.min(...ranks) : null };
    })
    .filter((x) => x.r !== null)
    .sort((a, b) => a.r! - b.r!)
    .map((x) => x.slug);
}
