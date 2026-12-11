import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react'

import { useAlgorithmStore } from '../store'

export function DebuggerBar() {
  const isPlaying = useAlgorithmStore((s) => s.isPlaying)
  const currentStep = useAlgorithmStore((s) => s.currentStep)
  const maxStep = useAlgorithmStore((s) => s.maxStep)
  const speed = useAlgorithmStore((s) => s.speed)

  const togglePlay = useAlgorithmStore((s) => s.togglePlay)
  const stepBack = useAlgorithmStore((s) => s.stepBack)
  const stepForward = useAlgorithmStore((s) => s.stepForward)
  const resetTrace = useAlgorithmStore((s) => s.resetTrace)
  const setStep = useAlgorithmStore((s) => s.setStep)
  const cycleSpeed = useAlgorithmStore((s) => s.cycleSpeed)

  return (
    <section
      aria-label="Trace debugger"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1F1F23] bg-[#0C0C0D] px-3.5 py-2"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={togglePlay}
          className="flex h-8 items-center gap-1.5 rounded-full bg-white px-3.5 text-[12px] font-semibold text-[#050505] transition-colors hover:bg-[#E4E4E7]"
        >
          {isPlaying ? (
            <>
              <Pause className="h-3.5 w-3.5 fill-current" strokeWidth={1.75} />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" strokeWidth={1.75} />
              <span>Play</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={stepBack}
          disabled={currentStep <= 0}
          className="flex h-8 items-center gap-1.5 rounded-lg border border-[#242429] bg-[#111113] px-2.5 text-[12px] font-medium text-[#E4E4E7] transition-colors hover:border-[#3F3F46] hover:bg-[#18181B] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <SkipBack className="h-3.5 w-3.5 text-[#A1A1AA]" strokeWidth={1.75} />
          <span>Step back</span>
        </button>

        <button
          type="button"
          onClick={stepForward}
          disabled={currentStep >= maxStep}
          className="flex h-8 items-center gap-1.5 rounded-lg border border-[#242429] bg-[#111113] px-2.5 text-[12px] font-medium text-[#E4E4E7] transition-colors hover:border-[#3F3F46] hover:bg-[#18181B] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <SkipForward className="h-3.5 w-3.5 text-[#A1A1AA]" strokeWidth={1.75} />
          <span>Step forward</span>
        </button>

        <button
          type="button"
          onClick={resetTrace}
          className="flex h-8 items-center gap-1.5 rounded-lg border border-[#242429] bg-[#111113] px-2.5 text-[12px] font-medium text-[#E4E4E7] transition-colors hover:border-[#3F3F46] hover:bg-[#18181B]"
        >
          <RotateCcw className="h-3.5 w-3.5 text-[#A1A1AA]" strokeWidth={1.75} />
          <span>Reset</span>
        </button>

        <button
          type="button"
          onClick={cycleSpeed}
          title="Cycle playback speed"
          className="flex h-8 items-center gap-1.5 rounded-lg border border-[#242429] bg-[#111113] px-2.5 text-[12px] font-medium tabular-nums transition-colors hover:border-[#3F3F46] hover:bg-[#18181B]"
        >
          <span className="text-[#71717A]">Speed</span>
          <span className="text-white">{speed}×</span>
        </button>
      </div>

      <div className="flex flex-1 items-center justify-end gap-3 sm:flex-initial">
        <input
          type="range"
          min={0}
          max={Math.max(1, maxStep)}
          value={currentStep}
          onChange={(event) => setStep(Number(event.target.value))}
          aria-label="Trace step scrubber"
          className="trace-range h-6 w-32 sm:w-40"
        />

        <span className="min-w-[84px] text-right text-[12px] font-medium text-[#A1A1AA] tabular-nums">
          Step <span className="text-white">{currentStep}</span> / {maxStep}
        </span>
      </div>
    </section>
  )
}
