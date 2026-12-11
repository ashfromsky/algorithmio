import type {
  AlgorithmRun,
  BenchmarkPoint,
  CompareResponse,
  Distribution,
  RunResult,
  TraceFrame,
  TraceStep,
} from '../types/algorithm'

export const QUICKSORT_LINES = [
  'func partition(a []int, lo, hi int) int {',
  '  pivot, i := medianOfThree(a, lo, hi), lo',
  '  for j := lo; j < hi; j++ { // partition',
  '    if a[j] < pivot {',
  '      a[i], a[j] = a[j], a[i]',
  '      i++',
  '    }',
]

export const BUBBLE_SORT_LINES = [
  'def bubble_sort(a):',
  '  n = len(a) # length of input',
  '  for end in range(n - 1, 0, -1):',
  '    for j in range(end):',
  '      if a[j] > a[j + 1]:',
  '        a[j], a[j + 1] = a[j + 1], a[j]',
  '  return a',
]

function seededRandom(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function generateArray(size: number, distribution: Distribution): number[] {
  const rand = seededRandom(size * 31 + distribution.length * 17)
  const arr = Array.from({ length: size }, (_, i) => Math.round(12 + ((i + 1) / size) * 84))

  if (distribution === 'reversed') {
    return arr.reverse()
  }

  if (distribution === 'nearly-sorted') {
    const swaps = Math.max(2, Math.floor(size * 0.14))
    for (let k = 0; k < swaps; k++) {
      const i = Math.floor(rand() * (size - 1))
      ;[arr[i], arr[i + 1]] = [arr[i + 1], arr[i]]
    }
    return arr
  }

  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export function simulateQuickSort(input: number[]): AlgorithmRun {
  const arr = [...input]
  const sorted = new Set<number>()
  const trace: TraceStep[] = []
  const frames: TraceFrame[] = []
  let comparisons = 0
  let swaps = 0

  const push = (operation: string, indices: number[], activeLine: number, phase: string) => {
    const step: TraceStep = { sequence: trace.length, operation, indices: [...indices] }
    trace.push(step)
    frames.push({
      step,
      array: [...arr],
      sortedIndices: Array.from(sorted),
      activeIndices: [...indices],
      comparisons,
      swaps,
      activeLine,
      phase,
    })
  }

  push('init', [], 1, 'Partition')

  const partition = (lo: number, hi: number): number => {
    const mid = (lo + hi) >> 1
    const trio: [number, number][] = [
      [arr[lo], lo],
      [arr[mid], mid],
      [arr[hi], hi],
    ]
    trio.sort((a, b) => a[0] - b[0])
    const medianIdx = trio[1][1]
    if (medianIdx !== hi) {
      ;[arr[medianIdx], arr[hi]] = [arr[hi], arr[medianIdx]]
      swaps++
    }
    push('pivot', [hi], 2, 'Partition')

    const pivot = arr[hi]
    let i = lo
    for (let j = lo; j < hi; j++) {
      comparisons++
      push('compare', [j, hi], 4, 'Partition')
      if (arr[j] < pivot) {
        if (i !== j) {
          ;[arr[i], arr[j]] = [arr[j], arr[i]]
          swaps++
          push('swap', [i, j], 5, 'Swap')
        }
        i++
      }
    }
    if (i !== hi) {
      ;[arr[i], arr[hi]] = [arr[hi], arr[i]]
      swaps++
      push('swap', [i, hi], 5, 'Swap')
    }
    sorted.add(i)
    push('lock', [i], 6, 'Partition')
    return i
  }

  const sort = (lo: number, hi: number) => {
    if (lo > hi) return
    if (lo === hi) {
      sorted.add(lo)
      return
    }
    const p = partition(lo, hi)
    sort(lo, p - 1)
    sort(p + 1, hi)
  }

  sort(0, arr.length - 1)
  for (let i = 0; i < arr.length; i++) sorted.add(i)
  push('done', [], 7, 'Sorted')

  const result: RunResult = {
    algorithm: 'quicksort',
    language: 'go',
    duration_ms: Number((0.04 + comparisons * 0.0018 + swaps * 0.0024).toFixed(2)),
    result: [...arr],
    trace,
  }

  return {
    id: 'quicksort',
    title: 'Quick Sort · Go',
    filename: 'quicksort.go',
    language: 'go',
    complexity: 'O(n log n)',
    result,
    frames,
    code: QUICKSORT_LINES,
  }
}

export function simulateBubbleSort(input: number[]): AlgorithmRun {
  const arr = [...input]
  const sorted = new Set<number>()
  const trace: TraceStep[] = []
  const frames: TraceFrame[] = []
  let comparisons = 0
  let swaps = 0

  const push = (operation: string, indices: number[], activeLine: number, phase: string) => {
    const step: TraceStep = { sequence: trace.length, operation, indices: [...indices] }
    trace.push(step)
    frames.push({
      step,
      array: [...arr],
      sortedIndices: Array.from(sorted),
      activeIndices: [...indices],
      comparisons,
      swaps,
      activeLine,
      phase,
    })
  }

  push('init', [], 2, 'Compare')

  for (let end = arr.length - 1; end > 0; end--) {
    let swapped = false
    for (let j = 0; j < end; j++) {
      comparisons++
      if (arr[j] > arr[j + 1]) {
        ;[arr[j], arr[j + 1]] = [arr[j + 1], arr[j]]
        swaps++
        swapped = true
        push('swap', [j, j + 1], 6, 'Swap')
      } else {
        push('compare', [j, j + 1], 5, 'Compare')
      }
    }
    sorted.add(end)
    if (!swapped) break
  }

  for (let i = 0; i < arr.length; i++) sorted.add(i)
  push('done', [], 7, 'Sorted')

  const result: RunResult = {
    algorithm: 'bubble_sort',
    language: 'python',
    duration_ms: Number((0.18 + comparisons * 0.0085 + swaps * 0.011).toFixed(2)),
    result: [...arr],
    trace,
  }

  return {
    id: 'bubble_sort',
    title: 'Bubble Sort · Python',
    filename: 'bubble_sort.py',
    language: 'python',
    complexity: 'O(n²)',
    result,
    frames,
    code: BUBBLE_SORT_LINES,
  }
}

const BENCHMARK_BASE: [number, number, number][] = [
  [100, 0.03, 0.09],
  [250, 0.07, 0.36],
  [500, 0.14, 1.24],
  [1000, 0.3, 4.72],
  [2000, 0.62, 18.46],
  [3000, 0.96, 41.09],
]

export function buildCompareData(size: number, distribution: Distribution): {
  leftRun: AlgorithmRun
  rightRun: AlgorithmRun
  response: CompareResponse
} {
  const input = generateArray(size, distribution)
  const leftRun = simulateQuickSort(input)
  const rightRun = simulateBubbleSort(input)

  const quickMult = distribution === 'random' ? 1.12 : distribution === 'nearly-sorted' ? 0.86 : 1
  const bubbleMult = distribution === 'random' ? 0.78 : distribution === 'nearly-sorted' ? 0.14 : 1

  const benchmarks: BenchmarkPoint[] = BENCHMARK_BASE.flatMap(([n, qMs, bMs]) => [
    {
      algorithm: 'quicksort',
      input_size: n,
      duration_ms: Number(Math.max(0.02, qMs * quickMult).toFixed(2)),
    },
    {
      algorithm: 'bubble_sort',
      input_size: n,
      duration_ms: Number(Math.max(0.04, bMs * bubbleMult).toFixed(2)),
    },
  ])

  return {
    leftRun,
    rightRun,
    response: {
      runs: [leftRun.result, rightRun.result],
      benchmarks,
    },
  }
}

export function pickStartStep(leftRun: AlgorithmRun, rightRun: AlgorithmRun): number {
  const maxStep = Math.max(leftRun.frames.length, rightRun.frames.length) - 1
  const target = Math.min(24, maxStep)
  for (let i = target; i <= Math.min(target + 10, maxStep); i++) {
    const lOp = leftRun.frames[Math.min(i, leftRun.frames.length - 1)]?.step.operation
    const rOp = rightRun.frames[Math.min(i, rightRun.frames.length - 1)]?.step.operation
    if (lOp === 'swap' || rOp === 'swap') return i
  }
  return target
}
