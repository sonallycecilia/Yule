import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Em desenvolvimento (npm run dev), /api vai para o gateway do docker compose.
    proxy: { '/api': 'http://localhost:8080' },
  },
})
