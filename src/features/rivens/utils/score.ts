import type { RivenRoll, RivenWeapon } from '../types/index.ts';
import { checkRoll, MULTIPLIERS, type AttributeCheck, type RollConfig } from './roll.ts';

export type Tier = 'S' | 'A' | 'B' | 'C';

export interface RollScore {
  config: RollConfig;
  attributes: AttributeCheck[];
  /** 0 a 100. */
  score: number;
  tier: Tier;
  harmlessNegative: boolean;
}

/**
 * Pesos heurísticos (0 a 1), iguais para todas as armas de uma classe.
 * São opinião de projeto, não dado do jogo: ajustar aqui ao calibrar.
 */
const GUN_WEIGHTS: Record<string, number> = {
  multishot: 1,
  'base_damage_/_melee_damage': 0.8,
  toxin_damage: 0.8,
  heat_damage: 0.7,
  cold_damage: 0.7,
  electric_damage: 0.7,
  'fire_rate_/_attack_speed': 0.7,
  weak_point_damage: 0.8,
  status_damage: 0.7,
  slash_damage: 0.4,
  reload_speed: 0.4,
  magazine_capacity: 0.4,
  punch_through: 0.4,
  ammo_efficiency: 0.4,
};

const MELEE_WEIGHTS: Record<string, number> = {
  range: 1,
  'fire_rate_/_attack_speed': 0.9,
  'base_damage_/_melee_damage': 0.7,
  toxin_damage: 0.7,
  heat_damage: 0.7,
  cold_damage: 0.7,
  electric_damage: 0.7,
  channeling_damage: 0.7,
  channeling_efficiency: 0.6,
  melee_damage_on_heavy_attack: 0.7,
  heavy_attack_wind_up_speed: 0.5,
  status_damage: 0.6,
  slash_damage: 0.4,
  chance_to_gain_extra_combo_count: 0.4,
};

const COMBINED_ELEMENTS = new Set(['viral', 'corrosive', 'radiation', 'magnetic', 'gas', 'blast']);
const CRIT = new Set(['critical_chance', 'critical_damage', 'weak_point_critical_chance']);
const DEFAULT_WEIGHT = 0.1;
const FACTION_WEIGHT = 0.5;

const HARMLESS_NEGATIVES = new Set([
  'zoom', 'recoil', 'ammo_maximum', 'impact_damage', 'puncture_damage', 'status_duration',
  'finisher_damage', 'critical_chance_on_slide_attack', 'combo_duration', 'channeling_efficiency',
]);
/** Perder um atributo com peso a partir daqui é ruim de verdade. */
const HARMFUL_WEIGHT = 0.6;
const PENALTY = { neutral: 0.3, harmful: 1 };

const EXCELLENT_CHANCE = 0.2;

/** Chance base de 20% ou mais vale peso cheio; sem dado, meio-termo. */
function chanceWeight(chance: number | null): number {
  if (chance == null) return 0.7;
  return Math.min(1, Math.max(0.2, chance / EXCELLENT_CHANCE));
}

export function attributeWeight(slug: string, weapon: Pick<RivenWeapon, 'weaponClass' | 'critChance' | 'statusChance'>): number {
  if (CRIT.has(slug)) return chanceWeight(weapon.critChance);
  if (slug === 'status_chance') return 0.8 * chanceWeight(weapon.statusChance);
  if (COMBINED_ELEMENTS.has(slug)) return 0.8;
  if (slug.startsWith('damage_vs_') || slug.startsWith('damage_to_')) return FACTION_WEIGHT;
  const table = weapon.weaponClass === 'melee' ? MELEE_WEIGHTS : GUN_WEIGHTS;
  return table[slug] ?? DEFAULT_WEIGHT;
}

const VARIANCE = (quality: number) => 0.9 + (0.2 * quality) / 100;
/** Teto: três atributos de peso 1 em 3+1-, todos no máximo. */
const PERFECT = 3 * MULTIPLIERS['3+1-'].positive * VARIANCE(100);

/** Nota mínima de cada letra; abaixo de B é C. */
export const TIER_CUTS = { S: 80, A: 60, B: 40 };

export function toTier(score: number): Tier {
  if (score >= TIER_CUTS.S) return 'S';
  if (score >= TIER_CUTS.A) return 'A';
  if (score >= TIER_CUTS.B) return 'B';
  return 'C';
}

export function scoreRoll(roll: RivenRoll, weapon: RivenWeapon): RollScore {
  const { config, attributes } = checkRoll(roll, weapon.weaponClass);
  let total = 0;
  let harmlessNegative = false;
  for (const a of attributes) {
    const weight = attributeWeight(a.slug, weapon);
    if (a.positive) {
      total += weight * MULTIPLIERS[config].positive * VARIANCE(a.quality);
    } else if (HARMLESS_NEGATIVES.has(a.slug)) {
      harmlessNegative = true;
    } else {
      total -= weight >= HARMFUL_WEIGHT ? PENALTY.harmful : PENALTY.neutral;
    }
  }
  const score = Math.round(Math.min(100, Math.max(0, (total / PERFECT) * 100)));
  return { config, attributes, score, tier: toTier(score), harmlessNegative };
}
