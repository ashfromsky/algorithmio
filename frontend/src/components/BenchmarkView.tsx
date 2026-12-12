import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { getTranslations } from '../i18n/translations'
import { useAlgorithmStore } from '../store'
import type { BenchmarkMode, BenchmarkPoint, LanguageId, Locale, ScaleMode } from '../types/algorithm'
import { ParamsBar } from './ParamsBar'

interface SeriesMeta {
  key: string
  label: string
  stroke: string
  dashed?: boolean
}

const SERIES_COLORS = ['#FFFFFF', '#A1A1AA', '#60A5FA', '#34D399', '#FBBF24', '#F472B6']

interface TooltipProps {
  active?: boolean
  payload?: { payload?: Record<string, number> }[]
  locale: Locale
  series: SeriesMeta[]
}

function ChartTooltip({ active, payload, locale, series }: TooltipProps) {
  if (!active || !payload?.length) return null
  const point = payload[0]?.payload
  if (!point) return null

  const t = getTranslations(locale).benchmark
  const numberLocale = locale === 'uk' ? 'uk-UA' : 'en-US'

  return (
    <div className="min-w-[200px] rounded-lg border border-[#27272A] bg-[#111113] px-3 py-2.5 text-[12px] tabular-nums">
      <div className="flex items-center justify-between border-b border-[#1F1F23] pb-1.5 text-[#A1A1AA]">
        <span>N = {Number(point.n).toLocaleString(numberLocale)}</span>
      </div>
      <div className="mt-2 space-y-1">
        {series.map((s) => {
          const val = point[s.key]
          if (val === undefined) return null
          return (
            <div key={s.key} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-[#E4E4E7]">
                <span
                  aria-hidden="true"
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: s.stroke }}
                />
                {s.label}
              </span>
              <span className="font-medium text-white">
                {val.toFixed(4)} {t.ms}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function BenchmarkView() {
  const locale = useAlgorithmStore((s) => s.locale)
  const catalog = useAlgorithmStore((s) => s.catalog)
  const category = useAlgorithmStore((s) => s.category)
  const benchmarks = useAlgorithmStore((s) => s.benchmarks)
  const benchmarkMode = useAlgorithmStore((s) => s.benchmarkMode)
  const benchmarkLanguage = useAlgorithmStore((s) => s.benchmarkLanguage)
  const benchmarkAlgorithm = useAlgorithmStore((s) => s.benchmarkAlgorithm)
  const scaleMode = useAlgorithmStore((s) => s.scaleMode)
  const isRunning = useAlgorithmStore((s) => s.isRunning)
  const errorMessage = useAlgorithmStore((s) => s.errorMessage)

  const setScaleMode = useAlgorithmStore((s) => s.setScaleMode)
  const setBenchmarkMode = useAlgorithmStore((s) => s.setBenchmarkMode)
  const setBenchmarkLanguage = useAlgorithmStore((s) => s.setBenchmarkLanguage)
  const setBenchmarkAlgorithm = useAlgorithmStore((s) => s.setBenchmarkAlgorithm)

  const t = getTranslations(locale).benchmark
  const navT = getTranslations(locale).nav
  const numberLocale = locale === 'uk' ? 'uk-UA' : 'en-US'

  const scaleModes: { id: ScaleMode; label: string }[] = [
    { id: 'linear', label: t.linear },
    { id: 'log', label: t.log },
  ]

  const modes: { id: BenchmarkMode; label: string }[] = [
    { id: 'algorithm', label: t.algorithmMode },
    { id: 'language', label: t.languageMode },
  ]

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

  // Build dynamic series list from returned benchmarks
  const seriesOrder: string[] = []
  const bySeriesLatest = new Map<string, BenchmarkPoint>()
  const bySize = new Map<number, Record<string, number>>()

  for (const pt of benchmarks) {
    const key = benchmarkMode === 'language' ? pt.language : pt.algorithm
    if (!seriesOrder.includes(key)) seriesOrder.push(key)

    const prevLatest = bySeriesLatest.get(key)
    if (!prevLatest || pt.input_size >= prevLatest.input_size) {
      bySeriesLatest.set(key, pt)
    }

    const row = bySize.get(pt.input_size) ?? { n: pt.input_size }
    row[key] = Math.max(0.0001, pt.avg_ms)
    bySize.set(pt.input_size, row)
  }

  const labelForKey = (key: string): string => {
    if (benchmarkMode === 'language') {
      return languages.find((l) => l.id === key)?.label ?? key
    }
    return catalog?.algorithms.find((a) => a.id === key)?.name ?? key
  }

  const series: SeriesMeta[] = seriesOrder.map((key, idx) => ({
    key,
    label: labelForKey(key),
    stroke: SERIES_COLORS[idx % SERIES_COLORS.length],
    dashed: idx === 1 && seriesOrder.length === 2,
  }))

  const chartData = Array.from(bySize.values()).sort((a, b) => a.n - b.n)
  const maxSize = chartData.length > 0 ? chartData[chartData.length - 1].n : 3000

  const latestRows = series
    .map((s) => ({
      series: s,
      point: bySeriesLatest.get(s.key),
    }))
    .filter((r): r is { series: SeriesMeta; point: BenchmarkPoint } => Boolean(r.point))
    .sort((a, b) => a.point.avg_ms - b.point.avg_ms)

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.025em] text-white sm:text-[30px]">
          {t.title}
        </h1>
        <span className="text-[12px] font-medium text-[#71717A] tabular-nums">{t.sweepRange}</span>
      </div>

      <ParamsBar />

      {isRunning ? (
        <div
          role="status"
          aria-live="polite"
          className="overflow-hidden rounded-xl border border-[#1F1F23] bg-[#0C0C0D]"
        >
          <div className="h-0.5 w-full overflow-hidden bg-[#18181B]">
            <div className="algo-progress-bar h-full w-1/3 rounded-full bg-white/80" />
          </div>
          <div className="flex items-center gap-2.5 px-4 py-2 text-[12px] text-[#A1A1AA]">
            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-white" />
            <span>{navT.runningBenchmarks}</span>
          </div>
        </div>
      ) : null}

      {errorMessage ? (
        <div className="rounded-xl border border-red-900/60 bg-red-950/30 px-4 py-2.5 text-[13px] text-red-200">
          {errorMessage}
        </div>
      ) : null}

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1F1F23] bg-[#0C0C0D] px-3.5 py-2">
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label={t.modeLabel}
            className="flex items-center gap-0.5 rounded-lg border border-[#1F1F23] bg-[#070708] p-0.5"
          >
            {modes.map((m) => {
              const active = benchmarkMode === m.id
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setBenchmarkMode(m.id)}
                  className={`rounded-md px-3 py-1 text-[12px] font-medium transition-colors ${
                    active ? 'bg-[#1C1C21] text-white' : 'text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              )
            })}
          </div>

          {benchmarkMode === 'algorithm' ? (
            <label className="flex items-center gap-2 text-[12px] text-[#71717A]">
              <span>{t.languageLabel}</span>
              <select
                value={benchmarkLanguage}
                onChange={(e) => setBenchmarkLanguage(e.target.value as LanguageId)}
                className="h-7 rounded-md border border-[#242429] bg-[#111113] px-2 text-[12px] font-medium text-white"
              >
                {languages.map((lang) => (
                  <option key={lang.id} value={lang.id}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label className="flex items-center gap-2 text-[12px] text-[#71717A]">
              <span>{t.algorithmLabel}</span>
              <select
                value={benchmarkAlgorithm}
                onChange={(e) => setBenchmarkAlgorithm(e.target.value)}
                className="h-7 rounded-md border border-[#242429] bg-[#111113] px-2 text-[12px] font-medium text-white"
              >
                {availableAlgorithms.map((algo) => (
                  <option key={algo.id} value={algo.id}>
                    {algo.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        <div
          role="group"
          aria-label={t.scaleLabel}
          className="flex items-center gap-0.5 rounded-lg border border-[#1F1F23] bg-[#070708] p-0.5"
        >
          {scaleModes.map((mode) => {
            const active = scaleMode === mode.id
            return (
              <button
                key={mode.id}
                type="button"
                aria-pressed={active}
                onClick={() => setScaleMode(mode.id)}
                className={`rounded-md px-3 py-1 text-[12px] font-medium transition-colors ${
                  active ? 'bg-[#1C1C21] text-white' : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                {mode.label}
              </button>
            )
          })}
        </div>
      </section>

      <section className="rounded-xl border border-[#1F1F23] bg-[#0C0C0D] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-white">
              {t.runtimeScaling}
            </h2>
            <span className="text-[12px] text-[#71717A]">{t.timeUnit}</span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[12px] text-[#A1A1AA]">
            {series.map((s) => (
              <span key={s.key} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-[2px] w-3.5"
                  style={{ backgroundColor: s.stroke }}
                />
                {s.label}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-4 h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 8, right: 16, left: -10, bottom: 4 }}>
              <CartesianGrid stroke="#1A1A1E" vertical horizontal />
              <XAxis
                dataKey="n"
                type="number"
                domain={[100, 3000]}
                ticks={[100, 250, 500, 1000, 2000, 3000]}
                tickFormatter={(v: number) => (v >= 1000 ? `${v / 1000}k` : String(v))}
                tick={{ fill: '#71717A', fontSize: 11, fontFamily: 'Montserrat' }}
                axisLine={{ stroke: '#27272A' }}
                tickLine={false}
              />
              <YAxis
                scale={scaleMode}
                domain={scaleMode === 'log' ? ['dataMin', 'auto'] : [0, 'auto']}
                tickFormatter={(v: number) => (v >= 10 ? String(Math.round(v)) : v.toFixed(3))}
                tick={{ fill: '#71717A', fontSize: 11, fontFamily: 'Montserrat' }}
                axisLine={false}
                tickLine={false}
                width={56}
              />
              <Tooltip
                content={<ChartTooltip locale={locale} series={series} />}
                cursor={{ stroke: '#3F3F46', strokeDasharray: '3 3' }}
              />
              {series.map((s) => (
                <Line
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  stroke={s.stroke}
                  strokeWidth={2}
                  strokeDasharray={s.dashed ? '5 4' : undefined}
                  dot={{ r: 2.5, fill: s.stroke, stroke: '#0C0C0D', strokeWidth: 1 }}
                  activeDot={{ r: 4, fill: s.stroke, stroke: '#0C0C0D', strokeWidth: 1.5 }}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="rounded-xl border border-[#1F1F23] bg-[#0C0C0D] px-5 py-4">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="run-comparison-heading" className="text-[15px] font-semibold text-white">
            {t.runComparison}
          </h2>
          <span className="text-[12px] text-[#71717A] tabular-nums">
            N = {maxSize.toLocaleString(numberLocale)}
          </span>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="run-comparison-heading"
          className="overflow-x-auto"
        >
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#1F1F23] text-[12px] font-medium text-[#71717A]">
                <th scope="col" className="py-2 pr-4 font-medium">
                  {t.metric}
                </th>
                <th scope="col" className="px-4 py-2 font-medium">
                  {t.minAvgMax}
                </th>
                <th scope="col" className="px-4 py-2 text-right font-medium">
                  {t.opsPerSec}
                </th>
                <th scope="col" className="px-4 py-2 text-right font-medium">
                  {t.comparisons}
                </th>
                <th scope="col" className="py-2 pl-4 text-right font-medium">
                  {t.swaps}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A1A1E] text-[13px] tabular-nums">
              {latestRows.map(({ series: s, point }) => (
                <tr key={s.key}>
                  <th scope="row" className="py-2.5 pr-4 font-medium text-white">
                    <span className="inline-flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="inline-block h-2 w-2 rounded-full"
                        style={{ backgroundColor: s.stroke }}
                      />
                      {s.label}
                    </span>
                  </th>
                  <td className="px-4 py-2.5 text-[#E4E4E7]">
                    {point.min_ms.toFixed(4)} /{' '}
                    <span className="font-semibold text-white">{point.avg_ms.toFixed(4)}</span> /{' '}
                    {point.max_ms.toFixed(4)} {t.ms}
                  </td>
                  <td className="px-4 py-2.5 text-right text-[#A1A1AA]">
                    {Math.round(point.ops_per_sec).toLocaleString(numberLocale)}
                  </td>
                  <td className="px-4 py-2.5 text-right text-[#A1A1AA]">
                    {point.comparisons.toLocaleString(numberLocale)}
                  </td>
                  <td className="py-2.5 pl-4 text-right text-[#A1A1AA]">
                    {point.swaps.toLocaleString(numberLocale)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
