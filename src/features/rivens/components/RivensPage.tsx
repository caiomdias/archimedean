import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../../i18n/index.ts';
import { attributeName } from '../data/attributeNames.ts';
import type { RivenWeapon } from '../types/index.ts';
import { rivenHash } from '../utils/link.ts';
import { evaluateDraft, MAX_ATTRIBUTES, type DraftEntry } from '../utils/draft.ts';
import type { ParsedRiven } from '../utils/parseText.ts';
import { corrections, logCorrection } from '../ocr/readLog.ts';
import { AttributeList } from './AttributeList.tsx';
import { AttributeRow } from './AttributeRow.tsx';
import { RangeTable } from './RangeTable.tsx';
import { ReadLogNotice } from './ReadLogNotice.tsx';
import { RivenCard } from './RivenCard.tsx';
import { RivenInput } from './RivenInput.tsx';
import { VeiledPrices } from './VeiledPrices.tsx';

/** Um Riven aberto. `id` novo recomeça o formulário, mesmo com a arma igual. */
export interface RivenSession {
  id: number;
  weapon: RivenWeapon;
  draft: DraftEntry[];
  /** O que o leitor entendeu, quando o Riven veio de um texto. */
  reading: ParsedRiven | null;
  /** Texto que fica no campo. */
  text: string;
  /** Print de onde o Riven foi lido: endereço da imagem e id da leitura no registro. */
  print?: { url: string; readId: string };
}

/** A busca por Riven velado, que não tem arma nem atributos. */
export interface VeiledSession {
  id: number;
  weapon: null;
  text: string;
}

export type Session = RivenSession | VeiledSession;

interface Props {
  session: Session | null;
  onOpen: (session: Session) => void;
}

export function RivensPage({ session, onOpen }: Props) {
  const { t } = useI18n();
  if (session?.weapon === null) return <VeiledPrices />;
  if (session) {
    return (
      <>
        {session.reading && <ReadingNotes reading={session.reading} print={session.print?.url} />}
        <Evaluator key={session.id} weapon={session.weapon} initialDraft={session.draft} readId={session.print?.readId} />
      </>
    );
  }
  return (
    <div className="max-w-xl pt-6 md:pt-20">
      <h1 className="text-4xl leading-tight font-semibold text-balance">{t.empty.title}</h1>
      <p className="mt-3 mb-6 text-lg text-ink-soft">{t.empty.body}</p>
      <RivenInput session={null} onOpen={onOpen} large />
      <p className="mt-3 text-ink-soft">{t.empty.example}</p>
      <ReadLogNotice />
    </div>
  );
}

function ReadingNotes({ reading, print }: { reading: ParsedRiven; print?: string }) {
  const { t, lang } = useI18n();
  const { name, weaponClass } = reading.weapon!;
  const doubts = [
    reading.weaponAssumed && t.reading.assumed(name),
    ...reading.guesses.map((g) => t.reading.guess(g.label, attributeName(g.slug, lang, weaponClass))),
    reading.unread.length > 0 && t.reading.unread(reading.unread.join(', ')),
  ].filter(Boolean);
  return (
    <div className="mb-4 text-ink-soft">
      <p role="status">
        {t.reading.done(name, reading.draft.length)}{print && ` ${t.reading.checkPrint}`}
        {doubts.length > 0 && <span className="text-hold"> {doubts.join(' ')}</span>}
      </p>
      {print && (
        <details>
          <summary className="flex min-h-11 w-fit cursor-pointer items-center underline underline-offset-4 hover:text-ink">{t.reading.showPrint}</summary>
          <img src={print} alt={t.reading.printAlt} className="max-h-96 max-w-full rounded-md border border-line" />
          <ReadLogNotice />
        </details>
      )}
    </div>
  );
}

/** Registra o que foi corrigido na carta quando a pessoa sai dela, para não mandar cada tecla. */
function useCorrectionLog(readId: string | undefined, weapon: RivenWeapon, read: DraftEntry[], draft: DraftEntry[]) {
  const latest = useRef(draft);
  useEffect(() => { latest.current = draft; }, [draft]);
  useEffect(() => {
    if (!readId) return;
    let sent = '';
    const flush = () => {
      const changes = corrections(read, latest.current);
      const key = JSON.stringify(changes);
      if (!changes.length || key === sent) return;
      sent = key;
      logCorrection(readId, weapon, read, latest.current);
    };
    const onHide = () => { if (document.visibilityState === 'hidden') flush(); };
    document.addEventListener('visibilitychange', onHide);
    return () => { document.removeEventListener('visibilitychange', onHide); flush(); };
  }, [readId, weapon, read]);
}

/** Deixa o endereço da página igual ao Riven aberto. A espera junta as teclas: o navegador limita trocas seguidas. */
function useAddress(weapon: RivenWeapon, draft: DraftEntry[]) {
  useEffect(() => {
    const timer = setTimeout(() => history.replaceState(null, '', rivenHash(weapon, draft)), 300);
    return () => clearTimeout(timer);
  }, [weapon, draft]);
}

/** No toque, focar um campo abre o teclado por cima da lista. */
const isTouch = () => matchMedia('(pointer: coarse)').matches;

function Evaluator({ weapon, initialDraft, readId }: { weapon: RivenWeapon; initialDraft: DraftEntry[]; readId?: string }) {
  const [draft, setDraft] = useState(initialDraft);
  useCorrectionLog(readId, weapon, initialDraft, draft);
  useAddress(weapon, draft);
  const [focusSlug, setFocusSlug] = useState<string | null>(null);
  const filterRef = useRef<HTMLInputElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [searching, setSearching] = useState(false);
  const [editing, setEditing] = useState(false);
  /** Riven colado já abre inteiro; montado à mão, só quando termina. */
  const [expanded, setExpanded] = useState(initialDraft.length > 0);
  const result = evaluateDraft(draft, weapon);
  const finished = draft.length === MAX_ATTRIBUTES && result.score !== null && !editing;
  const compact = searching || (draft.length > 0 && !expanded && !finished);

  // Teclado: arma, atributo, valor, próximo atributo, sem tocar no mouse.
  useEffect(() => { if (!isTouch()) filterRef.current?.focus({ preventScroll: true }); }, []);
  // Uma coluna só: a carta compacta e a busca precisam caber acima do teclado.
  useEffect(() => {
    const card = cardRef.current;
    if (searching && card && getComputedStyle(card).position !== 'sticky') card.scrollIntoView({ block: 'start' });
  }, [searching]);
  useEffect(() => {
    if (focusSlug) document.getElementById(`value-${focusSlug}`)?.focus();
  }, [focusSlug]);

  const add = (slug: string) => {
    setDraft((d) => [...d, { slug, raw: '' }]);
    setFocusSlug(slug);
    setSearching(false);
    setExpanded(false);
  };

  const remove = (slug: string) => {
    setDraft((d) => d.filter((e) => e.slug !== slug));
    setFocusSlug(null);
  };

  /** Enter num valor: vai ao próximo vazio, depois ao filtro. Com o Riven completo, volta à decisão. */
  const advance = (slug: string) => {
    const empty = result.entries.find((e) => e.slug !== slug && e.value === null);
    const pending = empty ?? (draft.length === MAX_ATTRIBUTES ? result.entries.find((e) => e.issue) : undefined);
    if (pending) document.getElementById(`value-${pending.slug}`)?.focus();
    else if (draft.length < MAX_ATTRIBUTES && !isTouch()) filterRef.current?.focus();
    else {
      cardRef.current?.focus({ preventScroll: true });
      cardRef.current?.scrollIntoView({ block: 'start' });
    }
  };

  // A largura que conta é a do conteúdo, que muda com o menu recolhido.
  return (
    <div className="@container">
      <div
        // Tocar num botão não tira o foco do valor: a carta abriria no meio do toque e o clique se perderia.
        onMouseDown={(e) => { if (e.target instanceof Element && e.target.closest('button')) e.preventDefault(); }}
        className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] @4xl:gap-8 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,27rem)]"
      >
        <div
          ref={cardRef}
          tabIndex={-1}
          onFocus={(e) => { if (e.target instanceof HTMLInputElement) { setEditing(true); setSearching(false); } }}
          onBlur={() => setEditing(false)}
          className="scroll-mt-20 outline-none @2xl:sticky @2xl:top-20 @2xl:order-2"
        >
          <RivenCard
            weapon={weapon}
            result={result}
            compact={compact}
            searching={searching}
            onExpand={() => setExpanded(true)}
            onStopSearch={() => setSearching(false)}
            onClear={() => { setDraft([]); setFocusSlug(null); setExpanded(false); if (!isTouch()) filterRef.current?.focus(); }}
          >
            {result.entries.map((entry) => (
              <AttributeRow
                key={entry.slug}
                entry={entry}
                weaponClass={weapon.weaponClass}
                compact={compact}
                onChange={(raw) => setDraft((d) => d.map((e) => (e.slug === entry.slug ? { ...e, raw } : e)))}
                onRemove={() => remove(entry.slug)}
                onDone={() => advance(entry.slug)}
              />
            ))}
          </RivenCard>
        </div>
        <div>
          <AttributeList
            weapon={weapon}
            draft={draft}
            filterRef={filterRef}
            searching={searching}
            onSearch={() => setSearching(true)}
            onAdd={add}
            onRemove={remove}
          />
          <RangeTable weapon={weapon} />
        </div>
      </div>
    </div>
  );
}
