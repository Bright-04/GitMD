import { defineConfig } from 'vite';
import { offline } from './build/offline.ts';

export default defineConfig({
  plugins: [offline()],
  build: {
    target: 'es2023',
    // The grammars are large, but they load only when a document has code.
    chunkSizeWarningLimit: 1500,
  },
});
