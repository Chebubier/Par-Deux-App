import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' damit die App unter https://<name>.github.io/<repo>/ läuft (HashRouter)
export default defineConfig({
  base: './',
  plugins: [react()],
})
