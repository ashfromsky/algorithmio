import type { CSSProperties } from 'react'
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
import type { Locale, ScaleMode } from '../types/algorithm'
import { ParamsBar } from './ParamsBar'

interface ChartPoint {
  n: number
  quickMs: number
  bubbleMs: number
}

interface TooltipProps {
  active?: boolean
  payload?: { payload?: ChartPoint }[]
  locale: Locale
}

function ChartTooltip({ active, payload, locale }: TooltipProps) {
  if (!active || !payload?.length) return null
  const point = payload[0]?.payload
  if (!point) return null

  const t = getTranslations(locale).benchmark
  const numberLocale = locale === 'uk' ? 'uk-UA' : 'en-US'
  const speedup = (point.bubbleMs / point.quickMs).toFixed(1)

  return (
    <div className="min-w-[184px] rounded-lg border border-[#27272A] bg-[#111113] px-3 py-2.5 text-[12px] tabular-nums">
      <div className="flex items-center justify-between border-b border-[#1F1F23] pb-1.5 text-[#A1A1AA]">
        <span>N = {point.n.toLocaleString(numberLocale)}</span>
        <span className="font-medium text-white">{speedup}×</span>
      </div>
      <div className="mt-2 space-y-1">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#E4E4E7]">Quick Sort</span>
          <span className="font-medium text-white">
            {point.quickMs.toFixed(2)} {t.ms}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#A1A1AA]">Bubble Sort</span>
          <span className="text-[#A1A1AA]">
            {point.bubbleMs.toFixed(2)} {t.ms}
          </span>
        </div>
      </div>
    </div>
  )
}

export function BenchmarkView() {
  const locale = useAlgorithmStore((s) => s.locale)
  const benchmarks = useAlgorithmStore((s) => s.benchmarks)
  const leftRun = useAlgorithmStore((s) => s.leftRun)
  const rightRun = useAlgorithmStore((s) => s.rightRun)
  const arraySize = useAlgorithmStore((s) => s.arraySize)
  const scaleMode = useAlgorithmStore((s) => s.scaleMode)
  const setScaleMode = useAlgorithmStore((s) => s.setScaleMode)

  const t = getTranslations(locale).benchmark
  const numberLocale = locale === 'uk' ? 'uk-UA' : 'en-US'

  const scaleModes: { id: ScaleMode; label: string }[] = [
    { id: 'linear', label: t.linear },
    { id: 'log', label: t.log },
  ]

  const bySize = new Map<number, ChartPoint>()
  for (const point of benchmarks) {
    const entry = bySize.get(point.input_size) ?? { n: point.input_size, quickMs: 0, bubbleMs: 0 }
    if (point.algorithm === 'quicksort') entry.quickMs = point.duration_ms
    if (point.algorithm === 'bubble_sort') entry.bubbleMs = point.duration_ms
    bySize.set(point.input_size, entry)
  }

  const chartData = Array.from(bySize.values()).sort((a, b) => a.n - b.n)
  const maxPoint = chartData[chartData.length - 1]
  const speedup = maxPoint ? (maxPoint.bubbleMs / maxPoint.quickMs).toFixed(1) : '1.0'
  const stepReduction = (
    ((leftRun.result.trace.length - rightRun.result.trace.length) /
      Math.max(1, rightRun.result.trace.length)) *
    100
  ).toFixed(1)

  const tableStyle = {
    '--label-2': '"Quick Sort · Go"',
    '--label-3': '"Bubble Sort · Python"',
    '--label-4': `"${t.delta}"`,
  } as CSSProperties

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.025em] text-white sm:text-[30px]">
          {t.title}
        </h1>
        <span className="text-[12px] font-medium text-[#71717A] tabular-nums">{t.sweepRange}</span>
      </div>

      <ParamsBar />

      <section className="rounded-xl border border-[#1F1F23] bg-[#0C0C0D] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-white">
              {t.runtimeScaling}
            </h2>
            <span className="text-[12px] text-[#71717A]">{t.timeUnit}</span>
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
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 text-[12px] text-[#A1A1AA]">
          <div className="flex items-center gap-5">
            <span className="flex items-center gap-2">
              <span aria-hidden="true" className="h-[2px] w-3.5 bg-white" />
              Quick Sort · Go
            </span>
            <span className="flex items-center gap-2">
              <span aria-hidden="true" className="w-3.5 border-t-2 border-dashed border-[#71717A]" />
              Bubble Sort · Python
            </span>
          </div>

          {maxPoint ? (
            <span className="font-medium text-white tabular-nums">
              {speedup}× {t.fasterAt} N = {maxPoint.n.toLocaleString(numberLocale)}
            </span>
          ) : null}
        </div>

        <div className="mt-4 h-[250px] w-full">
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
                tickFormatter={(v: number) => (v >= 10 ? String(Math.round(v)) : v.toFixed(1))}
                tick={{ fill: '#71717A', fontSize: 11, fontFamily: 'Montserrat' }}
                axisLine={false}
                tickLine={false}
                width={48}
              />
              <Tooltip
                content={<ChartTooltip locale={locale} />}
                cursor={{ stroke: '#3F3F46', strokeDasharray: '3 3' }}
              />
              <Line
                type="monotone"
                dataKey="bubbleMs"
                stroke="#71717A"
                strokeWidth={1.75}
                strokeDasharray="5 4"
                dot={{ r: 2.5, fill: '#71717A', stroke: '#0C0C0D', strokeWidth: 1 }}
                activeDot={{ r: 4, fill: '#A1A1AA', stroke: '#0C0C0D', strokeWidth: 1.5 }}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="quickMs"
                stroke="#FFFFFF"
                strokeWidth={2}
                dot={{ r: 3, fill: '#FFFFFF', stroke: '#0C0C0D', strokeWidth: 1 }}
                activeDot={{ r: 4.5, fill: '#FFFFFF', stroke: '#0C0C0D', strokeWidth: 1.5 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="rounded-xl border border-[#1F1F23] bg-[#0C0C0D] px-5 py-4">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="run-comparison-heading" className="text-[15px] font-semibold text-white">
            {t.runComparison}
          </h2>
          {maxPoint ? (
            <span className="text-[12px] text-[#71717A] tabular-nums">
              N = {maxPoint.n.toLocaleString(numberLocale)}
            </span>
          ) : null}
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="run-comparison-heading"
          className="table-wrapper"
        >
          <table className="comparison-table text-left" style={tableStyle}>
            <thead>
              <tr className="border-b border-[#1F1F23] text-[12px] font-medium text-[#71717A]">
                <th scope="col" className="py-2 pr-4 font-medium">
                  {t.metric}
                </th>
                <th scope="col" className="px-4 py-2 font-medium">
                  Quick Sort · Go
                </th>
                <th scope="col" className="px-4 py-2 font-medium">
                  Bubble Sort · Python
                </th>
                <th scope="col" className="py-2 pl-4 text-right font-medium">
                  {t.delta}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A1A1E] text-[13px] tabular-nums">
              {maxPoint ? (
                <tr>
                  <th scope="row" className="py-2.5 pr-4 font-normal text-[#A1A1AA]">
                    {t.duration} (N = {maxPoint.n.toLocaleString(numberLocale)})
                  </th>
                  <td className="px-4 py-2.5 font-medium text-white">
                    {maxPoint.quickMs.toFixed(2)} {t.ms}
                  </td>
                  <td className="px-4 py-2.5 text-[#A1A1AA]">
                    {maxPoint.bubbleMs.toFixed(2)} {t.ms}
                  </td>
                  <td className="py-2.5 pl-4 text-right font-medium text-white">
                    {speedup}× {t.faster}
                  </td>
                </tr>
              ) : null}

              <tr>
                <th scope="row" className="py-2.5 pr-4 font-normal text-[#A1A1AA]">
                  {t.traceSteps} (N = {arraySize})
                </th>
                <td className="px-4 py-2.5 font-medium text-white">
                  {leftRun.result.trace.length}
                </td>
                <td className="px-4 py-2.5 text-[#A1A1AA]">{rightRun.result.trace.length}</td>
                <td className="py-2.5 pl-4 text-right font-medium text-white">{stepReduction}%</td>
              </tr>

              <tr>
                <th scope="row" className="py-2.5 pr-4 font-normal text-[#A1A1AA]">
                  {t.complexity}
                </th>
                <td className="px-4 py-2.5 font-medium text-white">{leftRun.complexity}</td>
                <td className="px-4 py-2.5 text-[#A1A1AA]">{rightRun.complexity}</td>
                <td className="py-2.5 pl-4 text-right text-[#A1A1AA]">{t.asymptotic}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
