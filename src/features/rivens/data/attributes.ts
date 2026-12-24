import type { WeaponClass } from '../types/index.ts';

export type AttributeUnit = 'percent' | 'faction' | 'flat';
export type AttributeSign = 'both' | 'positive' | 'negative';

export interface AttributeDef {
  unit: AttributeUnit;
  sign: AttributeSign;
  /** Classe em que o sinal foge do geral. */
  signIn?: Partial<Record<WeaponClass, AttributeSign>>;
  spliced: boolean;
  /** Valor base no rank 8. Classe ausente não pode ter o atributo. */
  base: Partial<Record<WeaponClass, number>>;
}

type Row = [rifle: number | null, shotgun: number | null, pistol: number | null, archgun: number | null, melee: number | null];

function def(row: Row, opts: Partial<Omit<AttributeDef, 'base'>> = {}): AttributeDef {
  const classes: WeaponClass[] = ['rifle', 'shotgun', 'pistol', 'archgun', 'melee'];
  const base: AttributeDef['base'] = {};
  classes.forEach((c, i) => {
    const v = row[i];
    if (v != null) base[c] = v;
  });
  return { unit: 'percent', sign: 'both', spliced: false, ...opts, base };
}

const same = (v: number): Row => [v, v, v, v, v];
const gun = (v: number): Row => [v, v, v, v, null];
const melee = (v: number): Row => [null, null, null, null, v];
const POSITIVE = { sign: 'positive' } as const;
const SPLICED = { sign: 'positive', spliced: true } as const;
const FACTION = { unit: 'faction' } as const;

/**
 * Chaves: slugs do warframe.market.
 * Valores: https://wiki.warframe.com/w/Riven_Mods, seções Base Values e Spliced Traits.
 * Conferidos em 2026-12-24 com o ExportUpgrades_en.json oficial (value × 90, ou × 9000 em percentual).
 */
export const ATTRIBUTES: Record<string, AttributeDef> = {
  ammo_maximum: def([49.95, 90, 90, 99.9, null]),
  'base_damage_/_melee_damage': def([164.9997, 164.7, 219.6, 99.9, 164.7], { signIn: { melee: 'positive' } }),
  critical_chance: def([149.994, 90, 149.994, 99.9, 180]),
  critical_damage: def([119.997, 90, 90, 80.1, 90]),
  multishot: def([90, 119.7, 119.7, 60.3, null]),
  'fire_rate_/_attack_speed': def([60.03, 90, 74.7, 60.03, 54.9]),
  magazine_capacity: def([49.995, 49.995, 49.995, 60.3, null]),
  reload_speed: def([49.995, 49.995, 49.995, 99.9, null]),
  projectile_speed: def([90, 90, 90, null, null]),
  punch_through: def(gun(2.7), { unit: 'flat', ...POSITIVE }),
  recoil: def(gun(90)),
  zoom: def([59.994, 41.994, 80.1, 59.994, null]),
  status_chance: def([90, 90, 90, 60.3, 90]),
  status_duration: def(same(99.99)),
  impact_damage: def(same(180)),
  puncture_damage: def(same(180)),
  slash_damage: def(same(180)),
  cold_damage: def([90, 90, 90, 119.7, 90], POSITIVE),
  electric_damage: def([90, 90, 90, 119.7, 90], POSITIVE),
  heat_damage: def([90, 90, 90, 119.7, 90], POSITIVE),
  toxin_damage: def([90, 90, 90, 119.7, 90], POSITIVE),
  damage_vs_corpus: def(same(0.45), FACTION),
  damage_vs_grineer: def(same(0.45), FACTION),
  damage_vs_infested: def(same(0.45), FACTION),

  // "channeling" é o nome antigo que a API mantém para Initial Combo e Heavy Attack Efficiency.
  channeling_damage: def(melee(24.5016), { unit: 'flat', ...POSITIVE }),
  channeling_efficiency: def(melee(73.44)),
  chance_to_gain_extra_combo_count: def(melee(58.77), POSITIVE),
  chance_to_gain_combo_count: def(melee(104.85), { sign: 'negative' }),
  combo_duration: def(melee(8.1), { unit: 'flat' }),
  critical_chance_on_slide_attack: def(melee(120.006)),
  finisher_damage: def(melee(119.7)),
  range: def(melee(1.9422), { unit: 'flat' }),

  ammo_efficiency: def(gun(45), SPLICED),
  blast: def(same(90), SPLICED),
  corrosive: def(same(90), SPLICED),
  gas: def(same(90), SPLICED),
  magnetic: def(same(90), SPLICED),
  radiation: def(same(90), SPLICED),
  viral: def(same(90), SPLICED),
  damage_to_orokin: def(same(0.45), { ...FACTION, ...SPLICED }),
  damage_to_scaldra: def(same(0.45), { ...FACTION, ...SPLICED }),
  damage_to_techrot: def(same(0.45), { ...FACTION, ...SPLICED }),
  heavy_attack_wind_up_speed: def(melee(119.7), SPLICED),
  melee_damage_on_heavy_attack: def(melee(119.7), SPLICED),
  slam_attack_damage: def(melee(119.7), SPLICED),
  parry_angle: def(melee(81), SPLICED),
  magazine_reloaded_s_when_holstered: def([90, 90, 90, null, null], SPLICED),
  status_damage: def(same(90), SPLICED),
  weak_point_damage: def(gun(225), SPLICED),
  weak_point_critical_chance: def(gun(247.5), SPLICED),
};

export function signOf(slug: string, weaponClass: WeaponClass): AttributeSign {
  const attr = ATTRIBUTES[slug]!;
  return attr.signIn?.[weaponClass] ?? attr.sign;
}
