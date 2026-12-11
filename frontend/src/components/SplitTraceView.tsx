import { getTranslations } from '../i18n/translations'
import { useAlgorithmStore } from '../store'
import type { AlgorithmRun, Locale, TraceFrame } from '../types/algorithm'
import { CodePane } from './CodePane'
import { DebuggerBar } from './DebuggerBar'
import { ParamsBar } from './ParamsBar'

interface TracePanelProps {
  locale: Locale
  run: AlgorithmRun
  frame: TraceFrame
}

function TracePanel({ locale, run, frame }: TracePanelProps) {
  const t = getTranslations(locale).trace
  const maxVal = Math.max(1, ...frame.array)
  const sortedSet = new Set(frame.sortedIndices)
  const activeSet = new Set(frame.activeIndices)
  const phaseLabel = t.phases[frame.phase as keyof typeof t.phases] ?? frame.phase

  return (
    <article className="overflow-hidden rounded-xl border border-[#1F1F23] bg-[#0C0C0D]">
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-3.5">
        <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-white">{run.title}</h2>
        <p className="text-[12px] font-medium text-[#A1A1AA] tabular-nums">
          {frame.comparisons} {t.cmp} · {frame.swaps} {t.swaps} ·{' '}
          <span className="text-[#71717A]">{run.complexity}</span>
        </p>
      </div>

      <div className="border-t border-[#1A1A1E] bg-[#070708] px-4 py-3.5">
        <div className="flex items-center justify-between text-[12px] text-[#71717A] tabular-nums">
          <span>
            {frame.array.length} {t.elements}
          </span>
          <span>{phaseLabel}</span>
        </div>

        <div
          role="img"
          aria-label={`${run.title} ${t.arrayState}`}
          className="relative mt-2.5 flex h-[176px] items-end gap-[3px] pt-2 sm:gap-[4px]"
        >
          {frame.array.map((value, idx) => {
            const pct = Math.max(8, Math.round((value / maxVal) * 100))
            const tone = activeSet.has(idx)
              ? 'bg-white'
              : sortedSet.has(idx)
                ? 'bg-[#52525B]'
                : 'bg-[#27272A]'

            return (
              <div
                key={idx}
                title={`${idx}: ${value}`}
                style={{ height: `${pct}%` }}
                className={`min-w-[3px] flex-1 rounded-t-[2px] transition-[height,background-color] duration-150 ${tone}`}
              />
            )
          })}
        </div>
      </div>

      <CodePane filename={run.filename} lines={run.code} activeLine={frame.activeLine} />
    </article>
  )
}

export function SplitTraceView() {
  const locale = useAlgorithmStore((s) => s.locale)
  const leftRun = useAlgorithmStore((s) => s.leftRun)
  const rightRun = useAlgorithmStore((s) => s.rightRun)
  const currentStep = useAlgorithmStore((s) => s.currentStep)

  const t = getTranslations(locale).trace
  const leftFrame = leftRun.frames[Math.min(currentStep, leftRun.frames.length - 1)]
  const rightFrame = rightRun.frames[Math.min(currentStep, rightRun.frames.length - 1)]

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.025em] text-white sm:text-[30px]">
          {t.title}
        </h1>

        <div className="flex items-center gap-4 text-[12px] font-medium text-[#A1A1AA]">
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="h-2 w-2 rounded-[2px] bg-[#27272A]" />
            {t.idle}
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="h-2 w-2 rounded-[2px] bg-[#52525B]" />
            {t.sorted}
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="h-2 w-2 rounded-[2px] bg-white" />
            {t.active}
          </span>
        </div>
      </div>

      <ParamsBar />
      <DebuggerBar />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <TracePanel locale={locale} run={leftRun} frame={leftFrame} />
        <TracePanel locale={locale} run={rightRun} frame={rightFrame} />
      </div>
    </div>
  )
}
