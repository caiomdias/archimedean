import type { EntryIssue } from '../features/rivens/utils/draft.ts';
import type { VeiledType } from '../features/rivens/types/index.ts';
import type { RollConfig } from '../features/rivens/utils/roll.ts';
import type { Reason, Verdict } from '../features/rivens/utils/triage.ts';

export type Lang = 'pt' | 'en';

const pt = {
  locale: 'pt-BR',
  nav: { main: 'Módulos', rivens: 'Rivens', collapse: 'Recolher menu', expand: 'Expandir menu' },
  tagline: 'Ferramentas de fã para Warframe',
  topbar: { language: 'Mudar para inglês', toLight: 'Usar tema claro', toDark: 'Usar tema escuro' },
  empty: {
    title: 'Qual é o seu Riven?', body: 'Digite o nome do Riven, ou cole o texto ou o print dele.',
    example: 'Exemplos: Akarius, Verglas, ou Akarius 144.7Multi 104.5Viral -94.3StatusD',
  },
  input: {
    label: 'Nome ou texto do Riven', stats: (n: number) => `Ler ${n} ${n === 1 ? 'atributo' : 'atributos'}`,
    empty: 'Não achei esse Riven. Confira o nome, ou comece o texto por ele.',
    pick: 'Escolher um print', camera: 'Tirar foto',
    steps: { loading: 'Baixando o leitor de imagens, cerca de 14 MB. Só na primeira vez.', reading: 'Lendo a imagem.' },
    imageEmpty: 'Não achei um Riven nesse print. Recorte só o card, com os valores visíveis, e tente de novo.',
    photoEmpty: 'Não achei um Riven nessa foto. Chegue mais perto, com o card inteiro, reto e sem reflexo, e tente de novo.',
    imageFailed: 'Não consegui ler a imagem. Confira a conexão e tente de novo, ou digite os valores.',
  },
  reading: {
    done: (weapon: string, n: number) => `Li ${weapon} com ${n} ${n === 1 ? 'atributo' : 'atributos'}.`,
    assumed: (weapon: string) => `O texto não traz um nome conhecido, então usei ${weapon}. Confira.`,
    guess: (label: string, name: string) => `Entendi "${label}" como ${name}. Confira.`,
    unread: (parts: string) => `Não entendi: ${parts}.`,
    checkPrint: 'Confira os valores com a imagem.', showPrint: 'Ver a imagem', printAlt: 'Imagem do Riven',
  },
  verdict: { keep: 'Guardar ou vender', 'god-roll-only': 'Depende do roll', 'check-market': 'Confira o mercado', reroll: 'Vale rerolar', transmute: 'Pode transmutar' } satisfies Record<Verdict, string>,
  reason: {
    incarnon: 'Tem forma Incarnon.',
    'high-price': 'Preço alto mesmo sem reroll.',
    'mid-price': 'Sem um roll bom, este Riven vale pouco. Preencha os atributos para avaliar.',
    'low-price': 'Vale pouco sem reroll.',
    'thin-data': 'Poucas trocas na semana, então o preço pode enganar.',
    'no-data': 'Sem troca registrada na semana. Confira o mercado antes de se desfazer.',
    'good-roll': 'O roll é bom para este Riven.',
    'weak-roll': 'O roll atual é fraco para este Riven.',
  } satisfies Record<Reason, string>,
  transmuteCost: 'Junte 4 Rivens e 1 Riven Transmuter para gerar um velado.',
  price: { unrolled: 'Sem reroll', rerolled: 'Com reroll', none: 'sem dado', reference: 'Preço de referência', about: 'Sobre o preço', source: 'Mediana das trocas de Rivens com este nome no PC, qualquer que seja o roll.', notOffer: 'Não é oferta nem garantia de venda.', week: (d: string) => `Dados da Digital Extremes, semana publicada em ${d}.` },
  veiled: {
    name: 'Riven velado', detail: 'preço por tipo', thin: 'poucas trocas',
    body: 'Ainda não tem nome nem atributos, então não há nota. O preço depende só do tipo.',
    types: { rifle: 'Rifle', shotgun: 'Escopeta', pistol: 'Pistola', melee: 'Corpo a corpo', archgun: 'Archgun', kitgun: 'Kitgun', zaw: 'Zaw' } as Record<VeiledType, string>,
    source: 'Mediana das trocas de Rivens velados no PC. Tipo sem troca na semana não aparece.',
  },
  readLog: {
    on: 'Para melhorar a leitura de prints, o app envia o texto lido do card, a avaliação mostrada e as correções que você fizer. A imagem não sai do seu aparelho.',
    off: 'O envio das leituras de print está desligado.', turnOff: 'Desligar envio', turnOn: 'Ligar envio',
  },
  footer: {
    prices: 'Preços:', pricesLink: 'estatística semanal da Digital Extremes (PC)',
    meaning: 'São a mediana das trocas de Rivens com o mesmo nome, uma referência, não uma oferta. A nota do roll é cálculo deste app.',
    weapons: 'Outros dados:', and: 'e',
    fan: 'Projeto de fã, sem vínculo com a Digital Extremes.',
    how: 'Como a nota é calculada', contribute: 'Código e contribuições no GitHub',
  },
  attributes: { title: 'Atributos', filter: 'Filtrar atributos', none: 'Nenhum atributo com esse nome', spliced: 'Splicing', full: 'O Riven já tem 4 atributos. Remova um para trocar.' },
  ranges: {
    title: 'Faixas possíveis', shape: 'Formato do Riven', rank: 'Rank', stat: 'Atributo', positive: 'Positivo', negative: 'Negativo', none: 'não existe', rare: 'raro',
    shapes: { '3+1-': '3 positivos, 1 negativo', '3+': '3 positivos', '2+1-': '2 positivos, 1 negativo', '2+': '2 positivos' } as Record<RollConfig, string>,
  },
  card: {
    pick: 'Escolha os atributos do Riven na lista.', one: 'Um Riven tem pelo menos 2 atributos positivos.', twoNegatives: 'Um Riven tem no máximo 1 atributo negativo. Confira os sinais.',
    fourPositives: 'Um Riven tem no máximo 3 positivos. Confira qual dos 4 é o negativo.',
    suspect: (name: string, raw: string, couldBe: string[]) =>
      `${name} ${raw} não cabe neste Riven; os outros três cabem. O quarto atributo é o negativo: confira o nome e o valor na carta.${couldBe.length ? ` Pelo valor, pode ser ${couldBe.join(' ou ')}.` : ''}`,
    missing: (positives: number, negatives: number) => {
      const parts = [positives && `${positives} ${positives === 1 ? 'positivo' : 'positivos'}`, negatives && `${negatives} negativo`].filter(Boolean);
      return `${positives + negatives === 1 ? 'Falta' : 'Faltam'} ${parts.join(' e ')}.`;
    },
    missingScore: (worst: string, best: string) => `Conforme o que for, a nota vai de ${worst} a ${best}.`,
    reads: (c: string) => `Lendo como ${c}`, rank: (rank: number, others: number[]) => `Valores de rank ${rank}${others.length ? `. Também cabem no ${others.join(' e no ')}` : ''}`,
    unlikely: 'Raro neste Riven: menos de 25% do dano de base é desse tipo. Confira o nome na carta.', value: 'Valor de', remove: 'Remover', clear: 'Limpar atributos', negative: 'Negativo', positive: 'Positivo', to: 'a',
    toggleSign: (name: string, side: string) => `${name}: ${side.toLowerCase()}. Trocar o sinal`,
    soFar: (n: number) => (n ? `${n} de 4:` : 'Nenhum atributo ainda. Escolha abaixo.'), expand: 'Ver tudo',
    inferredNegative: 'Lido como negativo: só assim os valores cabem. Confira na carta.',
    score: 'Nota do roll', pending: 'Preencha todos os valores para ver a nota.', fix: 'Corrija os valores marcados para ver a nota.', harmless: 'Negativo inofensivo',
    letter: 'Letra de cada atributo: S a F', aboutLetter: 'Sobre a letra',
    letterMeaning: 'Diz quão alto o valor saiu dentro da faixa possível. No negativo, S é a menor perda. Não diz se o atributo serve para a arma: isso está na nota do roll.',
    copyLink: 'Copiar link', copied: 'Link copiado', copyFailed: 'Copie o endereço da página',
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
  nav: { main: 'Modules', rivens: 'Rivens', collapse: 'Collapse menu', expand: 'Expand menu' },
  tagline: 'Fan-made tools for Warframe',
  topbar: { language: 'Switch to Portuguese', toLight: 'Use light theme', toDark: 'Use dark theme' },
  empty: {
    title: 'What is your Riven?', body: 'Type the Riven name, or paste its text or screenshot.',
    example: 'Examples: Akarius, Verglas, or Akarius 144.7Multi 104.5Viral -94.3StatusD',
  },
  input: {
    label: 'Riven name or text', stats: (n) => `Read ${n} ${n === 1 ? 'stat' : 'stats'}`,
    empty: 'Riven not found. Check the name, or start the text with it.',
    pick: 'Choose a screenshot', camera: 'Take photo',
    steps: { loading: 'Downloading the image reader, about 14 MB. Only the first time.', reading: 'Reading the image.' },
    imageEmpty: 'No Riven found in that screenshot. Crop just the card, with the values visible, and try again.',
    photoEmpty: 'No Riven found in that photo. Move closer, with the whole card straight and free of glare, and try again.',
    imageFailed: 'Could not read the image. Check the connection and try again, or type the values.',
  },
  reading: {
    done: (weapon, n) => `Read ${weapon} with ${n} ${n === 1 ? 'stat' : 'stats'}.`,
    assumed: (weapon) => `The text has no known name, so I used ${weapon}. Please check.`,
    guess: (label, name) => `Read "${label}" as ${name}. Please check.`,
    unread: (parts) => `Could not read: ${parts}.`,
    checkPrint: 'Check the values against the image.', showPrint: 'Show the image', printAlt: 'Riven image',
  },
  verdict: { keep: 'Keep or sell', 'god-roll-only': 'Depends on the roll', 'check-market': 'Check the market', reroll: 'Worth rerolling', transmute: 'Safe to transmute' },
  reason: {
    incarnon: 'It has an Incarnon form.',
    'high-price': 'High price even unrolled.',
    'mid-price': 'Without a good roll this Riven is worth little. Fill in the stats to rate it.',
    'low-price': 'Worth little unrolled.',
    'thin-data': 'Few trades this week, so the price may mislead.',
    'no-data': 'No trades recorded this week. Check the market before letting it go.',
    'good-roll': 'The roll is good for this Riven.',
    'weak-roll': 'The current roll is weak for this Riven.',
  },
  transmuteCost: 'Combine 4 Rivens and 1 Riven Transmuter for a veiled one.',
  price: { unrolled: 'Unrolled', rerolled: 'Rerolled', none: 'no data', reference: 'Reference price', about: 'About the price', source: 'Median PC trades of Rivens with this name, whatever the roll.', notOffer: 'Not an offer or a guaranteed sale.', week: (d) => `Data from Digital Extremes, week published ${d}.` },
  veiled: {
    name: 'Veiled Riven', detail: 'price by type', thin: 'few trades',
    body: 'It has no name or stats yet, so there is no score. The price depends only on the type.',
    types: { rifle: 'Rifle', shotgun: 'Shotgun', pistol: 'Pistol', melee: 'Melee', archgun: 'Archgun', kitgun: 'Kitgun', zaw: 'Zaw' },
    source: 'Median PC trades of veiled Rivens. Types with no trades that week are not listed.',
  },
  readLog: {
    on: 'To improve screenshot reading, the app sends the text read from the card, the rating shown and any corrections you make. The image never leaves your device.',
    off: 'Sending of screenshot readings is off.', turnOff: 'Turn off sending', turnOn: 'Turn on sending',
  },
  footer: {
    prices: 'Prices:', pricesLink: 'Digital Extremes weekly stats (PC)',
    meaning: 'They are the median of trades of Rivens with the same name, a reference, not an offer. The roll score is this app\'s own calculation.',
    weapons: 'Other data:', and: 'and',
    fan: 'Fan project, not affiliated with Digital Extremes.',
    how: 'How the score works (in Portuguese)', contribute: 'Code and contributions on GitHub',
  },
  attributes: { title: 'Stats', filter: 'Filter stats', none: 'No stat with that name', spliced: 'Splicing', full: 'The Riven already has 4 stats. Remove one to swap.' },
  ranges: {
    title: 'Possible ranges', shape: 'Riven shape', rank: 'Rank', stat: 'Stat', positive: 'Positive', negative: 'Negative', none: 'none', rare: 'rare',
    shapes: { '3+1-': '3 positive, 1 negative', '3+': '3 positive', '2+1-': '2 positive, 1 negative', '2+': '2 positive' },
  },
  card: {
    pick: 'Pick the Riven stats from the list.', one: 'A Riven has at least 2 positive stats.', twoNegatives: 'A Riven has at most 1 negative stat. Check the signs.',
    fourPositives: 'A Riven has at most 3 positive stats. Check which of the 4 is the negative.',
    suspect: (name, raw, couldBe) =>
      `${name} ${raw} does not fit this Riven; the other three do. The fourth stat is the negative: check its name and value on the card.${couldBe.length ? ` From the value, it could be ${couldBe.join(' or ')}.` : ''}`,
    missing: (positives, negatives) => `Missing: ${[positives && `${positives} positive`, negatives && `${negatives} negative`].filter(Boolean).join(' and ')}.`,
    missingScore: (worst, best) => `Depending on what it is, the score goes from ${worst} to ${best}.`,
    reads: (c) => `Reading as ${c}`, rank: (rank, others) => `Rank ${rank} values${others.length ? `. They also fit rank ${others.join(' and ')}` : ''}`,
    unlikely: 'Rare on this Riven: less than 25% of the base damage is of this type. Check the name on the card.', value: 'Value of', remove: 'Remove', clear: 'Clear stats', negative: 'Negative', positive: 'Positive', to: 'to',
    toggleSign: (name, side) => `${name}: ${side.toLowerCase()}. Switch the sign`,
    soFar: (n) => (n ? `${n} of 4:` : 'No stats yet. Pick one below.'), expand: 'Show all',
    inferredNegative: 'Read as negative: the values only fit that way. Check the card.',
    score: 'Roll score', pending: 'Fill in every value to see the score.', fix: 'Fix the marked values to see the score.', harmless: 'Harmless negative',
    letter: 'Letter for each stat: S to F', aboutLetter: 'About the letter',
    letterMeaning: 'Shows how high the value landed within its possible range. On a negative, S is the smallest loss. It does not say whether the stat suits the weapon: the roll score does.',
    copyLink: 'Copy link', copied: 'Link copied', copyFailed: 'Copy the page address',
  },
  issue: {
    'invalid-number': 'Type just the number, like 95.5.',
    'cannot-be-negative': 'This stat is never negative.',
    'out-of-range': 'Not possible. Check the value or whether a stat is missing.',
  },
};

export const MESSAGES: Record<Lang, Messages> = { pt, en };
