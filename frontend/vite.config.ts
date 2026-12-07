import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// O site é servido na raiz (Docker/local). No GitHub Pages ele vive em /Yule/: o workflow
// .github/workflows/pages.yml builda com `vite build --base=/Yule/`.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Em desenvolvimento (npm run dev), /api vai para o gateway do docker compose.
    proxy: { '/api': 'http://localhost:8080' },
  },
})
