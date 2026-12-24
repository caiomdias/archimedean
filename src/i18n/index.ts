import { createContext, use } from 'react';
import { MESSAGES, type Lang } from './messages.ts';

export type { Lang } from './messages.ts';
export const LangContext = createContext<Lang>('pt');

export function useI18n() {
  const lang = use(LangContext);
  return { lang, t: MESSAGES[lang] };
}
