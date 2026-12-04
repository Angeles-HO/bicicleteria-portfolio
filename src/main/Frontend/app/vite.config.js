import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

const appRoot = resolve(__dirname);

export default defineConfig({
  root: appRoot,
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    allowedHosts: [
      'colton-diazotizable-elizabeth.ngrok-free.dev',
      'localhost',
      'colton-diazotizable-elizabeth.ngrok-free.dev',
    ],
    proxy: {
      '/health': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  preview: {
    host: true,
    port: 4173,
  },
});
