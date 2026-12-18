import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/archivo/wdth.css'
import '@fontsource-variable/inter'
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/500.css'
import './index.css'
import App from './App.tsx'

// Lay the page out once, in its real fonts: a late swap reflows the hero headline and shifts the page.
// Capped so a slow font never blocks the site; cached fonts resolve at once on repeat visits.
const fonts = ['700 16px "Archivo Variable"', '400 16px "Inter Variable"', '400 12px "JetBrains Mono"', '500 12px "JetBrains Mono"']
Promise.race([
  Promise.all(fonts.map((f) => document.fonts.load(f))),
  new Promise((r) => setTimeout(r, 1200)),
]).catch(() => {}).finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
