import { Search } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';

export interface ComboboxItem {
  key: string;
  label: string;
  detail?: string;
}

interface Props<T extends ComboboxItem> {
  label: string;
  value: string;
  onChange: (value: string) => void;
  items: T[];
  onSelect: (item: T) => void;
  emptyText: string;
  /** Aviso no lugar da lista, até a pessoa digitar, sair do campo ou apertar Esc. */
  notice: string | null;
  onDismiss: () => void;
  large?: boolean;
  autoFocus?: boolean;
}

/** Campo com lista de sugestões, todo operável pelo teclado. */
export function Combobox<T extends ComboboxItem>({ label, value, onChange, items, onSelect, emptyText, notice, onDismiss, large, autoFocus }: Props<T>) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const suggesting = !notice && open && value.trim() !== '';

  // O aviso pode vir de uma colagem fora do campo; o foco traz a pessoa para onde se corrige.
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (notice) inputRef.current?.focus(); }, [notice]);

  const choose = (item: T | undefined) => {
    if (!item) return;
    setOpen(false);
    onSelect(item);
  };

  return (
    <div className="relative w-full max-w-xl">
      <Search size={18} aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-soft" />
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        autoFocus={autoFocus}
        autoComplete="off"
        spellCheck={false}
        aria-label={label}
        placeholder={label}
        aria-expanded={suggesting}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={suggesting && items[index] ? `${id}-${index}` : undefined}
        value={value}
        onChange={(e) => { onChange(e.target.value); setIndex(0); setOpen(true); }}
        onFocus={(e) => e.target.select()}
        onBlur={() => { setOpen(false); onDismiss(); }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') { setOpen(false); onDismiss(); }
          if (e.key === 'Enter') {
            e.preventDefault();
            // Lista fechada com texto no campo: o Enter vale do mesmo jeito.
            if (!notice) choose(items[suggesting ? index : 0]);
          }
          if (!suggesting || !items.length) return;
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            setIndex((i) => (i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length);
          }
        }}
        className={`w-full rounded-md border border-line bg-veil pr-3 pl-10 text-ellipsis placeholder:text-ink-soft ${large ? 'h-14 text-lg' : 'h-11'}`}
      />
      {suggesting && items.length > 0 && (
        <ul id={`${id}-list`} role="listbox" aria-label={label} className={`${PANEL} overflow-hidden`}>
          {items.map((item, i) => (
            <li
              key={item.key}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === index}
              onMouseDown={(e) => { e.preventDefault(); choose(item); }}
              onMouseEnter={() => setIndex(i)}
              className="flex min-h-11 cursor-pointer items-center justify-between gap-3 px-3 aria-selected:bg-veil-high"
            >
              {item.label}
              {item.detail && <span className="text-ink-soft">{item.detail}</span>}
            </li>
          ))}
        </ul>
      )}
      <div role="status">
        {(notice || (suggesting && !items.length)) && <p className={`${PANEL} px-3 py-2.5 ${notice ? 'text-hold' : 'text-ink-soft'}`}>{notice || emptyText}</p>}
      </div>
    </div>
  );
}

const PANEL = 'absolute inset-x-0 top-full z-30 mt-1 rounded-md border border-line bg-veil shadow-xl shadow-black/30';
