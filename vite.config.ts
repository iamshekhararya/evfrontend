import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The Spring Boot backend has no CORS config, so the dev server proxies /api to it.
// Change BACKEND if your Spring Boot app runs elsewhere.
const BACKEND = process.env.BACKEND_URL || 'http://localhost:8080'

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': BACKEND } },
})
