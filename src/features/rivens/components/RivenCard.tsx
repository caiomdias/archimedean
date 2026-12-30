import { Check, Dices, Flame, Hourglass, Store } from 'lucide-react';
import type { ReactNode } from 'react';
import { InfoTip } from '../../../components/ui/InfoTip.tsx';
import { useI18n } from '../../../i18n/index.ts';
import { attributeName } from '../data/attributeNames.ts';
import type { PriceStats, RivenWeapon } from '../types/index.ts';
import { shownSign, withoutSign, type EvaluatedDraft } from '../utils/draft.ts';
import { MAX_RANK } from '../utils/roll.ts';
import { TIER_CUTS, type RollScore } from '../utils/score.ts';
import { triage, type Verdict } from '../utils/triage.ts';
import { CopyLink } from './CopyLink.tsx';
import { PriceDisclaimer } from './PriceDisclaimer.tsx';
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
  /** Em tela estreita, a carta encolhe enquanto o Riven é montado. */
  compact: boolean;
  searching: boolean;
  onExpand: () => void;
  onStopSearch: () => void;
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
export function RivenCard({ weapon, result, compact, searching, onExpand, onStopSearch, onClear, children }: Props) {
  const { t, lang } = useI18n();
  const name = (slug: string) => attributeName(slug, lang, weapon.weaponClass);
  const suspect = result.tooManyPositives?.suspect;
  const { verdict, reasons } = triage(weapon, result.score?.tier);
  const { className, icon: Icon } = LOOK[verdict];
  const { entries, config, score, rank, otherRanks, missing } = result;
  const grade = (s: RollScore) => `${s.tier} (${s.score})`;
  const price = (p: PriceStats | null) => (p ? `${new Intl.NumberFormat(t.locale).format(p.median)}p` : t.price.none);

  const inCompact = compact ? '@max-2xl:hidden' : '';
  const inSearch = searching ? '@max-2xl:hidden' : '';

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
        <div aria-live="polite" className={`flex items-center gap-3 px-4 text-on-verdict sm:px-6 ${compact ? '@max-2xl:py-2.5 @2xl:pt-6 @2xl:pb-4' : 'pt-6 pb-4'} ${className}`}>
          <div className="min-w-0 flex-1">
          <p className={`flex items-center gap-2.5 leading-none font-bold ${compact ? '@max-2xl:text-lg @2xl:text-3xl' : 'text-3xl @max-2xl:text-2xl'}`}>
            <Icon size={28} strokeWidth={2.75} className={`shrink-0 ${compact ? '@max-2xl:size-5' : ''}`} aria-hidden />
            <span>{compact && <span className="@2xl:hidden">{weapon.name}: </span>}{t.verdict[verdict]}</span>
          </p>
          <p className={`mt-2 font-medium ${inCompact}`}>{reasons.map((r) => t.reason[r]).join(' ')}</p>
          {verdict === 'transmute' && <p className={`font-medium ${inCompact}`}>{t.transmuteCost}</p>}
          </div>
          {score && (
            <p className="shrink-0 rounded-md bg-veil px-2.5 py-1 text-center leading-none font-bold text-ink @2xl:hidden" aria-label={`${t.card.score}: ${grade(score)}`}>
              <span className={compact ? 'text-lg' : 'block text-2xl'}>{score.tier}</span>{' '}
              <span className="text-sm font-semibold text-ink-soft">{score.score}</span>
            </p>
          )}
        </div>

        <div className={`px-4 sm:px-6 ${compact ? '@max-2xl:py-2 @2xl:py-5' : 'py-5'}`}>
          {searching && (
            <button type="button" onClick={onStopSearch} className="min-h-11 w-full text-left leading-tight text-ink-soft @2xl:hidden">
              {t.card.soFar(entries.length)}{entries.map((e) => ` ${name(e.slug)} ${shownSign(e)}${withoutSign(e)}`).join(',')}
            </button>
          )}
          <div className={inCompact}>
          <h1 className="text-2xl font-semibold text-riven">{weapon.name}</h1>
          <dl className="mt-1 flex flex-wrap gap-x-6 text-ink-soft">
            <div className="flex gap-1.5"><dt>{t.price.unrolled}</dt><dd className="font-semibold text-ink">{price(weapon.unrolled)}</dd></div>
            <div className="flex gap-1.5"><dt>{t.price.rerolled}</dt><dd className="font-semibold text-ink">{price(weapon.rerolled)}</dd></div>
          </dl>
          <PriceDisclaimer about={t.price.source} />
          </div>

          {entries.length > 0 && <ul className={`divide-y divide-veil-high border-y border-veil-high ${compact ? '@max-2xl:border-t-0 @2xl:mt-4' : 'mt-4'} ${inSearch}`}>{children}</ul>}
          {entries.some((e) => e.quality !== null) && (
            <div className={`flex items-center text-sm text-ink-soft ${inCompact}`}>
              <p>{t.card.letter}</p>
              <InfoTip label={t.card.aboutLetter} text={t.card.letterMeaning} />
            </div>
          )}

          <div className={`flex items-center gap-4 ${compact ? '@max-2xl:mt-2 @2xl:mt-4 @2xl:min-h-16' : 'mt-4 min-h-16'} ${inSearch}`}>
            {score ? (
              <>
                <div className="@max-2xl:hidden"><TierCrest key={score.tier} tier={score.tier} /></div>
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
            <div className={`flex flex-wrap items-center justify-between gap-x-3 text-sm text-ink-soft ${compact ? '@2xl:mt-2' : 'mt-2'} ${inSearch}`}>
              <span>{config && t.card.reads(config.replace('+1', '+ 1'))}{config && rank < MAX_RANK && `. ${t.card.rank(rank, otherRanks)}`}</span>
              <div className="-mx-2 flex flex-wrap">
                {compact && score && <button type="button" onClick={onExpand} className="min-h-11 shrink-0 rounded-md px-2 underline underline-offset-4 hover:text-ink @2xl:hidden">{t.card.expand}</button>}
                <CopyLink weapon={weapon} draft={entries} />
                <button type="button" onClick={onClear} className="min-h-11 shrink-0 rounded-md px-2 underline underline-offset-4 hover:text-ink">{t.card.clear}</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
