import { useEffect, useEffectEvent, useState } from 'react';
import { Combobox } from '../../../components/ui/Combobox.tsx';
import { useI18n } from '../../../i18n/index.ts';
import { WEAPONS } from '../data/weapons.ts';
import { interpret, type Interpretation } from '../utils/interpret.ts';
import type { RivenSession } from './RivensPage.tsx';

interface Props {
  session: RivenSession | null;
  onOpen: (session: RivenSession) => void;
  /** Versão da tela inicial, com foco automático. */
  large?: boolean;
}

/** Campo único: nome da arma ou texto do Riven. Colar em qualquer ponto da tela também funciona. */
export function RivenInput({ session, onOpen, large }: Props) {
  const { t } = useI18n();
  const [text, setText] = useState(session?.text ?? '');
  const [notice, setNotice] = useState<string | null>(null);
  const weapon = session?.weapon ?? null;

  const open = (found: Interpretation, source: string) => {
    // O texto lido fica no campo: sem isso, colar o mesmo Riven parece não fazer nada.
    const kept = found.reading ? source : '';
    setText(kept);
    onOpen({ id: Date.now(), weapon: found.weapon, draft: found.reading?.draft ?? [], reading: found.reading, text: kept });
  };

  const onPaste = useEffectEvent((e: ClipboardEvent) => {
    const pasted = e.clipboardData?.getData('text/plain') ?? '';
    if (!pasted && e.clipboardData?.files.length) {
      e.preventDefault();
      setNotice(t.input.image);
      return;
    }
    // Número ou nome sozinho é colagem comum num campo.
    if (!/\d/.test(pasted) || !/\p{L}{2}/u.test(pasted)) return;
    e.preventDefault();
    const found = interpret(pasted, WEAPONS, weapon)[0];
    const source = pasted.replace(/\s+/g, ' ').trim();
    setNotice(found ? null : t.input.empty);
    if (found) open(found, source);
    else setText(source);
  });
  useEffect(() => {
    const listener = (e: ClipboardEvent) => onPaste(e);
    document.addEventListener('paste', listener);
    return () => document.removeEventListener('paste', listener);
  }, []);

  const items = interpret(text, WEAPONS, weapon).map((found) => ({
    key: found.weapon.slug,
    label: found.weapon.name,
    detail: found.reading ? t.input.stats(found.reading.draft.length) : undefined,
    found,
  }));

  return (
    <Combobox
      label={t.input.label}
      emptyText={t.input.empty}
      notice={notice}
      onDismiss={() => setNotice(null)}
      value={text}
      onChange={(value) => { setText(value); setNotice(null); }}
      items={items}
      onSelect={(item) => open(item.found, text)}
      large={large}
      autoFocus={large}
    />
  );
}
