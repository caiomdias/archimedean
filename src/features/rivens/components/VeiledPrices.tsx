import { useI18n } from '../../../i18n/index.ts';
import { PRICES_AT, VEILED } from '../data/weapons.ts';
import { isThinData } from '../utils/triage.ts';

/** Riven velado ainda não tem nome nem atributos: só dá para mostrar o preço do tipo. */
export function VeiledPrices() {
  const { t } = useI18n();
  const format = new Intl.NumberFormat(t.locale);
  return (
    <article className="mod-frame max-w-xl">
      <div className="mod-card bg-veil px-4 py-6 sm:px-6">
        <h1 className="text-2xl font-semibold text-riven">{t.veiled.name}</h1>
        <p className="mt-1 text-ink-soft">{t.veiled.body}</p>
        <dl className="mt-4 divide-y divide-veil-high border-y border-veil-high">
          {VEILED.map(({ type, price }) => (
            <div key={type} className="flex min-h-11 items-center gap-4">
              <dt>{t.veiled.types[type]}</dt>
              {isThinData(price) && <dd className="text-sm text-hold">{t.veiled.thin}</dd>}
              <dd className="ml-auto font-semibold">{format.format(price.median)}p</dd>
            </div>
          ))}
        </dl>
        {PRICES_AT && <p className="mt-3 text-sm text-ink-soft">{t.veiled.source(new Date(PRICES_AT).toLocaleDateString(t.locale, { timeZone: 'UTC' }))}</p>}
      </div>
    </article>
  );
}
