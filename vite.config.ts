import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const base = process.env.BASE_PATH || '/herramientas/ideaproof/'
if (!/^\/(?:[a-zA-Z0-9_-]+\/)*$/.test(base))
  throw new Error('Invalid BASE_PATH')
export default defineConfig({
  base,
  // Serve same-origin assets without Vary: Origin so offline requests match the precache.
  preview: { cors: false },
  plugins: [react()],
  build: { target: 'es2022' },
})
