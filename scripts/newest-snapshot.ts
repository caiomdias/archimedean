/** Troca o snapshot do código pelo do caminho informado, se este for mais novo. */
import { copyFile, readFile } from 'node:fs/promises';
import type { RivenSnapshot } from '../src/features/rivens/types/index.ts';

const candidate = process.argv[2];
if (!candidate) throw new Error('Informe o caminho do snapshot candidato');
const current = new URL('../src/features/rivens/data/snapshot.json', import.meta.url);

const generatedAt = async (path: string | URL) => Date.parse((JSON.parse(await readFile(path, 'utf8')) as RivenSnapshot).generatedAt);
const [candidateTime, currentTime] = await Promise.all([generatedAt(candidate), generatedAt(current)]);
if (Number.isNaN(candidateTime)) throw new Error('Snapshot candidato sem data');

if (candidateTime > currentTime) await copyFile(candidate, current);
console.log(candidateTime > currentTime ? 'Usando os preços da branch precos' : 'Usando os preços que vieram com o código');
