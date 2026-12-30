import { useEffect, useState } from 'react';
import { useI18n } from '../../../i18n/index.ts';
import type { RivenWeapon } from '../types/index.ts';
import type { DraftEntry } from '../utils/draft.ts';
import { rivenHash } from '../utils/link.ts';

export function CopyLink({ weapon, draft }: { weapon: RivenWeapon; draft: DraftEntry[] }) {
  const { t } = useI18n();
  const [result, setResult] = useState<'copied' | 'copyFailed' | null>(null);
  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(null), 3000);
    return () => clearTimeout(timer);
  }, [result]);

  const copy = async () => {
    const link = new URL(rivenHash(weapon, draft), location.href).href;
    try {
      await navigator.clipboard.writeText(link);
      setResult('copied');
    } catch {
      setResult('copyFailed');
    }
  };

  return (
    <button type="button" onClick={copy} className="min-h-11 shrink-0 rounded-md px-2 underline underline-offset-4 hover:text-ink">
      <span aria-live="polite">{t.card[result ?? 'copyLink']}</span>
    </button>
  );
}
