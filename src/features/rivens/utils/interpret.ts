import type { RivenWeapon } from '../types/index.ts';
import { parseRivenText, type ParsedRiven } from './parseText.ts';
import { searchByName } from './search.ts';

/** `reading` só existe quando o texto trouxe atributos, além da arma. */
export interface Interpretation {
  weapon: RivenWeapon;
  reading: ParsedRiven | null;
}

/** O campo é um só: decide se a pessoa digitou o nome da arma ou o texto de um Riven. */
export function interpret(text: string, weapons: RivenWeapon[], current: RivenWeapon | null): Interpretation[] {
  const byName = searchByName(weapons, text);
  if (byName.length) return byName.map((weapon) => ({ weapon, reading: null }));
  const parsed = parseRivenText(text, weapons, current);
  if (parsed.weapon && parsed.draft.length) return [{ weapon: parsed.weapon, reading: parsed }];
  // Nome com sobra ou erro de letra: "a/grade Akarius", "Akarus".
  return parsed.weapon && !parsed.weaponAssumed ? [{ weapon: parsed.weapon, reading: null }] : [];
}
