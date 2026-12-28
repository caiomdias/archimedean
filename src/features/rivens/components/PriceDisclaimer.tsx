import { InfoTip } from '../../../components/ui/InfoTip.tsx';
import { useI18n } from '../../../i18n/index.ts';
import { PRICES_AT } from '../data/weapons.ts';

/** Acompanha todo preço do app: diz que é referência e, no "i", de onde ele vem. */
export function PriceDisclaimer({ about }: { about: string }) {
  const { t } = useI18n();
  const week = PRICES_AT && t.price.week(new Date(PRICES_AT).toLocaleDateString(t.locale, { timeZone: 'UTC' }));
  return (
    <div className="flex items-center text-sm text-ink-soft">
      <p>{t.price.reference}</p>
      <InfoTip label={t.price.about} text={[about, t.price.notOffer, week].filter(Boolean).join(' ')} />
    </div>
  );
}
