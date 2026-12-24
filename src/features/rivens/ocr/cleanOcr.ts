export interface OcrLine {
  text: string;
  /** Cantos da linha na imagem. */
  poly: [number, number][];
}

const STAT = /\d\s?%|^[x×+-]?\d*[.,]\d+\s*[A-Za-z]/;
const LETTERS = /[A-Za-z]/g;

const xs = (line: OcrLine) => line.poly.map(([x]) => x);
const left = (line: OcrLine) => Math.min(...xs(line));
const right = (line: OcrLine) => Math.max(...xs(line));
const center = (line: OcrLine) => (left(line) + right(line)) / 2;
const top = (line: OcrLine) => Math.min(...line.poly.map(([, y]) => y));

/** O texto do card é centralizado: fica a coluna com mais atributos, e sai o que sobra dos cards vizinhos. */
function mainColumn(lines: OcrLine[]): OcrLine[] {
  const stats = lines.filter((l) => STAT.test(l.text));
  const covers = (line: OcrLine, x: number) => left(line) <= x && x <= right(line);
  const support = (x: number) => stats.filter((l) => covers(l, x)).length;
  const axis = stats.map(center).sort((a, b) => support(b) - support(a))[0];
  return axis === undefined ? lines : lines.filter((l) => covers(l, axis));
}

function cleanLine(text: string): string {
  return text
    // Os ícones de elemento viram um símbolo ou caractere solto entre o valor e o nome: "+9,3% 4 Electricity".
    .replace(/(\d\s?%)\s*(?:[^A-Za-z\s(]{1,2}\s*|[A-Za-z]\s+|[a-z](?=[A-Z]))?(?=[A-Za-z]{3})/, '$1 ')
    .replace(/\blmpact/, 'Impact');
}

/** Transforma as linhas lidas num print no texto que o leitor de Rivens entende. */
export function cleanOcr(lines: OcrLine[]): string {
  return mainColumn(lines)
    .toSorted((a, b) => top(a) - top(b))
    .filter(({ text }) => (text.match(LETTERS)?.length ?? 0) >= 4 || STAT.test(text))
    .map(({ text }) => cleanLine(text))
    .join('\n');
}

/** Troca o nome lido, que pode ter letra errada, pelo da arma reconhecida. */
export function withWeaponName(read: string, weapon: string): string {
  const lines = read.split('\n');
  const first = lines.findIndex((l) => STAT.test(l));
  return [weapon, ...lines.slice(Math.max(first, 0))].join(' ');
}
