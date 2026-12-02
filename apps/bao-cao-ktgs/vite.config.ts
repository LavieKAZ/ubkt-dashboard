import { readFile } from 'node:fs/promises'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const configFile = new URL('../../config.js', import.meta.url)

export default defineConfig({
  base: '/bao-cao-ktgs/',
  build: { outDir: '../../bao-cao-ktgs', emptyOutDir: true },
  plugins: [{
    name: 'dashboard-config',
    configureServer(server) {
      server.middlewares.use('/config.js', async (_req, res, next) => {
        try {
          res.setHeader('Content-Type', 'text/javascript; charset=utf-8')
          res.end(await readFile(configFile))
        } catch (error) {
          next(error)
        }
      })
    },
  }, react()],
})
