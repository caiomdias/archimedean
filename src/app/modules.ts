import { Gem, type LucideIcon } from 'lucide-react';
import type { Messages } from '../i18n/messages.ts';

export interface AppModule {
  id: Exclude<keyof Messages['nav'], 'main' | 'collapse' | 'expand'>;
  icon: LucideIcon;
}

/** Módulo novo: criar src/features/<nome>, dar o nome em messages.ts (nav), incluir aqui e ligar a tela em App.tsx. */
export const MODULES: AppModule[] = [{ id: 'rivens', icon: Gem }];
