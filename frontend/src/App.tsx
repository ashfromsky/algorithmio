import { useEffect } from 'react'

import { AuthModal } from './components/AuthModal'
import { BenchmarkView } from './components/BenchmarkView'
import { Header } from './components/Header'
import { SplitTraceView } from './components/SplitTraceView'
import { StartupLoader } from './components/StartupLoader'
import { useAlgorithmStore } from './store'

function App() {
  const locale = useAlgorithmStore((s) => s.locale)
  const activeView = useAlgorithmStore((s) => s.activeView)
  const isInitializing = useAlgorithmStore((s) => s.isInitializing)
  const isPlaying = useAlgorithmStore((s) => s.isPlaying)
  const speed = useAlgorithmStore((s) => s.speed)
  const stepForward = useAlgorithmStore((s) => s.stepForward)
  const stepBack = useAlgorithmStore((s) => s.stepBack)
  const togglePlay = useAlgorithmStore((s) => s.togglePlay)
  const initializeApp = useAlgorithmStore((s) => s.initializeApp)

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  useEffect(() => {
    void initializeApp()
  }, [initializeApp])

  useEffect(() => {
    if (!isPlaying) return
    const timer = window.setInterval(stepForward, Math.max(40, Math.round(240 / speed)))
    return () => window.clearInterval(timer)
  }, [isPlaying, speed, stepForward])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (activeView !== 'trace') return
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (document.querySelector('dialog[open]')) return

      if (event.code === 'Space') {
        event.preventDefault()
        togglePlay()
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        stepForward()
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        stepBack()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeView, stepBack, stepForward, togglePlay])

  return (
    <div className="min-h-screen bg-[#050505] text-white">
      <Header />
      <main className="mx-auto max-w-[1320px] px-5 pt-5 pb-8 sm:px-7">
        {isInitializing ? (
          <StartupLoader />
        ) : activeView === 'trace' ? (
          <SplitTraceView />
        ) : (
          <BenchmarkView />
        )}
      </main>
      <AuthModal />
    </div>
  )
}

export default App
