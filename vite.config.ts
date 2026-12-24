import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Caminho relativo: o GitHub Pages serve o app em /warframe-companion/, não na raiz.
export default defineConfig({ base: './', plugins: [react(), tailwindcss()] });
