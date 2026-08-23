import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: true,
    rollupOptions: {
      input: resolve(__dirname, 'src/main.jsx'),
      output: {
        // Predictable filenames — no content hashes — so PHP enqueue never breaks.
        entryFileNames: 'zento-admin.js',
        chunkFileNames: 'zento-admin-[name].js',
        assetFileNames: (assetInfo) => {
          if (assetInfo.name?.endsWith('.css')) return 'zento-admin.css';
          return 'assets/[name][extname]';
        },
      },
    },
  },
  // Keep Tailwind working via PostCSS
  css: {
    postcss: './postcss.config.js',
  },
});
