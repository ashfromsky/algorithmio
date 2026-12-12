import { getTranslations } from '../i18n/translations'
import { useAlgorithmStore } from '../store'
import type { AlgorithmCategory, Distribution, SearchScenario } from '../types/algorithm'

const SIZES = [15, 25, 40, 60]

export function ParamsBar() {
  const locale = useAlgorithmStore((s) => s.locale)
  const category = useAlgorithmStore((s) => s.category)
  const arraySize = useAlgorithmStore((s) => s.arraySize)
  const distribution = useAlgorithmStore((s) => s.distribution)
  const searchScenario = useAlgorithmStore((s) => s.searchScenario)
  const resolvedTarget = useAlgorithmStore((s) => s.resolvedTarget)
  const seed = useAlgorithmStore((s) => s.seed)

  const setCategory = useAlgorithmStore((s) => s.setCategory)
  const setArraySize = useAlgorithmStore((s) => s.setArraySize)
  const setDistribution = useAlgorithmStore((s) => s.setDistribution)
  const setSearchScenario = useAlgorithmStore((s) => s.setSearchScenario)
  const setSeed = useAlgorithmStore((s) => s.setSeed)

  const t = getTranslations(locale).params

  const categories: { id: AlgorithmCategory; label: string }[] = [
    { id: 'sorting', label: t.sorting },
    { id: 'searching', label: t.searching },
  ]

  const distributions: { id: Distribution; label: string }[] =
    category === 'searching'
      ? [{ id: 'sorted', label: t.sorted }]
      : [
          { id: 'random', label: t.random },
          { id: 'reversed', label: t.reversed },
          { id: 'nearly-sorted', label: t.nearlySorted },
          { id: 'sorted', label: t.sorted },
        ]

  const scenarios: { id: SearchScenario; label: string }[] = [
    { id: 'found', label: t.foundScenario },
    { id: 'not_found', label: t.notFoundScenario },
  ]

  return (
    <section
      aria-label={t.sectionLabel}
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1F1F23] bg-[#0C0C0D] px-3.5 py-2"
    >
      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label={t.category} className="flex items-center gap-1">
          <span className="pr-1 text-[12px] font-medium text-[#71717A]">{t.category}</span>
          {categories.map((cat) => {
            const active = category === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(cat.id)}
                className={`h-7 rounded-md px-2.5 text-[12px] font-medium transition-colors ${
                  active
                    ? 'bg-[#1C1C21] text-white'
                    : 'text-[#A1A1AA] hover:bg-[#141417] hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            )
          })}
        </div>

        <span aria-hidden="true" className="hidden h-4 w-px bg-[#222227] sm:block" />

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

        {category === 'searching' ? (
          <>
            <span aria-hidden="true" className="hidden h-4 w-px bg-[#222227] sm:block" />
            <div role="group" aria-label={t.searchScenario} className="flex items-center gap-1">
              <span className="pr-1 text-[12px] font-medium text-[#71717A]">
                {t.searchScenario}
              </span>
              {scenarios.map((item) => {
                const active = searchScenario === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSearchScenario(item.id)}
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
              {resolvedTarget !== null ? (
                <span className="ml-1.5 rounded bg-[#141417] px-2 py-0.5 font-mono text-[11px] text-[#A1A1AA] tabular-nums">
                  {t.targetLabel}: {resolvedTarget}
                </span>
              ) : null}
            </div>
          </>
        ) : null}
      </div>

      <label className="flex items-center gap-1.5 text-[12px] text-[#71717A]">
        <span>{t.seed}</span>
        <input
          type="number"
          min={0}
          max={2147483647}
          value={seed}
          onChange={(e) => {
            const parsed = Number.parseInt(e.target.value, 10)
            if (Number.isFinite(parsed) && parsed >= 0) setSeed(parsed)
          }}
          className="h-7 w-20 rounded-md border border-[#242429] bg-[#070708] px-2 font-mono text-[12px] text-white tabular-nums focus:border-[#52525B]"
        />
      </label>
    </section>
  )
}
