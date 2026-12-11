import { Play } from 'lucide-react'

import { useAlgorithmStore } from '../store'
import { LogoMark } from './LogoMark'
import { ProfileMenu } from './ProfileMenu'

export function Header() {
  const activeView = useAlgorithmStore((s) => s.activeView)
  const setActiveView = useAlgorithmStore((s) => s.setActiveView)
  const triggerRun = useAlgorithmStore((s) => s.triggerRun)
  const isRunning = useAlgorithmStore((s) => s.isRunning)

  return (
    <header className="sticky top-0 z-30 border-b border-[#1C1C20] bg-[#050505]">
      <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between gap-4 px-5 sm:px-7">
        <div className="flex min-w-0 items-center gap-2.5">
          <LogoMark className="h-[17px] w-[17px] shrink-0 text-white" />
          <span className="truncate text-[15px] font-semibold tracking-[-0.015em] text-white">
            Algorithmio
          </span>
        </div>

        <nav aria-label="Workspace view">
          <div
            role="tablist"
            aria-label="Workspace mode"
            className="flex items-center rounded-lg border border-[#1F1F23] bg-[#0C0C0D] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'trace'}
              onClick={() => setActiveView('trace')}
              className={`rounded-md px-4 py-1 text-[13px] font-medium transition-colors ${
                activeView === 'trace'
                  ? 'bg-[#1C1C21] text-white'
                  : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              Trace
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'benchmark'}
              onClick={() => setActiveView('benchmark')}
              className={`rounded-md px-4 py-1 text-[13px] font-medium transition-colors ${
                activeView === 'benchmark'
                  ? 'bg-[#1C1C21] text-white'
                  : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              Benchmark
            </button>
          </div>
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={triggerRun}
            className="flex h-8 items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-semibold text-[#050505] transition-colors hover:bg-[#E4E4E7]"
          >
            <Play className="h-3.5 w-3.5 fill-current" strokeWidth={1.75} />
            <span>{isRunning ? 'Running' : 'Run'}</span>
          </button>

          <span aria-hidden="true" className="h-5 w-px bg-[#27272A]" />

          <ProfileMenu />
        </div>
      </div>
    </header>
  )
}
