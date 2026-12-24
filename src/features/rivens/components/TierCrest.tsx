import type { Tier } from '../utils/score.ts';

/** Asas por lado: a nota também se lê pela forma, não só pela cor. */
const WINGS: Record<Tier, number> = { C: 0, B: 1, A: 2, S: 3 };

/** Emblema da nota. O metal vem de `data-tier` na moldura da carta. */
export function TierCrest({ tier }: { tier: Tier }) {
  return (
    <svg viewBox="0 0 120 72" className="tier-crest h-18 w-30 shrink-0" role="img" aria-label={tier}>
      <defs>
        <linearGradient id="tier-metal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--metal-light)" />
          <stop offset="0.55" stopColor="var(--metal)" />
          <stop offset="1" stopColor="var(--metal-dark)" />
        </linearGradient>
      </defs>
      {Array.from({ length: WINGS[tier] }, (_, i) => {
        const x = 30 - i * 10;
        const reach = 20 - i * 5;
        const wing = `M${x} ${36 - reach} L${x - 7} ${36 - reach + 5} L${x - 7} ${36 + reach - 9} L${x} ${36 + reach} Z`;
        return (
          <g key={i} fill="url(#tier-metal)">
            <path d={wing} />
            <path d={wing} transform="matrix(-1 0 0 1 120 0)" />
          </g>
        );
      })}
      <path d="M60 4 L86 19 V53 L60 68 L34 53 V19 Z" fill="var(--veil)" stroke="url(#tier-metal)" strokeWidth="4" strokeLinejoin="round" />
      <text x="60" y="50" textAnchor="middle" fontSize="40" fontWeight="700" fill="var(--ink)">{tier}</text>
    </svg>
  );
}
