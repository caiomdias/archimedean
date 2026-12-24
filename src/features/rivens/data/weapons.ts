import type { RivenSnapshot } from '../types/index.ts';
import snapshot from './snapshot.json' with { type: 'json' };

export const { weapons: WEAPONS, pricesAt: PRICES_AT } = snapshot as RivenSnapshot;
