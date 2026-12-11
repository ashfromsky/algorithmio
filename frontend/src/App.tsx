import { useEffect, useState } from 'react'

import { api } from './api/client'

type ConnectionStatus = 'checking' | 'connected' | 'unavailable'

function App() {
  const [status, setStatus] = useState<ConnectionStatus>('checking')

  useEffect(() => {
    let active = true

    const checkHealth = async () => {
      try {
        const { data, error } = await api.GET('/api/health')
        if (error || !data) {
          throw new Error('Health check failed')
        }
        if (active) setStatus('connected')
      } catch {
        if (active) setStatus('unavailable')
      }
    }

    void checkHealth()
    return () => {
      active = false
    }
  }, [])

  const label = {
    checking: 'Checking API connection',
    connected: 'API connected',
    unavailable: 'API unavailable',
  }[status]

  return (
    <main className="min-h-screen bg-[#050505] text-neutral-100">
      <section className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-8">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-neutral-500">
          Algorithmio
        </p>
        <h1 className="mt-4 text-4xl font-medium tracking-tight">Algorithm sandbox</h1>
        <p className="mt-8 flex items-center gap-3 font-mono text-sm text-neutral-400">
          <span
            aria-hidden="true"
            className={`h-2 w-2 rounded-full ${
              status === 'connected'
                ? 'bg-emerald-500'
                : status === 'unavailable'
                  ? 'bg-red-500'
                  : 'animate-pulse bg-neutral-500'
            }`}
          />
          <span role="status">{label}</span>
        </p>
      </section>
    </main>
  )
}

export default App
