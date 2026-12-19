import { StrictMode, lazy, Suspense, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Cat from './components/Cat'
import { Footer, TopBar } from './components/Chrome'
import { Snowfall } from './components/Snow'
import { config } from './config'
import { useT } from './lib/prefs'
import { Executors } from './pages/Executors'
import { Games } from './pages/Games'
import Home from './pages/Home'
import { Faq } from './pages/shared'
import { Showcases } from './pages/Showcases'
import { Legal, NotFound, Pricing } from './pages/Static'
import './styles.css'
import './hub.css'

const Admin = lazy(() => import('./pages/Admin'))
const base = import.meta.env.BASE_URL

function Shell() {
  const { pathname } = useLocation(), t = useT()
  useEffect(() => { scrollTo(0, 0) }, [pathname])
  return (
    <>
      <a className="skip" href="#main">{t('Skip to content')}</a>
      {config.christmas && <Snowfall />}
      <TopBar pathname={pathname} />
      <main id="main" key={pathname}>
        <Suspense fallback={<p className="page empty">{t('Loading…')}</p>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/games" element={<Games />} />
            <Route path="/executors" element={<Executors />} />
            <Route path="/showcases" element={<Showcases />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/faq" element={<div className="page"><Faq /></div>} />
            <Route path="/tos" element={<Legal doc="tos" />} />
            <Route path="/privacy" element={<Legal doc="privacy" />} />
            <Route path="/admin" element={<Admin />} />
            {/* addresses from before */}
            {['/scripts', '/features'].map((path) => <Route key={path} path={path} element={<Navigate to="/games" replace />} />)}
            <Route path="/refund" element={<Navigate to="/tos" replace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      <Cat />
    </>
  )
}

document.documentElement.style.setProperty('--cat', `url(${base}${config.christmas ? 'cat-santa' : 'cat-plain'}.png)`)
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={base.replace(/\/$/, '')}>
      <Shell />
    </BrowserRouter>
  </StrictMode>,
)
