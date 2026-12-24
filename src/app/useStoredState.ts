import { useEffect, useState } from 'react';

/** Estado que sobrevive ao recarregar. Sem localStorage, funciona só em memória. */
export function useStoredState<T extends string | boolean>(key: string, initial: T, allowed: readonly T[]) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(`wfc:${key}`) ?? 'null') as T;
      return allowed.includes(saved) ? saved : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(`wfc:${key}`, JSON.stringify(value));
    } catch { /* navegação privada */ }
  }, [key, value]);
  return [value, setValue] as const;
}
