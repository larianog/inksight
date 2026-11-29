import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // Run on port 5173 (Vite's default) to avoid conflict with Express on 3000
      port: 5173,
      // Enable HMR for development
      hmr: {
        overlay: true,
      },
      // Proxy API requests to the Express server on port 3000
      proxy: {
        '/api': {
          target: 'http://localhost:3000',
          changeOrigin: true,
        },
        '/api/blobs': {
          target: 'http://localhost:3000',
          changeOrigin: true,
        },
      },
      // Enable file watching
      watch: {
        usePolling: true,
      },
    },
  };
});
