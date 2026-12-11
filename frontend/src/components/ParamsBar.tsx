import { useAlgorithmStore } from '../store'
import type { Distribution } from '../types/algorithm'

const SIZES = [15, 25, 40]

const DISTRIBUTIONS: { id: Distribution; label: string }[] = [
  { id: 'random', label: 'Random' },
  { id: 'reversed', label: 'Reversed' },
  { id: 'nearly-sorted', label: 'Nearly sorted' },
]

export function ParamsBar() {
  const arraySize = useAlgorithmStore((s) => s.arraySize)
  const distribution = useAlgorithmStore((s) => s.distribution)
  const setArraySize = useAlgorithmStore((s) => s.setArraySize)
  const setDistribution = useAlgorithmStore((s) => s.setDistribution)

  return (
    <section
      aria-label="Input parameters"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1F1F23] bg-[#0C0C0D] px-3.5 py-2"
    >
      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Array size" className="flex items-center gap-1.5">
          <span className="pr-1 text-[12px] font-medium text-[#71717A]">Size</span>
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

        <div role="group" aria-label="Array distribution" className="flex items-center gap-1">
          <span className="pr-1 text-[12px] font-medium text-[#71717A]">Distribution</span>
          {DISTRIBUTIONS.map((item) => {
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
