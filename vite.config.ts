import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig, type PluginOption } from 'vite'
import wasmPlugin from 'vite-plugin-wasm'
import { site } from './src/content.ts'

// The plugin's typings are CommonJS-shaped under "nodenext"; at runtime the default export is the plugin.
const wasm = wasmPlugin as unknown as () => PluginOption

// One source for the site URL: fills %SITE_URL% in index.html and writes robots.txt + sitemap.xml into the build.
const seo: PluginOption = {
  name: 'seo',
  transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', site.url),
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n` })
    this.emitFile({
      type: 'asset',
      fileName: 'sitemap.xml',
      source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${site.url}/</loc></url>\n</urlset>\n`,
    })
  },
}

// base './' keeps every asset path relative, so the build runs from any folder or host.
export default defineConfig({
  base: './',
  plugins: [react(), wasm(), seo],
  resolve: {
    alias: [{ find: /^@dimforge\/rapier3d-compat$/, replacement: fileURLToPath(new URL('./src/lib/rapier.ts', import.meta.url)) }],
  },
  build: { chunkSizeWarningLimit: 2500 },
})
