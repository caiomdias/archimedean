export type WeaponClass = 'rifle' | 'shotgun' | 'pistol' | 'archgun' | 'melee';

export interface PriceStats {
  median: number;
  min: number;
  max: number;
  stddev: number;
  /** Popularidade relativa de 1 a 100, não é contagem de vendas. */
  pop: number;
}

export interface PhysicalShare {
  impact: number;
  puncture: number;
  slash: number;
}

export interface RivenWeapon {
  slug: string;
  name: string;
  weaponClass: WeaponClass;
  incarnon: boolean;
  /** Maior valor entre as variantes (Prime, Kuva...) e a forma Incarnon. Null quando a fonte não traz. */
  critChance: number | null;
  statusChance: number | null;
  /** Maior fatia (0 a 1) de cada dano físico entre os ataques e variantes. Null quando a fonte não traz. */
  physical?: PhysicalShare | null;
  unrolled: PriceStats | null;
  rerolled: PriceStats | null;
}

export interface RivenSnapshot {
  generatedAt: string;
  /** Data de publicação do arquivo semanal da Digital Extremes. */
  pricesAt: string | null;
  platform: 'pc';
  weapons: RivenWeapon[];
}

export interface RivenAttribute {
  slug: string;
  /** Valor como o jogo exibe: 169.9, -48.2, ou 1.5 para dano contra facção. */
  value: number;
  positive: boolean;
}

export interface RivenRoll {
  attributes: RivenAttribute[];
  /** 0 a 8. Padrão: 8. */
  rank?: number;
}
