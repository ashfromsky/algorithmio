import { getTranslations } from '../i18n/translations'
import { useAlgorithmStore } from '../store'
import type {
  AlgorithmCatalogItem,
  AlgorithmRun,
  LanguageId,
  LanguageInfo,
  Locale,
  TraceFrame,
} from '../types/algorithm'
import { CodePane } from './CodePane'
import { DebuggerBar } from './DebuggerBar'
import { ParamsBar } from './ParamsBar'

interface TracePanelProps {
  locale: Locale
  run: AlgorithmRun
  frame: TraceFrame
  speedupFactor: number | null
  algorithms: AlgorithmCatalogItem[]
  languages: LanguageInfo[]
  selectedAlgorithm: string
  selectedLanguage: LanguageId
  onAlgorithmChange: (algo: string) => void
  onLanguageChange: (lang: LanguageId) => void
}

function formatDurationMs(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '—'
  if (ms < 0.01) return ms.toFixed(4)
  if (ms < 1) return ms.toFixed(3)
  return ms.toFixed(2)
}

function TracePanel({
  locale,
  run,
  frame,
  speedupFactor,
  algorithms,
  languages,
  selectedAlgorithm,
  selectedLanguage,
  onAlgorithmChange,
  onLanguageChange,
}: TracePanelProps) {
  const t = getTranslations(locale).trace
  const benchT = getTranslations(locale).benchmark
  const minVal = frame.array.length > 0 ? Math.min(...frame.array) : 0
  const maxVal = frame.array.length > 0 ? Math.max(...frame.array) : 1
  const span = Math.max(1, maxVal - Math.min(0, minVal))
  const sortedSet = new Set(frame.sortedIndices)
  const activeSet = new Set(frame.activeIndices)
  const range = frame.rangeIndices
  const phaseLabel = t.phases[frame.phase as keyof typeof t.phases] ?? frame.phase

  const searchResultIdx =
    run.category === 'searching' && run.result.result.length > 0 ? run.result.result[0] : null

  return (
    <article className="overflow-hidden rounded-xl border border-[#1F1F23] bg-[#0C0C0D]">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Algorithm"
            value={selectedAlgorithm}
            onChange={(e) => onAlgorithmChange(e.target.value)}
            className="h-8 rounded-lg border border-[#242429] bg-[#111113] px-2.5 text-[13px] font-semibold text-white transition-colors hover:border-[#3F3F46]"
          >
            {algorithms.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Language"
            value={selectedLanguage}
            onChange={(e) => onLanguageChange(e.target.value as LanguageId)}
            className="h-8 rounded-lg border border-[#242429] bg-[#111113] px-2.5 text-[12px] font-medium text-[#E4E4E7] transition-colors hover:border-[#3F3F46]"
          >
            {languages.map((lang) => (
              <option key={lang.id} value={lang.id}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>

        <p className="flex flex-wrap items-center gap-1.5 text-[12px] font-medium text-[#A1A1AA] tabular-nums">
          {run.result.duration_ms > 0 ? (
            <span className="rounded bg-[#141417] px-1.5 py-0.5 text-[#E4E4E7]">
              {formatDurationMs(run.result.duration_ms)} {benchT.ms}
            </span>
          ) : null}
          {speedupFactor !== null && speedupFactor >= 1.2 ? (
            <span className="rounded bg-emerald-950/60 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-300">
              {speedupFactor >= 10
                ? `${Math.round(speedupFactor)}×`
                : `${speedupFactor.toFixed(1)}×`}
            </span>
          ) : null}
          <span>
            {frame.comparisons} {t.cmp} · {frame.swaps} {t.swaps} ·{' '}
            <span className="text-[#71717A]">{run.complexity}</span>
          </span>
        </p>
      </div>

      <div className="border-t border-[#1A1A1E] bg-[#070708] px-4 py-3.5">
        <div className="flex items-center justify-between gap-2 text-[12px] text-[#71717A] tabular-nums">
          <span>
            {frame.array.length} {t.elements}
            {run.category === 'searching' && searchResultIdx !== null ? (
              <span className="ml-2 text-[#E4E4E7]">
                ·{' '}
                {searchResultIdx >= 0 ? `${t.foundAt}: ${searchResultIdx}` : t.notFoundResult}
              </span>
            ) : null}
          </span>
          <span>{phaseLabel}</span>
        </div>

        <div
          role="img"
          aria-label={`${run.title} ${t.arrayState}`}
          className="relative mt-2.5 flex h-[176px] items-end gap-[3px] pt-2 sm:gap-[4px]"
        >
          {frame.array.map((value, idx) => {
            const normalized = value - Math.min(0, minVal)
            const pct = Math.max(8, Math.round((normalized / span) * 100))
            const inRange = range ? idx >= range[0] && idx <= range[1] : false
            const isFound = frame.foundIndex === idx

            const tone = isFound
              ? 'bg-emerald-400'
              : activeSet.has(idx)
                ? 'bg-white'
                : sortedSet.has(idx)
                  ? 'bg-[#52525B]'
                  : inRange
                    ? 'bg-[#3F3F46]'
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

      <CodePane
        filename={run.filename}
        lines={run.code}
        activeLine={frame.activeLine}
        codeRef={frame.codeRef}
      />
    </article>
  )
}

export function SplitTraceView() {
  const locale = useAlgorithmStore((s) => s.locale)
  const catalog = useAlgorithmStore((s) => s.catalog)
  const category = useAlgorithmStore((s) => s.category)
  const leftAlgorithm = useAlgorithmStore((s) => s.leftAlgorithm)
  const leftLanguage = useAlgorithmStore((s) => s.leftLanguage)
  const rightAlgorithm = useAlgorithmStore((s) => s.rightAlgorithm)
  const rightLanguage = useAlgorithmStore((s) => s.rightLanguage)
  const setLeftAlgorithm = useAlgorithmStore((s) => s.setLeftAlgorithm)
  const setLeftLanguage = useAlgorithmStore((s) => s.setLeftLanguage)
  const setRightAlgorithm = useAlgorithmStore((s) => s.setRightAlgorithm)
  const setRightLanguage = useAlgorithmStore((s) => s.setRightLanguage)

  const leftRun = useAlgorithmStore((s) => s.leftRun)
  const rightRun = useAlgorithmStore((s) => s.rightRun)
  const currentStep = useAlgorithmStore((s) => s.currentStep)
  const maxStep = useAlgorithmStore((s) => s.maxStep)
  const traceSyncMode = useAlgorithmStore((s) => s.traceSyncMode)
  const isRunning = useAlgorithmStore((s) => s.isRunning)
  const errorMessage = useAlgorithmStore((s) => s.errorMessage)

  const t = getTranslations(locale).trace
  const leftMax = Math.max(0, leftRun.frames.length - 1)
  const rightMax = Math.max(0, rightRun.frames.length - 1)
  const leftMs = leftRun.result.duration_ms
  const rightMs = rightRun.result.duration_ms

  let leftIdx = Math.min(currentStep, leftMax)
  let rightIdx = Math.min(currentStep, rightMax)
  let leftSpeedup: number | null = null
  let rightSpeedup: number | null = null

  if (leftMs > 0 && rightMs > 0) {
    if (leftMs < rightMs) leftSpeedup = rightMs / leftMs
    else if (rightMs < leftMs) rightSpeedup = leftMs / rightMs
  }

  if (traceSyncMode === 'realtime' && leftMs > 0 && rightMs > 0 && maxStep > 0) {
    const rawRatio = Math.max(leftMs, rightMs) / Math.min(leftMs, rightMs)
    const visualRatio = Math.min(8, Math.max(1, Math.pow(rawRatio, 0.42)))
    const leftScale = leftMs < rightMs ? visualRatio : 1
    const rightScale = rightMs < leftMs ? visualRatio : 1
    const progress = currentStep / maxStep
    leftIdx = Math.min(leftMax, Math.round(Math.min(1, progress * leftScale) * leftMax))
    rightIdx = Math.min(rightMax, Math.round(Math.min(1, progress * rightScale) * rightMax))
  }

  const leftFrame = leftRun.frames[leftIdx]
  const rightFrame = rightRun.frames[rightIdx]

  const availableAlgorithms = (catalog?.algorithms ?? []).filter(
    (a) => a.available && a.category === category,
  )
  const languages = catalog?.languages ?? [
    { id: 'python', label: 'Python', filename: 'algorithms.py' },
    { id: 'javascript', label: 'JavaScript', filename: 'algorithms.mjs' },
    { id: 'go', label: 'Go', filename: 'algorithms.go' },
    { id: 'rust', label: 'Rust', filename: 'algorithms.rs' },
    { id: 'cpp', label: 'C++', filename: 'algorithms.cpp' },
    { id: 'java', label: 'Java', filename: 'Algorithms.java' },
  ]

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

      {isRunning ? (
        <div
          aria-hidden="true"
          className="h-0.5 w-full overflow-hidden rounded-full bg-[#18181B]"
        >
          <div className="algo-progress-bar h-full w-1/3 rounded-full bg-white/75" />
        </div>
      ) : null}

      {errorMessage ? (
        <div className="rounded-xl border border-red-900/60 bg-red-950/30 px-4 py-2.5 text-[13px] text-red-200">
          {errorMessage}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <TracePanel
          locale={locale}
          run={leftRun}
          frame={leftFrame}
          speedupFactor={leftSpeedup}
          algorithms={availableAlgorithms}
          languages={languages}
          selectedAlgorithm={leftAlgorithm}
          selectedLanguage={leftLanguage}
          onAlgorithmChange={setLeftAlgorithm}
          onLanguageChange={setLeftLanguage}
        />
        <TracePanel
          locale={locale}
          run={rightRun}
          frame={rightFrame}
          speedupFactor={rightSpeedup}
          algorithms={availableAlgorithms}
          languages={languages}
          selectedAlgorithm={rightAlgorithm}
          selectedLanguage={rightLanguage}
          onAlgorithmChange={setRightAlgorithm}
          onLanguageChange={setRightLanguage}
        />
      </div>
    </div>
  )
}
