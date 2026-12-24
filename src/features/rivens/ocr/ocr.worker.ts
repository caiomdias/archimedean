import { PaddleOCR } from '@paddleocr/paddleocr-js';
import cvModule from '@techstark/opencv-js';
import { env } from 'onnxruntime-web';
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import detUrl from './models/PP-OCRv6_tiny_det.tar?url';
import recUrl from './models/PP-OCRv6_tiny_rec.tar?url';
import type { OcrLine } from './cleanOcr.ts';

export type WorkerReply = { type: 'ready' } | { type: 'done'; id: number; lines: OcrLine[] } | { type: 'error'; id: number | null; message: string };
export interface WorkerRequest { id: number; image: ImageData }

const reply = (message: WorkerReply) => self.postMessage(message);
const absolute = (url: string) => new URL(url, self.location.href).href;

env.wasm.wasmPaths = { wasm: absolute(wasmUrl) };

const engine = PaddleOCR.create({
  textDetectionModelName: 'PP-OCRv6_tiny_det',
  textDetectionModelAsset: { url: absolute(detUrl) },
  textRecognitionModelName: 'PP-OCRv6_tiny_rec',
  textRecognitionModelAsset: { url: absolute(recUrl) },
  ortOptions: { backend: 'wasm', numThreads: 1 },
});
engine.then(() => reply({ type: 'ready' }), (e) => reply({ type: 'error', id: null, message: String(e) }));

self.onmessage = async ({ data: { id, image } }: MessageEvent<WorkerRequest>) => {
  try {
    const ocr = await engine;
    // A biblioteca só lê imagem pelo DOM, que não existe aqui; a matriz do OpenCV entra direto.
    // Já iniciado pelo motor. O módulo tem um `then` próprio que devolve ele mesmo: esperar por ele sem ser Promise trava.
    const cv = cvModule instanceof Promise ? await cvModule : cvModule;
    const mat = cv.matFromImageData(image);
    try {
      const [result] = await ocr.predict(mat);
      reply({ type: 'done', id, lines: (result?.items ?? []).map(({ text, poly }) => ({ text, poly })) });
    } finally {
      mat.delete();
    }
  } catch (e) {
    reply({ type: 'error', id, message: String(e) });
  }
};
