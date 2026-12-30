import { cleanOcr } from './cleanOcr.ts';
import type { WorkerReply, WorkerRequest } from './ocr.worker.ts';

export type ImageSource = 'camera' | 'file';

/**
 * Maior lado lido, em pixels. Num print de tela cheia o card é pequeno e precisa dos pixels.
 * Na foto ele ocupa boa parte, e em letra grande demais o leitor perde o sinal de menos.
 */
const MAX_SIDE: Record<ImageSource, number> = { file: 2560, camera: 1920 };

interface Engine {
  worker: Worker;
  ready: Promise<void>;
  waiting: Map<number, { resolve: (reply: Extract<WorkerReply, { type: 'done' }>) => void; reject: (e: Error) => void }>;
}

let engine: Engine | null = null;
let nextId = 0;

/** O leitor só é baixado no primeiro print, e fica pronto para os próximos. */
function start(): Engine {
  const worker = new Worker(new URL('./ocr.worker.ts', import.meta.url), { type: 'module' });
  const waiting: Engine['waiting'] = new Map();
  const { promise: ready, resolve, reject } = Promise.withResolvers<void>();
  const fail = (message: string) => {
    const error = new Error(message);
    reject(error);
    for (const w of waiting.values()) w.reject(error);
    waiting.clear();
    worker.terminate();
    // Sem isso, uma queda de rede no download deixaria a leitura quebrada até recarregar a página.
    if (engine?.worker === worker) engine = null;
  };
  worker.onerror = (e) => fail(e.message || 'worker');
  worker.onmessage = ({ data }: MessageEvent<WorkerReply>) => {
    if (data.type === 'ready') return resolve();
    if (data.type === 'error' && data.id === null) return fail(data.message);
    const pending = waiting.get(data.id!);
    waiting.delete(data.id!);
    if (data.type === 'done') pending?.resolve(data);
    else pending?.reject(new Error(data.message));
  };
  return { worker, ready, waiting };
}

async function pixels(file: Blob, source: ImageSource): Promise<ImageData> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE[source] / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

/** Lê o texto do card num print ou numa foto. Tudo no aparelho: a imagem não é enviada. */
export async function readImage(file: Blob, source: ImageSource, onStep: (step: 'loading' | 'reading') => void): Promise<string> {
  const image = await pixels(file, source);
  onStep('loading');
  engine ??= start();
  const { worker, ready, waiting } = engine;
  await ready;
  onStep('reading');
  const id = nextId++;
  const { lines } = await new Promise<Extract<WorkerReply, { type: 'done' }>>((resolve, reject) => {
    waiting.set(id, { resolve, reject });
    worker.postMessage({ id, image } satisfies WorkerRequest, [image.data.buffer]);
  });
  return cleanOcr(lines);
}
