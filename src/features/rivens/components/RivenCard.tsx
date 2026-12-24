import { Check, Dices, Flame, Hourglass, Store } from 'lucide-react';
import type { ReactNode } from 'react';
import { useI18n } from '../../../i18n/index.ts';
import { PRICES_AT } from '../data/weapons.ts';
import type { PriceStats, RivenWeapon } from '../types/index.ts';
import type { EvaluatedDraft } from '../utils/draft.ts';
import type { RollScore } from '../utils/score.ts';
import { triage, type Verdict } from '../utils/triage.ts';

const LOOK: Record<Verdict, { className: string; icon: typeof Check }> = {
  keep: { className: 'bg-keep', icon: Check },
  'god-roll-only': { className: 'bg-hold', icon: Hourglass },
  'check-market': { className: 'bg-hold', icon: Store },
  reroll: { className: 'bg-hold', icon: Dices },
  transmute: { className: 'bg-burn', icon: Flame },
};

interface Props {
  weapon: RivenWeapon;
  result: EvaluatedDraft;
  onClear: () => void;
  children: ReactNode;
}

/** O Riven montado como carta de mod, com a decisão no topo. */
export function RivenCard({ weapon, result, onClear, children }: Props) {
  const { t } = useI18n();
  const { verdict, reasons } = triage(weapon, result.score?.tier);
  const { className, icon: Icon } = LOOK[verdict];
  const { entries, config, score, rank, missing } = result;
  const grade = (s: RollScore) => `${s.tier} (${s.score})`;
  const price = (p: PriceStats | null) => (p ? `${new Intl.NumberFormat(t.locale).format(p.median)}p` : t.price.none);

  const guidance = !entries.length ? t.card.pick
    : result.tooManyNegatives ? t.card.twoNegatives
    : !config ? t.card.one
    : entries.some((e) => e.issue) ? t.card.fix
    : t.card.pending;

  return (
    <article className="mod-card bg-veil">
      <div aria-live="polite" className={`px-6 pt-6 pb-4 text-on-verdict ${className}`}>
        <p className="flex items-center gap-2.5 text-3xl leading-none font-bold">
          <Icon size={28} strokeWidth={2.75} className="shrink-0" aria-hidden />
          {t.verdict[verdict]}
        </p>
        <p className="mt-2 font-medium">{reasons.map((r) => t.reason[r]).join(' ')}</p>
        {verdict === 'transmute' && <p className="font-medium">{t.transmuteCost}</p>}
      </div>

      <div className="px-6 py-5">
        <h1 className="text-2xl font-semibold text-riven">{weapon.name}</h1>
        <dl className="mt-1 flex flex-wrap gap-x-6 text-ink-soft">
          <div className="flex gap-1.5"><dt>{t.price.unrolled}</dt><dd className="font-semibold text-ink">{price(weapon.unrolled)}</dd></div>
          <div className="flex gap-1.5"><dt>{t.price.rerolled}</dt><dd className="font-semibold text-ink">{price(weapon.rerolled)}</dd></div>
        </dl>
        {PRICES_AT && <p className="text-sm text-ink-soft">{t.price.source(new Date(PRICES_AT).toLocaleDateString(t.locale, { timeZone: 'UTC' }))}</p>}

        {entries.length > 0 && <ul className="mt-4 divide-y divide-veil-high border-y border-veil-high">{children}</ul>}

        <div className="mt-4 flex min-h-16 items-center gap-4">
          {score ? (
            <>
              <span className="text-6xl leading-none font-bold">{score.tier}</span>
              <div>
                <p className="font-semibold">{t.card.score}: {score.score}/100</p>
                {score.harmlessNegative && <p className="text-ink-soft">{t.card.harmless}</p>}
              </div>
            </>
          ) : missing && !entries.some((e) => e.issue) ? (
            <div>
              <p className="text-lg font-semibold">{t.card.missing(missing.positives, missing.negatives)}</p>
              {missing.scores && <p className="text-ink-soft">{t.card.missingScore(grade(missing.scores.worst), grade(missing.scores.best))}</p>}
            </div>
          ) : (
            <p className="text-ink-soft">{guidance}</p>
          )}
        </div>

        {entries.length > 0 && (
          <div className="mt-2 flex items-center justify-between gap-3 text-sm text-ink-soft">
            <span>{config && t.card.reads(config.replace('+1', '+ 1'))}{config && rank === 0 && `. ${t.card.rank0}`}</span>
            <button type="button" onClick={onClear} className="min-h-11 shrink-0 rounded-md px-2 underline underline-offset-4 hover:text-ink">{t.card.clear}</button>
          </div>
        )}
      </div>
    </article>
  );
}
