import type { EntryIssue } from '../features/rivens/utils/draft.ts';
import type { Reason, Verdict } from '../features/rivens/utils/triage.ts';

export type Lang = 'pt' | 'en';

const pt = {
  locale: 'pt-BR',
  nav: { main: 'Módulos', rivens: 'Rivens', farm: 'Farm e craft', syndicates: 'Sindicatos', liches: 'Liches e Coda', market: 'Mercado', soon: 'Em breve', collapse: 'Recolher menu', expand: 'Expandir menu' },
  topbar: { search: 'Buscar arma', noWeapon: 'Nenhuma arma com esse nome', language: 'Mudar para inglês', toLight: 'Usar tema claro', toDark: 'Usar tema escuro' },
  empty: { title: 'Qual é a arma do Riven?', body: 'Digite o nome na busca ou cole o texto do Riven. A decisão aparece na hora.' },
  paste: {
    label: 'Colar texto do Riven', placeholder: 'Cole o texto do Riven, ex.: Akarius 144.7Multi 104.5Viral -94.3StatusD', read: 'Ler texto',
    done: (weapon: string, n: number) => `Li ${weapon} com ${n} ${n === 1 ? 'atributo' : 'atributos'}.`,
    image: 'Isso é uma imagem, e o app ainda não lê prints. Cole o texto do Riven.',
    assumed: (weapon: string) => `O texto não traz uma arma conhecida, então usei ${weapon}. Confira.`,
    noWeapon: 'Não achei a arma no texto. Escolha a arma na busca e cole de novo.',
    noAttributes: 'Não achei atributos no texto. O formato é valor e nome, como 144.7 Multishot.',
    guess: (label: string, name: string) => `Entendi "${label}" como ${name}. Confira.`,
    unread: (parts: string) => `Não entendi: ${parts}.`,
  },
  verdict: { keep: 'Guardar ou vender', 'god-roll-only': 'Depende do roll', 'check-market': 'Confira o mercado', reroll: 'Vale rerolar', transmute: 'Pode transmutar' } satisfies Record<Verdict, string>,
  reason: {
    incarnon: 'A arma tem Incarnon.',
    'high-price': 'Preço alto mesmo sem reroll.',
    'mid-price': 'Sem um roll bom, esta arma vale pouco. Preencha os atributos para avaliar.',
    'low-price': 'Vale pouco sem reroll.',
    'thin-data': 'Poucas trocas na semana, então o preço pode enganar.',
    'no-data': 'Sem troca registrada na semana. Confira o mercado antes de se desfazer.',
    'good-roll': 'O roll é bom para esta arma.',
    'weak-roll': 'O roll atual é fraco para esta arma.',
  } satisfies Record<Reason, string>,
  transmuteCost: 'Junte 4 Rivens e 1 Riven Transmuter para gerar um velado.',
  price: { unrolled: 'Sem reroll', rerolled: 'Com reroll', none: 'sem dado', source: (d: string) => `Mediana de trocas no PC, semana publicada em ${d}` },
  attributes: { title: 'Atributos', filter: 'Filtrar atributos', none: 'Nenhum atributo com esse nome', spliced: 'Splicing', full: 'O Riven já tem 4 atributos. Remova um para trocar.' },
  card: {
    pick: 'Escolha os atributos do Riven na lista.', one: 'Um Riven tem pelo menos 2 atributos positivos.', twoNegatives: 'Um Riven tem no máximo 1 atributo negativo. Confira os sinais.',
    missing: (positives: number, negatives: number) => {
      const parts = [positives && `${positives} ${positives === 1 ? 'positivo' : 'positivos'}`, negatives && `${negatives} negativo`].filter(Boolean);
      return `${positives + negatives === 1 ? 'Falta' : 'Faltam'} ${parts.join(' e ')}.`;
    },
    missingScore: (worst: string, best: string) => `Conforme o que for, a nota vai de ${worst} a ${best}.`,
    reads: (c: string) => `Lendo como ${c}`, rank0: 'Valores de rank 0', value: 'Valor de', remove: 'Remover', clear: 'Limpar atributos', negative: 'Negativo', to: 'a',
    score: 'Nota do roll', pending: 'Preencha todos os valores para ver a nota.', fix: 'Corrija os valores marcados para ver a nota.', harmless: 'Negativo inofensivo',
  },
  issue: {
    'invalid-number': 'Digite só o número, como 95.5.',
    'cannot-be-negative': 'Este atributo nunca é negativo.',
    'out-of-range': 'Fora do possível. Confira o valor ou se falta um atributo.',
  } satisfies Record<EntryIssue, string>,
};

export type Messages = typeof pt;

const en: Messages = {
  locale: 'en-US',
  nav: { main: 'Modules', rivens: 'Rivens', farm: 'Farm & craft', syndicates: 'Syndicates', liches: 'Liches & Coda', market: 'Market', soon: 'Soon', collapse: 'Collapse menu', expand: 'Expand menu' },
  topbar: { search: 'Search weapon', noWeapon: 'No weapon with that name', language: 'Switch to Portuguese', toLight: 'Use light theme', toDark: 'Use dark theme' },
  empty: { title: 'Which weapon is the Riven for?', body: 'Type its name in the search or paste the Riven text. The verdict shows right away.' },
  paste: {
    label: 'Paste Riven text', placeholder: 'Paste the Riven text, e.g. Akarius 144.7Multi 104.5Viral -94.3StatusD', read: 'Read text',
    done: (weapon, n) => `Read ${weapon} with ${n} ${n === 1 ? 'stat' : 'stats'}.`,
    image: 'That is an image, and the app cannot read screenshots yet. Paste the Riven text.',
    assumed: (weapon) => `The text has no known weapon, so I used ${weapon}. Please check.`,
    noWeapon: 'No weapon found in the text. Pick the weapon in the search and paste again.',
    noAttributes: 'No stats found in the text. The format is value and name, like 144.7 Multishot.',
    guess: (label, name) => `Read "${label}" as ${name}. Please check.`,
    unread: (parts) => `Could not read: ${parts}.`,
  },
  verdict: { keep: 'Keep or sell', 'god-roll-only': 'Depends on the roll', 'check-market': 'Check the market', reroll: 'Worth rerolling', transmute: 'Safe to transmute' },
  reason: {
    incarnon: 'The weapon has an Incarnon form.',
    'high-price': 'High price even unrolled.',
    'mid-price': 'Without a good roll this weapon is worth little. Fill in the stats to rate it.',
    'low-price': 'Worth little unrolled.',
    'thin-data': 'Few trades this week, so the price may mislead.',
    'no-data': 'No trades recorded this week. Check the market before letting it go.',
    'good-roll': 'The roll is good for this weapon.',
    'weak-roll': 'The current roll is weak for this weapon.',
  },
  transmuteCost: 'Combine 4 Rivens and 1 Riven Transmuter for a veiled one.',
  price: { unrolled: 'Unrolled', rerolled: 'Rerolled', none: 'no data', source: (d) => `Median PC trades, week published ${d}` },
  attributes: { title: 'Stats', filter: 'Filter stats', none: 'No stat with that name', spliced: 'Splicing', full: 'The Riven already has 4 stats. Remove one to swap.' },
  card: {
    pick: 'Pick the Riven stats from the list.', one: 'A Riven has at least 2 positive stats.', twoNegatives: 'A Riven has at most 1 negative stat. Check the signs.',
    missing: (positives, negatives) => `Missing: ${[positives && `${positives} positive`, negatives && `${negatives} negative`].filter(Boolean).join(' and ')}.`,
    missingScore: (worst, best) => `Depending on what it is, the score goes from ${worst} to ${best}.`,
    reads: (c) => `Reading as ${c}`, rank0: 'Rank 0 values', value: 'Value of', remove: 'Remove', clear: 'Clear stats', negative: 'Negative', to: 'to',
    score: 'Roll score', pending: 'Fill in every value to see the score.', fix: 'Fix the marked values to see the score.', harmless: 'Harmless negative',
  },
  issue: {
    'invalid-number': 'Type just the number, like 95.5.',
    'cannot-be-negative': 'This stat is never negative.',
    'out-of-range': 'Not possible. Check the value or whether a stat is missing.',
  },
};

export const MESSAGES: Record<Lang, Messages> = { pt, en };
