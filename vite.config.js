import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
// Static SPA build: outputs hashed JS/CSS into dist/ (consumed by
// wrangler.jsonc assets.directory). The Cloudflare vite plugin is not used
// because this project ships no Worker code — wrangler serves dist as a
// static asset Worker with SPA fallback for client-side routes.
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
})
