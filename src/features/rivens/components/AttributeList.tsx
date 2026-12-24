import { Check, ChevronRight, CornerDownLeft, Search } from 'lucide-react';
import { useState, type RefObject } from 'react';
import { useI18n } from '../../../i18n/index.ts';
import { ATTRIBUTES } from '../data/attributes.ts';
import { attributeName } from '../data/attributeNames.ts';
import type { RivenWeapon } from '../types/index.ts';
import { canAdd, MAX_ATTRIBUTES, type DraftEntry } from '../utils/draft.ts';
import { attributesFor, searchAttributes } from '../utils/search.ts';

interface Props {
  weapon: RivenWeapon;
  draft: DraftEntry[];
  filterRef: RefObject<HTMLInputElement | null>;
  searching: boolean;
  onSearch: () => void;
  onAdd: (slug: string) => void;
  onRemove: (slug: string) => void;
}

export function AttributeList({ weapon, draft, filterRef, searching, onSearch, onAdd, onRemove }: Props) {
  const { t, lang } = useI18n();
  const [query, setQuery] = useState('');
  const matches = searchAttributes(attributesFor(weapon), query, weapon);
  const normal = matches.filter((slug) => !ATTRIBUTES[slug]!.spliced);
  const spliced = matches.filter((slug) => ATTRIBUTES[slug]!.spliced);
  const full = draft.length >= MAX_ATTRIBUTES;

  /** O que o Enter escolhe; fica destacado enquanto se filtra. */
  const enterPick = query.trim() ? matches.find((slug) => canAdd(draft, slug)) : undefined;

  const add = (slug: string) => { setQuery(''); onAdd(slug); };

  const list = (slugs: string[]) => (
    <ul className="grid grid-cols-2 gap-1.5 @6xl:grid-cols-3">
      {slugs.map((slug) => {
        const selected = draft.some((e) => e.slug === slug);
        return (
          <li key={slug}>
            <button
              type="button"
              aria-pressed={selected}
              disabled={!selected && !canAdd(draft, slug)}
              onClick={() => (selected ? onRemove(slug) : add(slug))}
              className={`condensed flex min-h-11 w-full items-center justify-between gap-1 rounded-md bg-veil px-3 py-1.5 text-left leading-tight enabled:hover:bg-veil-high disabled:opacity-45 aria-pressed:bg-veil-high aria-pressed:font-semibold aria-pressed:text-riven ${slug === enterPick ? 'inset-ring-2 inset-ring-riven' : ''}`}
            >
              {attributeName(slug, lang, weapon.weaponClass)}
              {selected && <Check size={16} className="shrink-0" aria-hidden />}
              {slug === enterPick && <CornerDownLeft size={16} className="shrink-0 text-ink-soft" aria-hidden />}
            </button>
          </li>
        );
      })}
    </ul>
  );

  return (
    <section aria-labelledby="attributes-title">
      <h2 id="attributes-title" className={`mb-3 text-xl font-semibold ${searching ? '@max-2xl:hidden' : ''}`}>{t.attributes.title}</h2>
      <div className="relative mb-3">
        <Search size={18} aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-soft" />
        <input
          ref={filterRef}
          type="text"
          autoComplete="off"
          spellCheck={false}
          aria-label={t.attributes.filter}
          placeholder={t.attributes.filter}
          value={query}
          onFocus={onSearch}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setQuery('');
            if (e.key !== 'Enter' || !query.trim()) return;
            e.preventDefault();
            if (enterPick) add(enterPick);
          }}
          className="h-11 w-full rounded-md border border-line bg-void pr-3 pl-10 placeholder:text-ink-soft"
        />
      </div>
      {full && <p className="mb-3 text-ink-soft">{t.attributes.full}</p>}
      {!matches.length && <p className="text-ink-soft">{t.attributes.none}</p>}
      {list(normal)}
      {spliced.length > 0 && (
        <details key={query.trim() ? 'filtering' : 'idle'} open={query.trim() !== '' || undefined} className="group mt-4">
          <summary className="flex min-h-11 cursor-pointer items-center gap-1.5 font-semibold text-ink-soft hover:text-ink"><ChevronRight size={18} className="shrink-0 group-open:rotate-90" aria-hidden />{t.attributes.spliced} ({spliced.length})</summary>
          {list(spliced)}
        </details>
      )}
    </section>
  );
}
