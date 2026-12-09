import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Pri lokalnom vyvoji presmeruje /api/* na n8n (rovnako ako vercel.json na Verceli),
// takze prehliadac vola vlastnu adresu a netreba riesit CORS.
const N8N = 'https://mojeautomatizace.eu';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api/zaznam': { target: N8N, changeOrigin: true, rewrite: () => '/webhook/cashflow/zaznam' },
      '/api/prehlad': { target: N8N, changeOrigin: true, rewrite: () => '/webhook/cashflow/prehlad' },
    },
  },
});
