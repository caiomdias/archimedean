import { Gem, Hammer, Handshake, Skull, Store, type LucideIcon } from 'lucide-react';
import type { Messages } from '../i18n/messages.ts';

export interface AppModule {
  id: Exclude<keyof Messages['nav'], 'main' | 'soon' | 'collapse' | 'expand'>;
  icon: LucideIcon;
  ready: boolean;
}

/** Módulo novo: criar src/features/<nome>, marcar ready e ligar a tela em App.tsx. */
export const MODULES: AppModule[] = [
  { id: 'rivens', icon: Gem, ready: true },
  { id: 'farm', icon: Hammer, ready: false },
  { id: 'syndicates', icon: Handshake, ready: false },
  { id: 'liches', icon: Skull, ready: false },
  { id: 'market', icon: Store, ready: false },
];
