import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../../i18n/index.ts';
import type { RivenWeapon } from '../types/index.ts';
import { evaluateDraft, type DraftEntry } from '../utils/draft.ts';
import { AttributeList } from './AttributeList.tsx';
import { AttributeRow } from './AttributeRow.tsx';
import { PasteBox } from './PasteBox.tsx';
import { RivenCard } from './RivenCard.tsx';

/** Um Riven aberto. `id` novo recomeça o formulário, mesmo com a arma igual. */
export interface RivenSession {
  id: number;
  weapon: RivenWeapon;
  draft: DraftEntry[];
}

interface Props {
  session: RivenSession | null;
  onOpen: (session: RivenSession) => void;
}

export function RivensPage({ session, onOpen }: Props) {
  const { t } = useI18n();
  return (
    <>
      {!session && (
        <div className="max-w-xl pt-10 pb-8 md:pt-20">
          <h1 className="text-4xl leading-tight font-semibold text-balance">{t.empty.title}</h1>
          <p className="mt-3 text-lg text-ink-soft">{t.empty.body}</p>
        </div>
      )}
      <PasteBox weapon={session?.weapon ?? null} onRead={(weapon, draft) => onOpen({ id: Date.now(), weapon, draft })} />
      {session && <Evaluator key={session.id} weapon={session.weapon} initialDraft={session.draft} />}
    </>
  );
}

function Evaluator({ weapon, initialDraft }: { weapon: RivenWeapon; initialDraft: DraftEntry[] }) {
  const [draft, setDraft] = useState(initialDraft);
  const [focusSlug, setFocusSlug] = useState<string | null>(null);
  const filterRef = useRef<HTMLInputElement>(null);
  const result = evaluateDraft(draft, weapon);

  // Teclado: arma, atributo, valor, próximo atributo, sem tocar no mouse.
  useEffect(() => { filterRef.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    if (focusSlug) document.getElementById(`value-${focusSlug}`)?.focus();
  }, [focusSlug]);

  const remove = (slug: string) => {
    setDraft((d) => d.filter((e) => e.slug !== slug));
    setFocusSlug(null);
  };

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)]">
      <div className="lg:sticky lg:top-20 lg:order-2">
        <RivenCard weapon={weapon} result={result} onClear={() => { setDraft([]); setFocusSlug(null); filterRef.current?.focus(); }}>
          {result.entries.map((entry) => (
            <AttributeRow
              key={entry.slug}
              entry={entry}
              weaponClass={weapon.weaponClass}
              onChange={(raw) => setDraft((d) => d.map((e) => (e.slug === entry.slug ? { ...e, raw } : e)))}
              onRemove={() => remove(entry.slug)}
              onDone={() => {
                const next = result.entries.find((e) => e.slug !== entry.slug && e.value === null);
                if (next) document.getElementById(`value-${next.slug}`)?.focus();
                else filterRef.current?.focus();
              }}
            />
          ))}
        </RivenCard>
      </div>
      <AttributeList
        weapon={weapon}
        draft={draft}
        filterRef={filterRef}
        onAdd={(slug) => { setDraft((d) => [...d, { slug, raw: '' }]); setFocusSlug(slug); }}
        onRemove={remove}
      />
    </div>
  );
}
