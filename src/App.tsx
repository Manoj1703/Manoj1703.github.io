import { useEffect, useState } from 'react'
import { projects } from './content'
import { startSmoothScroll, ScrollTrigger } from './lib/motion'
import { Cursor } from './ui/Cursor'
import { Preloader } from './sections/Preloader'
import { Nav } from './sections/Nav'
import { Hero } from './sections/Hero'
import { Blueprint } from './sections/Blueprint'
import { Skin } from './sections/Skin'
import { BeforeAfter } from './sections/BeforeAfter'
import { Work } from './sections/Work'
import { CaseStudy } from './sections/CaseStudy'
import { Services } from './sections/Services'
import { Audit } from './sections/Audit'
import { Estimator } from './sections/Estimator'
import { About } from './sections/About'
import { Contact } from './sections/Contact'
import { Footer } from './sections/Footer'
import { FAQ, SoundToggle, Testimonials, WhatsAppFloat } from './sections/Extras'
import { PageTransition, useRoute } from './sections/Transition'

export default function App() {
  const route = useRoute()
  const project = route.startsWith('work-') ? projects.find((p) => `work-${p.slug}` === route) : undefined
  const [, force] = useState(0)

  useEffect(() => {
    startSmoothScroll()
    const onLoad = () => ScrollTrigger.refresh()
    window.addEventListener('load', onLoad)
    document.fonts?.ready.then(onLoad)
    return () => window.removeEventListener('load', onLoad)
  }, [])

  useEffect(() => { force((n) => n + 1); ScrollTrigger.refresh() }, [project])

  return (
    <>
      <Preloader />
      <Cursor />
      <div className="bp-grid" aria-hidden />
      <a href="#main" className="hud sr-only z-[200] rounded bg-accent p-3 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <Nav />
      <main id="main" className="relative z-[1]">
        {project ? (
          <CaseStudy project={project} />
        ) : (
          <>
            <Hero />
            <Blueprint />
            <Skin />
            <BeforeAfter />
            <Work />
            <Services />
            <Audit />
            <Estimator />
            <About />
            <Testimonials />
            <FAQ />
            <Contact />
          </>
        )}
      </main>
      <Footer />
      <SoundToggle />
      <WhatsAppFloat />
      <PageTransition />
    </>
  )
}
