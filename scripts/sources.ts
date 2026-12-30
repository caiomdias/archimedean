import { VEILED_TYPES, type VeiledType, type WeaponClass } from '../src/features/rivens/types/index.ts';

const WFCD = 'https://raw.githubusercontent.com/WFCD/warframe-items/master/data/json';
export const WEEKLY_URL = 'https://www-static.warframe.com/repos/weeklyRivensPC.json';
export const WEAPONS_URL = 'https://api.warframe.market/v2/riven/weapons';
export const AUCTIONS_URL = 'https://api.warframe.market/v1/auctions/search?type=riven&sort_by=price_asc&weapon_url_name=';
export const WFCD_WEAPON_URLS = ['Primary', 'Secondary', 'Melee', 'Arch-Gun', 'SentinelWeapons'].map((f) => `${WFCD}/${f}.json`);
export const WFCD_MISC_URL = `${WFCD}/Misc.json`;

export async function get(url: string): Promise<Response> {
  // O warframe.market recusa cliente sem identificação.
  const res = await fetch(url, { headers: { 'User-Agent': 'archimedean/0.1' }, signal: AbortSignal.timeout(45_000) });
  if (!res.ok) throw new Error(`${url} respondeu ${res.status}`);
  return res;
}

export interface WeeklyRow {
  itemType: string;
  compatibility: string | null;
  rerolled: boolean;
  avg: number;
  stddev: number;
  min: number;
  max: number;
  pop: number;
  median: number;
}

/** O arquivo da DE usa sintaxe de objeto JS: chaves sem aspas e strings com aspas simples. */
export function parseWeekly(text: string): WeeklyRow[] {
  const json = text.replace(/^(\s*)(\w+):/gm, '$1"$2":').replace(/: '(.*)'(,?)$/gm, (_, s: string, comma: string) => `: ${JSON.stringify(s)}${comma}`);
  return JSON.parse(json) as WeeklyRow[];
}

/** "Rifle Riven Mod" vira "rifle". Null em tipo que o app não conhece. */
export function veiledType(itemType: string): VeiledType | null {
  const type = itemType.replace(' Riven Mod', '').toLowerCase();
  return VEILED_TYPES.find((t) => t === type) ?? null;
}

const DE_CLASS: Record<string, WeaponClass> = {
  'Rifle Riven Mod': 'rifle',
  'Shotgun Riven Mod': 'shotgun',
  'Pistol Riven Mod': 'pistol',
  'Kitgun Riven Mod': 'pistol',
  'Archgun Riven Mod': 'archgun',
  'Melee Riven Mod': 'melee',
  'Zaw Riven Mod': 'melee',
};

/**
 * A classe da DE vence. O warframe.market marca arch-guns como "rifle" e
 * secundárias de dispersão como "shotgun", o que daria valores base errados.
 */
export function resolveClass(itemType: string | undefined, group: string, rivenType: string): WeaponClass {
  const official = itemType ? DE_CLASS[itemType] : undefined;
  if (official) return official;
  if (group === 'archgun') return 'archgun';
  if (group === 'secondary' || group === 'kitgun') return 'pistol';
  if (group === 'melee' || group === 'zaw') return 'melee';
  if (rivenType === 'rifle' || rivenType === 'shotgun' || rivenType === 'pistol' || rivenType === 'melee') return rivenType;
  throw new Error(`Classe não mapeada: ${group}/${rivenType}`);
}
