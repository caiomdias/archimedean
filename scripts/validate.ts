/** Confere a fórmula contra anúncios reais do warframe.market, por classe e sinal. */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { setTimeout } from 'node:timers/promises';
import { checkAttribute, rollConfig } from '../src/features/rivens/utils/roll.ts';
import type { RivenSnapshot } from '../src/features/rivens/types/index.ts';
import { AUCTIONS_URL, get } from './sources.ts';

interface Auction {
  created: string;
  item: { mod_rank: number; attributes: { url_name: string; value: number; positive: boolean }[] };
}

/** Por volta de 2026-12-10 a base de dano físico foi de ~120 para 180; anúncio anterior guarda o valor velho. */
const CURRENT_VALUES_SINCE = '2026-12-12';

const SAMPLE = [
  'torid', 'verglas', 'dread', 'boar', 'kohm', 'lex', 'tombfinger', 'imperator',
  'magistar', 'nikana', 'plague_kripath', 'ack_and_brunt',
];
const snapshot = JSON.parse(await readFile(new URL('../src/features/rivens/data/snapshot.json', import.meta.url), 'utf8')) as RivenSnapshot;

const CACHE = new URL('../.cache/auctions/', import.meta.url);
await mkdir(CACHE, { recursive: true });

/** Usa o cache em .cache/auctions; apague a pasta para baixar de novo. */
async function loadAuctions(slug: string): Promise<Auction[]> {
  const file = new URL(`${slug}.json`, CACHE);
  let text = await readFile(file, 'utf8').catch(() => null);
  if (text === null) {
    text = await (await get(AUCTIONS_URL + slug)).text();
    await writeFile(file, text);
    // A API responde 429 a rajadas.
    await setTimeout(1000);
  }
  return (JSON.parse(text) as { payload: { auctions: Auction[] } }).payload.auctions;
}

interface Tally { ok: number; total: number; misses: string[] }
const byClass = new Map<string, Tally>();
const byAttribute = new Map<string, Tally>();
const skipped = { old: 0, placeholder: 0, invalid: 0 };

function count(map: Map<string, Tally>, key: string, ok: boolean, detail: string) {
  const t = map.get(key) ?? { ok: 0, total: 0, misses: [] };
  t.total++;
  if (ok) t.ok++;
  else t.misses.push(detail);
  map.set(key, t);
}

for (const slug of SAMPLE) {
  const weapon = snapshot.weapons.find((w) => w.slug === slug);
  if (!weapon) throw new Error(`Arma fora do snapshot: ${slug}`);
  const auctions = await loadAuctions(slug);
  for (const { item, created } of auctions) {
    if (created < CURRENT_VALUES_SINCE) { skipped.old++; continue; }
    const attributes = item.attributes.map((a) => ({ slug: a.url_name, value: a.value, positive: a.positive }));
    for (const a of attributes) {
      // Vendedor preenche 1 ou 2 só para passar do formulário.
      if (Number.isInteger(a.value) && Math.abs(a.value) <= 2) { skipped.placeholder++; continue; }
      try {
        const config = rollConfig(attributes);
        // O rank do anúncio costuma vir 0 com valores de rank 8 (e vice-versa): aceita os dois.
        const checks = [item.mod_rank, 8, 0].map((rank) => checkAttribute(a, weapon.weaponClass, config, rank));
        const ok = checks.some((c) => c.inRange);
        const detail = `${slug} r${item.mod_rank} ${config}: ${a.value} em ${checks[1]!.worst.toFixed(2)}..${checks[1]!.best.toFixed(2)} (r8)`;
        const sign = a.positive ? '+' : '-';
        count(byClass, `${weapon.weaponClass} ${sign}`, ok, detail);
        count(byAttribute, `${weapon.weaponClass} ${a.slug} ${sign}`, ok, detail);
      } catch {
        skipped.invalid++;
      }
    }
  }
}

const percent = (t: Tally) => `${t.ok}/${t.total} (${((t.ok / t.total) * 100).toFixed(0)}%)`;
for (const [key, t] of [...byClass].sort()) console.log(key.padEnd(10), percent(t));
console.log(`Ignorados: ${skipped.old} anúncios antigos, ${skipped.placeholder} de enchimento, ${skipped.invalid} inválidos`);

// Base errada derruba o atributo inteiro; anúncio mal digitado, só casos soltos.
const suspects = [...byAttribute].filter(([, t]) => t.total >= 3 && t.ok / t.total < 0.6);
console.log(suspects.length ? 'Atributos suspeitos:' : 'Nenhum atributo suspeito');
for (const [key, t] of suspects) console.log(`  ${key} ${percent(t)} | ${t.misses.slice(0, 5).join(' | ')}`);
const covered = [...byAttribute].filter(([, t]) => t.ok >= 3).length;
console.log(`${covered} de ${byAttribute.size} combinações classe/atributo/sinal com 3 ou mais acertos`);
