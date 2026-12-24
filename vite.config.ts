import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // Caminho relativo: o GitHub Pages serve o app em /archimedean/, não na raiz.
  base: './',
  plugins: [react(), tailwindcss()],
  // O leitor de prints só usa a CPU. A versão completa do motor, com GPU, tem o dobro do tamanho.
  resolve: { alias: [{ find: /^onnxruntime-web$/, replacement: 'onnxruntime-web/wasm' }] },
  worker: { format: 'es' },
});
