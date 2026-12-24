import { useState } from 'react';
import { useI18n } from '../../../i18n/index.ts';
import { isLogOn, LOG_AVAILABLE, setLogOn } from '../ocr/readLog.ts';

/** Diz o que sai do aparelho e deixa desligar no mesmo lugar. */
export function ReadLogNotice() {
  const { t } = useI18n();
  const [on, setOn] = useState(isLogOn);
  if (!LOG_AVAILABLE) return null;
  return (
    <p className="mt-3 max-w-prose text-sm text-ink-soft">
      {on ? t.readLog.on : t.readLog.off}{' '}
      <button type="button" className="py-1 underline underline-offset-4 hover:text-ink" onClick={() => { setLogOn(!on); setOn(!on); }}>
        {on ? t.readLog.turnOff : t.readLog.turnOn}
      </button>
    </p>
  );
}
