import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../../i18n/index.ts';
import { attributeName } from '../data/attributeNames.ts';
import type { RivenWeapon } from '../types/index.ts';
import { evaluateDraft, MAX_ATTRIBUTES, type DraftEntry } from '../utils/draft.ts';
import type { ParsedRiven } from '../utils/parseText.ts';
import { AttributeList } from './AttributeList.tsx';
import { AttributeRow } from './AttributeRow.tsx';
import { RivenCard } from './RivenCard.tsx';
import { RivenInput } from './RivenInput.tsx';

/** Um Riven aberto. `id` novo recomeça o formulário, mesmo com a arma igual. */
export interface RivenSession {
  id: number;
  weapon: RivenWeapon;
  draft: DraftEntry[];
  /** O que o leitor entendeu, quando o Riven veio de um texto. */
  reading: ParsedRiven | null;
  /** Texto que fica no campo. */
  text: string;
}

interface Props {
  session: RivenSession | null;
  onOpen: (session: RivenSession) => void;
}

export function RivensPage({ session, onOpen }: Props) {
  const { t } = useI18n();
  if (session) {
    return (
      <>
        {session.reading && <ReadingNotes reading={session.reading} />}
        <Evaluator key={session.id} weapon={session.weapon} initialDraft={session.draft} />
      </>
    );
  }
  return (
    <div className="max-w-xl pt-6 md:pt-20">
      <h1 className="text-4xl leading-tight font-semibold text-balance">{t.empty.title}</h1>
      <p className="mt-3 mb-6 text-lg text-ink-soft">{t.empty.body}</p>
      <RivenInput session={null} onOpen={onOpen} large />
      <p className="mt-3 text-ink-soft">{t.empty.example}</p>
    </div>
  );
}

function ReadingNotes({ reading }: { reading: ParsedRiven }) {
  const { t, lang } = useI18n();
  const { name, weaponClass } = reading.weapon!;
  const doubts = [
    reading.weaponAssumed && t.reading.assumed(name),
    ...reading.guesses.map((g) => t.reading.guess(g.label, attributeName(g.slug, lang, weaponClass))),
    reading.unread.length > 0 && t.reading.unread(reading.unread.join(', ')),
  ].filter(Boolean);
  return (
    <p role="status" className="mb-4 text-ink-soft">
      {t.reading.done(name, reading.draft.length)}
      {doubts.length > 0 && <span className="text-hold"> {doubts.join(' ')}</span>}
    </p>
  );
}

function Evaluator({ weapon, initialDraft }: { weapon: RivenWeapon; initialDraft: DraftEntry[] }) {
  const [draft, setDraft] = useState(initialDraft);
  const [focusSlug, setFocusSlug] = useState<string | null>(null);
  const filterRef = useRef<HTMLInputElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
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

  /** Enter num valor: vai ao próximo vazio, depois ao filtro. Com o Riven completo, volta à decisão. */
  const advance = (slug: string) => {
    const empty = result.entries.find((e) => e.slug !== slug && e.value === null);
    const pending = empty ?? (draft.length === MAX_ATTRIBUTES ? result.entries.find((e) => e.issue) : undefined);
    if (pending) document.getElementById(`value-${pending.slug}`)?.focus();
    else if (draft.length < MAX_ATTRIBUTES) filterRef.current?.focus();
    else {
      cardRef.current?.focus({ preventScroll: true });
      cardRef.current?.scrollIntoView({ block: 'start' });
    }
  };

  // A largura que conta é a do conteúdo, que muda com o menu recolhido.
  return (
    <div className="@container">
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] @4xl:gap-8 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,27rem)]">
        <div ref={cardRef} tabIndex={-1} className="scroll-mt-20 outline-none @2xl:sticky @2xl:top-20 @2xl:order-2">
          <RivenCard weapon={weapon} result={result} onClear={() => { setDraft([]); setFocusSlug(null); filterRef.current?.focus(); }}>
            {result.entries.map((entry) => (
              <AttributeRow
                key={entry.slug}
                entry={entry}
                weaponClass={weapon.weaponClass}
                onChange={(raw) => setDraft((d) => d.map((e) => (e.slug === entry.slug ? { ...e, raw } : e)))}
                onRemove={() => remove(entry.slug)}
                onDone={() => advance(entry.slug)}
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
    </div>
  );
}
