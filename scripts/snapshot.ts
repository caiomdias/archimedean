import { writeFile } from 'node:fs/promises';
import type { PhysicalShare, PriceStats, RivenSnapshot, RivenWeapon, VeiledPrice } from '../src/features/rivens/types/index.ts';
import { get, parseWeekly, resolveClass, veiledType, WEAPONS_URL, WEEKLY_URL, WFCD_MISC_URL, WFCD_WEAPON_URLS, type WeeklyRow } from './sources.ts';

interface MarketWeapon { slug: string; group: string; rivenType: string; i18n: { en: { name: string } } }
interface WfcdAttack { name?: string; crit_chance?: number; status_chance?: number; damage?: Record<string, number> }
interface WfcdItem { name: string; tags?: string[]; criticalChance?: number; procChance?: number; attacks?: WfcdAttack[] }

const OUT = new URL('../src/features/rivens/data/snapshot.json', import.meta.url);
const VARIANTS = /^(mk1-|kuva |tenet |coda |prisma |mara |dex |rakta |sancti |secura |synoid |telos |vaykor |carmine )|( prime| vandal| wraith)$/g;
const family = (name: string) => name.toLowerCase().replace(VARIANTS, '');

const [weeklyRes, market, misc, ...wfcd] = await Promise.all([
  get(WEEKLY_URL),
  get(WEAPONS_URL).then((r) => r.json() as Promise<{ data: MarketWeapon[] }>),
  get(WFCD_MISC_URL).then((r) => r.json() as Promise<WfcdItem[]>),
  ...WFCD_WEAPON_URLS.map((u) => get(u).then((r) => r.json() as Promise<WfcdItem[]>)),
]);
const weekly = parseWeekly(await weeklyRes.text());

const prices = new Map<string, WeeklyRow[]>();
for (const row of weekly) {
  if (!row.compatibility) continue;
  const key = row.compatibility.toLowerCase();
  prices.set(key, [...(prices.get(key) ?? []), row]);
}

const stats = new Map<string, WfcdItem[]>();
for (const item of wfcd.flat()) {
  // O nome exato também entra: "Dex Dakra" e afins têm Riven próprio.
  for (const key of new Set([family(item.name), item.name.toLowerCase()])) stats.set(key, [...(stats.get(key) ?? []), item]);
}

const genesis = new Set(misc.filter((i) => i.name.endsWith(' Incarnon Genesis')).map((i) => i.name.replace(' Incarnon Genesis', '').toLowerCase()));

const hasNativeIncarnon = (i: WfcdItem) => i.tags?.includes('Incarnon') ?? false;

/** A forma Incarnon tem crítico e status próprios. Nos ataques, a fonte usa 0 a 100; no item, 0 a 1. */
const incarnonChances = (i: WfcdItem, stat: 'crit_chance' | 'status_chance') =>
  (i.attacks ?? []).filter((a) => a.name?.includes('Incarnon Form')).map((a) => (a[stat] === undefined ? undefined : a[stat] / 100));

/** Montadas em peças: os atributos mudam com a montagem. A fonte traz crítico e status zerados nas Zaws e só parte do dano. */
const MODULAR = new Set(['zaw', 'kitgun']);

/** Por ataque, não pelo total da arma: a Dread só chega a 25% de Colisivo na forma Incarnon. */
function physicalShare(items: WfcdItem[]): PhysicalShare | null {
  const attacks = items.flatMap((i) => i.attacks ?? []).flatMap(({ damage }) => {
    const total = Object.values(damage ?? {}).reduce((sum, v) => sum + v, 0);
    return damage && total > 0 ? [{ damage, total }] : [];
  });
  if (!attacks.length) return null;
  const top = (type: keyof PhysicalShare) => Number(Math.max(...attacks.map((a) => (a.damage[type] ?? 0) / a.total)).toFixed(3));
  return { impact: top('impact'), puncture: top('puncture'), slash: top('slash') };
}

const toPrice = (row: WeeklyRow | undefined): PriceStats | null =>
  row ? { median: row.median, min: row.min, max: row.max, stddev: row.stddev, pop: row.pop } : null;
const highest = (values: (number | undefined)[]) => {
  const known = values.filter((v) => v !== undefined);
  return known.length ? Number(Math.max(...known).toFixed(3)) : null;
};

const weapons = market.data
  .map((w): RivenWeapon => {
    const name = w.i18n.en.name;
    const key = name.toLowerCase();
    const rows = prices.get(key) ?? [];
    const items = stats.get(key) ?? [];
    const modular = MODULAR.has(w.group);
    return {
      slug: w.slug,
      name,
      weaponClass: resolveClass(rows[0]?.itemType, w.group, w.rivenType),
      incarnon: genesis.has(key) || items.some(hasNativeIncarnon),
      critChance: modular ? null : highest(items.flatMap((i) => [i.criticalChance, ...incarnonChances(i, 'crit_chance')])),
      statusChance: modular ? null : highest(items.flatMap((i) => [i.procChance, ...incarnonChances(i, 'status_chance')])),
      physical: modular ? null : physicalShare(items),
      unrolled: toPrice(rows.find((r) => !r.rerolled)),
      rerolled: toPrice(rows.find((r) => r.rerolled)),
    };
  })
  .sort((a, b) => a.slug.localeCompare(b.slug));

// Sem arma na linha, o Riven ainda está velado.
const veiledRows = weekly.filter((row) => !row.compatibility);
const veiled = veiledRows
  .flatMap((row): VeiledPrice[] => {
    const type = veiledType(row.itemType);
    const price = toPrice(row);
    return type && price ? [{ type, price }] : [];
  })
  .sort((a, b) => b.price.median - a.price.median);
const unknownVeiled = veiledRows.filter((row) => !veiledType(row.itemType)).map((row) => row.itemType);

const known = new Set(weapons.map((w) => w.name.toLowerCase()));
const orphanPrices = [...prices.keys()].filter((k) => !known.has(k));
const orphanGenesis = [...genesis].filter((k) => !known.has(k));
if (weapons.length < 300 || prices.size < 200) throw new Error(`Snapshot suspeito: ${weapons.length} armas, ${prices.size} com preço`);

const modified = weeklyRes.headers.get('last-modified');
const snapshot: RivenSnapshot = {
  generatedAt: new Date().toISOString(),
  pricesAt: modified ? new Date(modified).toISOString() : null,
  platform: 'pc',
  weapons,
  veiled,
};
await writeFile(OUT, `${JSON.stringify(snapshot, null, 1)}\n`);

console.log(`${weapons.length} armas, ${weapons.filter((w) => w.unrolled).length} com preço sem reroll, ${weapons.filter((w) => w.incarnon).length} Incarnon`);
console.log('Sem atributos da arma:', weapons.filter((w) => w.critChance === null).map((w) => w.name).join(', ') || 'nenhuma');
console.log('Sem dano físico conhecido:', weapons.filter((w) => !w.physical).map((w) => w.name).join(', ') || 'nenhuma');
console.log('Velados:', veiled.map((v) => `${v.type} ${v.price.median}p`).join(', ') || 'nenhum');
if (unknownVeiled.length) console.warn('Velado de tipo desconhecido:', unknownVeiled.join(', '));
if (orphanPrices.length) console.warn('Preço sem arma:', orphanPrices.join(', '));
if (orphanGenesis.length) console.warn('Genesis sem arma:', orphanGenesis.join(', '));
