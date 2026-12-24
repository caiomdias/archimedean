import { Check, Dices, Flame, Hourglass, Store } from 'lucide-react';
import type { ReactNode } from 'react';
import { useI18n } from '../../../i18n/index.ts';
import { attributeName } from '../data/attributeNames.ts';
import { PRICES_AT } from '../data/weapons.ts';
import type { PriceStats, RivenWeapon } from '../types/index.ts';
import type { EvaluatedDraft } from '../utils/draft.ts';
import { MAX_RANK } from '../utils/roll.ts';
import { TIER_CUTS, type RollScore } from '../utils/score.ts';
import { triage, type Verdict } from '../utils/triage.ts';
import { TierCrest } from './TierCrest.tsx';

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

/** Quatro trechos, um por nota: mostra também quanto falta para a próxima. */
function ScoreBar({ score }: { score: number }) {
  const edges = [0, TIER_CUTS.B, TIER_CUTS.A, TIER_CUTS.S, 100];
  return (
    <div aria-hidden className="my-2 flex gap-1">
      {edges.slice(1).map((end, i) => {
        const start = edges[i]!;
        const filled = Math.min(1, Math.max(0, (score - start) / (end - start)));
        return (
          <span key={end} className="h-1.5 overflow-hidden rounded-full bg-veil-high" style={{ flexGrow: end - start }}>
            <span className="block h-full bg-(--metal)" style={{ width: `${filled * 100}%` }} />
          </span>
        );
      })}
    </div>
  );
}

/** O Riven montado como carta de mod, com a decisão no topo. */
export function RivenCard({ weapon, result, onClear, children }: Props) {
  const { t, lang } = useI18n();
  const name = (slug: string) => attributeName(slug, lang, weapon.weaponClass);
  const suspect = result.tooManyPositives?.suspect;
  const { verdict, reasons } = triage(weapon, result.score?.tier);
  const { className, icon: Icon } = LOOK[verdict];
  const { entries, config, score, rank, otherRanks, missing } = result;
  const grade = (s: RollScore) => `${s.tier} (${s.score})`;
  const price = (p: PriceStats | null) => (p ? `${new Intl.NumberFormat(t.locale).format(p.median)}p` : t.price.none);

  const guidance = !entries.length ? t.card.pick
    : result.tooManyNegatives ? t.card.twoNegatives
    : suspect ? t.card.suspect(name(suspect.slug), suspect.raw, suspect.couldBe.map(name))
    : result.tooManyPositives ? t.card.fourPositives
    : !config ? t.card.one
    : entries.some((e) => e.issue) ? t.card.fix
    : t.card.pending;

  return (
    <article data-tier={score?.tier} className="mod-frame">
      <div className="mod-card bg-veil">
        <div aria-live="polite" className={`px-4 pt-6 pb-4 text-on-verdict sm:px-6 ${className}`}>
          <p className="flex items-center gap-2.5 text-3xl leading-none font-bold">
            <Icon size={28} strokeWidth={2.75} className="shrink-0" aria-hidden />
            {t.verdict[verdict]}
          </p>
          <p className="mt-2 font-medium">{reasons.map((r) => t.reason[r]).join(' ')}</p>
          {verdict === 'transmute' && <p className="font-medium">{t.transmuteCost}</p>}
        </div>

        <div className="px-4 py-5 sm:px-6">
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
                <TierCrest key={score.tier} tier={score.tier} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{t.card.score}: {score.score}/100</p>
                  <ScoreBar score={score.score} />
                  {score.harmlessNegative && <p className="text-ink-soft">{t.card.harmless}</p>}
                </div>
              </>
            ) : missing && !entries.some((e) => e.issue) ? (
              <div>
                <p className="text-lg font-semibold">{t.card.missing(missing.positives, missing.negatives)}</p>
                {missing.scores && <p className="text-ink-soft">{t.card.missingScore(grade(missing.scores.worst), grade(missing.scores.best))}</p>}
              </div>
            ) : (
              <p role="status" className={result.tooManyPositives || result.tooManyNegatives ? 'text-hold' : 'text-ink-soft'}>{guidance}</p>
            )}
          </div>

          {entries.length > 0 && (
            <div className="mt-2 flex items-center justify-between gap-3 text-sm text-ink-soft">
              <span>{config && t.card.reads(config.replace('+1', '+ 1'))}{config && rank < MAX_RANK && `. ${t.card.rank(rank, otherRanks)}`}</span>
              <button type="button" onClick={onClear} className="min-h-11 shrink-0 rounded-md px-2 underline underline-offset-4 hover:text-ink">{t.card.clear}</button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
