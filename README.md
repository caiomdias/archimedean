# Warframe Companion

App de apoio ao jogador de Warframe. O primeiro módulo avalia mods Riven: range e qualidade de cada atributo, nota do roll e a decisão de guardar, rerolar, conferir o mercado ou transmutar.

Uso: digite o nome da arma, marque os atributos na lista e digite os valores. Funciona só com o teclado (`Enter` avança). O mesmo campo aceita o texto do Riven, como `Akarius 144.7Multi 104.5Viral -94.3StatusD`, e colar funciona em qualquer ponto da tela. Leitura de print ainda não existe.

Para usar: https://caiomdias.github.io/warframe-companion/

## Fluxo

![Fluxo do app: o texto colado passa pelo leitor e preenche o formulário, a busca de arma vai direto ao formulário, e a nota do roll se junta aos dados da arma para gerar a decisão](docs/fluxo.svg)

- Tudo roda no navegador, sem servidor. Os preços vêm do snapshot salvo no app.
- A decisão aparece só com a arma e se ajusta quando a nota sai.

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
- `src/features/rivens/utils/parseText.ts`: lê Riven de texto corrido. O OCR futuro só precisa entregar uma string para ele.
- `src/features/rivens/utils/draft.ts`: como o texto digitado vira um Riven (sinal, rank, atributo faltando).
- `src/features/rivens/data/attributes.ts`: valores base por classe.
- `src/features/rivens/utils/roll.ts`: fórmula, ranges e qualidade.
- `src/features/rivens/utils/score.ts`: pesos e tiers. São heurística, ajuste à vontade.
- `src/features/rivens/utils/triage.ts`: cortes de preço da decisão.

## Publicação

`.github/workflows/publicar.yml` publica no GitHub Pages a cada push na `main`. Toda segunda ele também atualiza o snapshot, roda os testes, commita e publica. Se a fonte falhar, o site fica com a versão anterior. Para atualizar na hora: aba Actions, "Publicar", "Run workflow".

## Dados

- Preços: arquivo semanal da Digital Extremes (PC), atualizado às segundas.
- Armas: warframe.market e WFCD/warframe-items.
- Valores base: wiki, conferidos com o Public Export oficial em 2026-12-24. A DE muda esses números às vezes (o dano físico subiu em dezembro de 2026). Se `npm run validate` apontar atributo suspeito, apague `.cache/`, rode de novo e confira a tabela.

Código sob licença [MIT](LICENSE). Projeto de fã, sem vínculo com a Digital Extremes. Warframe e seus nomes pertencem à Digital Extremes.
