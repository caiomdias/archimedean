import { Minus, Plus, X } from 'lucide-react';
import { useI18n } from '../../../i18n/index.ts';
import { ATTRIBUTES } from '../data/attributes.ts';
import { attributeName } from '../data/attributeNames.ts';
import type { WeaponClass } from '../types/index.ts';
import { shownSign, typeValue, withoutSign, type EvaluatedEntry } from '../utils/draft.ts';

interface Props {
  entry: EvaluatedEntry;
  weaponClass: WeaponClass;
  onChange: (raw: string) => void;
  onRemove: () => void;
  onDone: () => void;
}

export function AttributeRow({ entry, weaponClass, onChange, onRemove, onDone }: Props) {
  const { t, lang } = useI18n();
  const { slug, positive, range, quality, issue, unlikely, inferredNegative } = entry;
  const name = attributeName(slug, lang, weaponClass);
  const faction = ATTRIBUTES[slug]!.unit === 'faction';
  const number = new Intl.NumberFormat(t.locale, { minimumFractionDigits: faction ? 2 : 1, maximumFractionDigits: faction ? 2 : 1 });
  const format = (v: number) => `${faction ? 'x' : ''}${number.format(v)}`;
  const minus = shownSign(entry) === '-';
  const SignIcon = minus ? Minus : Plus;
  const side = positive ? t.card.positive : t.card.negative;
  const hintId = `hint-${slug}`;

  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-2 gap-y-1 py-2.5">
      <label htmlFor={`value-${slug}`} className="condensed text-lg leading-tight font-medium">
        {name}{' '}
        {!positive && <span className="inline-block text-sm font-normal text-ink-soft">{t.card.negative}</span>}
      </label>
      <div className={`flex h-11 rounded-md border bg-void ${issue ? 'border-hold' : 'border-line'}`}>
        <span role="img" aria-label={side} title={side} className={`flex w-9 items-center justify-center ${minus ? 'text-burn' : 'text-keep'}`}>
          <SignIcon size={18} strokeWidth={3} aria-hidden />
        </span>
        <input
          id={`value-${slug}`}
          type="text"
          // O teclado decimal do iOS não tem o sinal de menos.
          inputMode="text"
          autoComplete="off"
          aria-label={`${t.card.value} ${name}`}
          aria-invalid={issue !== null}
          aria-describedby={hintId}
          value={withoutSign(entry)}
          onChange={(e) => onChange(typeValue(entry, e.target.value, weaponClass))}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onDone(); } }}
          className="w-20 rounded-md bg-transparent px-2 text-right text-lg font-semibold"
        />
      </div>
      <button type="button" onClick={onRemove} aria-label={`${t.card.remove} ${name}`} className="flex size-11 items-center justify-center rounded-md text-ink-soft hover:text-ink">
        <X size={18} aria-hidden />
      </button>
      <div id={hintId} className="col-span-3 text-sm text-ink-soft">
        {range && (
          <div className="flex items-center gap-3">
            <span className="w-32 shrink-0 whitespace-nowrap">{format(range.worst)} {t.card.to} {format(range.best)}</span>
            <span aria-hidden className="h-1.5 flex-1 overflow-hidden rounded-full bg-veil-high">
              {quality !== null && <span className={`block h-full min-w-1.5 rounded-full ${minus ? 'bg-burn' : 'bg-keep'} transition-[width] motion-reduce:transition-none`} style={{ width: `${quality}%` }} />}
            </span>
            <span className="w-10 shrink-0 text-right font-semibold text-ink">{quality !== null && `${Math.round(quality)}%`}</span>
          </div>
        )}
        {issue && <p role="status" className="text-hold">{t.issue[issue]}</p>}
        {inferredNegative && <p role="status">{t.card.inferredNegative}</p>}
        {unlikely && <p role="status" className="text-hold">{t.card.unlikely}</p>}
      </div>
    </li>
  );
}
