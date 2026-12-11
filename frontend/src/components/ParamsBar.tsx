import { getTranslations } from '../i18n/translations'
import { useAlgorithmStore } from '../store'
import type { Distribution } from '../types/algorithm'

const SIZES = [15, 25, 40]

export function ParamsBar() {
  const locale = useAlgorithmStore((s) => s.locale)
  const arraySize = useAlgorithmStore((s) => s.arraySize)
  const distribution = useAlgorithmStore((s) => s.distribution)
  const setArraySize = useAlgorithmStore((s) => s.setArraySize)
  const setDistribution = useAlgorithmStore((s) => s.setDistribution)

  const t = getTranslations(locale).params

  const distributions: { id: Distribution; label: string }[] = [
    { id: 'random', label: t.random },
    { id: 'reversed', label: t.reversed },
    { id: 'nearly-sorted', label: t.nearlySorted },
  ]

  return (
    <section
      aria-label={t.sectionLabel}
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1F1F23] bg-[#0C0C0D] px-3.5 py-2"
    >
      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label={t.arraySizeLabel} className="flex items-center gap-1.5">
          <span className="pr-1 text-[12px] font-medium text-[#71717A]">{t.size}</span>
          {SIZES.map((size) => {
            const active = arraySize === size
            return (
              <button
                key={size}
                type="button"
                aria-pressed={active}
                onClick={() => setArraySize(size)}
                className={`h-7 rounded-md px-2.5 text-[12px] font-medium tabular-nums transition-colors ${
                  active
                    ? 'bg-[#1C1C21] text-white'
                    : 'text-[#A1A1AA] hover:bg-[#141417] hover:text-white'
                }`}
              >
                N = {size}
              </button>
            )
          })}
        </div>

        <span aria-hidden="true" className="hidden h-4 w-px bg-[#222227] sm:block" />

        <div role="group" aria-label={t.distributionLabel} className="flex items-center gap-1">
          <span className="pr-1 text-[12px] font-medium text-[#71717A]">{t.distribution}</span>
          {distributions.map((item) => {
            const active = distribution === item.id
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setDistribution(item.id)}
                className={`h-7 rounded-md px-2.5 text-[12px] font-medium transition-colors ${
                  active
                    ? 'bg-[#1C1C21] text-white'
                    : 'text-[#A1A1AA] hover:bg-[#141417] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
