# Archimedean

Ferramentas de fã para Warframe. O nome vem dos Archimedeans, os cientistas dos Orokin. O primeiro módulo avalia mods Riven: range e qualidade de cada atributo, nota do roll e a decisão de guardar, rerolar, conferir o mercado ou transmutar.

Uso: digite o nome do Riven, marque os atributos na lista e digite os valores. Funciona só com o teclado (`Enter` avança). Vale para qualquer Riven: primária, secundária, corpo a corpo, archgun, Zaw, Kitgun e arma de companheiro. Digite `velado` para ver o preço dos Rivens velados, por tipo. O mesmo campo aceita o texto do Riven, como `Akarius 144.7Multi 104.5Viral -94.3StatusD`, e colar funciona em qualquer ponto da tela. Dá para colar ou escolher um print do card: o app lê os valores, preenche a carta e você confere.

- **Faixas possíveis**, abaixo da lista de atributos, mostra o mínimo e o máximo de cada atributo da arma, por formato e rank.
- **Copiar link** gera um endereço que abre o mesmo Riven. Os valores ficam depois do `#`, parte que o navegador não envia ao servidor.

Para usar: https://caiomdias.github.io/archimedean/

## Arquitetura

![Arquitetura do app: o print vira texto no leitor de print, o texto passa pelo leitor de texto e preenche a carta, a busca pelo nome vai direto à carta, e a nota do roll se junta aos dados do Riven para gerar a decisão. Fora do aparelho ficam só o robô de preços e o registro das leituras de print](docs/fluxo.svg)

- **Sem servidor próprio.** Leitura, cálculo e decisão rodam no navegador. Os preços vêm do snapshot salvo no app.
- **Dois serviços de fora.** Um robô do GitHub atualiza preços e armas toda segunda, e o PostHog guarda o registro das leituras de print.
- **A decisão aparece só com o nome** e se ajusta quando a nota sai.

## Leitura de print

- O [PaddleOCR.js](https://github.com/PaddlePaddle/PaddleOCR) (Apache 2.0) lê o print no próprio aparelho. A imagem não é enviada.
- O leitor tem cerca de 14 MB e só é baixado no primeiro print. Os modelos ficam no repositório, sem depender de outro servidor.
- Melhor resultado: um card por print, em inglês e recortado. Em print muito grande, o leitor pode perder o sinal ou parte do número.
- No celular, "Tirar foto" abre a câmera. Chegue perto, com o card inteiro, reto e sem reflexo. Foto lê um pouco pior que print, e o erro mais comum é perder o sinal de menos.
- Confira sempre os valores: "Ver a imagem" mostra o print ou a foto junto da carta.

## O que é enviado

Só a leitura de print gera registro. Serve para achar e corrigir erros do leitor.

| Evento | Quando | O que leva |
|---|---|---|
| `print_read` | A cada print | Resultado e tempo. Se achou um Riven: texto lido, nome, valores, dúvidas, preço, nota e decisão |
| `print_corrected` | Ao sair da carta ou da página, se algo lido foi corrigido | Valor lido e corrigido, a avaliação nova e se a decisão mudou |

- **Nunca vai:** a imagem, nem o texto de um print sem Riven.
- **Sem identificar a pessoa:** o id é de cada leitura, e o evento leva um IP neutro no lugar do real.
- **Para desligar:** "Desligar envio", na tela inicial ou em "Ver a imagem". Quem ativou "não rastrear" no navegador já começa desligado.
- **Em desenvolvimento, nada é enviado.** Se publicar um fork, troque ou esvazie `PROJECT_KEY` em [`readLog.ts`](src/features/rivens/ocr/readLog.ts); vazia, o registro e o aviso somem.

## Como o roll vira nota

![Exemplo com uma Kuva Bramma: o valor é comparado com a faixa possível, cada atributo soma ou desconta pontos conforme o peso, e o total de 74 dá letra A](docs/nota.svg)

- **A porcentagem é regra do jogo.** Faixa = `base × 1,2 × multiplicador × (0,9 a 1,1)`, no rank 8; nos outros, vale a fração `(rank + 1) / 9`. O multiplicador depende de quantos positivos e negativos o Riven tem. Entre 97% e 100% dos valores de anúncios reais, conforme a classe, caem na faixa calculada (dezembro de 2026).
- **A letra de cada atributo, de S a F, só resume a porcentagem.** S a partir de 97,5%, B no meio, F abaixo de 2,5%. É a escala que a comunidade usa, e é diferente da nota do roll: um S em zoom continua valendo pouco.
- **Dano físico raro é aviso, não erro.** Arma com menos de 25% de um dano físico normalmente não recebe esse atributo ([wiki](https://wiki.warframe.com/w/Riven_Mods)). O app olha cada ataque e variante; Zaw e Kitgun ficam de fora.
- **A nota é opinião deste projeto.** 100 é um Riven perfeito: três positivos de peso máximo, no melhor valor, com um negativo que não atrapalha.
- **Peso maior:** Tiro Múltiplo, Alcance em corpo a corpo, e crítico quando a arma tem crítico base alto. **Peso menor:** zoom, recuo e afins.
- **Negativo:** o inofensivo não desconta; os outros descontam pouco ou muito, conforme o que se perde.

**Limites.** Fora crítico e status, o peso é igual para todas as armas da classe. A nota separa bem roll bom de ruim, mas 75 não garante preço maior que 68. O preço mostrado é a mediana dos Rivens com o mesmo nome, não do seu.

Acha que um peso está errado? Os números ficam em [`score.ts`](src/features/rivens/utils/score.ts). Veja como contribuir abaixo.

## Contribuir

1. Para dúvida ou ideia, abra uma [issue](https://github.com/caiomdias/archimedean/issues).
2. Para mudar o código, faça um fork, rode `npm test` e `npm run build`, e abra um pull request.
3. Ao mudar um peso, conte qual Riven motivou a mudança.

Só o mantenedor faz merge na `main`.

## Comandos

```bash
npm install
npm run dev        # abre em http://localhost:5173
npm run build
npm test
npm run typecheck
npm run snapshot   # atualiza preços e armas em src/features/rivens/data/snapshot.json
npm run validate   # confere a fórmula contra anúncios reais (cache em .cache/)
```

Requer Node 24 ou mais novo (os scripts rodam TypeScript direto).

## Onde mexer

- `src/app/modules.ts`: módulos do menu. Para criar um, veja o comentário no arquivo.
- `src/i18n/messages.ts`: textos em PT-BR e EN.
- `src/features/rivens/utils/parseText.ts`: lê Riven de texto corrido.
- `src/features/rivens/ocr/`: leitura de print.
  - `readImage.ts` prepara a imagem e chama o `ocr.worker.ts`, que roda o PaddleOCR.js fora da tela principal.
  - `cleanOcr.ts` limpa as linhas lidas e entrega o texto ao `parseText.ts`.
  - `readLog.ts` monta e envia o registro das leituras.
- `src/features/rivens/utils/draft.ts`: como o texto digitado vira um Riven (sinal escolhido ou deduzido, rank, atributo faltando).
- `src/features/rivens/data/attributes.ts`: valores base por classe.
- `src/features/rivens/utils/roll.ts`: fórmula, ranges e qualidade.
- `src/features/rivens/utils/score.ts`: pesos e tiers. São heurística, ajuste à vontade.
- `src/features/rivens/utils/triage.ts`: cortes de preço da decisão.

## Publicação

`.github/workflows/publicar.yml` publica no GitHub Pages a cada push na `main`. Toda segunda ele também atualiza o snapshot, roda os testes, grava os preços na branch `precos` e publica. A `main` é protegida, por isso o robô não escreve nela; a publicação usa o snapshot mais novo entre as duas. Se a fonte falhar, o site fica com a versão anterior. Para atualizar na hora: aba Actions, "Publicar", "Run workflow".

## Dados

- Preços: arquivo semanal da Digital Extremes (PC), atualizado às segundas.
- Armas: warframe.market e WFCD/warframe-items.
- Valores base: wiki, conferidos com o Public Export oficial em 2026-12-24. A DE muda esses números às vezes (o dano físico subiu em dezembro de 2026). Se `npm run validate` apontar atributo suspeito, apague `.cache/`, rode de novo e confira a tabela.

Código sob licença [MIT](LICENSE). Projeto de fã, sem vínculo com a Digital Extremes. Warframe e seus nomes pertencem à Digital Extremes.
