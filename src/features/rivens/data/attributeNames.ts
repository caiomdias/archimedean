/** Nomes do jogo pela API do warframe.market. Os marcados com * não têm tradução lá e são nossos. */
export const ATTRIBUTE_NAMES: Record<string, { pt: string; en: string; aliases?: string }> = {
  critical_chance: { pt: 'Chance Crítica', en: 'Critical Chance', aliases: 'cc' },
  critical_damage: { pt: 'Dano Crítico', en: 'Critical Damage', aliases: 'cd' },
  multishot: { pt: 'Tiro Múltiplo', en: 'Multishot', aliases: 'ms' },
  'base_damage_/_melee_damage': { pt: 'Dano', en: 'Damage', aliases: 'dmg' },
  'fire_rate_/_attack_speed': { pt: 'Cadência de Tiro', en: 'Fire Rate', aliases: 'fr as velocidade de ataque attack speed' }, // *
  toxin_damage: { pt: 'Tóxico', en: 'Toxin', aliases: 'tox' },
  heat_damage: { pt: 'Ígneo', en: 'Heat', aliases: 'fogo' },
  cold_damage: { pt: 'Glacial', en: 'Cold', aliases: 'gelo' },
  electric_damage: { pt: 'Elétrico', en: 'Electricity', aliases: 'eletricidade' },
  slash_damage: { pt: 'Cortante', en: 'Slash' },
  impact_damage: { pt: 'Colisivo', en: 'Impact', aliases: 'impacto' },
  puncture_damage: { pt: 'Perfurante', en: 'Puncture', aliases: 'perfuração' },
  status_chance: { pt: 'Chance de Status', en: 'Status Chance', aliases: 'sc' },
  status_duration: { pt: 'Duração de Status', en: 'Status Duration', aliases: 'sd' },
  reload_speed: { pt: 'Velocidade de Recarga', en: 'Reload Speed', aliases: 'rs' },
  magazine_capacity: { pt: 'Capacidade do Carregador', en: 'Magazine Capacity', aliases: 'mag pente' },
  ammo_maximum: { pt: 'Munição Máxima', en: 'Ammo Maximum', aliases: 'ammo' },
  punch_through: { pt: 'Penetração', en: 'Punch Through', aliases: 'pt' },
  projectile_speed: { pt: 'Velocidade do Projétil', en: 'Projectile Speed', aliases: 'pfs flight' },
  recoil: { pt: 'Recuo da Arma', en: 'Weapon Recoil' },
  zoom: { pt: 'Zoom', en: 'Zoom' },
  damage_vs_corpus: { pt: 'Dano contra Corpus', en: 'Damage to Corpus' },
  damage_vs_grineer: { pt: 'Dano contra Grineer', en: 'Damage to Grineer' },
  damage_vs_infested: { pt: 'Dano contra Infestados', en: 'Damage to Infested' },
  range: { pt: 'Alcance', en: 'Range' },
  channeling_damage: { pt: 'Combo Inicial', en: 'Initial Combo', aliases: 'ic' },
  channeling_efficiency: { pt: 'Eficiência do Ataque Pesado', en: 'Heavy Attack Efficiency', aliases: 'hae' },
  combo_duration: { pt: 'Duração do Combo', en: 'Combo Duration' },
  critical_chance_on_slide_attack: { pt: 'Chance Crítica em Ataques Deslizantes', en: 'Critical Chance for Slide Attack', aliases: 'slide' },
  finisher_damage: { pt: 'Dano da Finalização', en: 'Finisher Damage' },
  chance_to_gain_extra_combo_count: { pt: 'Chance de Contagem do Combo Adicional', en: 'Additional Combo Count Chance' },
  chance_to_gain_combo_count: { pt: 'Chance de Incrementar a Contagem do Combo', en: 'Chance to Gain Combo Count' },
  ammo_efficiency: { pt: 'Eficiência da Munição', en: 'Ammo Efficiency' },
  blast: { pt: 'Explosivo', en: 'Blast' },
  corrosive: { pt: 'Corrosivo', en: 'Corrosive' },
  gas: { pt: 'Gasoso', en: 'Gas' },
  magnetic: { pt: 'Magnético', en: 'Magnetic' },
  radiation: { pt: 'Radioativo', en: 'Radiation' },
  viral: { pt: 'Viral', en: 'Viral' },
  damage_to_orokin: { pt: 'Dano contra Orokin', en: 'Damage to Orokin' },
  damage_to_scaldra: { pt: 'Dano contra a Scaldra', en: 'Damage to Scaldra' },
  damage_to_techrot: { pt: 'Dano contra o Tecnovírus', en: 'Damage to Techrot' },
  heavy_attack_wind_up_speed: { pt: 'Velocidade de Preparação do Ataque Pesado', en: 'Heavy Attack Wind Up Speed' },
  melee_damage_on_heavy_attack: { pt: 'Dano Corpo a Corpo no Ataque Pesado', en: 'Melee Damage on Heavy Attack' },
  slam_attack_damage: { pt: 'Dano no Ataque ao Solo', en: 'Slam Attack Damage' },
  parry_angle: { pt: 'Ângulo da Aparada', en: 'Parry Angle' },
  magazine_reloaded_s_when_holstered: { pt: 'Recarga do Carregador no Coldre/s', en: 'Magazine Reloaded/s when Holstered' },
  status_damage: { pt: 'Dano de Status', en: 'Status Damage' },
  weak_point_damage: { pt: 'Dano em Pontos Fracos', en: 'Weak Point Damage', aliases: 'wpd headshot' },
  weak_point_critical_chance: { pt: 'Chance Crítica em Pontos Fracos', en: 'Weak Point Critical Chance', aliases: 'wpcc' },
};

const MELEE_NAMES: Record<string, { pt: string; en: string }> = {
  'base_damage_/_melee_damage': { pt: 'Dano Corpo a Corpo', en: 'Melee Damage' },
  'fire_rate_/_attack_speed': { pt: 'Velocidade de Ataque', en: 'Attack Speed' }, // *
};

export function attributeName(slug: string, lang: 'pt' | 'en', weaponClass: string): string {
  return ((weaponClass === 'melee' ? MELEE_NAMES[slug] : undefined) ?? ATTRIBUTE_NAMES[slug])?.[lang] ?? slug;
}
