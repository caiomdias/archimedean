import { Search } from 'lucide-react';
import { useId, useState } from 'react';

interface Props<T> {
  label: string;
  emptyText: string;
  search: (query: string) => T[];
  getKey: (item: T) => string;
  getLabel: (item: T) => string;
  onSelect: (item: T) => void;
  autoFocus?: boolean;
}

/** Campo de busca com lista de sugestões, todo operável pelo teclado. */
export function Combobox<T>({ label, emptyText, search, getKey, getLabel, onSelect, autoFocus }: Props<T>) {
  const id = useId();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const items = query.trim() ? search(query) : [];
  const expanded = open && query.trim() !== '';

  function choose(item: T | undefined) {
    if (!item) return;
    setQuery('');
    setOpen(false);
    onSelect(item);
  }

  return (
    <div className="relative w-full max-w-md">
      <Search size={18} aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-soft" />
      <input
        type="text"
        role="combobox"
        autoFocus={autoFocus}
        autoComplete="off"
        spellCheck={false}
        aria-label={label}
        placeholder={label}
        aria-expanded={expanded}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={expanded && items[index] ? `${id}-${index}` : undefined}
        value={query}
        onChange={(e) => { setQuery(e.target.value); setIndex(0); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false);
          if (!expanded || !items.length) return;
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            setIndex((i) => (i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length);
          }
          if (e.key === 'Enter') { e.preventDefault(); choose(items[index]); }
        }}
        className="h-11 w-full rounded-md border border-line bg-veil pr-3 pl-10 placeholder:text-ink-soft"
      />
      {expanded && (
        <ul id={`${id}-list`} role="listbox" aria-label={label} className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-md border border-line bg-veil shadow-xl shadow-black/30">
          {items.map((item, i) => (
            <li
              key={getKey(item)}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === index}
              onMouseDown={(e) => { e.preventDefault(); choose(item); }}
              onMouseEnter={() => setIndex(i)}
              className="flex min-h-11 cursor-pointer items-center px-3 aria-selected:bg-veil-high"
            >
              {getLabel(item)}
            </li>
          ))}
          {!items.length && <li className="px-3 py-2.5 text-ink-soft">{emptyText}</li>}
        </ul>
      )}
    </div>
  );
}
