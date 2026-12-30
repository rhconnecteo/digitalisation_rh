import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import process from 'node:process'

// Serve PDF.js's bundled standard fonts locally (no CDN or employee-data transfer).
// Keep their original names because PDF.js requests them by name.
function pdfStandardFonts() {
  const directory = new URL('./node_modules/pdfjs-dist/standard_fonts/', import.meta.url)
  const files = readdirSync(directory).filter((name) => /\.(ttf|pfb)$|^LICENSE_/.test(name))
  const allowed = new Set(files)
  const contents = (name) => readFileSync(fileURLToPath(new URL(name, directory)))
  return {
    name: 'digi-rh-pdf-fonts',
    configureServer(server) {
      server.middlewares.use('/pdf-fonts', (req, res, next) => {
        const name = (req.url || '').split('?')[0].replace(/^\//, '')
        if (!allowed.has(name)) return next()
        res.setHeader('Content-Type', name.endsWith('.ttf') ? 'font/ttf' : name.endsWith('.pfb') ? 'application/octet-stream' : 'text/plain')
        res.setHeader('Cache-Control', 'public, max-age=3600')
        res.end(contents(name))
      })
    },
    generateBundle() {
      for (const name of files) {
        this.emitFile({ type: 'asset', fileName: `pdf-fonts/${name}`, source: contents(name) })
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), pdfStandardFonts()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    allowedHosts: ['digitalisation.connecteo.win'],
    watch: {
      usePolling: true,
      interval: 300,
    },
    proxy: {
      '/api': {
        target: process.env.VITE_API_PROXY_TARGET || 'http://localhost:9001',
        changeOrigin: true,
      },
    },
  },
})
