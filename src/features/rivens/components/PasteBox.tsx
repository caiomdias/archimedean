import { useEffect, useEffectEvent, useState } from 'react';
import { useI18n } from '../../../i18n/index.ts';
import { attributeName } from '../data/attributeNames.ts';
import { WEAPONS } from '../data/weapons.ts';
import type { RivenWeapon } from '../types/index.ts';
import type { DraftEntry } from '../utils/draft.ts';
import { parseRivenText, type ParsedRiven } from '../utils/parseText.ts';

interface Props {
  weapon: RivenWeapon | null;
  onRead: (weapon: RivenWeapon, draft: DraftEntry[]) => void;
}

/** Campo de texto livre. Colar em qualquer ponto da tela também funciona. */
export function PasteBox({ weapon, onRead }: Props) {
  const { t, lang } = useI18n();
  const [text, setText] = useState('');
  const [result, setResult] = useState<ParsedRiven | null>(null);

  const [imagePasted, setImagePasted] = useState(false);

  function read(input: string) {
    const parsed = parseRivenText(input, WEAPONS, weapon);
    setResult(parsed);
    setImagePasted(false);
    if (parsed.weapon && parsed.draft.length) onRead(parsed.weapon, parsed.draft);
  }

  const onPaste = useEffectEvent((e: ClipboardEvent) => {
    const pasted = e.clipboardData?.getData('text/plain') ?? '';
    if (!pasted && e.clipboardData?.files.length) {
      e.preventDefault();
      setResult(null);
      setImagePasted(true);
      return;
    }
    // Número ou nome sozinho é colagem comum num campo.
    if (!/\d/.test(pasted) || !/\p{L}{2}/u.test(pasted)) return;
    e.preventDefault();
    // O texto fica no campo: sem isso, colar o mesmo Riven parece não fazer nada.
    setText(pasted.replace(/\s+/g, ' ').trim());
    read(pasted);
  });
  useEffect(() => {
    const listener = (e: ClipboardEvent) => onPaste(e);
    document.addEventListener('paste', listener);
    return () => document.removeEventListener('paste', listener);
  }, []);

  const problem = result && (!result.weapon ? t.paste.noWeapon : !result.draft.length ? t.paste.noAttributes : null);

  return (
    <form className="mb-6" onSubmit={(e) => { e.preventDefault(); if (text.trim()) read(text); }}>
      <div className="flex gap-2">
        <input
          type="text"
          autoComplete="off"
          spellCheck={false}
          aria-label={t.paste.label}
          placeholder={t.paste.placeholder}
          aria-describedby="paste-result"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onFocus={(e) => e.target.select()}
          className="h-11 min-w-0 flex-1 rounded-md border border-line bg-veil px-3 text-ellipsis placeholder:text-ink-soft"
        />
        <button type="submit" disabled={!text.trim()} className="h-11 shrink-0 rounded-md bg-riven px-4 font-semibold text-on-verdict disabled:bg-veil-high disabled:text-ink-soft">
          {t.paste.read}
        </button>
      </div>
      <div id="paste-result" role="status" className="text-ink-soft">
        {imagePasted && <p className="mt-2 text-hold">{t.paste.image}</p>}
        {problem && <p className="mt-2 text-hold">{problem}</p>}
        {/* Trocar de arma pela busca apaga o aviso da leitura anterior. */}
        {result?.weapon && result.weapon === weapon && !problem && (
          <p className="mt-2">
            {t.paste.done(result.weapon.name, result.draft.length)}
            {result.weaponAssumed && <span className="text-hold"> {t.paste.assumed(result.weapon.name)}</span>}
            {result.guesses.map((g) => <span key={g.slug} className="text-hold"> {t.paste.guess(g.label, attributeName(g.slug, lang, result.weapon!.weaponClass))}</span>)}
          </p>
        )}
        {result && result.weapon === weapon && result.unread.length > 0 && <p className="mt-1 text-hold">{t.paste.unread(result.unread.join(', '))}</p>}
      </div>
    </form>
  );
}
