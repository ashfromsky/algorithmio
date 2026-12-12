import fs from 'node:fs'
import { SEARCH_ALGORITHMS, SORT_ALGORITHMS } from '../algorithms/implementations/javascript/algorithms.mjs'

function noopEmit() {}

function main() {
  const raw = fs.readFileSync(0, 'utf-8')
  if (!raw.trim()) {
    process.stderr.write('Empty stdin payload\n')
    process.exit(1)
  }
  const payload = JSON.parse(raw)
  const algorithm = payload.algorithm
  const options = payload.options || {}
  const target = Number.isFinite(Number(options.target)) ? Math.trunc(Number(options.target)) : 0
  const traceArray = payload.trace_array
  const benchmarkArrays = Array.isArray(payload.benchmark_arrays) ? payload.benchmark_arrays : []

  const isSort = Object.hasOwn(SORT_ALGORITHMS, algorithm)
  const isSearch = Object.hasOwn(SEARCH_ALGORITHMS, algorithm)
  if (!isSort && !isSearch) {
    process.stderr.write(`Unsupported algorithm: ${algorithm}\n`)
    process.exit(1)
  }

  let result = []
  let comparisons = 0
  let swaps = 0
  const trace = []

  if (traceArray !== null && traceArray !== undefined) {
    const arr = traceArray.map((x) => Math.trunc(Number(x)))
    const emit = (op, codeRef, indices, value) => {
      const step = {
        sequence: trace.length,
        operation: op,
        code_ref: codeRef,
        indices,
      }
      if (value !== null && value !== undefined) {
        step.value = value
      }
      trace.push(step)
    }
    if (isSort) {
      const [traceFn] = SORT_ALGORITHMS[algorithm]
      const out = traceFn(arr, emit)
      result = out.result
      comparisons = out.comparisons
      swaps = out.swaps
    } else {
      const [traceFn] = SEARCH_ALGORITHMS[algorithm]
      const out = traceFn(arr, target, emit)
      result = out.result
      comparisons = out.comparisons
      swaps = out.swaps
    }
  }

  const benchmarks = []
  if (benchmarkArrays.length > 0) {
    if (isSort) {
      const [traceFn, benchFn] = SORT_ALGORITHMS[algorithm]
      // JIT warm-up
      const sample = benchmarkArrays[0]?.runs?.[0] ?? [5, 3, 1, 4, 2]
      for (let w = 0; w < 25; w++) {
        const copy = sample.slice(0, Math.min(sample.length, 100))
        benchFn(copy)
      }

      for (const entry of benchmarkArrays) {
        const size = Number(entry.size)
        const runs = entry.runs.map((r) => r.map((x) => Math.trunc(Number(x))))
        const timesMs = []
        for (const runArr of runs) {
          const buf = runArr.slice()
          const t0 = process.hrtime.bigint()
          benchFn(buf)
          const t1 = process.hrtime.bigint()
          timesMs.push(Number(t1 - t0) / 1_000_000)
        }
        const stats = runs.length > 0 ? traceFn(runs[0], noopEmit) : { comparisons: 0, swaps: 0 }
        const avgMs = timesMs.reduce((a, b) => a + b, 0) / timesMs.length
        benchmarks.push({
          size,
          min_ms: Number(Math.min(...timesMs).toFixed(6)),
          avg_ms: Number(avgMs.toFixed(6)),
          max_ms: Number(Math.max(...timesMs).toFixed(6)),
          ops_per_sec: Number((1000 / Math.max(avgMs, 1e-9)).toFixed(2)),
          comparisons: stats.comparisons,
          swaps: stats.swaps,
        })
      }
    } else {
      const [traceFn, benchFn] = SEARCH_ALGORITHMS[algorithm]
      const sample = benchmarkArrays[0]?.runs?.[0] ?? [1, 2, 3, 4, 5]
      const sampleTarget = benchmarkArrays[0]?.targets?.[0] ?? target
      let sink = 0
      for (let w = 0; w < 500; w++) {
        sink ^= benchFn(sample, sampleTarget)
      }
      const batch = 500
      for (const entry of benchmarkArrays) {
        const size = Number(entry.size)
        const runs = entry.runs.map((r) => r.map((x) => Math.trunc(Number(x))))
        const targets = Array.isArray(entry.targets) ? entry.targets.map(Number) : runs.map(() => target)
        const timesMs = []
        for (let idx = 0; idx < runs.length; idx++) {
          const runArr = runs[idx]
          const tgt = idx < targets.length ? targets[idx] : target
          const t0 = process.hrtime.bigint()
          for (let b = 0; b < batch; b++) {
            sink ^= benchFn(runArr, tgt)
          }
          const t1 = process.hrtime.bigint()
          timesMs.push(Number(t1 - t0) / batch / 1_000_000)
        }
        const tgt0 = targets.length > 0 ? targets[0] : target
        const stats = runs.length > 0 ? traceFn(runs[0], tgt0, noopEmit) : { comparisons: 0, swaps: 0 }
        const avgMs = timesMs.reduce((a, b) => a + b, 0) / timesMs.length
        benchmarks.push({
          size,
          min_ms: Number(Math.min(...timesMs).toFixed(6)),
          avg_ms: Number(avgMs.toFixed(6)),
          max_ms: Number(Math.max(...timesMs).toFixed(6)),
          ops_per_sec: Number((1000 / Math.max(avgMs, 1e-9)).toFixed(2)),
          comparisons: stats.comparisons,
          swaps: stats.swaps,
        })
      }
      if (sink === 0x7fffffff) process.stderr.write('')
    }
  }

  process.stdout.write(
    JSON.stringify({
      algorithm,
      language: 'javascript',
      result,
      comparisons,
      swaps,
      trace,
      benchmarks,
    }),
  )
}

main()
