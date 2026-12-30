import { ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { useI18n } from '../../../i18n/index.ts';
import { ATTRIBUTES } from '../data/attributes.ts';
import { attributeName } from '../data/attributeNames.ts';
import type { RivenWeapon } from '../types/index.ts';
import { rangeRows, type Span } from '../utils/ranges.ts';
import { MAX_RANK, type RollConfig } from '../utils/roll.ts';

const SHAPES: RollConfig[] = ['3+1-', '3+', '2+1-', '2+'];
const RANKS = Array.from({ length: MAX_RANK + 1 }, (_, i) => MAX_RANK - i);
const SELECT = 'h-11 rounded-md border border-line bg-void px-2 text-ink';

/** Mínimo e máximo de cada atributo da arma, mesmo sem ter o Riven. */
export function RangeTable({ weapon }: { weapon: RivenWeapon }) {
  const { t, lang } = useI18n();
  const [open, setOpen] = useState(false);
  const [shape, setShape] = useState<RollConfig>('3+1-');
  const [rank, setRank] = useState(MAX_RANK);

  const span = (slug: string, values: Span | null) => {
    if (!values) return <span className="text-ink-soft">{t.ranges.none}</span>;
    const faction = ATTRIBUTES[slug]!.unit === 'faction';
    const digits = faction ? 2 : 1;
    const number = new Intl.NumberFormat(t.locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
    return values.map((v) => `${faction ? 'x' : ''}${number.format(v)}`).join(` ${t.card.to} `);
  };

  return (
    <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className="group/ranges mt-4">
      <summary className="flex min-h-11 cursor-pointer items-center gap-1.5 font-semibold text-ink-soft hover:text-ink">
        <ChevronRight size={18} className="shrink-0 group-open/ranges:rotate-90" aria-hidden />{t.ranges.title}
      </summary>
      {open && (
        <>
          <div className="my-3 flex flex-wrap gap-3">
            <label className="flex items-center gap-2 text-ink-soft">
              {t.ranges.shape}
              <select value={shape} onChange={(e) => setShape(e.target.value as RollConfig)} className={SELECT}>
                {SHAPES.map((s) => <option key={s} value={s}>{t.ranges.shapes[s]}</option>)}
              </select>
            </label>
            <label className="flex items-center gap-2 text-ink-soft">
              {t.ranges.rank}
              <select value={rank} onChange={(e) => setRank(Number(e.target.value))} className={SELECT}>
                {RANKS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </label>
          </div>
          <table className="condensed w-full text-left">
            <thead className="text-sm text-ink-soft">
              <tr>
                <th scope="col" className="py-2 pr-2 font-medium">{t.ranges.stat}</th>
                <th scope="col" className="px-2 py-2 text-right font-medium">{t.ranges.positive}</th>
                {shape.endsWith('1-') && <th scope="col" className="py-2 pl-2 text-right font-medium">{t.ranges.negative}</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-veil-high border-y border-veil-high">
              {rangeRows(weapon, shape, rank).map(({ slug, positive, negative, unlikely }) => (
                <tr key={slug}>
                  <th scope="row" className="py-2 pr-2 leading-tight font-medium">
                    {attributeName(slug, lang, weapon.weaponClass)}
                    {unlikely && <span className="text-sm font-normal text-hold"> {t.ranges.rare}</span>}
                    {ATTRIBUTES[slug]!.spliced && <span className="text-sm font-normal text-ink-soft"> {t.attributes.spliced}</span>}
                  </th>
                  <td className="px-2 py-2 text-right whitespace-nowrap">{span(slug, positive)}</td>
                  {shape.endsWith('1-') && <td className="py-2 pl-2 text-right whitespace-nowrap">{span(slug, negative)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </details>
  );
}
